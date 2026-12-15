import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalQuery, mutation, query } from "./_generated/server";
import { resumeDoc, resumeSuggestionDoc } from "./lib/docs";
import { baseResume, jobLabeler } from "./lib/resumes";
import { requireUser, userByClerkId } from "./lib/users";
import { educationEntry, experienceEntry, projectEntry } from "./validators";

// ---------- Agent (internal) ----------

export const listForUser = internalQuery({
  args: { clerkUserId: v.string() },
  returns: v.array(resumeDoc),
  handler: async (ctx, { clerkUserId }) => {
    const user = await requireUser(ctx, clerkUserId);
    return await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .take(20);
  },
});

/** The base resume (never a copy tailored to one job). */
export const getPrimary = internalQuery({
  args: { clerkUserId: v.string() },
  returns: v.union(v.null(), resumeDoc),
  handler: async (ctx, { clerkUserId }) => {
    const user = await requireUser(ctx, clerkUserId);
    return await baseResume(ctx, user._id);
  },
});

export const get = internalQuery({
  args: { clerkUserId: v.string(), resumeId: v.id("resumes") },
  returns: v.union(v.null(), resumeDoc),
  handler: async (ctx, { clerkUserId, resumeId }) => {
    const user = await requireUser(ctx, clerkUserId);
    const resume = await ctx.db.get("resumes", resumeId);
    return resume && resume.userId === user._id ? resume : null;
  },
});

// ---------- Signed-in user ----------

const jobLabel = { jobTitle: v.union(v.null(), v.string()), company: v.union(v.null(), v.string()) };

const resumeOverview = v.object({
  hasProfile: v.boolean(),
  base: v.union(v.null(), resumeDoc),
  versions: v.array(
    v.object({
      resumeId: v.id("resumes"),
      jobId: v.id("jobs"),
      ...jobLabel,
      acceptedCount: v.number(),
      updatedAt: v.number(),
    }),
  ),
  pending: v.array(v.object({ ...resumeSuggestionDoc.fields, ...jobLabel })),
});

/** The /resume page: base resume, tailored versions, pending suggestions. */
export const mine = query({
  args: {},
  returns: resumeOverview,
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    if (!user) return { hasProfile: false, base: null, versions: [], pending: [] };

    const label = jobLabeler(ctx);
    const resumes = await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .take(50);
    const suggestions = await ctx.db
      .query("resumeSuggestions")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(300);

    const versions = [];
    for (const r of resumes) {
      if (!r.jobId) continue;
      const accepted = suggestions.filter(
        (s) => s.status === "accepted" && s.jobId === r.jobId,
      ).length;
      versions.push({ resumeId: r._id, jobId: r.jobId, ...(await label(r.jobId)), acceptedCount: accepted, updatedAt: r.updatedAt });
    }
    versions.sort((a, b) => b.updatedAt - a.updatedAt);

    const pending = [];
    for (const s of suggestions) {
      if (s.status === "pending") pending.push({ ...s, ...(await label(s.jobId)) });
    }

    return { hasProfile: true, base: await baseResume(ctx, user._id), versions, pending };
  },
});

/** One of the user's resumes, with the job it's tailored to. */
export const one = query({
  args: { resumeId: v.id("resumes") },
  returns: v.union(v.null(), v.object({ resume: resumeDoc, ...jobLabel })),
  handler: async (ctx, { resumeId }) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    const resume = await ctx.db.get("resumes", resumeId);
    if (!user || !resume || resume.userId !== user._id) return null;
    return { resume, ...(await jobLabeler(ctx)(resume.jobId)) };
  },
});

const LIMITS = { entries: 30, bullets: 20, text: 2_000, skills: 80 };

/** Creates or updates the user's base resume from the /resume/edit form. */
export const saveMine = mutation({
  args: {
    title: v.string(),
    summary: v.string(),
    experience: v.array(experienceEntry),
    education: v.array(educationEntry),
    projects: v.array(projectEntry),
    skills: v.array(v.string()),
    certifications: v.array(v.string()),
  },
  returns: v.id("resumes"),
  handler: async (ctx, form) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in to save your resume.");
    const user = await userByClerkId(ctx, identity.subject);
    if (!user) throw new ConvexError("Finish onboarding to create your profile first.");

    const tooLong = [form.summary, ...form.experience.flatMap((e) => e.bullets), ...form.projects.map((p) => p.description)]
      .some((t) => t.length > LIMITS.text);
    if (
      tooLong ||
      [form.experience, form.education, form.projects].some((a) => a.length > LIMITS.entries) ||
      form.experience.some((e) => e.bullets.length > LIMITS.bullets) ||
      form.skills.length > LIMITS.skills
    ) {
      throw new ConvexError("Your resume is longer than we can store. Shorten it and try again.");
    }

    const fields = {
      title: form.title.trim() || "My resume",
      summary: form.summary.trim(),
      experience: form.experience,
      education: form.education,
      projects: form.projects,
      skills: [...new Map(form.skills.map((s) => [s.trim().toLowerCase(), s.trim()])).values()].filter(Boolean),
      certifications: form.certifications.map((c) => c.trim()).filter(Boolean),
      updatedAt: Date.now(),
    };

    const existing = await baseResume(ctx, user._id);
    const id = existing
      ? (await ctx.db.patch("resumes", existing._id, fields), existing._id)
      : await ctx.db.insert("resumes", { ...fields, userId: user._id, isPrimary: true });
    // The base resume feeds the profile embedding: rescore matches.
    await ctx.scheduler.runAfter(0, internal.matches.recompute, { clerkUserId: identity.subject });
    return id;
  },
});

/** Deletes a copy tailored to a job. The base resume can't be deleted here. */
export const removeVersion = mutation({
  args: { resumeId: v.id("resumes") },
  returns: v.null(),
  handler: async (ctx, { resumeId }) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    const resume = await ctx.db.get("resumes", resumeId);
    if (!user || !resume || resume.userId !== user._id) throw new ConvexError("Resume not found.");
    if (!resume.jobId) throw new ConvexError("Only a tailored version can be deleted.");
    await ctx.db.delete("resumes", resumeId);
    return null;
  },
});
