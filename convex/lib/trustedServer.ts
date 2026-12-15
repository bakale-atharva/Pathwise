import { ConvexError } from "convex/values";
import { env } from "../_generated/server";

/**
 * Proof that a call comes from Pathwise's own server (the Next.js app, where
 * the eve agent also runs), not from a browser: the shared AGENT_API_SECRET,
 * which only the server holds. Functions that take facts the Convex token
 * can't vouch for (such as the caller's active Clerk organization, verified by
 * the server with Clerk's `auth()`) check this first.
 */
export function assertTrustedServer(secret: string) {
  const expected = env.AGENT_API_SECRET.trim();
  if (!expected || !safeEqual(secret, expected)) {
    throw new ConvexError("Unauthorized");
  }
}

/** Constant-time string comparison, so the check doesn't leak timing. */
function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}
