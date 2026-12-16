import { PricingTable } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/PageHeader";
import { SwitchToPersonalButton } from "@/components/app/SwitchToPersonalButton";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { AGENT_FEATURE } from "@/lib/agent-access";

export const metadata = { title: "Pricing — Pathwise" };

export default function PricingPage() {
  return (
    <main className="relative mx-auto w-full max-w-4xl px-6 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-80 w-[48rem] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <PageHeader
        centered
        className="mb-10"
        eyebrow="Pricing"
        title="Bring in the agent."
        description="Pathwise is free to start. Pro unlocks the AI career agent: ranked matches with reasons, resume rewrites per role and cover letters in your voice."
      />
      <Suspense>
        <PlansOrWorkspaceNotice />
      </Suspense>
    </main>
  );
}

/**
 * Pro is billed to the person, never to an organization (org billing is off).
 * While a workspace is active, Clerk reads plans from the organization, so a
 * Pro user looks like a free one. Tell them to switch back instead of selling
 * them a plan they may already have.
 */
async function PlansOrWorkspaceNotice() {
  const { orgId, has } = await auth();
  if (orgId && !has({ feature: AGENT_FEATURE })) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <CardTitle className="text-base">Pro lives on your personal account</CardTitle>
        <CardDescription className="mt-2">
          You&apos;re working in a team workspace right now. Pro and its features belong to your
          personal account, not the workspace, so they&apos;re hidden while the workspace is active.
          Switch to your personal account to use Pro, or to upgrade it. You can come back to the
          workspace any time from the switcher in the header.
        </CardDescription>
        <div className="mt-5 flex justify-center">
          <SwitchToPersonalButton />
        </div>
      </Card>
    );
  }
  // User plans only: Pathwise bills individuals, never organizations.
  return <PricingTable newSubscriptionRedirectUrl="/chat" />;
}
