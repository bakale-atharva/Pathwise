"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { JobCard } from "@/components/jobs/JobCard";
import { Button } from "@/components/ui/button";
import type { JobCardData, JobFeedFilters } from "@/lib/jobs-feed";
import { loadMoreJobs } from "../_actions";

/**
 * The job list with infinite scroll: the first page comes from the server
 * render, later pages from `loadMoreJobs` (a Convex paginated query behind a
 * Server Action) as the end of the list scrolls into view. "Load more" stays
 * as a fallback for keyboards and when the observer can't run.
 */
export function JobFeed({
  initialJobs,
  initialCursor,
  filters,
  isPro,
}: {
  readonly initialJobs: readonly JobCardData[];
  readonly initialCursor: string | null;
  readonly filters: JobFeedFilters;
  readonly isPro: boolean;
}) {
  const [jobs, setJobs] = useState<readonly JobCardData[]>(initialJobs);
  const [cursor, setCursor] = useState(initialCursor);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const sentinel = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(() => {
    if (!cursor || pending) return;
    setError(null);
    startTransition(async () => {
      const result = await loadMoreJobs(filters, cursor);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setJobs((prev) => {
        const seen = new Set(prev.map((j) => j.jobId));
        return [...prev, ...result.jobs.filter((j) => !seen.has(j.jobId))];
      });
      setCursor(result.cursor);
    });
  }, [cursor, pending, filters]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || error) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [cursor, error, loadMore]);

  return (
    <>
      <ol className="mt-6 space-y-3">
        {jobs.map((job) => (
          <li key={job.jobId}>
            <JobCard job={job} isPro={isPro} />
          </li>
        ))}
      </ol>

      <div ref={sentinel} className="mt-6 flex flex-col items-center gap-2" aria-live="polite">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {cursor ? (
          <Button type="button" variant="secondary" onClick={loadMore} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {pending ? "Loading more jobs…" : "Load more"}
          </Button>
        ) : jobs.length > 0 ? (
          <p className="text-xs text-muted-foreground">That&apos;s every open role for this search.</p>
        ) : null}
      </div>
    </>
  );
}
