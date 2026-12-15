import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { FeedJob } from "@/convex/jobs";
import { convexAuth } from "@/lib/convex-server";
import {
  EMPLOYMENT_LABELS,
  formatSalary,
  isRemoteType,
  isSeniority,
  type RemoteType,
  type Seniority,
  timeAgo,
} from "@/lib/match-format";

/** Server-side helpers for /jobs: URL filters, feed pages and the job detail. */

export type EmploymentType = keyof typeof EMPLOYMENT_LABELS;

export function isEmploymentType(value: unknown): value is EmploymentType {
  return typeof value === "string" && value in EMPLOYMENT_LABELS;
}

/** The feed filters as Convex takes them. */
export type JobFeedFilters = {
  q?: string;
  remoteType?: RemoteType;
  seniority?: Seniority;
  employmentType?: EmploymentType;
  location?: string;
  minSalary?: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * Reads the filters from the URL: `q`, `remote`, `seniority`, `type`,
 * `location` and `salary`. Unknown values are dropped.
 */
export function parseJobFilters(params: SearchParams): JobFeedFilters {
  const q = one(params.q)?.trim().slice(0, 200);
  const location = one(params.location)?.trim().slice(0, 100);
  const remote = one(params.remote);
  const seniority = one(params.seniority);
  const type = one(params.type);
  const salary = Number(one(params.salary));
  return {
    q: q || undefined,
    remoteType: isRemoteType(remote) ? remote : undefined,
    seniority: isSeniority(seniority) ? seniority : undefined,
    employmentType: isEmploymentType(type) ? type : undefined,
    location: location || undefined,
    minSalary: Number.isFinite(salary) && salary > 0 ? salary : undefined,
  };
}

/** Keeps only the filter fields a client may send (server actions take untrusted input). */
export function cleanJobFilters(input: unknown): JobFeedFilters {
  const f = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (value: unknown) => (typeof value === "string" ? value : undefined);
  return parseJobFilters({
    q: str(f.q),
    remote: str(f.remoteType),
    seniority: str(f.seniority),
    type: str(f.employmentType),
    location: str(f.location),
    salary: typeof f.minSalary === "number" ? String(f.minSalary) : undefined,
  });
}

export function hasJobFilters(f: JobFeedFilters) {
  return Object.values(f).some((value) => value !== undefined);
}

/** What a job card shows. Formatted on the server so the client renders the same text. */
export type JobCardData = {
  readonly jobId: string;
  readonly title: string;
  readonly company: string | null;
  readonly industry: string | null;
  readonly location: string;
  readonly remoteType: RemoteType;
  readonly seniority: Seniority;
  readonly employmentType: EmploymentType;
  readonly salary: string | null;
  readonly posted: string;
  readonly skills: readonly string[];
  /** The stored fit score (Pro only), and the job skills the user already has. */
  readonly fit: { readonly score: number; readonly matchedSkills: readonly string[] } | null;
  readonly letterId: string | null;
  /** Where the job is in the user's application tracker (Pro), if tracked. */
  readonly applicationStatus: FeedJob["applicationStatus"];
};

function toCard(job: FeedJob, now: number): JobCardData {
  return {
    jobId: job._id,
    title: job.title,
    company: job.company?.name ?? null,
    industry: job.company?.industry ?? null,
    location: job.location,
    remoteType: job.remoteType,
    seniority: job.seniority,
    employmentType: job.employmentType,
    salary: formatSalary(job.salaryMin, job.salaryMax, job.currency),
    posted: timeAgo(job.postedAt, now),
    skills: job.skills,
    fit: job.fit,
    letterId: job.letterId,
    applicationStatus: job.applicationStatus,
  };
}

export const JOBS_PAGE_SIZE = 20;
// A location filter is applied after each page is read, so a page can come
// back short. Read a few more pages to fill it before handing it over.
const MAX_ROUNDS = 4;

export type JobsPage = { jobs: JobCardData[]; cursor: string | null };

/** A page of the feed from `cursor` (null for the first). `cursor` is null in the result at the end. */
export async function loadJobsPage(
  filters: JobFeedFilters,
  cursor: string | null,
  withFit: boolean,
): Promise<JobsPage> {
  const opts = await convexAuth();
  const now = Date.now();
  const jobs: JobCardData[] = [];
  let next: string | null = cursor;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const result = await fetchQuery(
      api.jobs.feed,
      { ...filters, withFit, paginationOpts: { numItems: JOBS_PAGE_SIZE, cursor: next } },
      opts,
    );
    jobs.push(...result.page.map((job) => toCard(job, now)));
    next = result.isDone ? null : result.continueCursor;
    if (next === null || jobs.length >= JOBS_PAGE_SIZE) break;
  }
  return { jobs, cursor: next };
}

/**
 * One job with the user's stored match, cover letter and tracked application
 * (the last three for Pro only), or null if there's no such job.
 */
export async function loadJobDetail(jobId: string, withFit: boolean) {
  const opts = await convexAuth();
  const id = jobId as Id<"jobs">;
  // A malformed id fails Convex's argument validation; treat it like a missing job.
  const [data, letterId, application] = await Promise.all([
    fetchQuery(api.matches.forJob, { jobId: id }, opts).catch(() => null),
    withFit ? fetchQuery(api.coverLetters.idForJob, { jobId: id }, opts).catch(() => null) : null,
    withFit ? fetchQuery(api.applications.forJob, { jobId: id }, opts).catch(() => null) : null,
  ]);
  if (!data) return null;
  return {
    job: data.job,
    match: withFit ? data.match : null,
    letterId,
    applicationStatus: application?.status ?? null,
  };
}

export type JobDetailData = NonNullable<Awaited<ReturnType<typeof loadJobDetail>>>;
