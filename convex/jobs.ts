import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internalQuery, type QueryCtx } from "./_generated/server";
import { jobWithCompany } from "./lib/docs";
import { remoteType, seniority } from "./validators";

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
