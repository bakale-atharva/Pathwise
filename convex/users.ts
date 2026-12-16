import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { cleanSalary, cleanSkills, requireUser, userByClerkId } from "./lib/users";
import { userDoc } from "./lib/docs";
import { baseResume } from "./lib/resumes";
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

/**
 * The /profile page: the signed-in candidate's profile and whether they have
 * a base resume (for the completeness meter), or null with no profile.
 */
export const mine = query({
  args: {},
  returns: v.union(v.null(), v.object({ user: userDoc, hasResume: v.boolean() })),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    const user = identity ? await userByClerkId(ctx, identity.subject) : null;
    if (!user) return null;
    return { user, hasResume: (await baseResume(ctx, user._id)) !== null };
  },
});

/**
 * Creates (or refreshes) the signed-in candidate's profile from onboarding.
 * The Clerk user comes from the verified token, never from arguments, and the
 * row is upserted so finishing onboarding twice is harmless.
 */
export const completeOnboarding = mutation({
  args: {
    headline: v.string(),
    location: v.string(),
    yearsExperience: v.number(),
    summary: v.string(),
    skills: v.array(userSkill),
    targetRoles: v.array(v.string()),
    preferredLocations: v.array(v.string()),
    remotePreference,
  },
  returns: v.id("users"),
  handler: async (ctx, profile) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in to finish onboarding.");
    if (profile.yearsExperience < 0 || profile.yearsExperience > 60) {
      throw new ConvexError("Years of experience must be between 0 and 60.");
    }

    const fields = {
      ...profile,
      skills: cleanSkills(profile.skills),
      headline: profile.headline.trim(),
      location: profile.location.trim(),
      summary: profile.summary.trim(),
      name: identity.name ?? identity.givenName ?? "Pathwise user",
      email: identity.email,
      openToWork: true,
    };

    const existing = await userByClerkId(ctx, identity.subject);
    let userId;
    if (existing) {
      await ctx.db.patch("users", existing._id, fields);
      userId = existing._id;
    } else {
      userId = await ctx.db.insert("users", { clerkUserId: identity.subject, ...fields });
    }

    // Embed the new profile and score it against every open job, so matches
    // are ready without waiting for the agent to ask for a refresh.
    await ctx.scheduler.runAfter(0, internal.matches.recompute, { clerkUserId: identity.subject });
    return userId;
  },
});

/**
 * Saves edits from the /profile page to the signed-in user's own profile. The
 * form sends the whole profile, so a missing salary expectation clears it.
 */
export const updateMyProfile = mutation({
  args: {
    headline: v.string(),
    location: v.string(),
    yearsExperience: v.number(),
    summary: v.string(),
    skills: v.array(userSkill),
    targetRoles: v.array(v.string()),
    preferredLocations: v.array(v.string()),
    remotePreference,
    salaryExpectation: v.optional(salaryRange),
    openToWork: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, { skills, salaryExpectation, ...profile }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in to edit your profile.");
    const user = await userByClerkId(ctx, identity.subject);
    if (!user) throw new ConvexError("Finish onboarding to create your profile first.");
    if (profile.yearsExperience < 0 || profile.yearsExperience > 60) {
      throw new ConvexError("Years of experience must be between 0 and 60.");
    }

    const cleaned = cleanSkills(skills);
    if (cleaned.length === 0) throw new ConvexError("List at least one skill.");
    await ctx.db.patch("users", user._id, {
      ...profile,
      headline: profile.headline.trim(),
      location: profile.location.trim(),
      summary: profile.summary.trim(),
      skills: cleaned,
      // undefined removes the field: the user cleared their expectation.
      salaryExpectation: salaryExpectation ? cleanSalary(salaryExpectation) : undefined,
    });
    // Skills, roles and work style all feed the fit score: rescore.
    await ctx.scheduler.runAfter(0, internal.matches.recompute, { clerkUserId: identity.subject });
    return null;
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
    if (changes.skills) changes.skills = cleanSkills(changes.skills);
    if (changes.salaryExpectation) changes.salaryExpectation = cleanSalary(changes.salaryExpectation);
    const patch = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch("users", user._id, patch);
    return null;
  },
});
