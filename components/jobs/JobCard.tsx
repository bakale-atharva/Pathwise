import { ArrowUpRight, Lock, MapPin, MessageSquare } from "lucide-react";
import Link from "next/link";
import { DraftLetterButton } from "@/components/letters/DraftLetterButton";
import { ScoreBadge } from "@/components/matches/ScoreBreakdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { JobCardData } from "@/lib/jobs-feed";
import { EMPLOYMENT_LABELS, fitLabel, REMOTE_LABELS, SENIORITY_LABELS } from "@/lib/match-format";

/** The agent prompt for "Ask the agent" on a job. */
export function askAboutJob(title: string, company: string | null) {
  return `/chat?ask=${encodeURIComponent(
    `Tell me about the ${title} role${company ? ` at ${company}` : ""}. How well does it fit me, and what should I do before applying?`,
  )}`;
}

/**
 * One open job in the /jobs feed. The whole card links to the job; Pro users
 * also see their fit score and quick actions, free users an upgrade hint.
 */
export function JobCard({ job, isPro }: { readonly job: JobCardData; readonly isPro: boolean }) {
  const matched = new Set(job.fit?.matchedSkills.map((s) => s.toLowerCase()));
  return (
    <article className="group relative rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-strong">
      <div className="flex items-start gap-4">
        {isPro && job.fit ? <ScoreBadge score={job.fit.score} /> : null}
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            {job.company ? <span className="font-medium text-foreground">{job.company}</span> : null}
            {job.company && job.industry ? " · " : ""}
            {job.industry}
            {isPro && job.fit ? ` · ${fitLabel(job.fit.score)}` : ""}
          </p>
          <h3 className="mt-0.5 text-base font-semibold leading-6 tracking-tight">
            <Link href={`/jobs/${job.jobId}`} className="after:absolute after:inset-0 group-hover:text-primary">
              {job.title}
            </Link>
          </h3>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" aria-hidden />
              {job.location}
            </span>
            <Badge variant="outline">{REMOTE_LABELS[job.remoteType]}</Badge>
            <Badge variant="outline">{SENIORITY_LABELS[job.seniority]}</Badge>
            <Badge variant="outline">{EMPLOYMENT_LABELS[job.employmentType]}</Badge>
            {job.salary ? <Badge variant="outline">{job.salary}</Badge> : null}
            <span>Posted {job.posted}</span>
          </p>
        </div>
        <ArrowUpRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden
        />
      </div>

      {job.skills.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-1" aria-label="Top skills">
          {job.skills.map((skill) => (
            <li key={skill}>
              <Badge shape="chip" variant={matched.has(skill.toLowerCase()) ? "success" : "secondary"}>
                {matched.has(skill.toLowerCase()) ? "✓ " : ""}
                {skill}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Actions sit above the card-wide link. */}
      <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
        {isPro ? (
          <>
            <DraftLetterButton jobId={job.jobId} letterId={job.letterId} />
            <Button asChild variant="ghost">
              <Link href={askAboutJob(job.title, job.company)}>
                <MessageSquare aria-hidden />
                Ask the agent
              </Link>
            </Button>
          </>
        ) : (
          <Link
            href="/pricing?upgrade=agent"
            className="inline-flex items-center gap-1.5 rounded-full px-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <Lock className="size-3" aria-hidden />
            Pro: see your fit, draft a cover letter, ask the agent
          </Link>
        )}
        {/*
         * TODO(CF-373): "Save" and "Track" quick actions go here once the
         * application tracker lands (it's being built on another branch).
         */}
      </div>
    </article>
  );
}
