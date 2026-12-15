import { PricingTable } from "@clerk/nextjs";
import { Suspense } from "react";

export const metadata = { title: "Pricing — Pathwise" };

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16">
      <div className="mb-10 text-center">
        <p className="text-sm font-medium text-trail">Pricing</p>
        <h1 className="mt-2 font-display text-5xl tracking-tight">Bring in the agent.</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Pathwise is free to start. Pro unlocks the AI career agent: ranked matches with reasons,
          resume rewrites per role and cover letters in your voice.
        </p>
      </div>
      <Suspense>
        {/* User plans only: Pathwise bills individuals, never organizations. */}
        <PricingTable newSubscriptionRedirectUrl="/chat" />
      </Suspense>
    </main>
  );
}
