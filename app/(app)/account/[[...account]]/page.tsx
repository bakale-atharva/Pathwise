import { UserProfile } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";

export const metadata = { title: "Account — Pathwise" };

/** Profile, security and billing (plan, payment methods, invoices) from Clerk. */
export default async function AccountPage() {
  // Signed-out visitors go to sign-in instead of an empty account screen.
  await auth.protect();
  return (
    <main className="flex justify-center px-6 py-10">
      <Suspense>
        <UserProfile path="/account" />
      </Suspense>
    </main>
  );
}
