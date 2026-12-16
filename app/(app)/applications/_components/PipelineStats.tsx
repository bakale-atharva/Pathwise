import { Card, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { COLUMNS, type PipelineStats as Stats } from "@/lib/applications";

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note: string }) {
  return (
    <Card size="compact">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <CardDescription className="mt-0.5 text-xs leading-5">{note}</CardDescription>
    </Card>
  );
}

const BAR_COLORS: Record<string, string> = {
  saved: "bg-muted-foreground/50",
  applied: "bg-primary",
  interviewing: "bg-warning",
  offer: "bg-success",
  closed: "bg-destructive",
};

/** Stat tiles plus a bar per stage, built from shadcn/ui Card and Progress. */
export function PipelineStats({ stats }: { readonly stats: Stats }) {
  const max = Math.max(1, ...COLUMNS.map((c) => c.statuses.reduce((n, s) => n + stats.counts[s], 0)));

  return (
    <div className="min-w-0 space-y-3">
      <section aria-label="Pipeline summary" className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Applied"
          value={stats.submitted}
          note={`of ${stats.total} tracked ${stats.total === 1 ? "role" : "roles"}`}
        />
        <Stat
          label="Response rate"
          value={stats.responseRate === null ? "—" : `${stats.responseRate}%`}
          note={
            stats.responseRate === null
              ? "shows once you apply"
              : `${stats.responded} of ${stats.submitted} heard back`
          }
        />
        <Stat
          label="Interview rate"
          value={stats.interviewRate === null ? "—" : `${stats.interviewRate}%`}
          note={`${stats.counts.offer} ${stats.counts.offer === 1 ? "offer" : "offers"} so far`}
        />
      </section>

      <Card size="compact" aria-label="Applications by stage">
        <h2 className="text-sm font-semibold tracking-tight">Pipeline</h2>
        <dl className="mt-3 grid gap-2 text-xs">
          {COLUMNS.map((column) => {
            const count = column.statuses.reduce((n, s) => n + stats.counts[s], 0);
            return (
              <div key={column.id} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3">
                <dt className="text-muted-foreground">{column.label}</dt>
                <dd className="contents">
                  <Progress
                    value={(count / max) * 100}
                    aria-label={`${column.label}: ${count}`}
                    indicatorClassName={BAR_COLORS[column.id]}
                  />
                  <span className="text-right font-medium tabular-nums">{count}</span>
                </dd>
              </div>
            );
          })}
        </dl>
        {stats.counts.withdrawn > 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Rejected includes {stats.counts.withdrawn} you withdrew.
          </p>
        ) : null}
      </Card>
    </div>
  );
}
