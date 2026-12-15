import { ConvexError, type Infer } from "convex/values";
import type { QueryCtx } from "../_generated/server";
import type { salaryRange, UserSkill } from "../validators";

type SalaryRange = Infer<typeof salaryRange>;

/**
 * Agent-facing functions take the Clerk user id (the eve agent's principalId)
 * and resolve the candidate here, so every read and write is scoped to them.
 */
export async function userByClerkId(ctx: QueryCtx, clerkUserId: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
    .unique();
}

export async function requireUser(ctx: QueryCtx, clerkUserId: string) {
  const user = await userByClerkId(ctx, clerkUserId);
  if (!user) throw new Error("No candidate profile for this user yet.");
  return user;
}

const MAX_SKILLS = 50;
const MAX_SALARY = 1e12;

/**
 * Trims and dedupes skills (case-insensitively, first one wins) and checks
 * years. Throws a ConvexError the UI can show.
 */
export function cleanSkills(skills: UserSkill[]): UserSkill[] {
  const seen = new Set<string>();
  const out: UserSkill[] = [];
  for (const skill of skills) {
    const name = skill.name.trim();
    if (!name) continue;
    if (name.length > 60) throw new ConvexError(`"${name.slice(0, 20)}…" is too long for a skill name.`);
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (skill.years !== undefined && (!Number.isFinite(skill.years) || skill.years < 0 || skill.years > 60)) {
      throw new ConvexError(`Years for ${name} must be between 0 and 60.`);
    }
    out.push({ name, level: skill.level, ...(skill.years === undefined ? {} : { years: skill.years }) });
  }
  if (out.length > MAX_SKILLS) throw new ConvexError(`List at most ${MAX_SKILLS} skills.`);
  return out;
}

/** Checks a salary expectation: a 3-letter currency, 0 ≤ min ≤ max. */
export function cleanSalary(salary: SalaryRange): SalaryRange {
  const currency = salary.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new ConvexError("Use a 3-letter currency code, like INR or USD.");
  const { min, max } = salary;
  if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max > MAX_SALARY) {
    throw new ConvexError("Enter a salary range in whole amounts.");
  }
  if (min > max) throw new ConvexError("The minimum salary can't be more than the maximum.");
  return { min, max, currency };
}
