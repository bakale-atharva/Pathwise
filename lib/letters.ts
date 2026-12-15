import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";

export const TONES = {
  warm: { label: "Warm", hint: "Friendly and personal, still professional." },
  formal: { label: "Formal", hint: "Polished and traditional." },
  concise: { label: "Concise", hint: "Short and direct; every sentence earns its place." },
  enthusiastic: { label: "Enthusiastic", hint: "Energetic, with clear excitement for the role." },
} as const;

export type Tone = keyof typeof TONES;
export const DEFAULT_TONE: Tone = "warm";

type DraftContext = NonNullable<FunctionReturnType<typeof api.coverLetters.draftContext>>;

/** The system and user prompts for drafting one cover letter. */
export function letterPrompt({ job, company, resume, candidate, voice }: DraftContext) {
  const tone = voice?.tone ?? DEFAULT_TONE;
  const system = [
    "You write cover letters for job seekers. Write in the first person as the candidate.",
    "Use only facts from the candidate's resume and profile below. Never invent employers, titles, dates, durations, numbers, skills or achievements, and don't embellish what's there (no 'in just a few weeks', 'improved performance', 'expertise' unless the resume says so). A skill the job asks for that isn't in their resume or profile must not be claimed; you may say they're keen to learn it. Lean on what they do have.",
    `Tone: ${TONES[tone].label}. ${TONES[tone].hint}`,
    voice?.sample
      ? "Match the candidate's own writing style from their sample (sentence length, word choice, formality). Don't copy its sentences or topics."
      : "",
    `Format: a greeting line, ${tone === "concise" ? "three short paragraphs" : "three or four short paragraphs"} (why this role and company, the most relevant experience with concrete examples from the resume, what they'd bring, a short close), then a sign-off line followed by exactly this name on its own line: ${candidate.name}. ${tone === "concise" ? "150 to 220" : "250 to 350"} words. Plain text only: no markdown, no placeholders like [Company], no subject line or addresses.`,
  ]
    .filter(Boolean)
    .join("\n");

  const lines = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
  const resumeText = resume
    ? [
        resume.summary && `Summary: ${resume.summary}`,
        resume.experience.length > 0 &&
          `Experience:\n${resume.experience
            .map((e) => `${e.title} at ${e.company} (${e.startDate} – ${e.endDate ?? "present"})\n${lines(e.bullets)}`)
            .join("\n")}`,
        resume.projects.length > 0 &&
          `Projects:\n${resume.projects.map((p) => `${p.name}: ${p.description} [${p.tech.join(", ")}]`).join("\n")}`,
        resume.education.length > 0 &&
          `Education:\n${resume.education.map((e) => `${e.degree}${e.field ? `, ${e.field}` : ""}, ${e.school}`).join("\n")}`,
        resume.skills.length > 0 && `Skills: ${resume.skills.join(", ")}`,
      ]
        .filter(Boolean)
        .join("\n\n")
    : "(No resume on file; use only the profile.)";

  const prompt = [
    `JOB: ${job.title} at ${company?.name ?? "the company"} (${job.location})`,
    company?.about ? `About the company: ${company.about}` : "",
    `Description: ${job.description}`,
    job.requirements.length > 0 ? `Requirements:\n${lines(job.requirements)}` : "",
    job.niceToHave.length > 0 ? `Nice to have:\n${lines(job.niceToHave)}` : "",
    "",
    `CANDIDATE NAME: ${candidate.name}`,
    `Headline: ${candidate.headline}`,
    `Based in: ${candidate.location}`,
    candidate.skills.length > 0 ? `Profile skills: ${candidate.skills.join(", ")}` : "",
    candidate.summary ? `About them: ${candidate.summary}` : "",
    "",
    `RESUME:\n${resumeText}`,
    voice?.sample ? `\nWRITING SAMPLE (style reference only):\n${voice.sample}` : "",
    "\nWrite the cover letter now.",
  ]
    .filter((l) => l !== "")
    .join("\n");

  return { system, prompt: prompt.slice(0, 16_000), tone };
}

/** Strips markdown a model may add anyway (bold, headings, code fences). */
export function cleanLetter(text: string) {
  return text
    .replace(/^```[a-z]*\n?|```$/gim, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
