import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, mutation, type MutationCtx, query } from "./_generated/server";
import { applicationWithJob } from "./lib/docs";
import { jobLabeler } from "./lib/resumes";
import { requireUser, userByClerkId } from "./lib/users";
import { applicationStatus } from "./validators";

type Status = Doc<"applications">["status"];

const MAX_NOTES = 4_000;
const MAX_NEXT_STEP = 200;
const MAX_APPLICATIONS = 200;
// Dates are days or timestamps between 2000 and 2100; anything else is a bad input.
const MIN_DATE = Date.UTC(2000, 0, 1);
const MAX_DATE = Date.UTC(2100, 0, 1);

/** Changes to an application. `null` clears a date; an empty string clears a text field. */
type Changes = {
  status?: Status;
  notes?: string;
  appliedAt?: number | null;
  nextStep?: string;
  nextStepAt?: number | null;
};

const nullableDate = v.optional(v.union(v.number(), v.null()));

function checkDate(value: number | null | undefined, label: string) {
  if (value == null) return;
  if (!Number.isFinite(value) || value < MIN_DATE || value > MAX_DATE) {
    throw new ConvexError(`That ${label} isn't a valid date.`);
  }
}

function cleanText(value: string | undefined, max: number, label: string) {
  if (value === undefined) return undefined;
  const text = value.trim();
  if (text.length > max) throw new ConvexError(`Keep ${label} under ${max.toLocaleString("en")} characters.`);
  return text;
}

/** The fields to write for `changes` on top of `existing` (if any). */
function nextFields(existing: Doc<"applications"> | null, changes: Changes, now: number) {
  checkDate(changes.appliedAt, "applied date");
  checkDate(changes.nextStepAt, "next step date");
  const notes = cleanText(changes.notes, MAX_NOTES, "notes");
  const nextStep = cleanText(changes.nextStep, MAX_NEXT_STEP, "the next step");
  const status = changes.status ?? existing?.status ?? "saved";

  let appliedAt =
    changes.appliedAt === undefined ? existing?.appliedAt : (changes.appliedAt ?? undefined);
  // Moving past "saved" means they applied: stamp today unless a date was given.
  if (appliedAt === undefined && changes.appliedAt === undefined && (status === "applied" || status === "interviewing" || status === "offer")) {
    appliedAt = now;
  }

  return {
    status,
    notes: notes === undefined ? existing?.notes : notes || undefined,
    appliedAt,
    nextStep: nextStep === undefined ? existing?.nextStep : nextStep || undefined,
    nextStepAt:
      changes.nextStepAt === undefined ? existing?.nextStepAt : (changes.nextStepAt ?? undefined),
    updatedAt: now,
  };
}

/** Creates the user's application for a job, or applies `changes` to the existing one. */
async function upsertApplication(ctx: MutationCtx, userId: Id<"users">, jobId: Id<"jobs">, changes: Changes) {
  if (!(await ctx.db.get("jobs", jobId))) throw new ConvexError("Job not found.");
  const now = Date.now();
  const existing = await ctx.db
    .query("applications")
    .withIndex("by_userId_jobId", (q) => q.eq("userId", userId).eq("jobId", jobId))
    .first();
  const fields = nextFields(existing, changes, now);
  if (existing) {
    await ctx.db.patch("applications", existing._id, fields);
    return existing._id;
  }
  return await ctx.db.insert("applications", { userId, jobId, ...fields });
}

// ---------- Agent (internal) ----------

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
    status: v.optional(applicationStatus),
    notes: v.optional(v.string()),
    appliedAt: nullableDate,
    nextStep: v.optional(v.string()),
    nextStepAt: nullableDate,
  },
  returns: v.id("applications"),
  handler: async (ctx, { clerkUserId, jobId, ...changes }) => {
    const user = await requireUser(ctx, clerkUserId);
    return await upsertApplication(ctx, user._id, jobId, changes);
  },
});

// ---------- Signed-in user ----------

const applicationRow = v.object({
  _id: v.id("applications"),
  jobId: v.id("jobs"),
  jobTitle: v.union(v.null(), v.string()),
  company: v.union(v.null(), v.string()),
  status: applicationStatus,
  notes: v.optional(v.string()),
  appliedAt: v.optional(v.number()),
  nextStep: v.optional(v.string()),
  nextStepAt: v.optional(v.number()),
  followedUpAt: v.optional(v.number()),
  updatedAt: v.number(),
});

/** The /applications page: every tracked application, most recently updated first. */
export const mine = query({
  args: {},
  returns: v.object({ hasProfile: v.boolean(), applications: v.array(applicationRow) }),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    if (!user) return { hasProfile: false, applications: [] };

    const label = jobLabeler(ctx);
    const rows = await ctx.db
      .query("applications")
      .withIndex("by_userId_status", (q) => q.eq("userId", user._id))
      .take(MAX_APPLICATIONS);
    const applications = [];
    for (const a of rows) {
      applications.push({
        _id: a._id,
        jobId: a.jobId,
        ...(await label(a.jobId)),
        status: a.status,
        notes: a.notes,
        appliedAt: a.appliedAt,
        nextStep: a.nextStep,
        nextStepAt: a.nextStepAt,
        followedUpAt: a.followedUpAt,
        updatedAt: a.updatedAt,
      });
    }
    applications.sort((a, b) => b.updatedAt - a.updatedAt);
    return { hasProfile: true, applications };
  },
});

/** The user's application for a job, if they track it (for the job page). */
export const forJob = query({
  args: { jobId: v.id("jobs") },
  returns: v.union(v.null(), v.object({ _id: v.id("applications"), status: applicationStatus })),
  handler: async (ctx, { jobId }) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    if (!user) return null;
    const app = await ctx.db
      .query("applications")
      .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", jobId))
      .first();
    return app ? { _id: app._id, status: app.status } : null;
  },
});

async function signedInUser(ctx: MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Sign in first.");
  const user = await userByClerkId(ctx, identity.subject);
  if (!user) throw new ConvexError("Finish onboarding to create your profile first.");
  return user;
}

async function ownApplication(ctx: MutationCtx, applicationId: Id<"applications">) {
  const user = await signedInUser(ctx);
  const app = await ctx.db.get("applications", applicationId);
  if (!app || app.userId !== user._id) throw new ConvexError("Application not found.");
  return { user, app };
}

/** Starts tracking a job, or moves the existing application to `status`. */
export const trackMine = mutation({
  args: { jobId: v.id("jobs"), status: applicationStatus },
  returns: v.id("applications"),
  handler: async (ctx, { jobId, status }) => {
    const user = await signedInUser(ctx);
    return await upsertApplication(ctx, user._id, jobId, { status });
  },
});

/** Saves the status, dates and notes from an application card. */
export const updateMine = mutation({
  args: {
    applicationId: v.id("applications"),
    status: v.optional(applicationStatus),
    notes: v.optional(v.string()),
    appliedAt: nullableDate,
    nextStep: v.optional(v.string()),
    nextStepAt: nullableDate,
  },
  returns: v.null(),
  handler: async (ctx, { applicationId, ...changes }) => {
    const { app } = await ownApplication(ctx, applicationId);
    await ctx.db.patch("applications", applicationId, nextFields(app, changes, Date.now()));
    return null;
  },
});

/** Records a follow-up today, which rests the "follow up" reminder for another week. */
export const markFollowedUpMine = mutation({
  args: { applicationId: v.id("applications") },
  returns: v.null(),
  handler: async (ctx, { applicationId }) => {
    await ownApplication(ctx, applicationId);
    const now = Date.now();
    await ctx.db.patch("applications", applicationId, { followedUpAt: now, updatedAt: now });
    return null;
  },
});

export const removeMine = mutation({
  args: { applicationId: v.id("applications") },
  returns: v.null(),
  handler: async (ctx, { applicationId }) => {
    await ownApplication(ctx, applicationId);
    await ctx.db.delete("applications", applicationId);
    return null;
  },
});
