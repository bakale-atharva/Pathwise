"use client";

import { CalendarClock, Check, Loader2, Trash } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClassName, textareaClassName } from "@/components/ui/field";
import {
  type ApplicationRow,
  type ApplicationStatus,
  formatDay,
  relativeDay,
  STATUS_BADGES,
  STATUS_LABELS,
  STATUSES,
  toDateInput,
} from "@/lib/applications";
import { cn } from "@/lib/utils";
import { deleteApplication, moveApplication, saveApplication } from "../_actions";

const smallSelect =
  "h-8 w-full rounded-full border border-border bg-card px-3 text-xs outline-none transition-colors hover:border-border-strong focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-accent disabled:opacity-60";

/** One application on the board: move it between statuses, or open it to edit dates and notes. */
export function ApplicationCard({ application: a, now }: { readonly application: ApplicationRow; readonly now: number }) {
  const [moving, startMove] = useTransition();
  const [removing, startRemove] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [state, save, saving] = useActionState(saveApplication, null);

  function move(next: ApplicationStatus) {
    startMove(async () => {
      const result = await moveApplication(a._id, next);
      setError(result.ok ? null : result.message);
    });
  }

  function remove() {
    if (!window.confirm("Stop tracking this application? Its dates and notes are deleted.")) return;
    startRemove(async () => {
      const result = await deleteApplication(a._id, a.jobId);
      if (!result.ok) setError(result.message);
    });
  }

  const upcoming = a.nextStepAt !== undefined && a.status !== "rejected" && a.status !== "withdrawn";

  return (
    <Card size="compact" className={cn("space-y-2.5 p-3", (moving || removing) && "opacity-60")}>
      <div>
        <Link
          href={`/matches/${a.jobId}`}
          className="text-sm font-semibold leading-5 tracking-tight hover:text-primary"
        >
          {a.jobTitle ?? "A role"}
        </Link>
        {a.company ? <p className="text-xs text-muted-foreground">{a.company}</p> : null}
      </div>

      {a.status === "withdrawn" ? <Badge variant={STATUS_BADGES.withdrawn}>Withdrawn</Badge> : null}

      <dl className="space-y-1 text-xs text-muted-foreground">
        {a.appliedAt !== undefined ? (
          <div className="flex gap-1">
            <dt>Applied</dt>
            <dd className="font-medium text-foreground">{formatDay(a.appliedAt)}</dd>
          </div>
        ) : null}
        {a.nextStep || upcoming ? (
          <div className="flex items-start gap-1.5">
            <dt className="sr-only">Next step</dt>
            <CalendarClock aria-hidden className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <dd className="text-foreground">
              {a.nextStep || "Next step"}
              {a.nextStepAt !== undefined ? (
                <span className="text-muted-foreground">
                  {" "}
                  · {formatDay(a.nextStepAt)} ({relativeDay(a.nextStepAt, now)})
                </span>
              ) : null}
            </dd>
          </div>
        ) : null}
      </dl>

      <label className="block">
        <span className="sr-only">Status</span>
        <select
          value={a.status}
          disabled={moving}
          onChange={(e) => move(e.target.value as ApplicationStatus)}
          className={smallSelect}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      <details>
        <summary className="cursor-pointer text-xs font-medium text-primary underline-offset-4 hover:underline">
          {a.notes ? "Notes and dates" : "Add notes and dates"}
        </summary>
        <form action={save} className="mt-3 space-y-3">
          <input type="hidden" name="applicationId" value={a._id} />
          <input type="hidden" name="status" value={a.status} />
          <Field label="Applied on" className="text-xs">
            <input type="date" name="appliedOn" defaultValue={toDateInput(a.appliedAt)} className={cn(inputClassName, "h-9 px-3 text-xs")} />
          </Field>
          <Field label="Next step" className="text-xs">
            <input
              name="nextStep"
              maxLength={200}
              defaultValue={a.nextStep ?? ""}
              placeholder="Phone screen, onsite…"
              className={cn(inputClassName, "h-9 px-3 text-xs")}
            />
          </Field>
          <Field label="Next step on" className="text-xs">
            <input type="date" name="nextStepOn" defaultValue={toDateInput(a.nextStepAt)} className={cn(inputClassName, "h-9 px-3 text-xs")} />
          </Field>
          <Field label="Notes" className="text-xs">
            <textarea
              name="notes"
              rows={4}
              maxLength={4000}
              defaultValue={a.notes ?? ""}
              placeholder="Who you spoke to, what they asked, salary talk…"
              className={cn(textareaClassName, "px-3 py-2 text-xs leading-5")}
            />
          </Field>
          {state ? (
            <p className={cn("text-xs", state.ok ? "text-success" : "text-destructive")} role={state.ok ? "status" : "alert"}>
              {state.message}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : <Check />}
              Save
            </Button>
            <Button type="button" size="icon" variant="ghost" onClick={remove} disabled={removing} aria-label="Stop tracking">
              <Trash />
            </Button>
          </div>
        </form>
      </details>

      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </Card>
  );
}
