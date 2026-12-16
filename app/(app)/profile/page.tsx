import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { api } from "@/convex/_generated/api";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { profileCompleteness } from "@/lib/profile-completeness";
import { ProfileCompleteness } from "./_components/ProfileCompleteness";
import { ProfileForm } from "./_components/ProfileForm";

export const metadata = { title: "Your profile — Pathwise" };

/** View and edit the career profile the agent works from. Free for everyone. */
export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const { has } = await auth.protect();
  const [data, params] = await Promise.all([
    fetchQuery(api.users.mine, {}, await convexAuth()),
    searchParams,
  ]);
  // Completeness prompts link here with ?edit=1 to open the editor.
  const startEditing = params.edit === "1";

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <PageHeader
        eyebrow="Profile"
        title="Your career profile"
        description={
          <>
            The agent ranks roles and tailors applications from this. Name, email, password and
            billing live in{" "}
            <Link href="/account" className="font-medium text-primary underline-offset-4 hover:underline">
              Account
            </Link>
            .
          </>
        }
      />

      {data ? (
        <>
          <ProfileCompleteness
            completeness={profileCompleteness(
              { ...data.user, hasResume: data.hasResume },
              { pro: has({ feature: AGENT_FEATURE }) },
            )}
          />
          <ProfileForm
            // Remount when a prompt opens the editor from the read view.
            key={startEditing ? "edit" : "view"}
            startEditing={startEditing}
            profile={{
              name: data.user.name,
              email: data.user.email ?? null,
              headline: data.user.headline,
              location: data.user.location,
              yearsExperience: data.user.yearsExperience,
              summary: data.user.summary,
              skills: data.user.skills,
              targetRoles: data.user.targetRoles,
              preferredLocations: data.user.preferredLocations,
              remotePreference: data.user.remotePreference,
              salaryExpectation: data.user.salaryExpectation ?? null,
              openToWork: data.user.openToWork,
            }}
          />
        </>
      ) : (
        // Employers skip the candidate profile during onboarding.
        <EmptyState
          title="You don't have a career profile yet."
          body="Career profiles are for people looking for work. If you signed up to hire, there's nothing to fill in here."
        />
      )}
    </main>
  );
}
