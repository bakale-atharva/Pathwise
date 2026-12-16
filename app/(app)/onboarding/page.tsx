import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Onboarding } from "./_components/Onboarding";

export const metadata = { title: "Welcome — Pathwise" };

export default async function OnboardingPage() {
  const { sessionClaims } = await auth.protect();
  // Already onboarded: go to the jobs home (it works on every plan).
  if (sessionClaims?.metadata?.onboardingComplete) {
    redirect("/jobs");
  }

  const user = await currentUser();
  return <Onboarding firstName={user?.firstName ?? null} />;
}
