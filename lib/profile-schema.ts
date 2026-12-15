import { z } from "zod";

/** "React, TypeScript , ,Node" → ["React", "TypeScript", "Node"] */
const list = z
  .string()
  .max(500)
  .transform((s) =>
    s
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 20),
  );

/** The candidate profile form, shared by onboarding and /profile. */
export const candidateProfileForm = z.object({
  headline: z.string().trim().min(2, "Add a short headline").max(120),
  location: z.string().trim().min(2, "Where are you based?").max(80),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  summary: z.string().trim().max(1000).default(""),
  skills: list.refine((s) => s.length > 0, "List at least one skill"),
  targetRoles: list.refine((s) => s.length > 0, "List at least one role you want"),
  preferredLocations: list,
  remotePreference: z.enum(["remote", "hybrid", "onsite", "any"]),
});

export const SKILL_LEVELS = ["beginner", "intermediate", "advanced", "expert"] as const;

/** Currencies offered in the salary picker; any 3-letter code is accepted. */
export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "CAD", "AUD", "SGD", "AED"] as const;

const optionalNumber = (label: string) =>
  z
    .string()
    .trim()
    .transform((s) => s.replace(/[,\s_]/g, ""))
    .refine((s) => s === "" || /^\d+(\.\d+)?$/.test(s), `${label} must be a number.`)
    .transform((s) => (s === "" ? undefined : Number(s)));

const skillRow = z.object({
  name: z.string().trim().max(60, "Keep skill names under 60 characters."),
  level: z.enum(SKILL_LEVELS),
  years: optionalNumber("Years for a skill").refine(
    (n) => n === undefined || n <= 60,
    "Years for a skill must be 60 or less.",
  ),
});

/**
 * The /profile editor: the onboarding fields, but skills as rows with a level
 * and optional years, plus an optional salary expectation (yearly).
 */
export const profileEditForm = candidateProfileForm
  .omit({ skills: true })
  .extend({
    skills: z
      .array(skillRow)
      .transform((rows) => rows.filter((r) => r.name.length > 0))
      .refine((rows) => rows.length > 0, "List at least one skill")
      .refine((rows) => rows.length <= 50, "List at most 50 skills"),
    salaryCurrency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, like INR or USD."),
    salaryMin: optionalNumber("Minimum salary"),
    salaryMax: optionalNumber("Maximum salary"),
  })
  .superRefine((form, ctx) => {
    const { salaryMin: min, salaryMax: max } = form;
    if ((min === undefined) !== (max === undefined)) {
      ctx.addIssue({ code: "custom", message: "Add both a minimum and a maximum salary, or leave both empty." });
    } else if (min !== undefined && max !== undefined && min > max) {
      ctx.addIssue({ code: "custom", message: "The minimum salary can't be more than the maximum." });
    }
  })
  .transform(({ salaryCurrency, salaryMin, salaryMax, ...profile }) => ({
    ...profile,
    salaryExpectation:
      salaryMin !== undefined && salaryMax !== undefined
        ? { min: salaryMin, max: salaryMax, currency: salaryCurrency }
        : undefined,
  }));

/** FormData from the /profile editor → the shape `profileEditForm` parses. */
export function profileFormInput(form: FormData) {
  const all = (key: string) => form.getAll(key).map((value) => (typeof value === "string" ? value : ""));
  const names = all("skillName");
  const levels = all("skillLevel");
  const years = all("skillYears");
  const one = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  return {
    headline: one("headline"),
    location: one("location"),
    yearsExperience: one("yearsExperience"),
    summary: one("summary"),
    targetRoles: one("targetRoles"),
    preferredLocations: one("preferredLocations"),
    remotePreference: one("remotePreference"),
    skills: names.map((name, i) => ({ name, level: levels[i] ?? "", years: years[i] ?? "" })),
    salaryCurrency: one("salaryCurrency"),
    salaryMin: one("salaryMin"),
    salaryMax: one("salaryMax"),
  };
}
