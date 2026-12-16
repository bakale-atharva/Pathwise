import { CreateOrganization, OrganizationProfile, OrganizationSwitcher } from "@clerk/nextjs";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { ArrowRight, Briefcase } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Team — Pathwise" };

/** The hiring workspace: the active organization, its members, roles and invitations. */
export default async function TeamPage() {
  const { orgId, sessionClaims } = await auth.protect();

  // The token's role can lag right after onboarding, so check the user record too.
  const role = sessionClaims?.metadata?.role ?? (await currentUser())?.publicMetadata.role;
  if (role !== "employer") return <NotForCandidates />;

  if (!orgId) return <NoWorkspace />;

  const clerk = await clerkClient();
  const organization = await clerk.organizations.getOrganization({ organizationId: orgId });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col px-6 py-12">
      <PageHeader
        eyebrow="Team"
        title={organization.name}
        description="Invite teammates, manage their roles and keep your openings in one place."
      />

      <Link href="/team/jobs" className="group mt-8 block">
        <Card size="compact" className="flex items-center gap-4 transition-colors group-hover:border-border-strong">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent">
            <Briefcase className="size-5 text-accent-foreground" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <CardTitle>Job listings</CardTitle>
            <CardDescription className="mt-0">Post and manage your openings</CardDescription>
          </div>
          <ArrowRight
            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </Card>
      </Link>

      <div className="mt-10 flex justify-center">
        <Suspense>
          <OrganizationProfile routing="hash" />
        </Suspense>
      </div>
    </main>
  );
}

/** Employer with no active organization: create one, or pick one they already belong to. */
function NoWorkspace() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col items-center px-6 py-12">
      <PageHeader
        centered
        eyebrow="Team"
        title="Set up your hiring workspace"
        description="A workspace lets you invite teammates and post openings together. Create one, or switch to a workspace you already belong to."
      />

      <div className="mt-10 grid w-full items-start gap-8 lg:grid-cols-[1fr_auto]">
        <div className="flex justify-center">
          <Suspense>
            <CreateOrganization routing="hash" skipInvitationScreen afterCreateOrganizationUrl="/team" />
          </Suspense>
        </div>
        <Card className="lg:w-72">
          <CardTitle>Already on a team?</CardTitle>
          <CardDescription>Switch to the workspace you were invited to.</CardDescription>
          <div className="mt-4">
            <Suspense>
              <OrganizationSwitcher hidePersonal afterSelectOrganizationUrl="/team" />
            </Suspense>
          </div>
        </Card>
      </div>
    </main>
  );
}

/** Candidates don't need a workspace; point them back to their search. */
function NotForCandidates() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <PageHeader eyebrow="Team" title="Workspaces are for people hiring" />
      <EmptyState
        title="Nothing to set up here"
        body="Team workspaces let employers invite colleagues and post openings. Your job search stays on your personal account."
        action={
          <Button asChild>
            <Link href="/jobs">
              Browse jobs <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />
    </main>
  );
}
