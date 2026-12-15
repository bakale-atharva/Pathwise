import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalQuery, query, type QueryCtx } from "./_generated/server";
import { buildSkillGapReport, EMPTY_REPORT, skillGapReport } from "./lib/skillGaps";
import { requireUser, userByClerkId } from "./lib/users";

/** How many of the candidate's best matches count as "top matches". */
const TOP_MATCHES = 20;

async function reportFor(ctx: QueryCtx, user: Doc<"users">) {
  const top = await ctx.db
    .query("jobMatches")
    .withIndex("by_userId_score", (q) => q.eq("userId", user._id))
    .order("desc")
    .take(TOP_MATCHES);
  const openJobs = await ctx.db
    .query("jobs")
    .withIndex("by_status_postedAt", (q) => q.eq("status", "open"))
    .take(500);

  const companies = new Map<Id<"companies">, string | null>();
  for (const job of openJobs) {
    if (!companies.has(job.companyId)) {
      const company = await ctx.db.get("companies", job.companyId);
      companies.set(job.companyId, company?.name ?? null);
    }
  }

  return buildSkillGapReport(
    user,
    openJobs,
    new Set(top.map((m) => m.jobId)),
    (job) => companies.get(job.companyId) ?? null,
  );
}

/**
 * The signed-in candidate's skill gaps across their top matches and the open
 * roles that match their target roles, biggest gap first.
 */
export const mine = query({
  args: {},
  returns: skillGapReport,
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return EMPTY_REPORT;
    const user = await userByClerkId(ctx, identity.subject);
    if (!user) return EMPTY_REPORT;
    return await reportFor(ctx, user);
  },
});

/** The same report for the agent, by Clerk user id (see agentApi.skillGaps). */
export const forUser = internalQuery({
  args: { clerkUserId: v.string() },
  returns: skillGapReport,
  handler: async (ctx, { clerkUserId }) => {
    const user = await requireUser(ctx, clerkUserId);
    return await reportFor(ctx, user);
  },
});
