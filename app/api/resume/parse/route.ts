import { auth } from "@clerk/nextjs/server";
import { generateText, Output, type LanguageModel } from "ai";
import { extractText, getDocumentProxy } from "unpdf";
import { z } from "zod";
import { fallbackModel } from "@/agent/lib/fallback-model";
import { groqFreeModels } from "@/agent/lib/groq";
import { freeModel } from "@/agent/lib/openrouter";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { resumeDraft, type ResumeDraft } from "@/lib/resume-schema";

const MAX_BYTES = 4 * 1024 * 1024;
// Enough for a long resume, and small enough for Groq's free per-minute token cap.
const MAX_CHARS = 14_000;

// What the model fills in. No length limits here: free models ignore them,
// and a too-long field would fail the whole parse. `fit` trims afterwards.
const str = z.string();
const parsed = z.object({
  summary: str.describe("Professional summary, or '' if there is none"),
  experience: z.array(
    z.object({
      company: str,
      title: str,
      location: str.describe("'' if not given"),
      startDate: str.describe("As written, e.g. 'Jan 2023'"),
      endDate: str.describe("As written; '' if this is the current job"),
      bullets: z.array(str).describe("One entry per bullet point, copied as written"),
    }),
  ),
  education: z.array(
    z.object({
      school: str,
      degree: str,
      field: str.describe("Field of study, '' if not given"),
      startDate: str,
      endDate: str,
      gpa: str.describe("'' if not given"),
    }),
  ),
  projects: z.array(
    z.object({ name: str, description: str, tech: z.array(str), url: str.describe("'' if not given") }),
  ),
  skills: z.array(str).describe("Each skill or technology on its own"),
  certifications: z.array(str),
});

const SCHEMA_JSON = JSON.stringify(z.toJSONSchema(parsed));

const cut = (s: string, n: number) => s.trim().slice(0, n);

/** Trims the model's output to what the resume form and Convex accept. */
function fit(p: z.infer<typeof parsed>): ResumeDraft {
  return resumeDraft.parse({
    title: "My resume",
    summary: cut(p.summary, 2000),
    experience: p.experience.slice(0, 30).map((e) => ({
      company: cut(e.company, 120),
      title: cut(e.title, 120),
      location: cut(e.location, 120),
      startDate: cut(e.startDate, 40),
      // The form leaves the end date blank for a current job.
      endDate: /^(present|current|now|ongoing)$/i.test(e.endDate.trim()) ? "" : cut(e.endDate, 40),
      bullets: e.bullets.slice(0, 20).map((b) => cut(b, 2000)),
    })),
    education: p.education.slice(0, 30).map((e) => ({
      school: cut(e.school, 160),
      degree: cut(e.degree, 160),
      field: cut(e.field, 160),
      startDate: cut(e.startDate, 40),
      endDate: cut(e.endDate, 40),
      gpa: cut(e.gpa, 20),
    })),
    projects: p.projects.slice(0, 30).map((pr) => ({
      name: cut(pr.name, 120),
      description: cut(pr.description, 2000),
      tech: pr.tech.slice(0, 30).map((t) => cut(t, 60)),
      url: cut(pr.url, 300),
    })),
    skills: p.skills.slice(0, 80).map((s) => cut(s, 60)),
    certifications: p.certifications.slice(0, 30).map((c) => cut(c, 200)),
  });
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

/**
 * Reads an uploaded PDF resume and returns it as a draft for the resume form.
 * Nothing is saved: the user reviews the draft and saves it themselves.
 */
export async function POST(req: Request) {
  const { isAuthenticated, has } = await auth();
  if (!isAuthenticated) return fail(401, "Sign in to import a resume.");
  if (!has({ feature: AGENT_FEATURE })) return fail(403, "Importing a resume is part of Pro.");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(400, "Choose a PDF to upload.");
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return fail(400, "Upload your resume as a PDF.");
  }
  if (file.size > MAX_BYTES) return fail(413, "That PDF is over 4 MB. Try a smaller export.");

  let text: string;
  try {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    ({ text } = await extractText(pdf, { mergePages: true }));
  } catch {
    return fail(422, "We couldn't read that PDF. Is it password protected?");
  }
  text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 50) {
    return fail(422, "That PDF has no text we can read (it may be a scanned image). Fill in the form instead.");
  }

  try {
    // Free models only (Groq free plan, then OpenRouter ":free").
    const model = fallbackModel([...groqFreeModels(), freeModel()]) as LanguageModel;
    const { output } = await generateText({
      model,
      output: Output.object({ schema: parsed }),
      // These free endpoints use plain JSON mode, which doesn't pass the schema
      // to the model, so it goes in the prompt. (Groq's JSON mode also needs
      // the word "JSON" in the messages.)
      system: `You turn resume text into JSON. Copy the person's own wording; never invent, embellish or merge entries. Use "" for anything the resume doesn't say and [] for an empty list. Reply with one JSON object that matches this JSON Schema exactly, with these field names:\n${SCHEMA_JSON}`,
      prompt: `Resume text:\n\n${text.slice(0, MAX_CHARS)}`,
    });
    return Response.json({ draft: fit(output) });
  } catch (error) {
    console.error("[resume/parse]", error);
    return fail(503, "We couldn't read your resume just now. Try again in a minute, or fill in the form.");
  }
}
