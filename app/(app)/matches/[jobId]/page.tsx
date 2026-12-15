import { fetchQuery } from "convex/nextjs";
import { ArrowLeft, ExternalLink, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ScoreBadge, ScoreBreakdown } from "@/components/matches/ScoreBreakdown";
import { Badge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import {
  EMPLOYMENT_LABELS,
  fitLabel,
  formatSalary,
  REMOTE_LABELS,
  SENIORITY_LABELS,
  timeAgo,
} from "@/lib/match-format";

export const metadata = { title: "Role — Pathwise" };

/** One role in full, next to how it scored against the candidate. */
export default async function JobDetailPage({ params }: PageProps<"/matches/[jobId]">) {
  await requirePro("ranked_matches");
  const { jobId } = await params;

  // A malformed id fails Convex's argument validation; treat it like a missing job.
  const data = await fetchQuery(
    api.matches.forJob,
    { jobId: jobId as Id<"jobs"> },
    await convexAuth(),
  ).catch(() => null);
  if (!data) notFound();
  const { job, match } = data;

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);
  const matched = new Set(match?.matchedSkills.map((s) => s.toLowerCase()));
  const missing = new Set(match?.missingSkills.map((s) => s.toLowerCase()));

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link
        href="/matches"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All matches
      </Link>

      <header className="mt-6">
        {job.company ? (
          <p className="text-sm font-medium text-trail">{job.company.name}</p>
        ) : null}
        <h1 className="mt-2 font-display text-4xl tracking-tight">{job.title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {job.location}
          </span>
          <span>{REMOTE_LABELS[job.remoteType]}</span>
          <span>{SENIORITY_LABELS[job.seniority]}</span>
          <span>{EMPLOYMENT_LABELS[job.employmentType]}</span>
          {salary ? <span>{salary}</span> : null}
          <span>Posted {timeAgo(job.postedAt)}</span>
        </p>
        {job.status === "closed" ? (
          <Badge variant="destructive" className="mt-3">No longer accepting applications</Badge>
        ) : null}
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-surface p-5" aria-label="Your fit">
        {match ? (
          <>
            <div className="flex items-center gap-4">
              <ScoreBadge score={match.score} />
              <div>
                <p className="font-medium">{fitLabel(match.score)}</p>
                <p className="text-sm text-muted">Scored {timeAgo(match.computedAt)}</p>
              </div>
            </div>
            <ScoreBreakdown
              className="mt-4"
              semanticScore={match.semanticScore}
              skillScore={match.skillScore}
            />
            {match.reasons.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm">
                {match.reasons.map((reason) => (
                  <li key={reason} className="flex gap-2">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-trail" aria-hidden />
                    {reason}
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted">
            This role hasn&apos;t been scored against your profile yet. Refresh your matches to
            score it.
          </p>
        )}
      </section>

      {job.skills.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-medium">Skills</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {job.skills.map((skill) => (
              <Badge
                key={skill}
                variant={matched.has(skill) ? "secondary" : "outline"}
                className={missing.has(skill) ? "text-muted" : undefined}
              >
                {matched.has(skill) ? "✓ " : ""}
                {skill}
              </Badge>
            ))}
          </div>
          {match ? (
            <p className="mt-2 text-xs text-muted">
              Green skills are on your profile; outlined ones you&apos;d still need.
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="font-medium">About the role</h2>
        <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/90">{job.description}</p>
      </section>

      <List title="Requirements" items={job.requirements} />
      <List title="Nice to have" items={job.niceToHave} />

      <div className="mt-10 flex flex-wrap gap-3">
        {job.applyUrl && job.status === "open" ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-background"
          >
            Apply
            <ExternalLink className="size-4" aria-hidden />
          </a>
        ) : null}
        <Link
          href="/chat"
          className="inline-flex items-center rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-medium hover:border-ink/30"
        >
          Ask the agent about this role
        </Link>
      </div>
    </main>
  );
}

function List({ title, items }: { readonly title: string; readonly items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="font-medium">{title}</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-foreground/90">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
