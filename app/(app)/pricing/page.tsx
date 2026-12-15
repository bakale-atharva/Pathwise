import { PricingTable } from "@clerk/nextjs";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/PageHeader";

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
        {/* User plans only: Pathwise bills individuals, never organizations. */}
        <PricingTable newSubscriptionRedirectUrl="/chat" />
      </Suspense>
    </main>
  );
}
