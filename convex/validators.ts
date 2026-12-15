import { v, type Infer } from "convex/values";

// Shared validators, reused by the schema and by function args/returns.

export const skillLevel = v.union(
  v.literal("beginner"),
  v.literal("intermediate"),
  v.literal("advanced"),
  v.literal("expert"),
);

export const remoteType = v.union(
  v.literal("remote"),
  v.literal("hybrid"),
  v.literal("onsite"),
);

export const remotePreference = v.union(remoteType, v.literal("any"));

export const employmentType = v.union(
  v.literal("full_time"),
  v.literal("part_time"),
  v.literal("contract"),
  v.literal("internship"),
);

export const seniority = v.union(
  v.literal("intern"),
  v.literal("junior"),
  v.literal("mid"),
  v.literal("senior"),
  v.literal("lead"),
);

export const jobStatus = v.union(v.literal("open"), v.literal("closed"));

export const companySize = v.union(
  v.literal("startup"),
  v.literal("mid"),
  v.literal("enterprise"),
);

export const applicationStatus = v.union(
  v.literal("saved"),
  v.literal("applied"),
  v.literal("interviewing"),
  v.literal("offer"),
  v.literal("rejected"),
  v.literal("withdrawn"),
);

export const coverLetterStatus = v.union(v.literal("draft"), v.literal("final"));

export const letterTone = v.union(
  v.literal("warm"),
  v.literal("formal"),
  v.literal("concise"),
  v.literal("enthusiastic"),
);

/** How the user wants their cover letters to sound. */
export const letterVoice = v.object({
  tone: letterTone,
  // A few paragraphs the user wrote, so letters can match their style.
  sample: v.optional(v.string()),
});

export const resumeSection = v.union(
  v.literal("summary"),
  v.literal("experience"),
  v.literal("skills"),
  v.literal("projects"),
  v.literal("education"),
);

export const suggestionStatus = v.union(
  v.literal("pending"),
  v.literal("accepted"),
  v.literal("rejected"),
);

export const userSkill = v.object({
  name: v.string(),
  level: skillLevel,
  years: v.optional(v.number()),
});

export const salaryRange = v.object({
  min: v.number(),
  max: v.number(),
  currency: v.string(),
});

export const experienceEntry = v.object({
  company: v.string(),
  title: v.string(),
  location: v.optional(v.string()),
  startDate: v.string(),
  endDate: v.optional(v.string()),
  bullets: v.array(v.string()),
});

export const educationEntry = v.object({
  school: v.string(),
  degree: v.string(),
  field: v.optional(v.string()),
  startDate: v.optional(v.string()),
  endDate: v.optional(v.string()),
  gpa: v.optional(v.string()),
});

export const projectEntry = v.object({
  name: v.string(),
  description: v.string(),
  tech: v.array(v.string()),
  url: v.optional(v.string()),
});

export type SkillLevel = Infer<typeof skillLevel>;
export type RemoteType = Infer<typeof remoteType>;
export type RemotePreference = Infer<typeof remotePreference>;
export type Seniority = Infer<typeof seniority>;
export type UserSkill = Infer<typeof userSkill>;

/** Embedding model: free OpenRouter endpoint, 2048-dim vectors. */
export const EMBEDDING_MODEL = "nvidia/nemotron-3.5-embed-1b:free";
export const EMBEDDING_DIMENSIONS = 2048;
