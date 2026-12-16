import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { SkillGapCard } from "@/components/skills/SkillGapCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";

export const metadata = { title: "Skill gaps — Pathwise" };

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note: string }) {
  return (
    <Card size="compact">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <CardDescription className="mt-0.5 text-xs leading-5">{note}</CardDescription>
    </Card>
  );
}

/**
 * Skill gaps across the candidate's top matches and target roles: what's
 * missing or below the level asked, ranked by how many roles ask for it.
 */
export default async function SkillsPage() {
  await requirePro("skill_gaps", "/skills");
  const report = await fetchQuery(api.skillGaps.mine, {}, await convexAuth());

  const profileLink = (
    <Link href="/profile" className="font-medium text-primary underline-offset-4 hover:underline">
      profile
    </Link>
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <PageHeader
        eyebrow="Skills"
        title="Close your skill gaps"
        description={
          <>
            Skills your top matches and target roles ask for that aren&apos;t on your {profileLink},
            or are below the level the role&apos;s seniority implies. Biggest gap first.
          </>
        }
      />

      {!report.hasProfile ? (
        <EmptyState
          title="Add a career profile to see your skill gaps"
          body="Gaps come from comparing your skills with the roles you match and the roles you're aiming for."
          action={
            <Button asChild size="sm">
              <Link href="/profile">Go to your profile</Link>
            </Button>
          }
        />
      ) : report.roleCount === 0 ? (
        <EmptyState
          title="No roles to compare yet"
          body="Your matches are still being scored. Check back in a moment, or refresh them on the matches page."
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href="/matches">Go to matches</Link>
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="Summary" className="mt-8 grid gap-3 sm:grid-cols-3">
            <Stat
              label="Roles compared"
              value={report.roleCount}
              note={`${report.topMatchCount} top matches, ${report.targetRoleCount} target-role openings`}
            />
            <Stat
              label="Ready to apply"
              value={report.readyCount}
              note={report.readyCount === 1 ? "role with no skill gaps" : "roles with no skill gaps"}
            />
            <Stat
              label="Biggest gap"
              value={report.gaps[0]?.skill ?? "None"}
              note={
                report.gaps[0]
                  ? `asked by ${report.gaps[0].roleCount} of ${report.roleCount} roles`
                  : "you cover every skill asked"
              }
            />
          </section>

          {report.targetRoles.length > 0 && report.targetRoleCount === 0 ? (
            <p
              role="note"
              className="mt-4 rounded-2xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm leading-6"
            >
              <span className="font-medium">No open roles match your target roles</span> (
              {report.targetRoles.join(", ")}), so these gaps come from your top matches only. Use
              job titles like &ldquo;Frontend Engineer&rdquo; on your {profileLink} to include them.
            </p>
          ) : null}

          {report.strengths.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-sm font-semibold tracking-tight">You already bring</h2>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {report.strengths.map((s) => (
                  <li key={s.skill}>
                    <Badge variant="success" shape="chip">
                      {s.skill} · {s.roleCount} {s.roleCount === 1 ? "role" : "roles"}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-10">
            <h2 className="text-sm font-semibold tracking-tight">Gaps to close</h2>
            {report.gaps.length === 0 ? (
              <EmptyState
                className="mt-4"
                title="No skill gaps"
                body="You have every skill these roles ask for, at the level their seniority implies."
              />
            ) : (
              <ol className="mt-3 space-y-3">
                {report.gaps.map((gap, i) => (
                  <li key={gap.skill}>
                    <SkillGapCard gap={gap} rank={i + 1} roleCount={report.roleCount} />
                  </li>
                ))}
              </ol>
            )}
          </section>

          <p className="mt-8 text-xs leading-5 text-muted-foreground">
            Roles compared are your 20 best matches plus open roles whose title matches a target
            role. Jobs don&apos;t list a level per skill, so the level asked comes from the
            role&apos;s seniority: intern and junior roles ask beginner, mid-level intermediate,
            senior advanced and lead expert.
          </p>
        </>
      )}
    </main>
  );
}
