import { v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { skillLevel, type Seniority, type SkillLevel } from "../validators";
import { normalizeSkill, targetRoleFit } from "./matching";

/**
 * Skill gaps: which skills the candidate's best-fitting roles ask for that
 * they don't have, or have below the level the role implies. Deterministic,
 * no API calls.
 *
 * Jobs list skill names without levels, so the level a role expects comes
 * from its seniority (EXPECTED_LEVEL).
 */

export const EXPECTED_LEVEL: Record<Seniority, SkillLevel> = {
  intern: "beginner",
  junior: "beginner",
  mid: "intermediate",
  senior: "advanced",
  lead: "expert",
};

const LEVEL_RANK: Record<SkillLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
  expert: 3,
};

/** A title counts as a target role when it covers half a target role's words. */
const TARGET_ROLE_FIT = 0.5;
const MAX_GAPS = 15;
const MAX_EXAMPLES = 3;

const gapRole = v.object({
  jobId: v.id("jobs"),
  title: v.string(),
  company: v.union(v.null(), v.string()),
});

export const skillGap = v.object({
  skill: v.string(),
  /** "missing": not on the profile. "below": on it, under the level asked. */
  kind: v.union(v.literal("missing"), v.literal("below")),
  yourLevel: v.union(v.null(), skillLevel),
  /** The highest level any of these roles implies for the skill. */
  levelAsked: skillLevel,
  /** Roles in scope that ask for the skill. */
  roleCount: v.number(),
  topMatchCount: v.number(),
  targetRoleCount: v.number(),
  /** Roles where this is the only gap: closing it clears them completely. */
  unlocks: v.number(),
  /** Skills on the profile that these roles ask for alongside it. */
  relatedYouHave: v.array(v.string()),
  examples: v.array(gapRole),
});

export const skillStrength = v.object({ skill: v.string(), roleCount: v.number() });

export const skillGapReport = v.object({
  hasProfile: v.boolean(),
  targetRoles: v.array(v.string()),
  /** Roles analysed: the top matches plus open roles matching a target role. */
  roleCount: v.number(),
  topMatchCount: v.number(),
  targetRoleCount: v.number(),
  /** Roles with no gaps at all. */
  readyCount: v.number(),
  gaps: v.array(skillGap),
  strengths: v.array(skillStrength),
});

export type SkillGapReport = Infer<typeof skillGapReport>;
type SkillGap = Infer<typeof skillGap>;

export const EMPTY_REPORT: SkillGapReport = {
  hasProfile: false,
  targetRoles: [],
  roleCount: 0,
  topMatchCount: 0,
  targetRoleCount: 0,
  readyCount: 0,
  gaps: [],
  strengths: [],
};

type Job = Pick<Doc<"jobs">, "_id" | "title" | "skills" | "seniority">;

export function buildSkillGapReport<J extends Job>(
  user: Pick<Doc<"users">, "skills" | "targetRoles">,
  jobs: J[],
  topMatchIds: Set<Id<"jobs">>,
  companyName: (job: J) => string | null,
): SkillGapReport {
  const have = new Map(user.skills.map((s) => [normalizeSkill(s.name), s.level]));

  type Acc = Omit<SkillGap, "examples" | "relatedYouHave" | "kind"> & {
    examples: SkillGap["examples"];
    related: Map<string, number>;
  };
  const gaps = new Map<string, Acc>();
  const strengths = new Map<string, number>();
  let topMatchCount = 0;
  let targetRoleCount = 0;
  let roleCount = 0;
  let readyCount = 0;

  for (const job of jobs) {
    const isTop = topMatchIds.has(job._id);
    const isTarget = targetRoleFit(job.title, user.targetRoles) >= TARGET_ROLE_FIT;
    if (!isTop && !isTarget) continue;
    roleCount++;
    if (isTop) topMatchCount++;
    if (isTarget) targetRoleCount++;

    const asked = EXPECTED_LEVEL[job.seniority];
    const skills = [...new Set(job.skills.map(normalizeSkill))];
    const jobGaps = skills.filter((s) => {
      const level = have.get(s);
      return !level || LEVEL_RANK[level] < LEVEL_RANK[asked];
    });
    const jobHave = skills.filter((s) => have.has(s));
    for (const s of jobHave) strengths.set(s, (strengths.get(s) ?? 0) + 1);
    if (jobGaps.length === 0) readyCount++;

    for (const s of jobGaps) {
      let acc = gaps.get(s);
      if (!acc) {
        acc = {
          skill: s,
          yourLevel: have.get(s) ?? null,
          levelAsked: asked,
          roleCount: 0,
          topMatchCount: 0,
          targetRoleCount: 0,
          unlocks: 0,
          examples: [],
          related: new Map(),
        };
        gaps.set(s, acc);
      }
      acc.roleCount++;
      if (isTop) acc.topMatchCount++;
      if (isTarget) acc.targetRoleCount++;
      if (jobGaps.length === 1) acc.unlocks++;
      if (LEVEL_RANK[asked] > LEVEL_RANK[acc.levelAsked]) acc.levelAsked = asked;
      if (acc.examples.length < MAX_EXAMPLES) {
        acc.examples.push({ jobId: job._id, title: job.title, company: companyName(job) });
      }
      for (const r of jobHave) acc.related.set(r, (acc.related.get(r) ?? 0) + 1);
    }
  }

  const ranked = [...gaps.values()]
    .sort(
      (a, b) =>
        b.roleCount - a.roleCount ||
        b.unlocks - a.unlocks ||
        b.topMatchCount - a.topMatchCount ||
        a.skill.localeCompare(b.skill),
    )
    .slice(0, MAX_GAPS)
    .map(({ related, ...gap }) => ({
      ...gap,
      kind: gap.yourLevel ? ("below" as const) : ("missing" as const),
      relatedYouHave: [...related.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([skill]) => skill),
    }));

  return {
    hasProfile: true,
    targetRoles: user.targetRoles,
    roleCount,
    topMatchCount,
    targetRoleCount,
    readyCount,
    gaps: ranked,
    strengths: [...strengths.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
      .map(([skill, count]) => ({ skill, roleCount: count })),
  };
}
