import { ConvexError, v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  query,
  type QueryCtx,
} from "./_generated/server";
import { blendScore, scoreMatch, similarityToPercent } from "./lib/matching";
import { jobMatchDoc, jobWithCompany, recomputeResult, topMatch } from "./lib/docs";
import { requireUser, userByClerkId } from "./lib/users";
import { remoteType, seniority } from "./validators";

type TopMatch = Infer<typeof topMatch>;
type RecomputeResult = Infer<typeof recomputeResult>;

const matchFilters = {
  limit: v.optional(v.number()),
  remoteType: v.optional(remoteType),
  seniority: v.optional(seniority),
  minScore: v.optional(v.number()),
};

/**
 * A candidate's best-fitting open jobs, highest blended score first, with the
 * job and company joined in. Filters apply to the top 200 matches, which is
 * every job for a dataset this size.
 */
async function loadTopMatches(
  ctx: QueryCtx,
  userId: Id<"users">,
  filters: { limit?: number; remoteType?: TopMatch["job"]["remoteType"]; seniority?: TopMatch["job"]["seniority"]; minScore?: number },
): Promise<TopMatch[]> {
  const limit = Math.min(Math.max(filters.limit ?? 10, 1), 50);
  const filtered = Boolean(filters.remoteType || filters.seniority || filters.minScore);
  const matches = await ctx.db
    .query("jobMatches")
    .withIndex("by_userId_score", (q) => q.eq("userId", userId))
    .order("desc")
    .take(filtered ? 200 : limit);

  const out: TopMatch[] = [];
  for (const m of matches) {
    if (out.length >= limit) break;
    if (filters.minScore !== undefined && m.score < filters.minScore) break; // sorted by score
    const job = await ctx.db.get("jobs", m.jobId);
    if (!job || job.status !== "open") continue;
    if (filters.remoteType && job.remoteType !== filters.remoteType) continue;
    if (filters.seniority && job.seniority !== filters.seniority) continue;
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
}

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
    return await loadTopMatches(ctx, user._id, { limit });
  },
});

/**
 * The signed-in candidate's ranked matches for the /matches page, plus
 * whether they have a profile and when matches were last scored (so the page
 * can tell "no profile yet" from "still scoring").
 */
export const mine = query({
  args: matchFilters,
  returns: v.object({
    hasProfile: v.boolean(),
    computedAt: v.union(v.null(), v.number()),
    matches: v.array(topMatch),
  }),
  handler: async (ctx, filters) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { hasProfile: false, computedAt: null, matches: [] };
    const user = await userByClerkId(ctx, identity.subject);
    if (!user) return { hasProfile: false, computedAt: null, matches: [] };

    const latest = await ctx.db
      .query("jobMatches")
      .withIndex("by_userId_score", (q) => q.eq("userId", user._id))
      .first();
    return {
      hasProfile: true,
      computedAt: latest?.computedAt ?? null,
      matches: await loadTopMatches(ctx, user._id, filters),
    };
  },
});

/** One job, with the signed-in candidate's match for it if there is one. */
export const forJob = query({
  args: { jobId: v.id("jobs") },
  returns: v.union(
    v.null(),
    v.object({ job: jobWithCompany, match: v.union(v.null(), jobMatchDoc) }),
  ),
  handler: async (ctx, { jobId }) => {
    const job = await ctx.db.get("jobs", jobId);
    if (!job) return null;
    const company = await ctx.db.get("companies", job.companyId);

    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    const match = user
      ? await ctx.db
          .query("jobMatches")
          .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", jobId))
          .unique()
      : null;
    return { job: { ...job, company }, match };
  },
});

/**
 * Re-embeds the signed-in candidate's profile and rescores every open job,
 * returning once the new scores are written.
 */
export const refreshMine = action({
  args: {},
  returns: recomputeResult,
  handler: async (ctx): Promise<RecomputeResult> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in to refresh your matches.");
    const user = await ctx.runQuery(internal.users.getByClerkId, { clerkUserId: identity.subject });
    if (!user) throw new ConvexError("Finish onboarding to get matches.");
    return await ctx.runAction(internal.matches.recompute, { clerkUserId: identity.subject });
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
    // When embeddings are unavailable: keep each job's last known similarity
    // instead of dropping it.
    keepExistingSimilarity: v.optional(v.boolean()),
  },
  returns: v.object({ written: v.number(), removed: v.number() }),
  handler: async (ctx, { userId, similarities, keepExistingSimilarity }) => {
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
      const existing = await ctx.db
        .query("jobMatches")
        .withIndex("by_userId_jobId", (q) => q.eq("userId", userId).eq("jobId", job._id))
        .unique();
      const similarity =
        simByJob.get(job._id) ?? (keepExistingSimilarity ? existing?.similarity : undefined);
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
  returns: recomputeResult,
  handler: async (ctx, { clerkUserId }): Promise<RecomputeResult> => {
    const user = await ctx.runQuery(internal.users.getByClerkId, { clerkUserId });
    if (!user) throw new Error("No candidate profile for this user yet.");
    try {
      await ctx.runAction(internal.embeddings.embedJobs, {});
      await ctx.runAction(internal.embeddings.embedProfile, { userId: user._id });
      const { matched } = await ctx.runAction(internal.embeddings.computeMatches, { userId: user._id });
      return { matched, semantic: true };
    } catch (error) {
      // Embeddings come from a free model with a daily request cap. When it's
      // unavailable, still rank every job on skills, experience and location;
      // the semantic score fills in on the next successful refresh.
      console.warn("Embedding failed; scoring matches on skill fit only.", error);
      const { written } = await ctx.runMutation(internal.matches.writeMatches, {
        userId: user._id,
        similarities: [],
        keepExistingSimilarity: true,
      });
      return { matched: written, semantic: false };
    }
  },
});
