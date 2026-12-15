import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/**
 * The blended fit score with its two inputs: meaning (embedding similarity)
 * and hard fit (skills, experience, location, title). Built from shadcn/ui
 * Progress bars.
 */
export function ScoreBreakdown({
  semanticScore,
  skillScore,
  className,
}: {
  readonly semanticScore?: number;
  readonly skillScore: number;
  readonly className?: string;
}) {
  return (
    <dl className={cn("grid gap-2 text-xs", className)}>
      <ScoreRow
        label="Meaning"
        hint="How close the role is to your profile, read as a whole"
        value={semanticScore}
        indicatorClassName="bg-primary"
      />
      <ScoreRow
        label="Hard fit"
        hint="Skills, experience, location and title"
        value={skillScore}
        indicatorClassName="bg-success"
      />
    </dl>
  );
}

function ScoreRow({
  label,
  hint,
  value,
  indicatorClassName,
}: {
  readonly label: string;
  readonly hint: string;
  readonly value?: number;
  readonly indicatorClassName: string;
}) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-3" title={hint}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="contents">
        <Progress
          value={value ?? 0}
          aria-label={`${label} score`}
          indicatorClassName={indicatorClassName}
          className={value === undefined ? "opacity-40" : undefined}
        />
        <span className="text-right font-medium tabular-nums">
          {value === undefined ? "—" : value}
        </span>
      </dd>
    </div>
  );
}

/** Tone for a blended score: strong in emerald, partial in amber, weak muted. */
function scoreTone(score: number) {
  return score >= 55 ? "text-success" : score >= 35 ? "text-warning" : "text-muted-foreground";
}

/** The blended score as a ring, coloured by how strong the fit is. */
export function ScoreBadge({ score, className }: { readonly score: number; readonly className?: string }) {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className={cn("relative size-12 shrink-0", className)}>
      <svg viewBox="0 0 40 40" className="size-full -rotate-90" aria-hidden>
        <circle cx="20" cy="20" r={radius} fill="none" strokeWidth="3.5" className="stroke-muted" />
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(Math.max(score, 0), 100) / 100)}
          className={cn("stroke-current", scoreTone(score))}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums"
        aria-label={`Fit score ${score} out of 100`}
      >
        {score}
      </span>
    </div>
  );
}
