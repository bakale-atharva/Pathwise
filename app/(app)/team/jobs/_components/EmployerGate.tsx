import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";

const MESSAGES = {
  not_employer: {
    title: "Job listings are for teams that are hiring.",
    body: "Your account is set up for finding work. If you're hiring, head to your team page to get started.",
  },
  no_org: {
    title: "Pick your organization first.",
    body: "Listings belong to an organization. Create one or switch to it from your team page, then come back.",
  },
} as const;

/** Shown instead of the listings pages to people who aren't hiring, or have no active organization. */
export function EmployerGate({ reason }: { readonly reason: keyof typeof MESSAGES }) {
  const { title, body } = MESSAGES[reason];
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <PageHeader eyebrow="Hiring" title="Job listings" />
      <EmptyState
        title={title}
        body={body}
        action={
          <Button asChild>
            <Link href="/team">Go to your team</Link>
          </Button>
        }
      />
    </main>
  );
}
