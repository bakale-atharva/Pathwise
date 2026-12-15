import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { Onboarding } from "./_components/Onboarding";

export const metadata = { title: "Welcome — Pathwise" };

export default async function OnboardingPage() {
  const { sessionClaims, has } = await auth.protect();
  // Already onboarded: Pro users go to the agent, everyone else to pricing
  // (sending a free user to /chat would only bounce them to /pricing).
  if (sessionClaims?.metadata?.onboardingComplete) {
    redirect(has({ feature: AGENT_FEATURE }) ? "/chat" : "/pricing");
  }

  const user = await currentUser();
  return <Onboarding firstName={user?.firstName ?? null} />;
}
