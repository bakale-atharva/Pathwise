import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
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
      <p className="text-sm font-medium text-trail">Profile</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight">Your career profile</h1>
      <p className="mt-3 text-muted">
        The agent ranks roles and tailors applications from this. Name, email, password and billing
        live in{" "}
        <Link href="/account" className="font-medium text-foreground underline underline-offset-4">
          Account
        </Link>
        .
      </p>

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
        <div className="mt-10 rounded-2xl border border-line bg-surface p-6">
          <p className="font-medium">You don&apos;t have a career profile yet.</p>
          <p className="mt-1 text-sm text-muted">
            Career profiles are for people looking for work. If you signed up to hire, there&apos;s
            nothing to fill in here.
          </p>
        </div>
      )}
    </main>
  );
}
