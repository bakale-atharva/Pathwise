import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { blendScore, scoreMatch, similarityToPercent } from "./lib/matching";
import { topMatch } from "./lib/docs";
import { requireUser } from "./lib/users";

/**
 * A candidate's best-fitting open jobs, highest blended score first.
 * Each row has `score` (blended), `semanticScore` (embedding similarity, %)
 * and `skillScore` (rule-based fit), plus matched/missing skills.
 */
export const topForUser = internalQuery({
  args: { clerkUserId: v.string(), limit: v.optional(v.number()) },
  returns: v.array(topMatch),
  handler: async (ctx, { clerkUserId, limit }) => {
    const user = await requireUser(ctx, clerkUserId);
    const matches = await ctx.db
      .query("jobMatches")
      .withIndex("by_userId_score", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(Math.min(limit ?? 10, 50));
    const out = [];
    for (const m of matches) {
      const job = await ctx.db.get("jobs", m.jobId);
      if (!job || job.status !== "open") continue;
      const company = await ctx.db.get("companies", job.companyId);
      out.push({
        ...m,
        job: {
          _id: job._id,
          title: job.title,
          location: job.location,
          remoteType: job.remoteType,
          seniority: job.seniority,
          employmentType: job.employmentType,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          currency: job.currency,
        },
        company: company ? { name: company.name, industry: company.industry } : null,
      });
    }
    return out;
  },
});

/**
 * Upserts a candidate's matches for every open job. Jobs found by vector search
 * get their similarity blended in; the rest keep the skill score alone.
 * Matches for jobs that are no longer open are removed.
 */
export const writeMatches = internalMutation({
  args: {
    userId: v.id("users"),
    similarities: v.array(v.object({ jobId: v.id("jobs"), similarity: v.number() })),
  },
  returns: v.object({ written: v.number(), removed: v.number() }),
  handler: async (ctx, { userId, similarities }) => {
    const user = await ctx.db.get("users", userId);
    if (!user) throw new Error("User not found.");
    const simByJob = new Map(similarities.map((s) => [s.jobId, s.similarity]));
    const openJobs = await ctx.db
      .query("jobs")
      .withIndex("by_status_postedAt", (q) => q.eq("status", "open"))
      .take(1000);
    const openIds = new Set(openJobs.map((j) => j._id));
    const now = Date.now();
    let written = 0;

    for (const job of openJobs) {
      const fit = scoreMatch(user, job);
      const similarity = simByJob.get(job._id);
      const semanticScore = similarity === undefined ? undefined : similarityToPercent(similarity);
      const doc = {
        userId,
        jobId: job._id,
        score: blendScore(semanticScore, fit.skillScore),
        semanticScore,
        similarity,
        skillScore: fit.skillScore,
        matchedSkills: fit.matchedSkills,
        missingSkills: fit.missingSkills,
        reasons: fit.reasons,
        computedAt: now,
      };
      const existing = await ctx.db
        .query("jobMatches")
        .withIndex("by_userId_jobId", (q) => q.eq("userId", userId).eq("jobId", job._id))
        .unique();
      if (existing) await ctx.db.replace("jobMatches", existing._id, doc);
      else await ctx.db.insert("jobMatches", doc);
      written++;
    }

    let removed = 0;
    const stale = await ctx.db
      .query("jobMatches")
      .withIndex("by_userId_score", (q) => q.eq("userId", userId))
      .take(2000);
    for (const m of stale) {
      if (!openIds.has(m.jobId)) {
        await ctx.db.delete("jobMatches", m._id);
        removed++;
      }
    }
    return { written, removed };
  },
});

/** Re-embeds the candidate's profile if it changed and recomputes their matches. */
export const recompute = internalAction({
  args: { clerkUserId: v.string() },
  returns: v.object({ matched: v.number() }),
  handler: async (ctx, { clerkUserId }): Promise<{ matched: number }> => {
    const user = await ctx.runQuery(internal.users.getByClerkId, { clerkUserId });
    if (!user) throw new Error("No candidate profile for this user yet.");
    await ctx.runAction(internal.embeddings.embedJobs, {});
    await ctx.runAction(internal.embeddings.embedProfile, { userId: user._id });
    return await ctx.runAction(internal.embeddings.computeMatches, { userId: user._id });
  },
});
