import { ArrowUpRight, MapPin } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  fitLabel,
  REMOTE_LABELS,
  SENIORITY_LABELS,
  type RemoteType,
  type Seniority,
} from "@/lib/match-format";
import { cn } from "@/lib/utils";
import { ScoreBadge, ScoreBreakdown } from "./ScoreBreakdown";

/** What a match card shows; the matches page and the agent's tool both produce it. */
export type MatchCardData = {
  readonly jobId: string;
  readonly title: string;
  readonly company: string | null;
  readonly location: string;
  readonly remoteType: RemoteType;
  readonly seniority: Seniority;
  readonly salary: string | null;
  readonly score: number;
  readonly semanticScore?: number | null;
  readonly skillScore: number;
  readonly matchedSkills: readonly string[];
  readonly missingSkills: readonly string[];
  readonly reasons: readonly string[];
};

/** One ranked job: score, why it ranks there, and the skills it hinges on. */
export function MatchCard({
  match,
  rank,
  compact = false,
}: {
  readonly match: MatchCardData;
  readonly rank?: number;
  /** Chat variant: no reasons list, fewer skills. */
  readonly compact?: boolean;
}) {
  const skillLimit = compact ? 4 : 8;
  return (
    <article
      className={cn(
        "group relative border border-border bg-card transition-colors hover:border-border-strong",
        compact ? "rounded-xl p-3.5 shadow-sm" : "rounded-2xl p-6",
      )}
    >
      <div className="flex items-start gap-4">
        <ScoreBadge score={match.score} className={compact ? "size-11" : undefined} />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            {rank !== undefined ? `#${rank} · ` : ""}
            {fitLabel(match.score)}
          </p>
          <h3 className="mt-0.5 text-sm font-semibold leading-5 tracking-tight">
            <Link
              href={`/matches/${match.jobId}`}
              className="after:absolute after:inset-0 group-hover:text-primary"
            >
              {match.title}
            </Link>
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {match.company ? <span className="font-medium text-foreground">{match.company}</span> : null}
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" aria-hidden />
              {match.location}
            </span>
            <Badge variant="outline">{REMOTE_LABELS[match.remoteType]}</Badge>
            <Badge variant="outline">{SENIORITY_LABELS[match.seniority]}</Badge>
            {match.salary ? <Badge variant="outline">{match.salary}</Badge> : null}
          </p>
        </div>
        <ArrowUpRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden
        />
      </div>

      <ScoreBreakdown
        className={compact ? "mt-3" : "mt-5"}
        semanticScore={match.semanticScore ?? undefined}
        skillScore={match.skillScore}
      />

      {!compact && match.reasons.length > 0 ? (
        <ul className="mt-5 space-y-1.5 text-sm leading-6 text-muted-foreground">
          {match.reasons.map((reason) => (
            <li key={reason} className="flex gap-2">
              <span className="mt-2.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
              {reason}
            </li>
          ))}
        </ul>
      ) : null}

      {match.matchedSkills.length + match.missingSkills.length > 0 ? (
        <div className={cn("flex flex-wrap gap-1", compact ? "mt-3" : "mt-5")}>
          {match.matchedSkills.slice(0, skillLimit).map((skill) => (
            <Badge key={`has-${skill}`} variant="success" shape="chip">
              {skill}
            </Badge>
          ))}
          {match.missingSkills.slice(0, skillLimit).map((skill) => (
            <Badge key={`needs-${skill}`} variant="warning" shape="chip">
              needs {skill}
            </Badge>
          ))}
        </div>
      ) : null}
    </article>
  );
}
