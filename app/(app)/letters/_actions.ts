"use server";

import { auth } from "@clerk/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { TONES } from "@/lib/letters";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof ConvexError && typeof error.data === "string" ? error.data : fallback;

async function proToken(): Promise<{ token: string } | { error: string }> {
  const { userId, has, getToken } = await auth();
  if (!userId) return { error: "Your session ended. Sign in again." };
  if (!has({ feature: AGENT_FEATURE })) return { error: "Cover letters are part of Pro." };
  const token = await getToken();
  return token ? { token } : { error: "Your session ended. Sign in again." };
}

const voiceForm = z.object({
  tone: z.enum(Object.keys(TONES) as [keyof typeof TONES, ...(keyof typeof TONES)[]]),
  sample: z.string().max(4000, "Keep the writing sample under 4,000 characters."),
});

/** Saves the tone and writing sample from the /letters voice card. */
export async function saveVoice(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  const parsed = voiceForm.safeParse({ tone: form.get("tone"), sample: form.get("sample") ?? "" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  try {
    await fetchMutation(api.coverLetters.setMyVoice, parsed.data, { token: session.token });
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save your voice. Try again.") };
  }
  revalidatePath("/letters");
  return { ok: true, message: "Saved. New drafts will use this voice." };
}

export async function updateLetter(
  coverLetterId: string,
  content: string,
  status: "draft" | "final",
): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  try {
    await fetchMutation(
      api.coverLetters.updateMine,
      { coverLetterId: coverLetterId as Id<"coverLetters">, content, status },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save the letter. Try again.") };
  }
  revalidatePath("/letters", "layout");
  return { ok: true, message: "Saved." };
}

export async function deleteLetter(coverLetterId: string): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  try {
    await fetchMutation(
      api.coverLetters.removeMine,
      { coverLetterId: coverLetterId as Id<"coverLetters"> },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't delete the letter. Try again.") };
  }
  revalidatePath("/letters");
  return { ok: true };
}
