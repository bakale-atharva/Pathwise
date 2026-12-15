import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { applicationWithJob } from "./lib/docs";
import { requireUser } from "./lib/users";
import { applicationStatus } from "./validators";

export const listForUser = internalQuery({
  args: { clerkUserId: v.string(), status: v.optional(applicationStatus) },
  returns: v.array(applicationWithJob),
  handler: async (ctx, { clerkUserId, status }) => {
    const user = await requireUser(ctx, clerkUserId);
    const apps = await ctx.db
      .query("applications")
      .withIndex("by_userId_status", (q) =>
        status ? q.eq("userId", user._id).eq("status", status) : q.eq("userId", user._id),
      )
      .take(100);
    return Promise.all(
      apps.map(async (app) => {
        const job = await ctx.db.get("jobs", app.jobId);
        const company = job ? await ctx.db.get("companies", job.companyId) : null;
        return { ...app, jobTitle: job?.title ?? null, company: company?.name ?? null };
      }),
    );
  },
});

/** Creates or updates the candidate's application for a job. */
export const upsert = internalMutation({
  args: {
    clerkUserId: v.string(),
    jobId: v.id("jobs"),
    status: applicationStatus,
    notes: v.optional(v.string()),
  },
  returns: v.id("applications"),
  handler: async (ctx, { clerkUserId, jobId, status, notes }) => {
    const user = await requireUser(ctx, clerkUserId);
    if (!(await ctx.db.get("jobs", jobId))) throw new Error("Job not found.");
    const now = Date.now();
    const existing = await ctx.db
      .query("applications")
      .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", jobId))
      .unique();
    const appliedAt =
      status === "applied" && !existing?.appliedAt ? now : existing?.appliedAt;
    if (existing) {
      await ctx.db.patch("applications", existing._id, {
        status,
        notes: notes ?? existing.notes,
        appliedAt,
        updatedAt: now,
      });
      return existing._id;
    }
    return await ctx.db.insert("applications", {
      userId: user._id,
      jobId,
      status,
      notes,
      appliedAt,
      updatedAt: now,
    });
  },
});
