"use server";

import { fetchMutation, fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { employerAccess } from "@/lib/employer";
import { companyFormInput, companyProfileForm, jobFormInput, jobPostingForm } from "@/lib/job-posting-schema";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof ConvexError && typeof error.data === "string" ? error.data : fallback;

const NO_ACCESS = {
  signed_out: "Your session ended. Sign in again.",
  not_employer: "Job listings are for employer accounts.",
  no_org: "Switch to your organization to manage its listings.",
} as const;

/** The employer's org and token, checked with Clerk on every call; nothing org-related comes from the form. */
async function access() {
  const result = await employerAccess();
  return result.ok ? result : { ok: false as const, message: NO_ACCESS[result.reason] };
}

function refresh(jobId?: string) {
  revalidatePath("/team/jobs");
  revalidatePath("/jobs");
  if (jobId) revalidatePath(`/team/jobs/${jobId}/edit`);
}

/** Posts a new listing; the first time, also creates the org's company profile from the same form. */
export async function createJob(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const session = await access();
  if (!session.ok) return session;

  const job = jobPostingForm.safeParse(jobFormInput(form));
  if (!job.success) return { ok: false, message: job.error.issues[0]?.message ?? "Check the form and try again." };

  let company;
  if (form.get("includeCompany") === "1") {
    const parsed = companyProfileForm.safeParse(companyFormInput(form));
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Check your company details." };
    }
    company = parsed.data;
  }

  try {
    await fetchMutation(
      api.employerJobs.create,
      { ...session.caller, company, job: job.data },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't post that listing. Try again in a moment.") };
  }
  refresh();
  redirect("/team/jobs");
}

/** Saves edits to one of the org's listings. */
export async function updateJob(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const session = await access();
  if (!session.ok) return session;

  const jobId = form.get("jobId");
  if (typeof jobId !== "string" || !jobId) return { ok: false, message: "That listing is missing. Reload and try again." };
  const job = jobPostingForm.safeParse(jobFormInput(form));
  if (!job.success) return { ok: false, message: job.error.issues[0]?.message ?? "Check the form and try again." };

  try {
    await fetchMutation(
      api.employerJobs.update,
      { ...session.caller, jobId: jobId as Id<"jobs">, job: job.data },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save your changes. Try again in a moment.") };
  }
  refresh(jobId);
  return { ok: true, message: "Changes saved." };
}

/**
 * Opens or closes a listing: organization admins any listing, members only the
 * ones they posted. Convex enforces the same rule; this checks first so a
 * refused click gets a clear answer without attempting the write.
 */
export async function setJobStatus(jobId: string, status: "open" | "closed"): Promise<ActionResult> {
  const session = await access();
  if (!session.ok) return session;
  if (status !== "open" && status !== "closed") return { ok: false, message: "Pick open or closed." };

  try {
    const found = await fetchQuery(
      api.employerJobs.getMine,
      { ...session.caller, jobId: jobId as Id<"jobs"> },
      { token: session.token },
    );
    if (!found) return { ok: false, message: "That listing isn't one of your organization's." };
    if (!found.canChangeStatus) {
      return { ok: false, message: "Only organization admins, or whoever posted it, can open or close this listing." };
    }
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't change that. Try again in a moment.") };
  }

  try {
    await fetchMutation(
      api.employerJobs.setStatus,
      { ...session.caller, jobId: jobId as Id<"jobs">, status },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't change that. Try again in a moment.") };
  }
  refresh(jobId);
  return { ok: true, message: status === "open" ? "Listing reopened." : "Listing closed." };
}

/** Saves the organization's company profile (any member; Convex checks the org too). */
export async function updateCompany(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const session = await access();
  if (!session.ok) return session;

  const company = companyProfileForm.safeParse(companyFormInput(form));
  if (!company.success) {
    return { ok: false, message: company.error.issues[0]?.message ?? "Check your company details." };
  }

  try {
    await fetchMutation(
      api.employerJobs.updateCompanyMine,
      { ...session.caller, company: company.data },
      { token: session.token },
    );
  } catch (error) {
    return { ok: false, message: errorMessage(error, "We couldn't save your company. Try again in a moment.") };
  }
  revalidatePath("/team/jobs");
  revalidatePath("/team/jobs/company");
  revalidatePath("/jobs");
  return { ok: true, message: "Company profile saved." };
}
