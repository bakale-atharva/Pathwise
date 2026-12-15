import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** The user's base resume (not a copy tailored to a job): the primary one first. */
export async function baseResume(ctx: QueryCtx, userId: Id<"users">) {
  const bases = await ctx.db
    .query("resumes")
    .withIndex("by_userId_jobId", (q) => q.eq("userId", userId).eq("jobId", undefined))
    .take(20);
  return bases.find((r) => r.isPrimary) ?? bases[0] ?? null;
}

/** The user's copy of a resume tailored to `jobId`, or null. */
export async function versionForJob(ctx: QueryCtx, userId: Id<"users">, jobId: Id<"jobs">) {
  return await ctx.db
    .query("resumes")
    .withIndex("by_userId_jobId", (q) => q.eq("userId", userId).eq("jobId", jobId))
    .first();
}

/** The copy of `base` tailored to `jobId`, created from `base` the first time. */
export async function getOrCreateVersion(ctx: MutationCtx, base: Doc<"resumes">, jobId: Id<"jobs">) {
  const existing = await versionForJob(ctx, base.userId, jobId);
  if (existing) return existing;

  const job = await ctx.db.get("jobs", jobId);
  const company = job ? await ctx.db.get("companies", job.companyId) : null;
  const target = job ? [job.title, company?.name].filter(Boolean).join(" at ") : "a role";
  const id = await ctx.db.insert("resumes", {
    userId: base.userId,
    title: `${base.title} for ${target}`,
    isPrimary: false,
    summary: base.summary,
    experience: base.experience,
    education: base.education,
    projects: base.projects,
    skills: base.skills,
    certifications: base.certifications,
    updatedAt: Date.now(),
    jobId,
    baseResumeId: base._id,
  });
  const created = await ctx.db.get("resumes", id);
  if (!created) throw new Error("Couldn't create the tailored resume.");
  return created;
}

/** "Title at Company" lookups, cached per call. */
export function jobLabeler(ctx: QueryCtx) {
  const companies = new Map<Id<"companies">, string | null>();
  return async (jobId: Id<"jobs"> | undefined) => {
    if (!jobId) return { jobTitle: null, company: null };
    const job = await ctx.db.get("jobs", jobId);
    if (!job) return { jobTitle: null, company: null };
    if (!companies.has(job.companyId)) {
      companies.set(job.companyId, (await ctx.db.get("companies", job.companyId))?.name ?? null);
    }
    return { jobTitle: job.title, company: companies.get(job.companyId) ?? null };
  };
}
