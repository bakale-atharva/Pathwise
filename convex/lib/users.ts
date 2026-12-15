import type { QueryCtx } from "../_generated/server";

/**
 * Agent-facing functions take the Clerk user id (the eve agent's principalId)
 * and resolve the candidate here, so every read and write is scoped to them.
 */
export async function userByClerkId(ctx: QueryCtx, clerkUserId: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
    .unique();
}

export async function requireUser(ctx: QueryCtx, clerkUserId: string) {
  const user = await userByClerkId(ctx, clerkUserId);
  if (!user) throw new Error("No candidate profile for this user yet.");
  return user;
}
