"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { candidateProfileForm as candidateProfile } from "@/lib/profile-schema";

export type OnboardingResult =
  | { ok: true; hasAgent: boolean }
  | { ok: false; error: string };

/** Job seekers: save the candidate profile, then mark onboarding complete. */
export async function completeCandidateOnboarding(form: FormData): Promise<OnboardingResult> {
  const { userId, has, getToken } = await auth();
  if (!userId) return { ok: false, error: "Your session ended. Sign in again." };

  const parsed = candidateProfile.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  const { skills, ...profile } = parsed.data;

  try {
    const token = (await getToken()) ?? undefined;
    await fetchMutation(
      api.users.completeOnboarding,
      { ...profile, skills: skills.map((name) => ({ name, level: "intermediate" as const })) },
      { token },
    );
  } catch {
    return { ok: false, error: "We couldn't save your profile. Try again in a moment." };
  }

  await markOnboarded(userId, "candidate");
  return { ok: true, hasAgent: has({ feature: AGENT_FEATURE }) };
}

/**
 * People hiring: no candidate profile needed. An organization is optional and
 * offered on the next step; finishing here never depends on creating one.
 */
export async function completeEmployerOnboarding(): Promise<OnboardingResult> {
  const { userId, has } = await auth();
  if (!userId) return { ok: false, error: "Your session ended. Sign in again." };
  await markOnboarded(userId, "employer");
  return { ok: true, hasAgent: has({ feature: AGENT_FEATURE }) };
}

async function markOnboarded(userId: string, role: "candidate" | "employer") {
  const clerk = await clerkClient();
  await clerk.users.updateUserMetadata(userId, {
    publicMetadata: { onboardingComplete: true, role },
  });
}
