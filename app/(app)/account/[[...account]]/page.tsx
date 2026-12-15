import { UserProfile } from "@clerk/nextjs";
import { Suspense } from "react";

export const metadata = { title: "Account — Pathwise" };

/** Profile, security and billing (plan, payment methods, invoices) from Clerk. */
export default function AccountPage() {
  return (
    <main className="flex justify-center px-6 py-10">
      <Suspense>
        <UserProfile path="/account" />
      </Suspense>
    </main>
  );
}
