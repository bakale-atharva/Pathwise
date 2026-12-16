import { ConvexError } from "convex/values";
import { env } from "../_generated/server";

/** The shared secrets a trusted caller can prove it holds, each named after its env var. */
export type TrustedSecret = "AGENT_API_SECRET" | "EMPLOYER_API_SECRET";

/**
 * Proof that a call comes from Pathwise's own server (the Next.js app), not
 * from a browser: a shared secret only the server holds. Functions that take
 * facts the Convex token can't vouch for (such as the caller's active Clerk
 * organization, verified by the server with Clerk's `auth()`) check this
 * first.
 *
 * Each caller has its own secret, so leaking one doesn't open the other's
 * functions: the employer pages send EMPLOYER_API_SECRET, the eve agent
 * AGENT_API_SECRET.
 */
export function assertTrustedServer(secret: string, which: TrustedSecret) {
  const expected = (env[which] ?? "").trim();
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
