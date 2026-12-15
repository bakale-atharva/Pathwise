import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { requireUser, userByClerkId } from "./lib/users";
import { userDoc } from "./lib/docs";
import { remotePreference, salaryRange, userSkill } from "./validators";

/** The signed-in candidate's profile, or null (public, for the app UI). */
export const current = query({
  args: {},
  returns: v.union(v.null(), userDoc),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await userByClerkId(ctx, identity.subject);
  },
});

export const getByClerkId = internalQuery({
  args: { clerkUserId: v.string() },
  returns: v.union(v.null(), userDoc),
  handler: async (ctx, { clerkUserId }) => await userByClerkId(ctx, clerkUserId),
});

/** Partial profile update. Only fields passed are changed. */
export const updateProfile = internalMutation({
  args: {
    clerkUserId: v.string(),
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
  handler: async (ctx, { clerkUserId, ...changes }) => {
    const user = await requireUser(ctx, clerkUserId);
    const patch = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch("users", user._id, patch);
    return null;
  },
});
