import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id, TableNames } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { jobSearchText } from "./lib/embeddingText";
import { scoreMatch } from "./lib/matching";
import {
  companies,
  demoApplications,
  demoCandidate,
  demoCoverLetter,
  demoSuggestions,
  jobs,
  otherCandidates,
  type SeedCandidate,
} from "./seedData";

const DAY = 24 * 60 * 60 * 1000;

// Every table the seed writes. Dev data only: `clear` deletes all of it.
const SEEDED_TABLES = [
  "resumeSuggestions",
  "coverLetters",
  "applications",
  "jobMatches",
  "profileEmbeddings",
  "jobEmbeddings",
  "resumes",
  "users",
  "jobs",
  "companies",
] as const satisfies readonly TableNames[];

async function clearTables(ctx: MutationCtx) {
  let deleted = 0;
  for (const table of SEEDED_TABLES) {
    // Seed data is a few hundred rows at most, so one transaction is enough.
    const docs = await ctx.db.query(table).take(4000);
    for (const doc of docs) {
      await ctx.db.delete(table, doc._id);
      deleted++;
    }
  }
  return deleted;
}

/** Deletes all seeded data. Run: npx convex run seed:clear */
export const clear = internalMutation({
  args: {},
  returns: v.object({ deleted: v.number() }),
  handler: async (ctx) => ({ deleted: await clearTables(ctx) }),
});

/**
 * Seeds dummy companies, jobs and candidates. The demo candidate is linked to
 * `clerkUserId` (your Clerk user id) so the chat agent sees it as you.
 *
 * Run: npx convex run seed:run '{"clerkUserId":"user_...","reset":true}'
 *
 * Without `reset`, does nothing if that user is already seeded. Embeddings and
 * similarity scores are computed right after, by a scheduled action.
 */
export const run = internalMutation({
  args: {
    clerkUserId: v.string(),
    reset: v.optional(v.boolean()),
    skipEmbeddings: v.optional(v.boolean()),
  },
  returns: v.object({
    skipped: v.boolean(),
    deleted: v.number(),
    counts: v.record(v.string(), v.number()),
  }),
  handler: async (ctx, { clerkUserId, reset, skipEmbeddings }) => {
    let deleted = 0;
    if (reset) {
      deleted = await clearTables(ctx);
    } else {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
        .unique();
      if (existing) return { skipped: true, deleted, counts: {} };
    }

    const now = Date.now();
    const counts: Record<string, number> = {};
    const bump = (table: string) => (counts[table] = (counts[table] ?? 0) + 1);

    // Companies and jobs.
    const companyIds = new Map<string, Id<"companies">>();
    for (const { key, ...company } of companies) {
      companyIds.set(key, await ctx.db.insert("companies", company));
      bump("companies");
    }

    const jobIds = new Map<string, Id<"jobs">>();
    for (const { company, postedDaysAgo, ...job } of jobs) {
      const companyId = companyIds.get(company);
      if (!companyId) throw new Error(`Seed job "${job.title}" has unknown company "${company}"`);
      const skills = job.skills.map((s) => s.toLowerCase());
      const id = await ctx.db.insert("jobs", {
        ...job,
        companyId,
        skills,
        postedAt: now - postedDaysAgo * DAY,
        searchText: jobSearchText({ ...job, skills }),
      });
      jobIds.set(job.title, id);
      bump("jobs");
    }
    const jobId = (title: string) => {
      const id = jobIds.get(title);
      if (!id) throw new Error(`Seed refers to unknown job "${title}"`);
      return id;
    };

    // Candidates and their resumes.
    const insertCandidate = async (candidate: SeedCandidate, clerkId: string) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop seed-only keys
      const { key, resumes, clerkUserId: placeholderId, ...profile } = candidate;
      const userId = await ctx.db.insert("users", { ...profile, clerkUserId: clerkId });
      bump("users");
      let primary: Id<"resumes"> | null = null;
      for (const resume of resumes) {
        const id = await ctx.db.insert("resumes", { ...resume, userId, updatedAt: now });
        if (resume.isPrimary) primary = id;
        bump("resumes");
      }
      return { userId, primary };
    };

    const demo = await insertCandidate(demoCandidate, clerkUserId);
    const userIds = [demo.userId];
    for (const candidate of otherCandidates) {
      if (!candidate.clerkUserId) continue;
      userIds.push((await insertCandidate(candidate, candidate.clerkUserId)).userId);
    }

    // Demo activity: applications, a cover letter draft and resume suggestions.
    for (const app of demoApplications) {
      await ctx.db.insert("applications", {
        userId: demo.userId,
        jobId: jobId(app.jobTitle),
        status: app.status,
        appliedAt: app.appliedDaysAgo === undefined ? undefined : now - app.appliedDaysAgo * DAY,
        notes: app.notes,
        updatedAt: now,
      });
      bump("applications");
    }

    await ctx.db.insert("coverLetters", {
      userId: demo.userId,
      jobId: jobId(demoCoverLetter.jobTitle),
      resumeId: demo.primary ?? undefined,
      content: demoCoverLetter.content,
      tone: demoCoverLetter.tone,
      status: "draft",
      updatedAt: now,
    });
    bump("coverLetters");

    if (demo.primary) {
      for (const s of demoSuggestions) {
        await ctx.db.insert("resumeSuggestions", {
          userId: demo.userId,
          resumeId: demo.primary,
          jobId: s.jobTitle ? jobId(s.jobTitle) : undefined,
          section: s.section,
          original: s.original,
          suggested: s.suggested,
          reason: s.reason,
          status: "pending",
          createdAt: now,
        });
        bump("resumeSuggestions");
      }
    }

    // Rule-based matches now; the embedding action adds similarity and re-blends.
    const openJobs = await ctx.db
      .query("jobs")
      .withIndex("by_status_postedAt", (q) => q.eq("status", "open"))
      .take(500);
    for (const userId of userIds) {
      const user = await ctx.db.get("users", userId);
      if (!user) continue;
      for (const job of openJobs) {
        const m = scoreMatch(user, job);
        await ctx.db.insert("jobMatches", {
          userId,
          jobId: job._id,
          score: m.skillScore,
          skillScore: m.skillScore,
          matchedSkills: m.matchedSkills,
          missingSkills: m.missingSkills,
          reasons: m.reasons,
          computedAt: now,
        });
        bump("jobMatches");
      }
    }

    if (!skipEmbeddings) {
      await ctx.scheduler.runAfter(0, internal.embeddings.embedAll, {});
    }

    return { skipped: false, deleted, counts };
  },
});
