import { ArrowLeft, ExternalLink, Lock, MapPin } from "lucide-react";
import Link from "next/link";
import { TrackJobControl } from "@/components/applications/TrackJobControl";
import { askAboutJob } from "@/components/jobs/JobCard";
import { DraftLetterButton } from "@/components/letters/DraftLetterButton";
import { ScoreBadge, ScoreBreakdown } from "@/components/matches/ScoreBreakdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { JobDetailData } from "@/lib/jobs-feed";
import {
  EMPLOYMENT_LABELS,
  fitLabel,
  formatSalary,
  REMOTE_LABELS,
  SENIORITY_LABELS,
  timeAgo,
} from "@/lib/match-format";

/**
 * One role in full. Shared by /jobs/[jobId] (everyone) and /matches/[jobId]
 * (Pro). The fit card, skill colouring and agent actions are Pro-only; free
 * users get an upgrade hint in their place.
 */
export function JobDetail({
  data: { job, match, letterId, applicationStatus },
  isPro,
  back,
}: {
  readonly data: JobDetailData;
  readonly isPro: boolean;
  readonly back: { readonly href: string; readonly label: string };
}) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);
  const matched = new Set(isPro ? match?.matchedSkills.map((s) => s.toLowerCase()) : []);
  const missing = new Set(isPro ? match?.missingSkills.map((s) => s.toLowerCase()) : []);
  const company = job.company?.name ?? null;

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href={back.href}>
          <ArrowLeft aria-hidden />
          {back.label}
        </Link>
      </Button>

      <header className="mt-6">
        {company ? <p className="text-sm font-medium text-primary">{company}</p> : null}
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{job.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="mr-1 inline-flex items-center gap-1">
            <MapPin className="size-3" aria-hidden />
            {job.location}
          </span>
          <Badge variant="outline">{REMOTE_LABELS[job.remoteType]}</Badge>
          <Badge variant="outline">{SENIORITY_LABELS[job.seniority]}</Badge>
          <Badge variant="outline">{EMPLOYMENT_LABELS[job.employmentType]}</Badge>
          {salary ? <Badge variant="outline">{salary}</Badge> : null}
          <span className="ml-1">Posted {timeAgo(job.postedAt)}</span>
        </div>
        {job.status === "closed" ? (
          <Badge variant="destructive" className="mt-3">No longer accepting applications</Badge>
        ) : null}
      </header>

      <Card className="mt-8" aria-label="Your fit">
        {!isPro ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-sm font-semibold tracking-tight">See how well you fit</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Pro scores every role against your profile, shows the skills you have and the
                  ones you&apos;d need, and drafts the cover letter.
                </p>
              </div>
            </div>
            <Button asChild size="sm">
              <Link href="/pricing?upgrade=ranked_matches">Upgrade to Pro</Link>
            </Button>
          </div>
        ) : match ? (
          <>
            <div className="flex items-center gap-4">
              <ScoreBadge score={match.score} className="size-14" />
              <div>
                <p className="text-sm font-semibold tracking-tight">{fitLabel(match.score)}</p>
                <p className="text-xs text-muted-foreground">Scored {timeAgo(match.computedAt)}</p>
              </div>
            </div>
            <ScoreBreakdown
              className="mt-5"
              semanticScore={match.semanticScore}
              skillScore={match.skillScore}
            />
            {match.reasons.length > 0 ? (
              <ul className="mt-5 space-y-1.5 text-sm leading-6 text-muted-foreground">
                {match.reasons.map((reason) => (
                  <li key={reason} className="flex gap-2">
                    <span className="mt-2.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                    {reason}
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            This role hasn&apos;t been scored against your profile yet. Refresh your matches to
            score it.
          </p>
        )}
      </Card>

      {job.skills.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-sm font-semibold tracking-tight">Skills</h2>
          <div className="mt-3 flex flex-wrap gap-1">
            {job.skills.map((skill) => (
              <Badge
                key={skill}
                shape="chip"
                variant={
                  matched.has(skill.toLowerCase())
                    ? "success"
                    : missing.has(skill.toLowerCase())
                      ? "warning"
                      : "secondary"
                }
              >
                {matched.has(skill.toLowerCase()) ? "✓ " : ""}
                {skill}
              </Badge>
            ))}
          </div>
          {isPro && match ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Green skills are on your profile; amber ones you&apos;d still need.
              {missing.size > 0 ? (
                <>
                  {" "}
                  <Link href="/skills" className="font-medium text-primary underline-offset-4 hover:underline">
                    See which gaps matter most
                  </Link>
                  .
                </>
              ) : null}
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="text-sm font-semibold tracking-tight">About the role</h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground">{job.description}</p>
      </section>

      <List title="Requirements" items={job.requirements} />
      <List title="Nice to have" items={job.niceToHave} />

      <div className="mt-12 flex flex-wrap items-start gap-3 border-t border-border pt-8">
        {job.applyUrl && job.status === "open" ? (
          <Button asChild>
            <a href={job.applyUrl} target="_blank" rel="noreferrer">
              Apply
              <ExternalLink aria-hidden />
            </a>
          </Button>
        ) : null}
        {isPro ? (
          <>
            <Button asChild variant="secondary">
              <Link
                href={`/chat?ask=${encodeURIComponent(
                  `Tailor my resume to the ${job.title} role${company ? ` at ${company}` : ""}.`,
                )}`}
              >
                Tailor my resume
              </Link>
            </Button>
            <DraftLetterButton jobId={job._id} letterId={letterId} />
            <TrackJobControl jobId={job._id} status={applicationStatus} />
            <Button asChild variant="secondary">
              <Link href={askAboutJob(job.title, company)}>Ask the agent about this role</Link>
            </Button>
          </>
        ) : (
          <Button asChild variant="secondary">
            <Link href="/pricing?upgrade=agent">
              <Lock aria-hidden />
              Tailor your resume and cover letter with Pro
            </Link>
          </Button>
        )}
      </div>
    </main>
  );
}

function List({ title, items }: { readonly title: string; readonly items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-muted-foreground marker:text-primary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
