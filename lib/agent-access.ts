import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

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
 */
export async function requirePro(upgrade: string = AGENT_FEATURE) {
  const auth_ = await auth.protect();
  if (!auth_.has({ feature: AGENT_FEATURE })) {
    redirect(`/pricing?upgrade=${encodeURIComponent(upgrade)}`);
  }
  return auth_;
}

/** Signed-in users with the agent feature pass; everyone else goes to pricing. */
export async function requireAgentAccess() {
  await requirePro(AGENT_FEATURE);
}
