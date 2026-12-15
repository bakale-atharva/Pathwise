/** Labels and formatting shared by the matches page, job detail and chat cards. */

export const REMOTE_LABELS = { remote: "Remote", hybrid: "Hybrid", onsite: "On-site" } as const;
export const SENIORITY_LABELS = {
  intern: "Intern",
  junior: "Junior",
  mid: "Mid-level",
  senior: "Senior",
  lead: "Lead",
} as const;
export const EMPLOYMENT_LABELS = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  internship: "Internship",
} as const;

export const SKILL_LEVEL_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
} as const;

export type RemoteType = keyof typeof REMOTE_LABELS;
export type Seniority = keyof typeof SENIORITY_LABELS;

export function isRemoteType(value: unknown): value is RemoteType {
  return typeof value === "string" && value in REMOTE_LABELS;
}
export function isSeniority(value: unknown): value is Seniority {
  return typeof value === "string" && value in SENIORITY_LABELS;
}

/** "€60k–80k", "$120k", or null when the job lists no salary. */
export function formatSalary(min?: number, max?: number, currency?: string): string | null {
  if (min === undefined && max === undefined) return null;
  const fmt = (n: number) =>
    new Intl.NumberFormat("en", {
      style: currency ? "currency" : "decimal",
      currency: currency || undefined,
      notation: "compact",
      maximumFractionDigits: 0,
    }).format(n);
  if (min !== undefined && max !== undefined && max !== min) return `${fmt(min)}–${fmt(max)}`;
  return fmt((min ?? max)!);
}

/** How a 0-100 fit score reads in words. */
export function fitLabel(score: number): string {
  if (score >= 75) return "Strong fit";
  if (score >= 55) return "Good fit";
  if (score >= 35) return "Partial fit";
  return "Stretch";
}

/** "just now", "5 min ago", "3 h ago", "2 days ago". */
export function timeAgo(ms: number, now = Date.now()): string {
  const minutes = Math.round((now - ms) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
