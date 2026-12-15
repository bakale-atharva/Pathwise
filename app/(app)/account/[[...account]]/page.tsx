import { UserProfile } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/PageHeader";

export const metadata = { title: "Account — Pathwise" };

/** Profile, security and billing (plan, payment methods, invoices) from Clerk. */
export default async function AccountPage() {
  // Signed-out visitors go to sign-in instead of an empty account screen.
  await auth.protect();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col items-center px-6 py-12">
      <PageHeader
        centered
        className="mb-10"
        eyebrow="Account"
        title="Your account"
        description="Name, email, security and your Pro plan."
      />
      <Suspense>
        <UserProfile path="/account" />
      </Suspense>
    </main>
  );
}
