import { paginationOptsValidator, paginationResultValidator } from "convex/server";
import { v, type Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalQuery, query, type QueryCtx } from "./_generated/server";
import { jobWithCompany } from "./lib/docs";
import { userByClerkId } from "./lib/users";
import { applicationStatus, employmentType, remoteType, seniority } from "./validators";

async function withCompany(ctx: QueryCtx, job: Doc<"jobs">) {
  const company = await ctx.db.get("companies", job.companyId);
  return { ...job, company };
}

/** Newest open jobs. */
export const listOpen = internalQuery({
  args: { limit: v.optional(v.number()) },
  returns: v.array(jobWithCompany),
  handler: async (ctx, { limit }) => {
    const jobs = await ctx.db
      .query("jobs")
      .withIndex("by_status_postedAt", (q) => q.eq("status", "open"))
      .order("desc")
      .take(Math.min(limit ?? 20, 100));
    return Promise.all(jobs.map((job) => withCompany(ctx, job)));
  },
});

export const get = internalQuery({
  args: { jobId: v.id("jobs") },
  returns: v.union(v.null(), jobWithCompany),
  handler: async (ctx, { jobId }) => {
    const job = await ctx.db.get("jobs", jobId);
    return job ? await withCompany(ctx, job) : null;
  },
});

/** Keyword search over open jobs' titles, descriptions, skills and requirements. */
export const search = internalQuery({
  args: {
    query: v.string(),
    remoteType: v.optional(remoteType),
    seniority: v.optional(seniority),
    limit: v.optional(v.number()),
  },
  returns: v.array(jobWithCompany),
  handler: async (ctx, args) => {
    const jobs = await ctx.db
      .query("jobs")
      .withSearchIndex("search_text", (q) => {
        let s = q.search("searchText", args.query).eq("status", "open");
        if (args.remoteType) s = s.eq("remoteType", args.remoteType);
        if (args.seniority) s = s.eq("seniority", args.seniority);
        return s;
      })
      .take(Math.min(args.limit ?? 10, 50));
    return Promise.all(jobs.map((job) => withCompany(ctx, job)));
  },
});

// ---------- The /jobs feed (signed-in users, free and Pro) ----------

/** What a job card on /jobs shows. `fit` and `letterId` are only filled in when asked for (Pro). */
const feedJob = v.object({
  _id: v.id("jobs"),
  title: v.string(),
  location: v.string(),
  remoteType,
  seniority,
  employmentType,
  salaryMin: v.optional(v.number()),
  salaryMax: v.optional(v.number()),
  currency: v.optional(v.string()),
  postedAt: v.number(),
  skills: v.array(v.string()),
  company: v.union(v.null(), v.object({ name: v.string(), industry: v.string() })),
  fit: v.union(v.null(), v.object({ score: v.number(), matchedSkills: v.array(v.string()) })),
  letterId: v.union(v.null(), v.id("coverLetters")),
  applicationStatus: v.union(v.null(), applicationStatus),
});
export type FeedJob = Infer<typeof feedJob>;

const feedFilters = {
  q: v.optional(v.string()),
  remoteType: v.optional(remoteType),
  seniority: v.optional(seniority),
  employmentType: v.optional(employmentType),
  // Case-insensitive substring of the job's location ("berlin", "remote").
  location: v.optional(v.string()),
  // Jobs whose salary range reaches this amount, in the job's own currency.
  minSalary: v.optional(v.number()),
};
type FeedFilters = {
  q?: string;
  remoteType?: Doc<"jobs">["remoteType"];
  seniority?: Doc<"jobs">["seniority"];
  employmentType?: Doc<"jobs">["employmentType"];
  location?: string;
  minSalary?: number;
};

const MAX_PAGE = 50;
const MAX_QUERY = 200;

/**
 * Open jobs for the filters. A keyword search uses the search index (relevance
 * order); otherwise the newest first, through the index for the first
 * equality filter given. The rest are checked per page by `matchesFeedFilters`.
 */
function openJobsQuery(ctx: QueryCtx, f: FeedFilters) {
  const text = f.q?.trim().slice(0, MAX_QUERY);
  const jobs = ctx.db.query("jobs");
  const base = text
    ? jobs.withSearchIndex("search_text", (s) => {
        let x = s.search("searchText", text).eq("status", "open");
        if (f.remoteType) x = x.eq("remoteType", f.remoteType);
        if (f.seniority) x = x.eq("seniority", f.seniority);
        if (f.employmentType) x = x.eq("employmentType", f.employmentType);
        return x;
      })
    : f.remoteType
      ? jobs
          .withIndex("by_status_remoteType_postedAt", (i) => i.eq("status", "open").eq("remoteType", f.remoteType!))
          .order("desc")
      : f.seniority
        ? jobs
            .withIndex("by_status_seniority_postedAt", (i) => i.eq("status", "open").eq("seniority", f.seniority!))
            .order("desc")
        : f.employmentType
          ? jobs
              .withIndex("by_status_employmentType_postedAt", (i) =>
                i.eq("status", "open").eq("employmentType", f.employmentType!),
              )
              .order("desc")
          : jobs.withIndex("by_status_postedAt", (i) => i.eq("status", "open")).order("desc");
  return base;
}

/**
 * The filters the chosen index didn't cover, checked on each page after it is
 * read (re-checking one the index did cover is harmless). Location is a
 * case-insensitive substring match.
 */
function matchesFeedFilters(job: Doc<"jobs">, f: FeedFilters) {
  if (f.seniority && job.seniority !== f.seniority) return false;
  if (f.employmentType && job.employmentType !== f.employmentType) return false;
  if (f.minSalary !== undefined) {
    const top = Math.max(job.salaryMax ?? -Infinity, job.salaryMin ?? -Infinity);
    if (top < f.minSalary) return false;
  }
  const location = f.location?.trim().toLowerCase();
  if (location && !job.location.toLowerCase().includes(location)) return false;
  return true;
}

/**
 * A page of open jobs with their company, for the /jobs feed. Signed-in users
 * only. `withFit` (the page sets it for Pro) adds the user's stored fit score
 * and their cover letter for each job; nothing is computed here.
 *
 * Filters the index can't cover are applied to each page after it is read, so
 * a page can hold fewer than `numItems` jobs while `isDone` is still false.
 */
export const feed = query({
  args: { paginationOpts: paginationOptsValidator, ...feedFilters, withFit: v.optional(v.boolean()) },
  returns: paginationResultValidator(feedJob),
  handler: async (ctx, { paginationOpts, withFit, ...filters }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { page: [], isDone: true, continueCursor: "" };
    const user = withFit ? await userByClerkId(ctx, identity.subject) : null;

    const result = await openJobsQuery(ctx, filters).paginate({
      ...paginationOpts,
      numItems: Math.min(Math.max(paginationOpts.numItems, 1), MAX_PAGE),
    });

    const jobs = result.page.filter((job) => matchesFeedFilters(job, filters));

    const companies = new Map<Id<"companies">, FeedJob["company"]>();
    const page: FeedJob[] = [];
    for (const job of jobs) {
      if (!companies.has(job.companyId)) {
        const company = await ctx.db.get("companies", job.companyId);
        companies.set(job.companyId, company ? { name: company.name, industry: company.industry } : null);
      }
      const match = user
        ? await ctx.db
            .query("jobMatches")
            .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", job._id))
            .unique()
        : null;
      const letter = user
        ? await ctx.db
            .query("coverLetters")
            .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", job._id))
            .first()
        : null;
      const application = user
        ? await ctx.db
            .query("applications")
            .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", job._id))
            .first()
        : null;
      page.push({
        _id: job._id,
        title: job.title,
        location: job.location,
        remoteType: job.remoteType,
        seniority: job.seniority,
        employmentType: job.employmentType,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        currency: job.currency,
        postedAt: job.postedAt,
        skills: job.skills.slice(0, 6),
        company: companies.get(job.companyId) ?? null,
        fit: match ? { score: match.score, matchedSkills: match.matchedSkills } : null,
        letterId: letter?._id ?? null,
        applicationStatus: application?.status ?? null,
      });
    }
    return { ...result, page };
  },
});

const OVERVIEW_CAP = 500;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STRONG_FIT = 75;

/** A bounded count: `more` is true when there are more than `count`. */
const tally = v.object({ count: v.number(), more: v.boolean() });

async function bounded<T>(read: (n: number) => Promise<T[]>) {
  const rows = await read(OVERVIEW_CAP + 1);
  return { count: Math.min(rows.length, OVERVIEW_CAP), more: rows.length > OVERVIEW_CAP };
}

/**
 * The stats header on /jobs: open jobs and how many were posted this week, and
 * with `withFit` (Pro) the user's strong matches and cover letters. Counts are
 * read through indexes and capped at 500.
 */
export const overview = query({
  args: { withFit: v.optional(v.boolean()) },
  returns: v.object({
    openJobs: tally,
    newThisWeek: tally,
    strongMatches: v.union(v.null(), tally),
    letters: v.union(v.null(), tally),
  }),
  handler: async (ctx, { withFit }) => {
    const identity = await ctx.auth.getUserIdentity();
    const empty = { count: 0, more: false };
    if (!identity) return { openJobs: empty, newThisWeek: empty, strongMatches: null, letters: null };

    const weekAgo = Date.now() - WEEK_MS;
    const [openJobs, newThisWeek] = await Promise.all([
      bounded((n) =>
        ctx.db
          .query("jobs")
          .withIndex("by_status_postedAt", (q) => q.eq("status", "open"))
          .take(n),
      ),
      bounded((n) =>
        ctx.db
          .query("jobs")
          .withIndex("by_status_postedAt", (q) => q.eq("status", "open").gte("postedAt", weekAgo))
          .take(n),
      ),
    ]);

    const user = withFit ? await userByClerkId(ctx, identity.subject) : null;
    if (!withFit) return { openJobs, newThisWeek, strongMatches: null, letters: null };
    if (!user) return { openJobs, newThisWeek, strongMatches: empty, letters: empty };

    const [strongMatches, letters] = await Promise.all([
      bounded((n) =>
        ctx.db
          .query("jobMatches")
          .withIndex("by_userId_score", (q) => q.eq("userId", user._id).gte("score", STRONG_FIT))
          .take(n),
      ),
      bounded((n) =>
        ctx.db
          .query("coverLetters")
          .withIndex("by_userId", (q) => q.eq("userId", user._id))
          .take(n),
      ),
    ]);
    return { openJobs, newThisWeek, strongMatches, letters };
  },
});
