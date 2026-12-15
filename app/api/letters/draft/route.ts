import { auth } from "@clerk/nextjs/server";
import { generateText, type LanguageModel } from "ai";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fallbackModel } from "@/agent/lib/fallback-model";
import { groqFreeModels } from "@/agent/lib/groq";
import { freeModel } from "@/agent/lib/openrouter";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { cleanLetter, letterPrompt } from "@/lib/letters";
import { signerName } from "@/lib/signer-name";

const body = z.object({ jobId: z.string().min(1).max(64) });
const fail = (status: number, error: string) => Response.json({ error }, { status });

/**
 * Drafts a cover letter for a job from the user's resume and voice, saves it
 * as a draft (replacing any earlier text for that job) and returns its id.
 */
export async function POST(req: Request) {
  const { isAuthenticated, has, getToken } = await auth();
  if (!isAuthenticated) return fail(401, "Sign in to draft a cover letter.");
  if (!has({ feature: AGENT_FEATURE })) return fail(403, "Cover letters are part of Pro.");

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Pick a job to write the letter for.");
  const jobId = parsed.data.jobId as Id<"jobs">;
  const opts = { token: (await getToken()) ?? undefined };

  const found = await fetchQuery(api.coverLetters.draftContext, { jobId }, opts).catch(() => null);
  if (!found) return fail(404, "We couldn't find that job.");
  const context = { ...found, candidate: { ...found.candidate, name: await signerName(found.candidate.name) } };

  let content: string;
  try {
    const { system, prompt } = letterPrompt(context);
    // Free models only (Groq free plan, then OpenRouter ":free").
    const model = fallbackModel([...groqFreeModels(), freeModel()]) as LanguageModel;
    content = "";
    // Free models occasionally stop early (or spend the budget reasoning); try once more.
    for (let attempt = 0; attempt < 2 && content.length < 200; attempt++) {
      const result = await generateText({ model, system, prompt, maxOutputTokens: 2000 });
      content = cleanLetter(result.text);
      if (content.length < 200) {
        console.warn("[letters/draft] short draft", {
          model: result.response.modelId,
          finish: result.finishReason,
          length: result.text.length,
        });
      }
    }
    if (content.length < 200) throw new Error("Draft too short after retry");
  } catch (error) {
    console.error("[letters/draft]", error);
    return fail(503, "We couldn't write a draft just now. Try again in a minute.");
  }

  const tone = letterPrompt(context).tone;
  const coverLetterId = await fetchMutation(
    api.coverLetters.saveDraftMine,
    { jobId, content, resumeId: context.resume?._id, tone },
    opts,
  );
  revalidatePath("/letters");
  return Response.json({ coverLetterId });
}
