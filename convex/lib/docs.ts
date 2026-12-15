import { v } from "convex/values";
import schema from "../schema";
import { employmentType, remoteType, seniority } from "../validators";

// Document validators (table fields + system fields) for `returns:` validators.

export const userDoc = v.object({
  ...schema.tables.users.validator.fields,
  _id: v.id("users"),
  _creationTime: v.number(),
});

export const resumeDoc = v.object({
  ...schema.tables.resumes.validator.fields,
  _id: v.id("resumes"),
  _creationTime: v.number(),
});

export const companyDoc = v.object({
  ...schema.tables.companies.validator.fields,
  _id: v.id("companies"),
  _creationTime: v.number(),
});

export const jobDoc = v.object({
  ...schema.tables.jobs.validator.fields,
  _id: v.id("jobs"),
  _creationTime: v.number(),
});

/** A job with its company joined in. */
export const jobWithCompany = v.object({
  ...jobDoc.fields,
  company: v.union(v.null(), companyDoc),
});

export const jobMatchDoc = v.object({
  ...schema.tables.jobMatches.validator.fields,
  _id: v.id("jobMatches"),
  _creationTime: v.number(),
});

export const applicationDoc = v.object({
  ...schema.tables.applications.validator.fields,
  _id: v.id("applications"),
  _creationTime: v.number(),
});

export const coverLetterDoc = v.object({
  ...schema.tables.coverLetters.validator.fields,
  _id: v.id("coverLetters"),
  _creationTime: v.number(),
});

export const resumeSuggestionDoc = v.object({
  ...schema.tables.resumeSuggestions.validator.fields,
  _id: v.id("resumeSuggestions"),
  _creationTime: v.number(),
});

// ---------- Composed results ----------

/** A stored match joined with a job summary and company. */
export const topMatch = v.object({
  ...jobMatchDoc.fields,
  job: v.object({
    _id: v.id("jobs"),
    title: v.string(),
    location: v.string(),
    remoteType,
    seniority,
    employmentType,
    salaryMin: v.optional(v.number()),
    salaryMax: v.optional(v.number()),
    currency: v.optional(v.string()),
  }),
  company: v.union(v.null(), v.object({ name: v.string(), industry: v.string() })),
});

/**
 * What a match rescore did. `semantic` is false when the free embedding model
 * was unavailable (usually its daily cap), so jobs were scored on hard fit only
 * and kept their last Meaning score.
 */
export const recomputeResult = v.object({ matched: v.number(), semantic: v.boolean() });

/** A job found by vector search, with its similarity to the candidate. */
export const similarJob = v.object({
  jobId: v.id("jobs"),
  title: v.string(),
  company: v.union(v.null(), v.string()),
  location: v.string(),
  remoteType,
  seniority,
  similarity: v.number(), // raw cosine similarity, -1..1
  similarityPercent: v.number(), // 0-100
  skillScore: v.number(),
  matchedSkills: v.array(v.string()),
  missingSkills: v.array(v.string()),
});

export const applicationWithJob = v.object({
  ...applicationDoc.fields,
  jobTitle: v.union(v.null(), v.string()),
  company: v.union(v.null(), v.string()),
});

export const coverLetterWithJob = v.object({
  ...coverLetterDoc.fields,
  jobTitle: v.union(v.null(), v.string()),
});
