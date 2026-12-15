import { ConvexError, v } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, internalQuery, mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { resumeSuggestionDoc } from "./lib/docs";
import { applySuggestion } from "./lib/resumeEdits";
import { getOrCreateVersion } from "./lib/resumes";
import { requireUser, userByClerkId } from "./lib/users";
import { resumeSection, suggestionStatus } from "./validators";

/** The signed-in user's pending suggestion, or a ConvexError. */
async function ownPending(ctx: MutationCtx, suggestionId: Id<"resumeSuggestions">) {
  const identity = await ctx.auth.getUserIdentity();
  const user = identity ? await userByClerkId(ctx, identity.subject) : null;
  const suggestion = await ctx.db.get("resumeSuggestions", suggestionId);
  if (!user || !suggestion || suggestion.userId !== user._id) {
    throw new ConvexError("Suggestion not found.");
  }
  if (suggestion.status !== "pending") throw new ConvexError("This suggestion was already handled.");
  return suggestion;
}

/**
 * Applies a suggestion and marks it accepted. A suggestion tied to a job
 * changes only the copy of the resume tailored to that job (created from the
 * base resume the first time), so the base resume stays general.
 */
export const accept = mutation({
  args: { suggestionId: v.id("resumeSuggestions") },
  returns: v.object({ resumeId: v.id("resumes") }),
  handler: async (ctx, { suggestionId }) => {
    const suggestion = await ownPending(ctx, suggestionId);
    const resume = await ctx.db.get("resumes", suggestion.resumeId);
    if (!resume) throw new ConvexError("The resume for this suggestion was deleted.");

    const target =
      suggestion.jobId && !resume.jobId ? await getOrCreateVersion(ctx, resume, suggestion.jobId) : resume;
    const patch = applySuggestion(target, suggestion);
    await ctx.db.patch("resumes", target._id, { ...patch, updatedAt: Date.now() });
    await ctx.db.patch("resumeSuggestions", suggestionId, { status: "accepted" });
    return { resumeId: target._id };
  },
});

export const reject = mutation({
  args: { suggestionId: v.id("resumeSuggestions") },
  returns: v.null(),
  handler: async (ctx, { suggestionId }) => {
    await ownPending(ctx, suggestionId);
    await ctx.db.patch("resumeSuggestions", suggestionId, { status: "rejected" });
    return null;
  },
});

export const listPending = internalQuery({
  args: { clerkUserId: v.string(), resumeId: v.id("resumes") },
  returns: v.array(resumeSuggestionDoc),
  handler: async (ctx, { clerkUserId, resumeId }) => {
    const user = await requireUser(ctx, clerkUserId);
    const resume = await ctx.db.get("resumes", resumeId);
    if (!resume || resume.userId !== user._id) return [];
    return await ctx.db
      .query("resumeSuggestions")
      .withIndex("by_resumeId_status", (q) => q.eq("resumeId", resumeId).eq("status", "pending"))
      .take(100);
  },
});

export const create = internalMutation({
  args: {
    clerkUserId: v.string(),
    resumeId: v.id("resumes"),
    jobId: v.optional(v.id("jobs")),
    section: resumeSection,
    original: v.optional(v.string()),
    suggested: v.string(),
    reason: v.string(),
  },
  returns: v.id("resumeSuggestions"),
  handler: async (ctx, { clerkUserId, ...s }) => {
    const user = await requireUser(ctx, clerkUserId);
    const resume = await ctx.db.get("resumes", s.resumeId);
    if (!resume || resume.userId !== user._id) throw new Error("Resume not found.");
    return await ctx.db.insert("resumeSuggestions", {
      ...s,
      userId: user._id,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

export const setStatus = internalMutation({
  args: {
    clerkUserId: v.string(),
    suggestionId: v.id("resumeSuggestions"),
    status: suggestionStatus,
  },
  returns: v.null(),
  handler: async (ctx, { clerkUserId, suggestionId, status }) => {
    const user = await requireUser(ctx, clerkUserId);
    const suggestion = await ctx.db.get("resumeSuggestions", suggestionId);
    if (!suggestion || suggestion.userId !== user._id) throw new Error("Suggestion not found.");
    await ctx.db.patch("resumeSuggestions", suggestionId, { status });
    return null;
  },
});
