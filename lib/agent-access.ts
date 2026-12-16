import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { pricingUrl } from "@/lib/return-path";

/**
 * The Clerk Billing feature that unlocks the agent. It's attached to the
 * `pro` plan in Clerk, so gating on the feature keeps working if plans change.
 */
export const AGENT_FEATURE = "agent";

/**
 * Signed-in users on Pro pass; everyone else goes to pricing.
 *
 * Pro's other features (ranked_matches, skill_gaps, ...) are listed on the
 * pricing table but kept out of the session token, so `has()` can't see them.
 * `agent` is in the token and ships with every Pro plan, so it stands in for
 * Pro. `upgrade` names the feature the user was after, for the pricing page.
 *
 * `returnTo` is the path of the page being guarded (a Server Component can't
 * read its own URL, so each caller passes it). It rides along as
 * `/pricing?next=...` so the user lands back here once they have Pro, e.g.
 * after switching from a workspace to their personal account. Unsafe values
 * are dropped by `safeReturnPath`.
 */
export async function requirePro(upgrade: string = AGENT_FEATURE, returnTo?: string) {
  const auth_ = await auth.protect();
  if (!auth_.has({ feature: AGENT_FEATURE })) {
    redirect(pricingUrl(upgrade, returnTo));
  }
  return auth_;
}

/** Signed-in users with the agent feature pass; everyone else goes to pricing. */
export async function requireAgentAccess(returnTo?: string) {
  await requirePro(AGENT_FEATURE, returnTo);
}
