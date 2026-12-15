import type { Doc } from "@/convex/_generated/dataModel";

export type ApplicationStatus = Doc<"applications">["status"];

export type ApplicationRow = {
  _id: string;
  jobId: string;
  jobTitle: string | null;
  company: string | null;
  status: ApplicationStatus;
  notes?: string;
  appliedAt?: number;
  nextStep?: string;
  nextStepAt?: number;
  followedUpAt?: number;
  updatedAt: number;
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  saved: "Saved",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

/** Every status, in pipeline order, for pickers. */
export const STATUSES = Object.keys(STATUS_LABELS) as ApplicationStatus[];

/** Board columns. Rejected and withdrawn applications share the last one. */
export const COLUMNS: { id: string; label: string; statuses: ApplicationStatus[] }[] = [
  { id: "saved", label: "Saved", statuses: ["saved"] },
  { id: "applied", label: "Applied", statuses: ["applied"] },
  { id: "interviewing", label: "Interviewing", statuses: ["interviewing"] },
  { id: "offer", label: "Offer", statuses: ["offer"] },
  { id: "closed", label: "Rejected", statuses: ["rejected", "withdrawn"] },
];

export const STATUS_BADGES: Record<ApplicationStatus, "secondary" | "accent" | "warning" | "success" | "destructive" | "outline"> = {
  saved: "secondary",
  applied: "accent",
  interviewing: "warning",
  offer: "success",
  rejected: "destructive",
  withdrawn: "outline",
};

const DAY = 24 * 60 * 60 * 1000;
/** Days after applying (or last following up) with no news before we suggest a follow-up. */
export const FOLLOW_UP_AFTER_DAYS = 7;

/** UTC midnight of the day `ms` falls on. Days are stored and compared in UTC. */
export function startOfDay(ms: number) {
  const d = new Date(ms);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** A stored day for an `<input type="date">` value. */
export function toDateInput(ms: number | undefined) {
  return ms === undefined ? "" : new Date(ms).toISOString().slice(0, 10);
}

/** An `<input type="date">` value as a stored day: null when empty, undefined when invalid. */
export function fromDateInput(value: string): number | null | undefined {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(ms) ? undefined : ms;
}

const dayFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC" });

export function formatDay(ms: number) {
  return dayFormat.format(ms);
}

/** "today", "tomorrow", "in 3 days", "2 days ago". */
export function relativeDay(ms: number, now: number) {
  const diff = Math.round((startOfDay(ms) - startOfDay(now)) / DAY);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff === -1) return "yesterday";
  return diff > 0 ? `in ${diff} days` : `${-diff} days ago`;
}

export type Reminder = {
  applicationId: string;
  jobId: string;
  kind: "follow_up" | "next_step" | "overdue";
  title: string;
  detail: string;
  /** Sort key: smaller is more urgent. */
  urgency: number;
};

const roleName = (a: ApplicationRow) =>
  `${a.jobTitle ?? "A role"}${a.company ? ` at ${a.company}` : ""}`;

/**
 * Reminders for the board: upcoming next steps (interviews) in the coming week,
 * next steps whose day has passed, and applications that have sat at "applied"
 * for a week or more without news or a follow-up.
 */
export function remindersFor(apps: readonly ApplicationRow[], now: number): Reminder[] {
  const today = startOfDay(now);
  const reminders: Reminder[] = [];
  for (const a of apps) {
    const open = a.status !== "rejected" && a.status !== "withdrawn";
    if (open && a.nextStepAt !== undefined) {
      const days = Math.round((startOfDay(a.nextStepAt) - today) / DAY);
      const step = a.nextStep || (a.status === "interviewing" ? "Interview" : "Next step");
      if (days >= 0 && days <= 7) {
        reminders.push({
          applicationId: a._id,
          jobId: a.jobId,
          kind: "next_step",
          title: `${step} ${relativeDay(a.nextStepAt, now)}`,
          detail: `${roleName(a)} · ${formatDay(a.nextStepAt)}`,
          urgency: days,
        });
      } else if (days < 0 && days >= -14) {
        reminders.push({
          applicationId: a._id,
          jobId: a.jobId,
          kind: "overdue",
          title: `${step} was ${relativeDay(a.nextStepAt, now)}: how did it go?`,
          detail: `${roleName(a)} · update its status or set the next step`,
          urgency: 10,
        });
      }
    }
    if (a.status === "applied" && a.appliedAt !== undefined) {
      const since = Math.max(a.appliedAt, a.followedUpAt ?? 0);
      const days = Math.floor((today - startOfDay(since)) / DAY);
      if (days >= FOLLOW_UP_AFTER_DAYS) {
        reminders.push({
          applicationId: a._id,
          jobId: a.jobId,
          kind: "follow_up",
          title: `No reply in ${days} days: follow up`,
          detail: `${roleName(a)} · ${a.followedUpAt ? "last followed up" : "applied"} ${formatDay(since)}`,
          urgency: 20 - Math.min(days, 9),
        });
      }
    }
  }
  return reminders.sort((x, y) => x.urgency - y.urgency);
}

export type PipelineStats = {
  total: number;
  counts: Record<ApplicationStatus, number>;
  /** Applications that were actually sent. */
  submitted: number;
  /** Submitted applications that heard back (an interview, offer or rejection). */
  responded: number;
  /** responded / submitted, 0-100, or null before anything was sent. */
  responseRate: number | null;
  /** Interviews or offers per submitted application, 0-100, or null. */
  interviewRate: number | null;
};

export function pipelineStats(apps: readonly ApplicationRow[]): PipelineStats {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<ApplicationStatus, number>;
  let submitted = 0;
  for (const a of apps) {
    counts[a.status] += 1;
    if (a.status !== "saved" && (a.status !== "withdrawn" || a.appliedAt !== undefined)) submitted += 1;
  }
  const responded = counts.interviewing + counts.offer + counts.rejected;
  const interviewed = counts.interviewing + counts.offer;
  const pct = (n: number) => (submitted ? Math.round((n / submitted) * 100) : null);
  return {
    total: apps.length,
    counts,
    submitted,
    responded,
    responseRate: pct(responded),
    interviewRate: pct(interviewed),
  };
}

/** Stats and reminders for the board, as of now. */
export function boardSummary(apps: readonly ApplicationRow[]) {
  const now = Date.now();
  return { now, stats: pipelineStats(apps), reminders: remindersFor(apps, now) };
}