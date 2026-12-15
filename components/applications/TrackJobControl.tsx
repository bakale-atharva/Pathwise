"use client";

import { Bookmark, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { trackJob } from "@/app/(app)/applications/_actions";
import { Button } from "@/components/ui/button";
import { type ApplicationStatus, STATUS_LABELS, STATUSES } from "@/lib/applications";

/**
 * On a job page or card: "Track this job" saves it to the application tracker; once
 * tracked, a status picker moves it along and links to the board.
 */
export function TrackJobControl({
  jobId,
  status: initialStatus,
}: {
  readonly jobId: string;
  readonly status: ApplicationStatus | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Shown status. Updated as soon as an action succeeds, since the /jobs feed
  // keeps its cards in client state and won't pass new props after a refresh.
  const [status, setStatus] = useState(initialStatus);
  const [fromServer, setFromServer] = useState(initialStatus);
  if (fromServer !== initialStatus) {
    setFromServer(initialStatus);
    setStatus(initialStatus);
  }

  function track(next: ApplicationStatus) {
    startTransition(async () => {
      const result = await trackJob(jobId, next);
      setError(result.ok ? null : result.message);
      if (result.ok) setStatus(next);
    });
  }

  return (
    <span className="inline-flex flex-col gap-1">
      {status ? (
        <span className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card pl-4 pr-1 text-sm">
          <Link href="/applications" className="font-medium hover:text-primary">
            Tracking
          </Link>
          <label>
            <span className="sr-only">Application status</span>
            <select
              value={status}
              disabled={pending}
              onChange={(e) => track(e.target.value as ApplicationStatus)}
              className="h-9 rounded-full bg-muted px-3 text-sm outline-none focus-visible:ring-4 focus-visible:ring-accent disabled:opacity-60"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          {pending ? <Loader2 className="mr-2 size-4 animate-spin text-muted-foreground" aria-hidden /> : null}
        </span>
      ) : (
        <Button type="button" variant="secondary" onClick={() => track("saved")} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Bookmark />}
          Track this job
        </Button>
      )}
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </span>
  );
}
