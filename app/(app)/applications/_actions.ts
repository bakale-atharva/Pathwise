"use server";

import { auth } from "@clerk/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { fromDateInput, STATUSES, type ApplicationStatus } from "@/lib/applications";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof ConvexError && typeof error.data === "string" ? error.data : fallback;

async function proToken(): Promise<{ token: string } | { error: string }> {
  const { userId, has, getToken } = await auth();
  if (!userId) return { error: "Your session ended. Sign in again." };
  if (!has({ feature: AGENT_FEATURE })) return { error: "The application tracker is part of Pro." };
  const token = await getToken();
  return token ? { token } : { error: "Your session ended. Sign in again." };
}

const status = z.enum(STATUSES as [ApplicationStatus, ...ApplicationStatus[]]);

function refresh(jobId?: string) {
  revalidatePath("/applications");
  if (jobId) revalidatePath(`/matches/${jobId}`);
}

/** Starts tracking a job from its page, or moves it to another status. */
export async function trackJob(jobId: string, next: ApplicationStatus): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  if (!status.safeParse(next).success) return { ok: false, message: "Pick a status." };
  try {
    await fetchMutation(
      api.applications.trackMine,
      { jobId: jobId as Id<"jobs">, status: next },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save that. Try again.") };
  }
  refresh(jobId);
  return { ok: true, message: "Saved to your applications." };
}

/** Moves an application to another column of the board. */
export async function moveApplication(applicationId: string, next: ApplicationStatus): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  if (!status.safeParse(next).success) return { ok: false, message: "Pick a status." };
  try {
    await fetchMutation(
      api.applications.updateMine,
      { applicationId: applicationId as Id<"applications">, status: next },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't move it. Try again.") };
  }
  refresh();
  return { ok: true };
}

const detailsForm = z.object({
  applicationId: z.string().min(1),
  status,
  appliedOn: z.string(),
  nextStep: z.string().max(200, "Keep the next step under 200 characters."),
  nextStepOn: z.string(),
  notes: z.string().max(4000, "Keep notes under 4,000 characters."),
});

/** Saves the status, dates, next step and notes from an application's details form. */
export async function saveApplication(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  const parsed = detailsForm.safeParse({
    applicationId: form.get("applicationId"),
    status: form.get("status"),
    appliedOn: form.get("appliedOn") ?? "",
    nextStep: form.get("nextStep") ?? "",
    nextStepOn: form.get("nextStepOn") ?? "",
    notes: form.get("notes") ?? "",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const appliedAt = fromDateInput(parsed.data.appliedOn);
  const nextStepAt = fromDateInput(parsed.data.nextStepOn);
  if (appliedAt === undefined || nextStepAt === undefined) return { ok: false, message: "Check the dates." };
  try {
    await fetchMutation(
      api.applications.updateMine,
      {
        applicationId: parsed.data.applicationId as Id<"applications">,
        status: parsed.data.status,
        appliedAt,
        nextStep: parsed.data.nextStep,
        nextStepAt,
        notes: parsed.data.notes,
      },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save that. Try again.") };
  }
  refresh();
  return { ok: true, message: "Saved." };
}

/** Records a follow-up today, which clears the reminder for another week. */
export async function markFollowedUp(applicationId: string): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  try {
    await fetchMutation(
      api.applications.markFollowedUpMine,
      { applicationId: applicationId as Id<"applications"> },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save that. Try again.") };
  }
  refresh();
  return { ok: true };
}

export async function deleteApplication(applicationId: string, jobId?: string): Promise<ActionResult> {
  const session = await proToken();
  if ("error" in session) return { ok: false, message: session.error };
  try {
    await fetchMutation(
      api.applications.removeMine,
      { applicationId: applicationId as Id<"applications"> },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't remove it. Try again.") };
  }
  refresh(jobId);
  return { ok: true };
}
