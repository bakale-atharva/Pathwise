import { v } from "convex/values";
import { internalQuery } from "./_generated/server";
import { resumeDoc } from "./lib/docs";
import { requireUser } from "./lib/users";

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

export const getPrimary = internalQuery({
  args: { clerkUserId: v.string() },
  returns: v.union(v.null(), resumeDoc),
  handler: async (ctx, { clerkUserId }) => {
    const user = await requireUser(ctx, clerkUserId);
    const resumes = await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .take(20);
    return resumes.find((r) => r.isPrimary) ?? resumes[0] ?? null;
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
