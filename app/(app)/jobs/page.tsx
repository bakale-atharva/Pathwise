import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import type { FunctionReturnType } from "convex/server";
import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { ScoreBadge } from "@/components/matches/ScoreBreakdown";
import { Button } from "@/components/ui/button";
import { Card, CardDescription } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { hasJobFilters, loadJobsPage, parseJobFilters } from "@/lib/jobs-feed";
import { fitLabel } from "@/lib/match-format";
import { JobFeed } from "./_components/JobFeed";
import { JobFilters } from "./_components/JobFilters";

export const metadata = { title: "Jobs — Pathwise" };

/** Same stat tile as /skills: a compact shadcn-style Card. */
function Stat({ label, value, note }: { label: string; value: React.ReactNode; note: string }) {
  return (
    <Card size="compact">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <CardDescription className="mt-0.5 text-xs leading-5">{note}</CardDescription>
    </Card>
  );
}

const tally = ({ count, more }: { count: number; more: boolean }) => `${count}${more ? "+" : ""}`;

/**
 * The signed-in home: every open role, searchable and filterable, newest
 * first. Free users browse; Pro users also see their fit on each role, their
 * top matches and quick actions.
 */
export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const { has } = await auth.protect();
  const isPro = has({ feature: AGENT_FEATURE });
  const filters = parseJobFilters(await searchParams);
  const filtered = hasJobFilters(filters);

  const opts = await convexAuth();
  const [overview, first, top] = await Promise.all([
    fetchQuery(api.jobs.overview, { withFit: isPro }, opts),
    loadJobsPage(filters, null, isPro),
    isPro ? fetchQuery(api.matches.mine, { limit: 3 }, opts) : Promise.resolve(null),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <PageHeader
        eyebrow="Jobs"
        title="Open roles"
        description={
          isPro
            ? "Every open role, newest first, with how well each one fits your profile."
            : "Every open role, newest first. Search by title or skill and narrow it down."
        }
      />

      <section aria-label="Overview" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Open roles" value={tally(overview.openJobs)} note="accepting applications" />
        <Stat label="New this week" value={tally(overview.newThisWeek)} note="posted in the last 7 days" />
        {isPro ? (
          <>
            <Stat
              label="Strong matches"
              value={overview.strongMatches ? tally(overview.strongMatches) : "—"}
              note="roles scored 75 or higher"
            />
            <Stat
              label="Letters drafted"
              value={overview.letters ? tally(overview.letters) : "—"}
              note="cover letters in your voice"
            />
          </>
        ) : (
          <Card size="compact" className="flex flex-col justify-between gap-3 sm:col-span-2">
            <div>
              <p className="text-xs font-medium text-primary">Pro</p>
              <CardDescription className="mt-1 text-xs leading-5">
                See your fit score on every role, your strongest matches, and draft cover letters
                with the agent.
              </CardDescription>
            </div>
            <Button asChild size="sm" className="self-start">
              <Link href="/pricing?upgrade=ranked_matches">
                <Sparkles aria-hidden />
                Upgrade to Pro
              </Link>
            </Button>
          </Card>
        )}
      </section>

      {top ? <TopMatches top={top} /> : null}

      <div className="mt-10">
        {/* JobFilters reads the URL on the client, so it sits in its own boundary. */}
        <Suspense>
          <JobFilters />
        </Suspense>
      </div>

      {first.jobs.length === 0 ? (
        filtered ? (
          <EmptyState
            title="No open roles match this search"
            body="Try fewer words, or loosen a filter to see more roles."
          />
        ) : (
          <EmptyState title="No open roles yet" body="New roles show up here as soon as they're posted." />
        )
      ) : (
        <JobFeed
          // A new search starts a fresh list.
          key={JSON.stringify(filters)}
          initialJobs={first.jobs}
          initialCursor={first.cursor}
          filters={filters}
          isPro={isPro}
        />
      )}
    </main>
  );
}

type TopMatchesData = FunctionReturnType<typeof api.matches.mine>;

/** Pro: the three best-fitting roles, linking on to the full ranked list. */
function TopMatches({ top }: { readonly top: TopMatchesData }) {
  if (!top.hasProfile) {
    return (
      <Card size="compact" className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Add a career profile to see your fit on every role.
        </p>
        <Button asChild size="sm" variant="secondary">
          <Link href="/profile">Go to your profile</Link>
        </Button>
      </Card>
    );
  }
  if (top.matches.length === 0) return null;

  return (
    <section aria-labelledby="top-matches" className="mt-10">
      <div className="flex items-end justify-between gap-3">
        <h2 id="top-matches" className="text-sm font-semibold tracking-tight">
          Top matches for you
        </h2>
        <Link
          href="/matches"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          All matches
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <ol className="mt-3 grid gap-3 sm:grid-cols-3">
        {top.matches.map((m) => (
          <li key={m._id}>
            <Card
              size="compact"
              className="group relative flex h-full items-start gap-3 transition-colors hover:border-border-strong"
            >
              <ScoreBadge score={m.score} className="size-11" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{fitLabel(m.score)}</p>
                <h3 className="mt-0.5 text-sm font-semibold leading-5 tracking-tight">
                  <Link
                    href={`/matches/${m.jobId}`}
                    className="after:absolute after:inset-0 group-hover:text-primary"
                  >
                    {m.job.title}
                  </Link>
                </h3>
                {m.company ? (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.company.name}</p>
                ) : null}
              </div>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );
}
