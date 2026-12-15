import { ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

type SidebarMatch = { title: string; score: number; missingSkills: readonly string[] };

// Same thresholds as fitLabel in lib/match-format.ts.
const BANDS = [
  { label: "Strong fit", min: 75, bar: "bg-success" },
  { label: "Good fit", min: 55, bar: "bg-primary" },
  { label: "Partial fit", min: 35, bar: "bg-warning" },
  { label: "Weak fit", min: 0, bar: "bg-muted-foreground" },
] as const;

function bandOf(score: number) {
  return BANDS.find((b) => score >= b.min) ?? BANDS[BANDS.length - 1];
}

const link = "font-medium text-primary underline-offset-4 hover:underline";

/** Summary of the ranked roles beside the list: fit spread, common gaps, agent shortcuts. */
export function MatchesSidebar({ matches }: { matches: SidebarMatch[] }) {
  const total = matches.length;
  const counts = BANDS.map((band) => ({
    ...band,
    count: matches.filter((m) => bandOf(m.score) === band).length,
  }));

  const missing = new Map<string, number>();
  for (const m of matches) {
    for (const skill of m.missingSkills) missing.set(skill, (missing.get(skill) ?? 0) + 1);
  }
  const topMissing = [...missing].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const best = matches[0];
  const prompts = [
    best ? `Why is ${best.title} my best match, and how do I improve my chances?` : null,
    topMissing[0] ? `Make me a short plan to learn ${topMissing[0][0]}.` : null,
    "Which of these roles should I apply to first?",
  ].filter((p): p is string => p !== null);

  return (
    <aside aria-label="Match summary" className="space-y-4 lg:sticky lg:top-24">
      <Card size="compact">
        <h2 className="text-sm font-semibold tracking-tight">Your fit at a glance</h2>
        <p className="mt-1 text-xs text-muted-foreground">Across the {total} roles shown.</p>
        <ul className="mt-4 space-y-3">
          {counts.map((band) => (
            <li key={band.label}>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-muted-foreground">{band.label}</span>
                <span className="font-medium tabular-nums">{band.count}</span>
              </div>
              <Progress
                className="mt-1.5"
                value={total ? (band.count / total) * 100 : 0}
                indicatorClassName={band.bar}
                aria-label={`${band.label}: ${band.count} of ${total} roles`}
              />
            </li>
          ))}
        </ul>
      </Card>

      {topMissing.length > 0 ? (
        <Card size="compact">
          <h2 className="text-sm font-semibold tracking-tight">Skills holding you back</h2>
          <p className="mt-1 text-xs text-muted-foreground">Most often missing from these roles.</p>
          <ol className="mt-3 space-y-2">
            {topMissing.map(([skill, count]) => (
              <li key={skill} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{skill}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {count} {count === 1 ? "role" : "roles"}
                </span>
              </li>
            ))}
          </ol>
          <Link href="/skills" className={`${link} mt-4 inline-flex items-center gap-1 text-sm`}>
            See your skill gaps <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        </Card>
      ) : null}

      <Card size="compact">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight">
          <Sparkles aria-hidden className="size-3.5 text-primary" /> Ask the agent
        </h2>
        <ul className="mt-3 space-y-2">
          {prompts.map((prompt) => (
            <li key={prompt}>
              <Link
                href={`/chat?ask=${encodeURIComponent(prompt)}`}
                className="block rounded-lg border border-border px-3 py-2 text-sm leading-5 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {prompt}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </aside>
  );
}
