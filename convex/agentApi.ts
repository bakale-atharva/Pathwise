/**
 * Server-to-server API for the Pathwise eve agent.
 *
 * These are public actions, so each one checks the shared AGENT_API_SECRET
 * before doing anything else (the pattern the Convex auth docs give for
 * external services). The agent passes the caller's Clerk user id, which it
 * takes from eve's verified route auth, never from the model. All data access
 * then goes through the internal functions, which scope every read and write
 * to that user.
 */
import { ConvexError, v, type Infer } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { action, env } from "./_generated/server";
import {
  applicationWithJob,
  coverLetterDoc,
  coverLetterWithJob,
  jobWithCompany,
  recomputeResult,
  resumeDoc,
  resumeSuggestionDoc,
  similarJob,
  topMatch,
  userDoc,
} from "./lib/docs";
import { skillGapReport, type SkillGapReport } from "./lib/skillGaps";
import {
  applicationStatus,
  coverLetterStatus,
  remotePreference,
  remoteType,
  resumeSection,
  salaryRange,
  seniority,
  userSkill,
} from "./validators";

/** Constant-time string comparison, so the check doesn't leak timing. */
function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function assertAgent(secret: string) {
  const expected = env.AGENT_API_SECRET.trim();
  if (!expected || !safeEqual(secret, expected)) {
    throw new ConvexError("Unauthorized");
  }
}

const caller = { secret: v.string(), clerkUserId: v.string() };

// ---------- Profile and resumes ----------

export const getProfile = action({
  args: caller,
  returns: v.object({
    profile: v.union(v.null(), userDoc),
    resumes: v.array(resumeDoc),
  }),
  handler: async (ctx, { secret, clerkUserId }): Promise<{ profile: Infer<typeof userDoc> | null; resumes: Infer<typeof resumeDoc>[] }> => {
    assertAgent(secret);
    const profile = await ctx.runQuery(internal.users.getByClerkId, { clerkUserId });
    if (!profile) return { profile: null, resumes: [] };
    const resumes = await ctx.runQuery(internal.resumes.listForUser, { clerkUserId });
    return { profile, resumes };
  },
});

export const updateProfile = action({
  args: {
    ...caller,
    headline: v.optional(v.string()),
    location: v.optional(v.string()),
    yearsExperience: v.optional(v.number()),
    summary: v.optional(v.string()),
    skills: v.optional(v.array(userSkill)),
    targetRoles: v.optional(v.array(v.string())),
    preferredLocations: v.optional(v.array(v.string())),
    remotePreference: v.optional(remotePreference),
    salaryExpectation: v.optional(salaryRange),
    openToWork: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, { secret, ...changes }): Promise<null> => {
    assertAgent(secret);
    await ctx.runMutation(internal.users.updateProfile, changes);
    // The profile changed, so re-embed it and refresh matches in the background.
    await ctx.scheduler.runAfter(0, internal.matches.recompute, {
      clerkUserId: changes.clerkUserId,
    });
    return null;
  },
});

export const getResume = action({
  args: { ...caller, resumeId: v.optional(v.id("resumes")) },
  returns: v.union(v.null(), resumeDoc),
  handler: async (ctx, { secret, clerkUserId, resumeId }): Promise<Infer<typeof resumeDoc> | null> => {
    assertAgent(secret);
    return resumeId
      ? await ctx.runQuery(internal.resumes.get, { clerkUserId, resumeId })
      : await ctx.runQuery(internal.resumes.getPrimary, { clerkUserId });
  },
});

// ---------- Jobs and matching ----------

export const topMatches = action({
  args: { ...caller, limit: v.optional(v.number()) },
  returns: v.array(topMatch),
  handler: async (ctx, { secret, clerkUserId, limit }): Promise<Infer<typeof topMatch>[]> => {
    assertAgent(secret);
    return await ctx.runQuery(internal.matches.topForUser, { clerkUserId, limit });
  },
});

export const similarJobs = action({
  args: {
    ...caller,
    limit: v.optional(v.number()),
    remoteType: v.optional(remoteType),
    seniority: v.optional(seniority),
  },
  returns: v.array(similarJob),
  handler: async (ctx, { secret, ...args }): Promise<Infer<typeof similarJob>[]> => {
    assertAgent(secret);
    return await ctx.runAction(internal.embeddings.similarJobs, args);
  },
});

export const searchJobs = action({
  args: {
    secret: v.string(),
    query: v.string(),
    remoteType: v.optional(remoteType),
    seniority: v.optional(seniority),
    limit: v.optional(v.number()),
  },
  returns: v.array(jobWithCompany),
  handler: async (ctx, { secret, ...args }): Promise<Infer<typeof jobWithCompany>[]> => {
    assertAgent(secret);
    return await ctx.runQuery(internal.jobs.search, args);
  },
});

export const getJob = action({
  args: { secret: v.string(), jobId: v.id("jobs") },
  returns: v.union(v.null(), jobWithCompany),
  handler: async (ctx, { secret, jobId }): Promise<Infer<typeof jobWithCompany> | null> => {
    assertAgent(secret);
    return await ctx.runQuery(internal.jobs.get, { jobId });
  },
});

export const refreshMatches = action({
  args: caller,
  returns: recomputeResult,
  handler: async (ctx, { secret, clerkUserId }): Promise<Infer<typeof recomputeResult>> => {
    assertAgent(secret);
    return await ctx.runAction(internal.matches.recompute, { clerkUserId });
  },
});

// ---------- Skill gaps ----------

export const skillGaps = action({
  args: caller,
  returns: skillGapReport,
  handler: async (ctx, { secret, clerkUserId }): Promise<SkillGapReport> => {
    assertAgent(secret);
    return await ctx.runQuery(internal.skillGaps.forUser, { clerkUserId });
  },
});

// ---------- Resume suggestions ----------

export const suggestResumeChange = action({
  args: {
    ...caller,
    resumeId: v.id("resumes"),
    jobId: v.optional(v.id("jobs")),
    section: resumeSection,
    original: v.optional(v.string()),
    suggested: v.string(),
    reason: v.string(),
  },
  returns: v.id("resumeSuggestions"),
  handler: async (ctx, { secret, ...args }): Promise<Id<"resumeSuggestions">> => {
    assertAgent(secret);
    return await ctx.runMutation(internal.resumeSuggestions.create, args);
  },
});

export const listResumeSuggestions = action({
  args: { ...caller, resumeId: v.id("resumes") },
  returns: v.array(resumeSuggestionDoc),
  handler: async (ctx, { secret, ...args }): Promise<Infer<typeof resumeSuggestionDoc>[]> => {
    assertAgent(secret);
    return await ctx.runQuery(internal.resumeSuggestions.listPending, args);
  },
});

// ---------- Cover letters ----------

export const saveCoverLetter = action({
  args: {
    ...caller,
    jobId: v.id("jobs"),
    content: v.string(),
    resumeId: v.optional(v.id("resumes")),
    tone: v.optional(v.string()),
    status: v.optional(coverLetterStatus),
  },
  returns: v.id("coverLetters"),
  handler: async (ctx, { secret, ...args }): Promise<Id<"coverLetters">> => {
    assertAgent(secret);
    return await ctx.runMutation(internal.coverLetters.save, args);
  },
});

export const getCoverLetters = action({
  args: { ...caller, jobId: v.optional(v.id("jobs")) },
  returns: v.array(v.union(coverLetterDoc, coverLetterWithJob)),
  handler: async (ctx, { secret, clerkUserId, jobId }): Promise<(Infer<typeof coverLetterDoc> | Infer<typeof coverLetterWithJob>)[]> => {
    assertAgent(secret);
    if (jobId) {
      const letter = await ctx.runQuery(internal.coverLetters.getForJob, { clerkUserId, jobId });
      return letter ? [letter] : [];
    }
    return await ctx.runQuery(internal.coverLetters.listForUser, { clerkUserId });
  },
});

// ---------- Applications ----------

export const trackApplication = action({
  args: {
    ...caller,
    jobId: v.id("jobs"),
    status: v.optional(applicationStatus),
    notes: v.optional(v.string()),
    appliedAt: v.optional(v.union(v.number(), v.null())),
    nextStep: v.optional(v.string()),
    nextStepAt: v.optional(v.union(v.number(), v.null())),
  },
  returns: v.id("applications"),
  handler: async (ctx, { secret, ...args }): Promise<Id<"applications">> => {
    assertAgent(secret);
    return await ctx.runMutation(internal.applications.upsert, args);
  },
});

export const listApplications = action({
  args: { ...caller, status: v.optional(applicationStatus) },
  returns: v.array(applicationWithJob),
  handler: async (ctx, { secret, ...args }): Promise<Infer<typeof applicationWithJob>[]> => {
    assertAgent(secret);
    return await ctx.runQuery(internal.applications.listForUser, args);
  },
});
