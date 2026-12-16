import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { MatchCard, type MatchCardData } from "@/components/matches/MatchCard";
import { MatchesSidebar } from "@/components/matches/MatchesSidebar";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { formatSalary, isRemoteType, isSeniority, timeAgo } from "@/lib/match-format";
import { MatchFilters } from "./_components/MatchFilters";
import { RefreshButton } from "./_components/RefreshButton";

export const metadata = { title: "Your matches — Pathwise" };

const PAGE_SIZE = 30;

/** Every open role ranked against the candidate's profile, with the reasons. */
export default async function MatchesPage({ searchParams }: PageProps<"/matches">) {
  await requirePro("ranked_matches", "/matches");
  const params = await searchParams;
  const remote = params.remote;
  const seniority = params.seniority;
  const min = Number(params.min);

  const { hasProfile, computedAt, matches } = await fetchQuery(
    api.matches.mine,
    {
      limit: PAGE_SIZE,
      remoteType: isRemoteType(remote) ? remote : undefined,
      seniority: isSeniority(seniority) ? seniority : undefined,
      minScore: Number.isFinite(min) && min > 0 ? min : undefined,
    },
    await convexAuth(),
  );
  const filtered = Boolean(remote || seniority || params.min);
  // No role has a Meaning score: the free embedding service was unavailable
  // (usually its daily limit) every time these were scored.
  const meaningPaused = matches.length > 0 && matches.every((m) => m.semanticScore === undefined);

  const cards: MatchCardData[] = matches.map((m) => ({
    jobId: m.jobId,
    title: m.job.title,
    company: m.company?.name ?? null,
    location: m.job.location,
    remoteType: m.job.remoteType,
    seniority: m.job.seniority,
    salary: formatSalary(m.job.salaryMin, m.job.salaryMax, m.job.currency),
    score: m.score,
    semanticScore: m.semanticScore,
    skillScore: m.skillScore,
    matchedSkills: m.matchedSkills,
    missingSkills: m.missingSkills,
    reasons: m.reasons,
  }));

  const showSidebar = hasProfile && cards.length > 0;

  return (
    <main
      className={
        showSidebar
          ? "mx-auto grid w-full max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_19rem]"
          : "mx-auto w-full max-w-3xl px-6 py-12"
      }
    >
      <div className="min-w-0">
      <PageHeader
        eyebrow="Matches"
        title="Roles that fit you"
        description={
          <>
            Every open role scored on meaning and hard fit against your{" "}
            <Link href="/profile" className="font-medium text-primary underline-offset-4 hover:underline">
              profile
            </Link>
            .{computedAt ? ` Last scored ${timeAgo(computedAt)}.` : ""}
          </>
        }
        actions={hasProfile ? <RefreshButton /> : null}
      />

      {!hasProfile ? (
        <EmptyState
          title="Add a career profile to get matches"
          body="Matches are scored from your skills, experience, target roles and work style."
          action={
            <Button asChild size="sm">
              <Link href="/profile">Go to your profile</Link>
            </Button>
          }
        />
      ) : (
        <>
          {meaningPaused ? (
            <p
              role="note"
              className="mt-6 rounded-2xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm leading-6"
            >
              <span className="font-medium">Meaning scores are paused.</span> They come from a free
              service that has hit its daily limit, so roles are ranked on hard fit (skills,
              experience, location and title) for now. Refresh after the limit resets to add them.
            </p>
          ) : null}

          <div className="mt-8">
            <Suspense>
              <MatchFilters />
            </Suspense>
          </div>

          {cards.length === 0 ? (
            filtered ? (
              <EmptyState
                title="No roles match these filters"
                body="Loosen a filter to see more of your ranked roles."
              />
            ) : (
              <EmptyState
                title="No matches yet"
                body="Your roles are being scored. Refresh in a moment, or press Refresh matches."
              />
            )
          ) : (
            <ol className="mt-6 space-y-3">
              {cards.map((card, i) => (
                <li key={card.jobId}>
                  <MatchCard match={card} rank={i + 1} />
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      </div>

      {showSidebar ? (
        <div className="lg:pt-2">
          <MatchesSidebar matches={cards} />
        </div>
      ) : null}
    </main>
  );
}
