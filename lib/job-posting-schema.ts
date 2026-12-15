import { z } from "zod";
import { EMPLOYMENT_LABELS, REMOTE_LABELS, SENIORITY_LABELS } from "@/lib/match-format";

/** The /team/jobs forms: a job listing, and the company profile asked for on the first one. */

export const COMPANY_SIZES = {
  startup: "Startup",
  mid: "Mid-sized",
  enterprise: "Enterprise",
} as const;

const keys = <T extends Record<string, string>>(labels: T) => Object.keys(labels) as [keyof T & string, ...(keyof T & string)[]];

/** "React, TypeScript , ,Node" → ["React", "TypeScript", "Node"] */
const commaList = z
  .string()
  .max(2000)
  .transform((s) =>
    s
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );

/** One item per line, blank lines dropped. */
const lineList = z
  .string()
  .max(12000)
  .transform((s) =>
    s
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*[-*•]\s*/, "").trim())
      .filter(Boolean),
  );

const optionalNumber = (label: string) =>
  z
    .string()
    .trim()
    .transform((s) => s.replace(/[,\s_]/g, ""))
    .refine((s) => s === "" || /^\d+(\.\d+)?$/.test(s), `${label} must be a number.`)
    .transform((s) => (s === "" ? undefined : Number(s)));

const optionalText = z
  .string()
  .trim()
  .transform((s) => (s === "" ? undefined : s));

export const jobPostingForm = z
  .object({
    title: z.string().trim().min(2, "Add a job title.").max(120, "Keep the title under 120 characters."),
    location: z.string().trim().min(2, "Where is the role based?").max(100),
    remoteType: z.enum(keys(REMOTE_LABELS)),
    employmentType: z.enum(keys(EMPLOYMENT_LABELS)),
    seniority: z.enum(keys(SENIORITY_LABELS)),
    minYearsExperience: z.coerce.number().int("Use whole years.").min(0).max(50),
    salaryMin: optionalNumber("Minimum salary"),
    salaryMax: optionalNumber("Maximum salary"),
    currency: z.string().trim().toUpperCase(),
    description: z
      .string()
      .trim()
      .min(30, "Describe the role in at least a couple of sentences.")
      .max(8000, "Keep the description under 8,000 characters."),
    requirements: lineList.refine((r) => r.length > 0, "List at least one requirement."),
    niceToHave: lineList,
    skills: commaList.refine((s) => s.length > 0, "List at least one skill."),
    applyUrl: optionalText,
  })
  .superRefine((form, ctx) => {
    const { salaryMin: min, salaryMax: max } = form;
    if (min !== undefined && max !== undefined && min > max) {
      ctx.addIssue({ code: "custom", message: "The minimum salary can't be more than the maximum." });
    }
    if ((min !== undefined || max !== undefined) && !/^[A-Z]{3}$/.test(form.currency)) {
      ctx.addIssue({ code: "custom", message: "Use a 3-letter currency code, like INR or USD." });
    }
  })
  .transform(({ currency, ...job }) => ({
    ...job,
    currency: job.salaryMin !== undefined || job.salaryMax !== undefined ? currency : undefined,
  }));

export const companyProfileForm = z.object({
  name: z.string().trim().min(2, "Add your company's name.").max(100),
  industry: z.string().trim().min(2, "Add your industry.").max(80),
  size: z.enum(keys(COMPANY_SIZES)),
  website: optionalText,
  about: z.string().trim().max(2000, "Keep the company description under 2,000 characters."),
  headquarters: z.string().trim().min(2, "Where is the company based?").max(100),
});

const one = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
};

/** FormData from the job form → the shape `jobPostingForm` parses. */
export function jobFormInput(form: FormData) {
  return {
    title: one(form, "title"),
    location: one(form, "location"),
    remoteType: one(form, "remoteType"),
    employmentType: one(form, "employmentType"),
    seniority: one(form, "seniority"),
    minYearsExperience: one(form, "minYearsExperience"),
    salaryMin: one(form, "salaryMin"),
    salaryMax: one(form, "salaryMax"),
    currency: one(form, "currency"),
    description: one(form, "description"),
    requirements: one(form, "requirements"),
    niceToHave: one(form, "niceToHave"),
    skills: one(form, "skills"),
    applyUrl: one(form, "applyUrl"),
  };
}

/** FormData from the company fields (prefixed `company`) → the shape `companyProfileForm` parses. */
export function companyFormInput(form: FormData) {
  return {
    name: one(form, "companyName"),
    industry: one(form, "companyIndustry"),
    size: one(form, "companySize"),
    website: one(form, "companyWebsite"),
    about: one(form, "companyAbout"),
    headquarters: one(form, "companyHeadquarters"),
  };
}
