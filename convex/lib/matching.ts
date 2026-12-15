import type { Doc } from "../_generated/dataModel";
import type { Seniority, SkillLevel } from "../validators";

/**
 * Rule-based fit between a candidate and a job: deterministic, no API calls.
 * Embedding similarity (see embeddings.ts) captures meaning; this captures the
 * hard facts a recruiter checks: skills, seniority, location.
 */

type Profile = Pick<
  Doc<"users">,
  "skills" | "yearsExperience" | "remotePreference" | "preferredLocations" | "targetRoles"
>;
type Job = Pick<
  Doc<"jobs">,
  "skills" | "seniority" | "minYearsExperience" | "remoteType" | "location" | "title"
>;

export type SkillMatch = {
  skillScore: number; // 0-100
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
};

const LEVEL_WEIGHT: Record<SkillLevel, number> = {
  beginner: 0.4,
  intermediate: 0.7,
  advanced: 0.9,
  expert: 1,
};

const SENIORITY_YEARS: Record<Seniority, number> = {
  intern: 0,
  junior: 0,
  mid: 2,
  senior: 5,
  lead: 8,
};

export function normalizeSkill(name: string) {
  return name.trim().toLowerCase();
}

function words(text: string) {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((w) => w.length > 2),
  );
}

/**
 * How well a job title matches the candidate's target roles, 0-1: the best
 * share of a target role's words that appear in the title.
 */
export function targetRoleFit(title: string, targetRoles: string[]) {
  const titleWords = words(title);
  let fit = 0;
  for (const role of targetRoles) {
    const rw = words(role);
    const overlap = [...rw].filter((w) => titleWords.has(w)).length;
    fit = Math.max(fit, rw.size ? overlap / rw.size : 0);
  }
  return fit;
}

export function scoreMatch(user: Profile, job: Job): SkillMatch {
  const reasons: string[] = [];

  // 1. Skills (60%): share of the job's skills the candidate has, weighted by level.
  const userSkills = new Map(user.skills.map((s) => [normalizeSkill(s.name), s.level]));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  let skillPoints = 0;
  for (const skill of job.skills) {
    const level = userSkills.get(normalizeSkill(skill));
    if (level) {
      matchedSkills.push(skill);
      skillPoints += LEVEL_WEIGHT[level];
    } else {
      missingSkills.push(skill);
    }
  }
  const skillFit = job.skills.length ? skillPoints / job.skills.length : 0.5;
  reasons.push(`Has ${matchedSkills.length} of ${job.skills.length} listed skills.`);

  // 2. Experience (20%): full marks when the candidate meets the bar, scaled below it,
  // and a small penalty when they are far more senior than the role.
  const needed = Math.max(job.minYearsExperience, SENIORITY_YEARS[job.seniority]);
  let expFit: number;
  if (user.yearsExperience >= needed) {
    expFit = user.yearsExperience - needed > 6 ? 0.7 : 1;
    reasons.push(`Experience meets the ${job.seniority} bar (${needed}+ yrs).`);
  } else {
    expFit = needed === 0 ? 1 : Math.max(0, user.yearsExperience / needed);
    reasons.push(
      `Role asks for ${needed}+ yrs; candidate has ${user.yearsExperience}.`,
    );
  }

  // 3. Work arrangement and location (10%).
  let placeFit = 0.3;
  const preferred = user.preferredLocations.map((l) => l.toLowerCase());
  const inPreferredCity = preferred.some((l) => job.location.toLowerCase().includes(l));
  if (job.remoteType === "remote" && user.remotePreference !== "onsite") placeFit = 1;
  else if (user.remotePreference === "any" || user.remotePreference === job.remoteType)
    placeFit = inPreferredCity || job.remoteType === "remote" ? 1 : 0.6;
  else if (inPreferredCity) placeFit = 0.7;
  if (placeFit >= 0.7) reasons.push(`Work setup fits (${job.remoteType}, ${job.location}).`);

  // 4. Title vs target roles (10%).
  const roleFit = targetRoleFit(job.title, user.targetRoles);
  if (roleFit >= 0.5) reasons.push("Title matches a target role.");

  const skillScore = Math.round(
    100 * (0.6 * skillFit + 0.2 * expFit + 0.1 * placeFit + 0.1 * roleFit),
  );
  return { skillScore, matchedSkills, missingSkills, reasons };
}

/** Maps cosine similarity (-1..1) to a 0-100 percentage. */
export function similarityToPercent(similarity: number) {
  return Math.round(Math.max(0, Math.min(1, similarity)) * 100);
}

/** Blended score: meaning (embeddings) and explicit fit (skills etc.). */
export function blendScore(semanticScore: number | undefined, skillScore: number) {
  if (semanticScore === undefined) return skillScore;
  return Math.round(0.6 * semanticScore + 0.4 * skillScore);
}
