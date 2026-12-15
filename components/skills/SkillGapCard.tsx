import { ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { SkillGapReport } from "@/convex/lib/skillGaps";
import { SKILL_LEVEL_LABELS } from "@/lib/match-format";

type Gap = SkillGapReport["gaps"][number];

function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** One skill gap: how many roles ask for it, what it unlocks, and where to start. */
export function SkillGapCard({
  gap,
  rank,
  roleCount,
}: {
  readonly gap: Gap;
  readonly rank: number;
  /** All roles analysed, for the share bar. */
  readonly roleCount: number;
}) {
  const share = roleCount ? Math.round((gap.roleCount / roleCount) * 100) : 0;
  const ask =
    gap.kind === "missing"
      ? `Help me close my ${gap.skill} gap: what should I learn first, and what can I build to show it?`
      : `Help me go from ${gap.yourLevel} to ${gap.levelAsked} in ${gap.skill}. What should I practise and build?`;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">#{rank}</p>
          <h3 className="mt-0.5 text-base font-semibold tracking-tight">{gap.skill}</h3>
        </div>
        {gap.kind === "missing" ? (
          <Badge variant="warning">Not on your profile</Badge>
        ) : (
          <Badge variant="accent">
            {SKILL_LEVEL_LABELS[gap.yourLevel ?? "beginner"]} → {SKILL_LEVEL_LABELS[gap.levelAsked]}
          </Badge>
        )}
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-xs text-muted-foreground">
          <span>
            Asked by <span className="font-medium text-foreground">{gap.roleCount}</span> of{" "}
            {plural(roleCount, "role")}
          </span>
          <span className="tabular-nums">{share}%</span>
        </div>
        <Progress
          className="mt-1.5"
          value={share}
          aria-label={`${gap.skill}: asked by ${gap.roleCount} of ${roleCount} roles`}
        />
      </div>

      <ul className="mt-4 space-y-1.5 text-sm leading-6 text-muted-foreground">
        <li className="flex gap-2">
          <span className="mt-2.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
          <span>
            {plural(gap.topMatchCount, "top match", "top matches")}
            {gap.targetRoleCount > 0 ? ` and ${plural(gap.targetRoleCount, "target-role opening")}` : ""}{" "}
            {gap.roleCount === 1 ? "asks" : "ask"} for it
            {gap.kind === "missing"
              ? ` at up to ${SKILL_LEVEL_LABELS[gap.levelAsked].toLowerCase()} level.`
              : `; you're ${SKILL_LEVEL_LABELS[gap.yourLevel ?? "beginner"].toLowerCase()}, they ask up to ${SKILL_LEVEL_LABELS[gap.levelAsked].toLowerCase()}.`}
          </span>
        </li>
        {gap.unlocks > 0 ? (
          <li className="flex gap-2">
            <span className="mt-2.5 size-1 shrink-0 rounded-full bg-success" aria-hidden />
            <span>
              <span className="font-medium text-foreground">Clears {plural(gap.unlocks, "role")}</span>{" "}
              completely: it&apos;s the only gap there.
            </span>
          </li>
        ) : null}
        {gap.relatedYouHave.length > 0 ? (
          <li className="flex gap-2">
            <span className="mt-2.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
            <span>
              Builds on what you know: these roles pair it with{" "}
              {gap.relatedYouHave.map((skill, i) => (
                <span key={skill}>
                  {i > 0 ? ", " : ""}
                  <span className="font-medium text-foreground">{skill}</span>
                </span>
              ))}
              .
            </span>
          </li>
        ) : null}
      </ul>

      {gap.examples.length > 0 ? (
        <div className="mt-4">
          <p className="text-xs font-medium text-muted-foreground">For example</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {gap.examples.map((job) => (
              <li key={job.jobId}>
                <Badge asChild variant="outline" shape="chip">
                  <Link href={`/matches/${job.jobId}`}>
                    {job.title}
                    {job.company ? ` · ${job.company}` : ""}
                    <ArrowUpRight aria-hidden />
                  </Link>
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-5">
        <Button asChild size="sm" variant="secondary">
          <Link href={`/chat?ask=${encodeURIComponent(ask)}`}>
            <Sparkles aria-hidden />
            Ask the agent for a plan
          </Link>
        </Button>
      </div>
    </Card>
  );
}
