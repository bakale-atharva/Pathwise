import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { api } from "@/convex/_generated/api";
import { convexAuth } from "@/lib/convex-server";
import { ProfileForm } from "./_components/ProfileForm";

export const metadata = { title: "Your profile — Pathwise" };

/** View and edit the career profile the agent works from. */
export default async function ProfilePage() {
  await auth.protect();
  const user = await fetchQuery(api.users.current, {}, await convexAuth());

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

      {user ? (
        <ProfileForm
          profile={{
            name: user.name,
            email: user.email ?? null,
            headline: user.headline,
            location: user.location,
            yearsExperience: user.yearsExperience,
            summary: user.summary,
            skills: user.skills.map((s) => s.name),
            targetRoles: user.targetRoles,
            preferredLocations: user.preferredLocations,
            remotePreference: user.remotePreference,
            openToWork: user.openToWork,
          }}
        />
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
