import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

/**
 * The Clerk Billing feature that unlocks the agent. It's attached to the
 * `pro` plan in Clerk, so gating on the feature keeps working if plans change.
 */
export const AGENT_FEATURE = "agent";

/** Signed-in users with the agent feature pass; everyone else goes to pricing. */
export async function requireAgentAccess() {
  const { has } = await auth.protect();
  if (!has({ feature: AGENT_FEATURE })) {
    redirect("/pricing?upgrade=agent");
  }
}
