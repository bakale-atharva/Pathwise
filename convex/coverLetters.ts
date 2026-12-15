import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { coverLetterDoc, coverLetterWithJob } from "./lib/docs";
import { requireUser } from "./lib/users";
import { coverLetterStatus } from "./validators";

export const listForUser = internalQuery({
  args: { clerkUserId: v.string() },
  returns: v.array(coverLetterWithJob),
  handler: async (ctx, { clerkUserId }) => {
    const user = await requireUser(ctx, clerkUserId);
    const letters = await ctx.db
      .query("coverLetters")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(50);
    return Promise.all(
      letters.map(async (letter) => {
        const job = await ctx.db.get("jobs", letter.jobId);
        return { ...letter, jobTitle: job?.title ?? null };
      }),
    );
  },
});

export const getForJob = internalQuery({
  args: { clerkUserId: v.string(), jobId: v.id("jobs") },
  returns: v.union(v.null(), coverLetterDoc),
  handler: async (ctx, { clerkUserId, jobId }) => {
    const user = await requireUser(ctx, clerkUserId);
    return await ctx.db
      .query("coverLetters")
      .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", jobId))
      .first();
  },
});

/** Saves a cover letter for a job: updates the existing one or creates it. */
export const save = internalMutation({
  args: {
    clerkUserId: v.string(),
    jobId: v.id("jobs"),
    content: v.string(),
    resumeId: v.optional(v.id("resumes")),
    tone: v.optional(v.string()),
    status: v.optional(coverLetterStatus),
  },
  returns: v.id("coverLetters"),
  handler: async (ctx, { clerkUserId, jobId, content, resumeId, tone, status }) => {
    const user = await requireUser(ctx, clerkUserId);
    if (!(await ctx.db.get("jobs", jobId))) throw new Error("Job not found.");
    if (resumeId) {
      const resume = await ctx.db.get("resumes", resumeId);
      if (!resume || resume.userId !== user._id) throw new Error("Resume not found.");
    }
    const now = Date.now();
    const existing = await ctx.db
      .query("coverLetters")
      .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", jobId))
      .first();
    if (existing) {
      await ctx.db.patch("coverLetters", existing._id, {
        content,
        resumeId: resumeId ?? existing.resumeId,
        tone: tone ?? existing.tone,
        status: status ?? existing.status,
        updatedAt: now,
      });
      return existing._id;
    }
    return await ctx.db.insert("coverLetters", {
      userId: user._id,
      jobId,
      content,
      resumeId,
      tone,
      status: status ?? "draft",
      updatedAt: now,
    });
  },
});
