"use server";

import { auth } from "@clerk/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { revalidatePath } from "next/cache";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { resumeDraft, toConvexResume } from "@/lib/resume-schema";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ConvexError && typeof error.data === "string" ? error.data : fallback;
}

/** Pro users with a session: their Convex token, else an error to show. */
async function proToken(): Promise<{ token: string } | { error: string }> {
  const { userId, has, getToken } = await auth();
  if (!userId) return { error: "Your session ended. Sign in again." };
  if (!has({ feature: AGENT_FEATURE })) return { error: "Resume rewrites are part of Pro." };
  const token = await getToken();
  return token ? { token } : { error: "Your session ended. Sign in again." };
}

/** Saves the /resume/edit form as the user's base resume. */
export async function saveResume(draft: unknown): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };

  const parsed = resumeDraft.safeParse(draft);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  const resume = toConvexResume(parsed.data);
  if (!resume.summary && resume.experience.length === 0 && resume.skills.length === 0) {
    return { ok: false, message: "Add a summary, a job or some skills before saving." };
  }
  if (resume.experience.some((e) => !e.company || !e.title || !e.startDate)) {
    return { ok: false, message: "Each job needs a company, a title and a start date." };
  }
  if (resume.education.some((e) => !e.school || !e.degree)) {
    return { ok: false, message: "Each school needs a name and a degree." };
  }

  try {
    await fetchMutation(api.resumes.saveMine, resume, { token: session.token });
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save your resume. Try again in a moment.") };
  }
  revalidatePath("/resume");
  return { ok: true, message: "Resume saved." };
}

/** Accepts a suggestion; a job-linked one lands in that job's tailored copy. */
export async function acceptSuggestion(suggestionId: string): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  try {
    await fetchMutation(
      api.resumeSuggestions.accept,
      { suggestionId: suggestionId as Id<"resumeSuggestions"> },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't apply that change. Try again.") };
  }
  revalidatePath("/resume", "layout");
  return { ok: true };
}

export async function rejectSuggestion(suggestionId: string): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  try {
    await fetchMutation(
      api.resumeSuggestions.reject,
      { suggestionId: suggestionId as Id<"resumeSuggestions"> },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't dismiss that suggestion. Try again.") };
  }
  revalidatePath("/resume");
  return { ok: true };
}

/** Deletes a copy tailored to one job (never the base resume). */
export async function deleteVersion(resumeId: string): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  try {
    await fetchMutation(api.resumes.removeVersion, { resumeId: resumeId as Id<"resumes"> }, { token: session.token });
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't delete that version. Try again.") };
  }
  revalidatePath("/resume");
  return { ok: true };
}
