/**
 * Employers post and manage their organization's job listings (/team/jobs).
 *
 * Who the caller is comes from two places:
 * - The person: the Clerk token Convex verifies (`ctx.auth`). Every function
 *   requires it.
 * - Their organization and role: Pathwise's server reads the active Clerk
 *   organization with Clerk's `auth()` and passes `orgId` and `orgRole`
 *   together with EMPLOYER_API_SECRET (see lib/trustedServer.ts), its own
 *   secret, separate from the agent's. A browser can't call these functions
 *   with an org of its choosing, because it doesn't hold the secret. If the
 *   token itself also names an organization, it must be the same one.
 *
 * What each org role may do:
 * - Members (`org:member`, and any custom role): see the org's company profile
 *   and every listing, create or edit the company profile, post new listings,
 *   edit existing ones, and open or close the listings they posted
 *   themselves.
 * - Admins (`org:admin`): all of that, and open or close any listing. Closing
 *   takes a role out of every candidate's feed and matches, so a member can't
 *   close a colleague's. Listings without a recorded poster (posted before
 *   posters were recorded) are admin-only.
 */
import { ConvexError, v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { companyDoc, jobDoc } from "./lib/docs";
import { jobSearchText } from "./lib/embeddingText";
import { blendScore, normalizeSkill, scoreMatch } from "./lib/matching";
import { assertTrustedServer } from "./lib/trustedServer";
import { companySize, employmentType, jobStatus, remoteType, seniority } from "./validators";

// ---------- Caller ----------

/** Sent by Pathwise's server with every call: the secret, and the org it verified with Clerk. */
const caller = { secret: v.string(), orgId: v.string(), orgRole: v.string() };
type Caller = { secret: string; orgId: string; orgRole: string };

const ADMIN_ROLE = "org:admin";

type OrgCaller = { orgId: string; isAdmin: boolean; clerkUserId: string };

/** The org id a Clerk token carries, if any, in any of the shapes it can take. */
function tokenOrgId(identity: Record<string, unknown>): string | undefined {
  const nested = identity.o;
  const fromNested =
    nested && typeof nested === "object" && "id" in nested && typeof nested.id === "string" ? nested.id : undefined;
  const candidates = [identity.org_id, identity["o.id"], fromNested];
  return candidates.find((c): c is string => typeof c === "string" && c.length > 0);
}

/**
 * Checks the server secret, the signed-in user and the org. Throws a
 * ConvexError the UI can show.
 */
async function requireOrgCaller(ctx: QueryCtx, { secret, orgId, orgRole }: Caller): Promise<OrgCaller> {
  assertTrustedServer(secret, "EMPLOYER_API_SECRET");
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Sign in to manage job listings.");
  if (!/^org_[A-Za-z0-9]{1,64}$/.test(orgId) || orgRole.length > 64) {
    throw new ConvexError("Pick an organization to manage its listings.");
  }
  const claimed = tokenOrgId(identity);
  if (claimed !== undefined && claimed !== orgId) {
    throw new ConvexError("Your active organization changed. Reload the page and try again.");
  }
  return { orgId, isAdmin: orgRole === ADMIN_ROLE, clerkUserId: identity.subject };
}

async function companyForOrg(ctx: QueryCtx, orgId: string) {
  return await ctx.db
    .query("companies")
    .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", orgId))
    .unique();
}

/** The job, if it belongs to the org's company; null otherwise (including a missing company). */
async function orgJob(ctx: QueryCtx, orgId: string, jobId: Id<"jobs">) {
  const company = await companyForOrg(ctx, orgId);
  if (!company) return null;
  const job = await ctx.db.get("jobs", jobId);
  if (!job || job.companyId !== company._id) return null;
  return { job, company };
}

/**
 * Whether the caller may open or close the job: org admins any listing,
 * members only one they posted. A listing with no recorded poster is
 * admin-only.
 */
function canChangeStatus(job: Doc<"jobs">, { isAdmin, clerkUserId }: OrgCaller) {
  return isAdmin || (job.postedByClerkUserId !== undefined && job.postedByClerkUserId === clerkUserId);
}

// ---------- Input checks ----------

const MAX_LIST_ITEMS = 30;
const MAX_SKILLS = 30;
const MAX_SALARY = 1e12;

function text(value: string, label: string, { min = 0, max }: { min?: number; max: number }) {
  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw new ConvexError(min <= 1 ? `Add ${label}.` : `${capitalize(label)} needs at least ${min} characters.`);
  }
  if (trimmed.length > max) throw new ConvexError(`Keep ${label} under ${max.toLocaleString("en")} characters.`);
  return trimmed;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** An optional http(s) link: blank means none. */
function optionalUrl(value: string | undefined, label: string) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 500) throw new ConvexError(`Keep the ${label} under 500 characters.`);
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new ConvexError(`The ${label} must be a full link, starting with https://.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new ConvexError(`The ${label} must start with https://.`);
  }
  return url.toString();
}

/** Trims each line, drops empty ones and exact repeats, and bounds the list. */
function lines(items: string[], label: string, maxItems: number, maxLength: number) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const line = item.trim();
    if (!line || seen.has(line)) continue;
    if (line.length > maxLength) {
      throw new ConvexError(`Keep each of the ${label} under ${maxLength} characters.`);
    }
    seen.add(line);
    out.push(line);
  }
  if (out.length > maxItems) throw new ConvexError(`List at most ${maxItems} ${label}.`);
  return out;
}

/** Lowercase, trimmed, deduped skill names, as the matcher and search expect. */
function cleanJobSkills(skills: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const skill of skills) {
    const name = normalizeSkill(skill);
    if (!name || seen.has(name)) continue;
    if (name.length > 60) throw new ConvexError(`"${name.slice(0, 20)}…" is too long for a skill name.`);
    seen.add(name);
    out.push(name);
  }
  if (out.length === 0) throw new ConvexError("List at least one skill.");
  if (out.length > MAX_SKILLS) throw new ConvexError(`List at most ${MAX_SKILLS} skills.`);
  return out;
}

const companyInput = v.object({
  name: v.string(),
  industry: v.string(),
  size: companySize,
  website: v.optional(v.string()),
  about: v.string(),
  headquarters: v.string(),
});

function cleanCompany(input: Infer<typeof companyInput>) {
  return {
    name: text(input.name, "a company name", { min: 2, max: 100 }),
    industry: text(input.industry, "an industry", { min: 2, max: 80 }),
    size: input.size,
    website: optionalUrl(input.website, "company website"),
    about: text(input.about, "the company description", { max: 2000 }),
    headquarters: text(input.headquarters, "a headquarters location", { min: 2, max: 100 }),
  };
}

const jobInput = v.object({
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
  skills: v.array(v.string()),
  minYearsExperience: v.number(),
  applyUrl: v.optional(v.string()),
});

/** The job's editable fields, checked and normalized, with its search text. */
function cleanJob(input: Infer<typeof jobInput>) {
  const { salaryMin, salaryMax } = input;
  for (const amount of [salaryMin, salaryMax]) {
    if (amount !== undefined && (!Number.isFinite(amount) || amount < 0 || amount > MAX_SALARY)) {
      throw new ConvexError("Enter the salary in whole amounts.");
    }
  }
  if (salaryMin !== undefined && salaryMax !== undefined && salaryMin > salaryMax) {
    throw new ConvexError("The minimum salary can't be more than the maximum.");
  }
  const hasSalary = salaryMin !== undefined || salaryMax !== undefined;
  const currency = hasSalary ? input.currency?.trim().toUpperCase() : undefined;
  if (hasSalary && (!currency || !/^[A-Z]{3}$/.test(currency))) {
    throw new ConvexError("Use a 3-letter currency code for the salary, like INR or USD.");
  }
  const years = input.minYearsExperience;
  if (!Number.isInteger(years) || years < 0 || years > 50) {
    throw new ConvexError("Minimum experience must be a whole number of years between 0 and 50.");
  }

  const fields = {
    title: text(input.title, "a job title", { min: 2, max: 120 }),
    location: text(input.location, "a location", { min: 2, max: 100 }),
    remoteType: input.remoteType,
    employmentType: input.employmentType,
    seniority: input.seniority,
    salaryMin,
    salaryMax,
    currency,
    description: text(input.description, "the job description", { min: 30, max: 8000 }),
    requirements: lines(input.requirements, "requirements", MAX_LIST_ITEMS, 300),
    niceToHave: lines(input.niceToHave, "nice-to-haves", MAX_LIST_ITEMS, 300),
    skills: cleanJobSkills(input.skills),
    minYearsExperience: years,
    applyUrl: optionalUrl(input.applyUrl, "application link"),
  };
  if (fields.requirements.length === 0) throw new ConvexError("List at least one requirement.");
  return { ...fields, searchText: jobSearchText(fields) };
}

/** Embeds the job and scores it for candidates, in the background, after it changes. */
async function scheduleRefresh(ctx: MutationCtx, jobId: Id<"jobs">) {
  await ctx.scheduler.runAfter(0, internal.employerJobs.refreshJob, { jobId });
}

// ---------- Queries ----------

const MAX_LISTED = 200;

/** The org's company profile (null until someone creates it) and its listings, newest first. */
export const listMine = query({
  args: caller,
  returns: v.object({
    company: v.union(v.null(), companyDoc),
    jobs: v.array(jobDoc),
    more: v.boolean(),
    isAdmin: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const { orgId, isAdmin } = await requireOrgCaller(ctx, args);
    const company = await companyForOrg(ctx, orgId);
    if (!company) return { company: null, jobs: [], more: false, isAdmin };
    const rows = await ctx.db
      .query("jobs")
      .withIndex("by_companyId_postedAt", (q) => q.eq("companyId", company._id))
      .order("desc")
      .take(MAX_LISTED + 1);
    return { company, jobs: rows.slice(0, MAX_LISTED), more: rows.length > MAX_LISTED, isAdmin };
  },
});

/** The org's company profile, or null if it has none yet (the new-listing form asks for it). */
export const companyMine = query({
  args: caller,
  returns: v.union(v.null(), companyDoc),
  handler: async (ctx, args) => {
    const { orgId } = await requireOrgCaller(ctx, args);
    return await companyForOrg(ctx, orgId);
  },
});

/**
 * One of the org's listings, for the edit page, with whether the caller may
 * open or close it. Null for a job that isn't the org's.
 */
export const getMine = query({
  args: { ...caller, jobId: v.id("jobs") },
  returns: v.union(
    v.null(),
    v.object({ job: jobDoc, company: companyDoc, isAdmin: v.boolean(), canChangeStatus: v.boolean() }),
  ),
  handler: async (ctx, { jobId, ...args }) => {
    const orgCaller = await requireOrgCaller(ctx, args);
    const found = await orgJob(ctx, orgCaller.orgId, jobId);
    if (!found) return null;
    return { ...found, isAdmin: orgCaller.isAdmin, canChangeStatus: canChangeStatus(found.job, orgCaller) };
  },
});

// ---------- Mutations ----------

/**
 * Posts a new open listing for the org. `company` creates the org's company
 * profile the first time; it's required then and ignored afterwards.
 */
export const create = mutation({
  args: { ...caller, company: v.optional(companyInput), job: jobInput },
  returns: v.id("jobs"),
  handler: async (ctx, { company: companyFields, job, ...args }) => {
    const { orgId, clerkUserId } = await requireOrgCaller(ctx, args);
    const fields = cleanJob(job);

    let company = await companyForOrg(ctx, orgId);
    if (!company) {
      if (!companyFields) throw new ConvexError("Add your company's details first.");
      const companyId = await ctx.db.insert("companies", { ...cleanCompany(companyFields), clerkOrgId: orgId });
      company = await ctx.db.get("companies", companyId);
      if (!company) throw new ConvexError("We couldn't save your company. Try again.");
    }

    const jobId = await ctx.db.insert("jobs", {
      ...fields,
      companyId: company._id,
      postedAt: Date.now(),
      status: "open",
      // From the verified Convex token, never from the client.
      postedByClerkUserId: clerkUserId,
    });
    await scheduleRefresh(ctx, jobId);
    return jobId;
  },
});

/** Saves edits to one of the org's listings. The form sends every field, so blank optional ones are cleared. */
export const update = mutation({
  args: { ...caller, jobId: v.id("jobs"), job: jobInput },
  returns: v.null(),
  handler: async (ctx, { jobId, job, ...args }) => {
    const { orgId } = await requireOrgCaller(ctx, args);
    const found = await orgJob(ctx, orgId, jobId);
    if (!found) throw new ConvexError("That listing isn't one of your organization's.");
    // undefined removes an optional field the employer cleared.
    await ctx.db.patch("jobs", jobId, cleanJob(job));
    await scheduleRefresh(ctx, jobId);
    return null;
  },
});

/**
 * Opens or closes one of the org's listings. Admins can change any listing,
 * members only the ones they posted.
 */
export const setStatus = mutation({
  args: { ...caller, jobId: v.id("jobs"), status: jobStatus },
  returns: v.null(),
  handler: async (ctx, { jobId, status, ...args }) => {
    const orgCaller = await requireOrgCaller(ctx, args);
    const found = await orgJob(ctx, orgCaller.orgId, jobId);
    if (!found) throw new ConvexError("That listing isn't one of your organization's.");
    if (!canChangeStatus(found.job, orgCaller)) {
      throw new ConvexError("Only organization admins, or whoever posted it, can open or close this listing.");
    }
    if (found.job.status === status) return null;
    await ctx.db.patch("jobs", jobId, { status });
    await scheduleRefresh(ctx, jobId);
    return null;
  },
});

/**
 * Saves the org's company profile, creating it if the org has none yet. Any
 * member may edit it, as any member can already create it with their first
 * listing. The form sends every field, so a blank website is cleared.
 */
export const updateCompanyMine = mutation({
  args: { ...caller, company: companyInput },
  returns: v.null(),
  handler: async (ctx, { company: input, ...args }) => {
    const { orgId } = await requireOrgCaller(ctx, args);
    const fields = cleanCompany(input);
    const existing = await companyForOrg(ctx, orgId);
    if (!existing) {
      await ctx.db.insert("companies", { ...fields, clerkOrgId: orgId });
      return null;
    }
    // undefined removes a website the employer cleared.
    await ctx.db.patch("companies", existing._id, fields);
    // Each job's embedding text names the company and its industry (see
    // lib/embeddingText.ts jobText); keyword searchText doesn't, so it stays
    // as is. One embedJobs run re-embeds every job whose text changed, which
    // is exactly this org's, so it's scheduled once rather than per job.
    if (fields.name !== existing.name || fields.industry !== existing.industry) {
      await ctx.scheduler.runAfter(0, internal.employerJobs.refreshCompanyJobs, {});
    }
    return null;
  },
});

// ---------- Search and matching upkeep ----------

/**
 * Re-embeds jobs after their company's name or industry changed. Fit scores
 * don't depend on the company, so candidates aren't rescored. The free
 * embedding model can be unavailable; the next match refresh catches up then.
 */
export const refreshCompanyJobs = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    try {
      await ctx.runAction(internal.embeddings.embedJobs, {});
    } catch (error) {
      console.warn("Re-embedding jobs after a company edit failed; the next match refresh retries.", error);
    }
    return null;
  },
});

const MAX_CANDIDATES = 1000;

/**
 * Refreshes a job's embedding (vector search and Meaning scores pick up new
 * and changed jobs from it, and a closed job's copy is marked closed), then
 * rescores the job for every candidate. The free embedding model can be
 * unavailable; candidates are still scored on fit, and the embedding catches
 * up on the next match refresh.
 */
export const refreshJob = internalAction({
  args: { jobId: v.id("jobs") },
  returns: v.null(),
  handler: async (ctx, { jobId }) => {
    try {
      await ctx.runAction(internal.embeddings.embedJobs, {});
    } catch (error) {
      console.warn("Embedding a posted job failed; scoring it on fit only for now.", error);
    }
    await ctx.runMutation(internal.employerJobs.scoreForCandidates, { jobId });
    return null;
  },
});

/**
 * Writes each candidate's match for one job, the way matches.writeMatches
 * does for one candidate: the rule-based fit now, keeping any Meaning score
 * already stored (the next refresh of the candidate's matches updates it).
 * A closed or deleted job's matches are removed.
 */
export const scoreForCandidates = internalMutation({
  args: { jobId: v.id("jobs") },
  returns: v.object({ written: v.number(), removed: v.number() }),
  handler: async (ctx, { jobId }) => {
    const job = await ctx.db.get("jobs", jobId);
    const users = await ctx.db.query("users").take(MAX_CANDIDATES);
    const now = Date.now();
    let written = 0;
    let removed = 0;
    for (const user of users) {
      const existing = await ctx.db
        .query("jobMatches")
        .withIndex("by_userId_jobId", (q) => q.eq("userId", user._id).eq("jobId", jobId))
        .unique();
      if (!job || job.status !== "open") {
        if (existing) {
          await ctx.db.delete("jobMatches", existing._id);
          removed++;
        }
        continue;
      }
      await upsertMatch(ctx, user, job, existing, now);
      written++;
    }
    return { written, removed };
  },
});

async function upsertMatch(
  ctx: MutationCtx,
  user: Doc<"users">,
  job: Doc<"jobs">,
  existing: Doc<"jobMatches"> | null,
  now: number,
) {
  const fit = scoreMatch(user, job);
  const semanticScore = existing?.semanticScore;
  const doc = {
    userId: user._id,
    jobId: job._id,
    score: blendScore(semanticScore, fit.skillScore),
    semanticScore,
    similarity: existing?.similarity,
    skillScore: fit.skillScore,
    matchedSkills: fit.matchedSkills,
    missingSkills: fit.missingSkills,
    reasons: fit.reasons,
    computedAt: now,
  };
  if (existing) await ctx.db.replace("jobMatches", existing._id, doc);
  else await ctx.db.insert("jobMatches", doc);
}
