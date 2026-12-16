import { BellRing, CalendarClock, MailQuestionMark } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { Reminder } from "@/lib/applications";
import { FollowedUpButton } from "./FollowedUpButton";

const ICONS = {
  next_step: CalendarClock,
  overdue: BellRing,
  follow_up: MailQuestionMark,
} as const;

/** What needs doing: upcoming interviews, past next steps, and follow-ups due. */
export function Reminders({ reminders }: { readonly reminders: readonly Reminder[] }) {
  return (
    <Card size="compact" aria-label="Reminders" className="lg:self-start">
      <h2 className="text-sm font-semibold tracking-tight">Reminders</h2>
      {reminders.length === 0 ? (
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Nothing due. Add a next step with a date to an application and it shows up here, and
          we&apos;ll nudge you when an application has gone a week without a reply.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {reminders.map((r) => {
            const Icon = ICONS[r.kind];
            return (
              <li key={`${r.applicationId}-${r.kind}`} className="flex gap-3">
                <Icon
                  aria-hidden
                  className={
                    r.kind === "next_step"
                      ? "mt-0.5 size-4 shrink-0 text-primary"
                      : "mt-0.5 size-4 shrink-0 text-warning"
                  }
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-5">{r.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    <Link href={`/matches/${r.jobId}`} className="hover:text-foreground hover:underline">
                      {r.detail}
                    </Link>
                  </p>
                  {r.kind === "follow_up" ? <FollowedUpButton applicationId={r.applicationId} /> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
