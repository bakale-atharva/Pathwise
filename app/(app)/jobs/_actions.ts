"use server";

import { auth } from "@clerk/nextjs/server";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { cleanJobFilters, type JobsPage, loadJobsPage } from "@/lib/jobs-feed";

export type MoreJobsResult = ({ ok: true } & JobsPage) | { ok: false; error: string };

/** The next page of the /jobs feed. Fit scores only for Pro, checked here, not trusted from the client. */
export async function loadMoreJobs(filters: unknown, cursor: string): Promise<MoreJobsResult> {
  const { isAuthenticated, has } = await auth();
  if (!isAuthenticated) return { ok: false, error: "Your session ended. Sign in again." };
  if (typeof cursor !== "string" || !cursor) return { ok: true, jobs: [], cursor: null };
  try {
    const page = await loadJobsPage(cleanJobFilters(filters), cursor, has({ feature: AGENT_FEATURE }));
    return { ok: true, ...page };
  } catch {
    return { ok: false, error: "Couldn't load more jobs. Try again in a moment." };
  }
}
