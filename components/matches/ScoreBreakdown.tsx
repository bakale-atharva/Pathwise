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
        indicatorClassName="bg-ink"
      />
      <ScoreRow
        label="Hard fit"
        hint="Skills, experience, location and title"
        value={skillScore}
        indicatorClassName="bg-moss"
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
    <div className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3" title={hint}>
      <dt className="text-muted">{label}</dt>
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

/** The big blended score, coloured by how strong the fit is. */
export function ScoreBadge({ score, className }: { readonly score: number; readonly className?: string }) {
  const tone =
    score >= 55 ? "bg-moss-soft text-moss" : score >= 35 ? "bg-trail-soft text-trail" : "bg-line text-muted";
  return (
    <div
      className={cn(
        "flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl tabular-nums",
        tone,
        className,
      )}
    >
      <span className="text-xl font-semibold leading-none">{score}</span>
      <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide">fit</span>
    </div>
  );
}
