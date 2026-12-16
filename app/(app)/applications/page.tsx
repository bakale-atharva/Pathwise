import { fetchQuery } from "convex/nextjs";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { requirePro } from "@/lib/agent-access";
import { boardSummary, COLUMNS } from "@/lib/applications";
import { convexAuth } from "@/lib/convex-server";
import { ApplicationCard } from "./_components/ApplicationCard";
import { PipelineStats } from "./_components/PipelineStats";
import { Reminders } from "./_components/Reminders";

export const metadata = { title: "Applications — Pathwise" };

/** The application tracker: reminders, pipeline stats and a board by status. */
export default async function ApplicationsPage() {
  await requirePro("application_tracker", "/applications");
  const { hasProfile, applications } = await fetchQuery(api.applications.mine, {}, await convexAuth());

  if (!hasProfile) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-12">
        <PageHeader eyebrow="Applications" title="Your applications" />
        <EmptyState
          title="Finish your career profile first."
          body="Applications are tracked against the roles you match. Set up your profile, then come back."
          action={
            <Button asChild>
              <Link href="/onboarding">Set up profile</Link>
            </Button>
          }
        />
      </main>
    );
  }

  const header = (
    <PageHeader
      eyebrow="Applications"
      title="Your applications"
      description="Every role you're chasing, from saved to offer. Move a card when something changes, or just tell the agent: “I applied to the Ledgerly role.”"
      actions={
        <Button asChild variant="secondary" size="sm">
          <Link href="/matches">
            Find roles to track <ArrowUpRight />
          </Link>
        </Button>
      }
    />
  );

  if (applications.length === 0) {
    return (
      <main className="mx-auto w-full max-w-6xl px-6 py-12">
        {header}
        <EmptyState
          title="Nothing tracked yet."
          body="Open a role from your matches and choose Track this job, or tell the agent about a role you applied to."
          action={
            <Button asChild>
              <Link href="/matches">
                Browse your matches <ArrowUpRight />
              </Link>
            </Button>
          }
        />
      </main>
    );
  }

  // Data access above made this render dynamic, so reading the clock is allowed.
  const { now, stats, reminders } = boardSummary(applications);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      {header}

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <PipelineStats stats={stats} />
        <Reminders reminders={reminders} />
      </div>

      {/*
        Six columns don't fit side by side until xl: below that the board scrolls
        sideways, a column at a time, edge to edge with the page padding.
      */}
      <section
        aria-label="Board"
        className="-mx-6 mt-10 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto overscroll-x-contain px-6 pb-2 xl:mx-0 xl:grid xl:grid-cols-6 xl:gap-3 xl:overflow-visible xl:px-0 xl:pb-0"
      >
        {COLUMNS.map((column) => {
          const cards = applications.filter((a) => a.status === column.id);
          return (
            <section
              key={column.id}
              aria-labelledby={`col-${column.id}`}
              className="w-[min(18rem,80vw)] min-w-0 shrink-0 snap-start rounded-2xl bg-muted/50 p-3 xl:w-auto"
            >
              <h2 id={`col-${column.id}`} className="flex items-center justify-between px-1 text-sm font-semibold tracking-tight">
                {column.label}
                <span className="text-xs font-medium tabular-nums text-muted-foreground">{cards.length}</span>
              </h2>
              {cards.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {cards.map((a) => (
                    <li key={a._id}>
                      <ApplicationCard application={a} now={now} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-xl border border-dashed border-border-strong px-3 py-4 text-center text-xs text-muted-foreground">
                  Nothing here
                </p>
              )}
            </section>
          );
        })}
      </section>
    </main>
  );
}
