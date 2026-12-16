import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  applicationStatus,
  companySize,
  coverLetterStatus,
  educationEntry,
  EMBEDDING_DIMENSIONS,
  employmentType,
  experienceEntry,
  jobStatus,
  letterVoice,
  projectEntry,
  remotePreference,
  remoteType,
  resumeSection,
  salaryRange,
  seniority,
  suggestionStatus,
  userSkill,
} from "./validators";

export default defineSchema({
  // A candidate. `clerkUserId` is the Clerk user id (the JWT `subject`, and the
  // eve agent's `principalId`).
  users: defineTable({
    clerkUserId: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    headline: v.string(),
    location: v.string(),
    yearsExperience: v.number(),
    summary: v.string(),
    skills: v.array(userSkill),
    targetRoles: v.array(v.string()),
    preferredLocations: v.array(v.string()),
    remotePreference,
    salaryExpectation: v.optional(salaryRange),
    openToWork: v.boolean(),
    letterVoice: v.optional(letterVoice),
  }).index("by_clerkUserId", ["clerkUserId"]),

  resumes: defineTable({
    userId: v.id("users"),
    title: v.string(),
    isPrimary: v.boolean(),
    summary: v.string(),
    experience: v.array(experienceEntry),
    education: v.array(educationEntry),
    projects: v.array(projectEntry),
    skills: v.array(v.string()),
    certifications: v.optional(v.array(v.string())),
    updatedAt: v.number(),
    // Set on a copy tailored to one job: the job, and the resume it was copied
    // from. A resume without `jobId` is a base resume.
    jobId: v.optional(v.id("jobs")),
    baseResumeId: v.optional(v.id("resumes")),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_jobId", ["userId", "jobId"]),

  companies: defineTable({
    name: v.string(),
    industry: v.string(),
    size: companySize,
    website: v.optional(v.string()),
    about: v.string(),
    headquarters: v.string(),
    // The Clerk organization that owns this company profile and posts its jobs
    // (see employerJobs.ts). Seeded companies have none.
    clerkOrgId: v.optional(v.string()),
  })
    .index("by_name", ["name"])
    .index("by_clerkOrgId", ["clerkOrgId"]),

  jobs: defineTable({
    companyId: v.id("companies"),
    title: v.string(),
    location: v.string(),
    remoteType,
    employmentType,
    seniority,
    salaryMin: v.optional(v.number()),
    salaryMax: v.optional(v.number()),
    currency: v.optional(v.string()),
    description: v.string(),
    requirements: v.array(v.string()),
    niceToHave: v.array(v.string()),
    // Normalized lowercase skill names, used by the skill-overlap score.
    skills: v.array(v.string()),
    minYearsExperience: v.number(),
    postedAt: v.number(),
    status: jobStatus,
    applyUrl: v.optional(v.string()),
    // Title, description, skills and requirements in one string, for keyword
    // search (see lib/embeddingText.ts jobSearchText). Optional so older rows
    // stay valid; anything that writes a job sets it.
    searchText: v.optional(v.string()),
    // The Clerk user (the Convex token's subject) who posted the listing from
    // /team/jobs, so they can open and close it without being an org admin.
    // Optional: seeded jobs and listings posted before this existed have none,
    // and only admins can open or close those.
    postedByClerkUserId: v.optional(v.string()),
  })
    .index("by_status_postedAt", ["status", "postedAt"])
    // A company's jobs, newest first (the employer's /team/jobs list). Also
    // serves lookups by companyId alone.
    .index("by_companyId_postedAt", ["companyId", "postedAt"])
    // The /jobs feed: newest open jobs narrowed by one filter (see jobs.feed).
    .index("by_status_remoteType_postedAt", ["status", "remoteType", "postedAt"])
    .index("by_status_seniority_postedAt", ["status", "seniority", "postedAt"])
    .index("by_status_employmentType_postedAt", ["status", "employmentType", "postedAt"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["status", "remoteType", "seniority", "employmentType"],
    }),

  // Vectors live in their own tables so normal reads never load them.
  jobEmbeddings: defineTable({
    jobId: v.id("jobs"),
    embedding: v.array(v.float64()),
    // Copied from the job so vector search can filter on them.
    status: jobStatus,
    remoteType,
    seniority,
    model: v.string(),
    textHash: v.string(),
  })
    .index("by_jobId", ["jobId"])
    .vectorIndex("by_embedding", {
      vectorField: "embedding",
      dimensions: EMBEDDING_DIMENSIONS,
      filterFields: ["status", "remoteType", "seniority"],
    }),

  profileEmbeddings: defineTable({
    userId: v.id("users"),
    embedding: v.array(v.float64()),
    model: v.string(),
    textHash: v.string(),
    updatedAt: v.number(),
  }).index("by_userId", ["userId"]),

  // How well a job fits a candidate. `score` blends meaning (embedding cosine
  // similarity) with explicit skill/seniority/location fit.
  jobMatches: defineTable({
    userId: v.id("users"),
    jobId: v.id("jobs"),
    score: v.number(), // 0-100, blended
    semanticScore: v.optional(v.number()), // 0-100, from `similarity`
    similarity: v.optional(v.number()), // raw cosine similarity, -1..1
    skillScore: v.number(), // 0-100, rule-based
    matchedSkills: v.array(v.string()),
    missingSkills: v.array(v.string()),
    reasons: v.array(v.string()),
    computedAt: v.number(),
  })
    .index("by_userId_score", ["userId", "score"])
    .index("by_userId_jobId", ["userId", "jobId"]),

  applications: defineTable({
    userId: v.id("users"),
    jobId: v.id("jobs"),
    status: applicationStatus,
    appliedAt: v.optional(v.number()),
    notes: v.optional(v.string()),
    updatedAt: v.number(),
    // What happens next (e.g. "Onsite with the team") and when, as a UTC-midnight day.
    nextStep: v.optional(v.string()),
    nextStepAt: v.optional(v.number()),
    // When the user last followed up, so the "follow up" reminder can rest.
    followedUpAt: v.optional(v.number()),
  })
    .index("by_userId_status", ["userId", "status"])
    .index("by_userId_jobId", ["userId", "jobId"]),

  coverLetters: defineTable({
    userId: v.id("users"),
    jobId: v.id("jobs"),
    resumeId: v.optional(v.id("resumes")),
    content: v.string(),
    tone: v.optional(v.string()),
    status: coverLetterStatus,
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_jobId", ["userId", "jobId"]),

  resumeSuggestions: defineTable({
    userId: v.id("users"),
    resumeId: v.id("resumes"),
    jobId: v.optional(v.id("jobs")),
    section: resumeSection,
    original: v.optional(v.string()),
    suggested: v.string(),
    reason: v.string(),
    status: suggestionStatus,
    createdAt: v.number(),
  })
    .index("by_resumeId_status", ["resumeId", "status"])
    .index("by_userId", ["userId"]),
});
