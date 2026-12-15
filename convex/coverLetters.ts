import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, mutation, type MutationCtx, query } from "./_generated/server";
import { companyDoc, coverLetterDoc, coverLetterWithJob, jobDoc, resumeDoc } from "./lib/docs";
import { baseResume, jobLabeler, versionForJob } from "./lib/resumes";
import { requireUser, userByClerkId } from "./lib/users";
import { coverLetterStatus, letterTone, letterVoice } from "./validators";

const MAX_LETTER = 10_000;
const MAX_SAMPLE = 4_000;

/** Creates the user's letter for a job, or replaces the text of the existing one. */
async function upsertLetter(
  ctx: MutationCtx,
  userId: Id<"users">,
  args: {
    jobId: Id<"jobs">;
    content: string;
    resumeId?: Id<"resumes">;
    tone?: string;
    status?: "draft" | "final";
  },
) {
  if (!(await ctx.db.get("jobs", args.jobId))) throw new ConvexError("Job not found.");
  if (args.content.length > MAX_LETTER) throw new ConvexError("That letter is too long to save.");
  if (args.resumeId) {
    const resume = await ctx.db.get("resumes", args.resumeId);
    if (!resume || resume.userId !== userId) throw new ConvexError("Resume not found.");
  }
  const now = Date.now();
  const existing = await ctx.db
    .query("coverLetters")
    .withIndex("by_userId_jobId", (q) => q.eq("userId", userId).eq("jobId", args.jobId))
    .first();
  if (existing) {
    await ctx.db.patch("coverLetters", existing._id, {
      content: args.content,
      resumeId: args.resumeId ?? existing.resumeId,
      tone: args.tone ?? existing.tone,
      status: args.status ?? existing.status,
      updatedAt: now,
    });
    return existing._id;
  }
  return await ctx.db.insert("coverLetters", {
    userId,
    jobId: args.jobId,
    content: args.content,
    resumeId: args.resumeId,
    tone: args.tone,
    status: args.status ?? "draft",
    updatedAt: now,
  });
}

// ---------- Agent (internal) ----------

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
  handler: async (ctx, { clerkUserId, ...args }) => {
    const user = await requireUser(ctx, clerkUserId);
    return await upsertLetter(ctx, user._id, args);
  },
});

// ---------- Signed-in user ----------

const labels = { jobTitle: v.union(v.null(), v.string()), company: v.union(v.null(), v.string()) };

/** The /letters page: the user's voice settings and their letters, newest first. */
export const mine = query({
  args: {},
  returns: v.object({
    hasProfile: v.boolean(),
    voice: v.union(v.null(), letterVoice),
    letters: v.array(
      v.object({
        _id: v.id("coverLetters"),
        jobId: v.id("jobs"),
        ...labels,
        status: coverLetterStatus,
        preview: v.string(),
        updatedAt: v.number(),
      }),
    ),
  }),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    if (!user) return { hasProfile: false, voice: null, letters: [] };

    const label = jobLabeler(ctx);
    const rows = await ctx.db
      .query("coverLetters")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .take(100);
    const letters = [];
    for (const l of rows) {
      letters.push({
        _id: l._id,
        jobId: l.jobId,
        ...(await label(l.jobId)),
        status: l.status,
        preview: l.content.replace(/\s+/g, " ").trim().slice(0, 180),
        updatedAt: l.updatedAt,
      });
    }
    letters.sort((a, b) => b.updatedAt - a.updatedAt);
    return { hasProfile: true, voice: user.letterVoice ?? null, letters };
  },
});

/** One of the user's letters, with the job it's for. */
export const one = query({
  args: { coverLetterId: v.id("coverLetters") },
  returns: v.union(v.null(), v.object({ letter: coverLetterDoc, ...labels })),
  handler: async (ctx, { coverLetterId }) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    const letter = await ctx.db.get("coverLetters", coverLetterId);
    if (!user || !letter || letter.userId !== user._id) return null;
    return { letter, ...(await jobLabeler(ctx)(letter.jobId)) };
  },
});

/** The id of the user's letter for a job, if they have one (for the job page). */
export const idForJob = query({
  args: { jobId: v.id("jobs") },
  returns: v.union(v.null(), v.id("coverLetters")),
  handler: async (ctx, { jobId }) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    if (!user) return null;
    const letter = await ctx.db
      .query("coverLetters")
      .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", jobId))
      .first();
    return letter?._id ?? null;
  },
});

/**
 * Everything needed to draft a letter for a job: the job and company, the
 * resume to draw on (the copy tailored to this job if there is one), the
 * candidate and their voice.
 */
export const draftContext = query({
  args: { jobId: v.id("jobs") },
  returns: v.union(
    v.null(),
    v.object({
      job: jobDoc,
      company: v.union(v.null(), companyDoc),
      resume: v.union(v.null(), resumeDoc),
      candidate: v.object({
        name: v.string(),
        headline: v.string(),
        location: v.string(),
        summary: v.string(),
        skills: v.array(v.string()),
      }),
      voice: v.union(v.null(), letterVoice),
    }),
  ),
  handler: async (ctx, { jobId }) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    const job = await ctx.db.get("jobs", jobId);
    if (!user || !job) return null;
    return {
      job,
      company: await ctx.db.get("companies", job.companyId),
      resume: (await versionForJob(ctx, user._id, jobId)) ?? (await baseResume(ctx, user._id)),
      candidate: {
        name: user.name,
        headline: user.headline,
        location: user.location,
        summary: user.summary,
        skills: user.skills.map((s) => s.name),
      },
      voice: user.letterVoice ?? null,
    };
  },
});

async function signedInUser(ctx: MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Sign in first.");
  const user = await userByClerkId(ctx, identity.subject);
  if (!user) throw new ConvexError("Finish onboarding to create your profile first.");
  return user;
}

/** Saves a freshly drafted letter for a job (replacing the old text, if any). */
export const saveDraftMine = mutation({
  args: {
    jobId: v.id("jobs"),
    content: v.string(),
    resumeId: v.optional(v.id("resumes")),
    tone: v.optional(v.string()),
  },
  returns: v.id("coverLetters"),
  handler: async (ctx, args) => {
    const user = await signedInUser(ctx);
    return await upsertLetter(ctx, user._id, { ...args, status: "draft" });
  },
});

/** Saves the user's edits to a letter. */
export const updateMine = mutation({
  args: { coverLetterId: v.id("coverLetters"), content: v.string(), status: coverLetterStatus },
  returns: v.null(),
  handler: async (ctx, { coverLetterId, content, status }) => {
    const user = await signedInUser(ctx);
    const letter = await ctx.db.get("coverLetters", coverLetterId);
    if (!letter || letter.userId !== user._id) throw new ConvexError("Cover letter not found.");
    const text = content.trim();
    if (!text) throw new ConvexError("The letter is empty.");
    if (text.length > MAX_LETTER) throw new ConvexError("That letter is too long to save.");
    await ctx.db.patch("coverLetters", coverLetterId, { content: text, status, updatedAt: Date.now() });
    return null;
  },
});

export const removeMine = mutation({
  args: { coverLetterId: v.id("coverLetters") },
  returns: v.null(),
  handler: async (ctx, { coverLetterId }) => {
    const user = await signedInUser(ctx);
    const letter = await ctx.db.get("coverLetters", coverLetterId);
    if (!letter || letter.userId !== user._id) throw new ConvexError("Cover letter not found.");
    await ctx.db.delete("coverLetters", coverLetterId);
    return null;
  },
});

/** Saves the tone and writing sample every new letter is written in. */
export const setMyVoice = mutation({
  args: { tone: letterTone, sample: v.string() },
  returns: v.null(),
  handler: async (ctx, { tone, sample }) => {
    const user = await signedInUser(ctx);
    const text = sample.trim();
    if (text.length > MAX_SAMPLE) {
      throw new ConvexError(`Keep the writing sample under ${MAX_SAMPLE.toLocaleString("en")} characters.`);
    }
    await ctx.db.patch("users", user._id, { letterVoice: { tone, sample: text || undefined } });
    return null;
  },
});
