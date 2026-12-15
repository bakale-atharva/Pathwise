import { v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { env, internalAction, internalMutation, internalQuery } from "./_generated/server";
import { jobText, profileText, textHash } from "./lib/embeddingText";
import { similarJob } from "./lib/docs";
import { scoreMatch, similarityToPercent } from "./lib/matching";
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  jobStatus,
  remoteType,
  seniority,
} from "./validators";

/**
 * Embeddings for semantic job matching.
 *
 * Profiles and jobs are turned into text, embedded with a free OpenRouter model,
 * and stored in jobEmbeddings / profileEmbeddings. Vector search over open jobs
 * gives each candidate a cosine similarity per job, stored on jobMatches next
 * to the rule-based skill score.
 *
 * Needs OPENROUTER_API_KEY set on the Convex deployment (declared in
 * convex.config.ts; set with `npx convex env set OPENROUTER_API_KEY`).
 */

const BATCH_SIZE = 16;

/**
 * OpenRouter routing rule: only endpoints that cost nothing. With this, a
 * request that could only be served by a paid endpoint is refused (404)
 * instead of billed, even if the model id were changed by mistake.
 */
const FREE_ONLY = { max_price: { prompt: 0, completion: 0, request: 0, image: 0 } };

type EmbeddingItem = { index: number; embedding: number[] };

/** Checks the response shape at runtime instead of trusting `res.json()`'s `any`. */
function readEmbeddings(body: unknown): EmbeddingItem[] {
  if (typeof body !== "object" || body === null || !("data" in body) || !Array.isArray(body.data)) {
    throw new Error("Embedding response has no data array.");
  }
  return body.data.map((item: unknown): EmbeddingItem => {
    if (
      typeof item === "object" &&
      item !== null &&
      "index" in item &&
      typeof item.index === "number" &&
      "embedding" in item &&
      Array.isArray(item.embedding) &&
      item.embedding.every((n: unknown) => typeof n === "number")
    ) {
      return { index: item.index, embedding: item.embedding };
    }
    throw new Error("Embedding response item is malformed.");
  });
}

async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!EMBEDDING_MODEL.endsWith(":free")) {
    throw new Error(`Embedding model "${EMBEDDING_MODEL}" is not a free model.`);
  }
  // Trim: a value piped in from a shell can carry a trailing newline.
  const apiKey = env.OPENROUTER_API_KEY.trim();
  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const res = await fetch("https://openrouter.ai/api/v1/embeddings", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: EMBEDDING_MODEL, input: batch, provider: FREE_ONLY }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) {
      throw new Error(`Embedding request failed: ${res.status} ${await res.text()}`);
    }
    const items: unknown = await res.json();
    const sorted = readEmbeddings(items).sort((a, b) => a.index - b.index);
    for (const item of sorted) {
      if (item.embedding.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(
          `Expected ${EMBEDDING_DIMENSIONS} dimensions, got ${item.embedding.length}.`,
        );
      }
      vectors.push(item.embedding);
    }
  }
  if (vectors.length !== texts.length) {
    throw new Error(`Asked for ${texts.length} embeddings, got ${vectors.length}.`);
  }
  return vectors;
}

// ---------- Jobs ----------

const jobToEmbed = v.object({
  jobId: v.id("jobs"),
  text: v.string(),
  hash: v.string(),
  status: jobStatus,
  remoteType,
  seniority,
});
type JobToEmbed = Infer<typeof jobToEmbed>;

export const jobsToEmbed = internalQuery({
  args: { force: v.optional(v.boolean()) },
  returns: v.array(jobToEmbed),
  handler: async (ctx, { force }) => {
    const jobs = await ctx.db.query("jobs").take(1000);
    const out = [];
    for (const job of jobs) {
      const company = await ctx.db.get("companies", job.companyId);
      const text = jobText(job, company);
      const hash = textHash(text);
      const existing = await ctx.db
        .query("jobEmbeddings")
        .withIndex("by_jobId", (q) => q.eq("jobId", job._id))
        .unique();
      const fresh =
        existing &&
        existing.textHash === hash &&
        existing.model === EMBEDDING_MODEL &&
        existing.status === job.status;
      if (force || !fresh) {
        out.push({
          jobId: job._id,
          text,
          hash,
          status: job.status,
          remoteType: job.remoteType,
          seniority: job.seniority,
        });
      }
    }
    return out;
  },
});

export const saveJobEmbedding = internalMutation({
  args: {
    jobId: v.id("jobs"),
    embedding: v.array(v.float64()),
    hash: v.string(),
    status: jobStatus,
    remoteType,
    seniority,
  },
  returns: v.null(),
  handler: async (ctx, { jobId, embedding, hash, ...filters }) => {
    const doc = { jobId, embedding, textHash: hash, model: EMBEDDING_MODEL, ...filters };
    const existing = await ctx.db
      .query("jobEmbeddings")
      .withIndex("by_jobId", (q) => q.eq("jobId", jobId))
      .unique();
    if (existing) await ctx.db.replace("jobEmbeddings", existing._id, doc);
    else await ctx.db.insert("jobEmbeddings", doc);
    return null;
  },
});

/** Embeds jobs whose text changed (or all, with force). */
export const embedJobs = internalAction({
  args: { force: v.optional(v.boolean()) },
  returns: v.object({ embedded: v.number() }),
  handler: async (ctx, { force }): Promise<{ embedded: number }> => {
    const todo: JobToEmbed[] = await ctx.runQuery(internal.embeddings.jobsToEmbed, { force });
    if (todo.length === 0) return { embedded: 0 };
    const vectors = await embedTexts(todo.map((t) => t.text));
    for (let i = 0; i < todo.length; i++) {
      const { jobId, hash, status, remoteType, seniority } = todo[i];
      await ctx.runMutation(internal.embeddings.saveJobEmbedding, {
        jobId,
        hash,
        status,
        remoteType,
        seniority,
        embedding: vectors[i],
      });
    }
    return { embedded: todo.length };
  },
});

// ---------- Profiles ----------

export const profileToEmbed = internalQuery({
  args: { userId: v.id("users"), force: v.optional(v.boolean()) },
  returns: v.union(v.null(), v.object({ text: v.string(), hash: v.string() })),
  handler: async (ctx, { userId, force }) => {
    const user = await ctx.db.get("users", userId);
    if (!user) return null;
    const resumes = await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .take(20);
    const primary = resumes.find((r) => r.isPrimary) ?? resumes[0] ?? null;
    const text = profileText(user, primary);
    const hash = textHash(text);
    const existing = await ctx.db
      .query("profileEmbeddings")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
    if (!force && existing && existing.textHash === hash && existing.model === EMBEDDING_MODEL) {
      return null;
    }
    return { text, hash };
  },
});

export const saveProfileEmbedding = internalMutation({
  args: { userId: v.id("users"), embedding: v.array(v.float64()), hash: v.string() },
  returns: v.null(),
  handler: async (ctx, { userId, embedding, hash }) => {
    const doc = { userId, embedding, textHash: hash, model: EMBEDDING_MODEL, updatedAt: Date.now() };
    const existing = await ctx.db
      .query("profileEmbeddings")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
    if (existing) await ctx.db.replace("profileEmbeddings", existing._id, doc);
    else await ctx.db.insert("profileEmbeddings", doc);
    return null;
  },
});

export const getProfileVector = internalQuery({
  args: { userId: v.id("users") },
  returns: v.union(v.null(), v.array(v.float64())),
  handler: async (ctx, { userId }) => {
    const row = await ctx.db
      .query("profileEmbeddings")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
    return row?.embedding ?? null;
  },
});

/** Embeds one candidate's profile (and primary resume) if it changed. */
export const embedProfile = internalAction({
  args: { userId: v.id("users"), force: v.optional(v.boolean()) },
  returns: v.object({ embedded: v.boolean() }),
  handler: async (ctx, { userId, force }) => {
    const input = await ctx.runQuery(internal.embeddings.profileToEmbed, { userId, force });
    if (!input) return { embedded: false };
    const [embedding] = await embedTexts([input.text]);
    await ctx.runMutation(internal.embeddings.saveProfileEmbedding, {
      userId,
      embedding,
      hash: input.hash,
    });
    return { embedded: true };
  },
});

// ---------- Matching ----------

export const jobIdsForEmbeddings = internalQuery({
  args: { ids: v.array(v.id("jobEmbeddings")) },
  returns: v.array(v.union(v.null(), v.id("jobs"))),
  handler: async (ctx, { ids }) => {
    return Promise.all(
      ids.map(async (id) => (await ctx.db.get("jobEmbeddings", id))?.jobId ?? null),
    );
  },
});

/**
 * Vector-searches open jobs with the candidate's profile vector and stores the
 * similarity on jobMatches (blended with the skill score).
 */
export const computeMatches = internalAction({
  args: { userId: v.id("users") },
  returns: v.object({ matched: v.number() }),
  handler: async (ctx, { userId }) => {
    const vector = await ctx.runQuery(internal.embeddings.getProfileVector, { userId });
    if (!vector) throw new Error("This profile has no embedding yet. Run embedProfile first.");
    const results = await ctx.vectorSearch("jobEmbeddings", "by_embedding", {
      vector,
      limit: 256,
      filter: (q) => q.eq("status", "open"),
    });
    const jobIds = await ctx.runQuery(internal.embeddings.jobIdsForEmbeddings, {
      ids: results.map((r) => r._id),
    });
    const similarities: { jobId: Id<"jobs">; similarity: number }[] = [];
    results.forEach((r, i) => {
      const jobId = jobIds[i];
      if (jobId) similarities.push({ jobId, similarity: r._score });
    });
    await ctx.runMutation(internal.matches.writeMatches, { userId, similarities });
    return { matched: similarities.length };
  },
});

export const allUserIds = internalQuery({
  args: {},
  returns: v.array(v.id("users")),
  handler: async (ctx) => (await ctx.db.query("users").take(1000)).map((u) => u._id),
});

/** Embeds every job and profile, then recomputes every candidate's matches. */
export const embedAll = internalAction({
  args: { force: v.optional(v.boolean()) },
  returns: v.object({ jobs: v.number(), profiles: v.number(), users: v.number() }),
  handler: async (ctx, { force }): Promise<{ jobs: number; profiles: number; users: number }> => {
    const { embedded: jobs }: { embedded: number } = await ctx.runAction(
      internal.embeddings.embedJobs,
      { force },
    );
    const userIds: Id<"users">[] = await ctx.runQuery(internal.embeddings.allUserIds, {});
    let profiles = 0;
    for (const userId of userIds) {
      const { embedded } = await ctx.runAction(internal.embeddings.embedProfile, { userId, force });
      if (embedded) profiles++;
      await ctx.runAction(internal.embeddings.computeMatches, { userId });
    }
    return { jobs, profiles, users: userIds.length };
  },
});

type SimilarJob = Infer<typeof similarJob>;

export const loadSimilarJobs = internalQuery({
  args: {
    userId: v.id("users"),
    hits: v.array(v.object({ embeddingId: v.id("jobEmbeddings"), similarity: v.number() })),
  },
  returns: v.array(similarJob),
  handler: async (ctx, { userId, hits }) => {
    const user = await ctx.db.get("users", userId);
    if (!user) return [];
    const out = [];
    for (const hit of hits) {
      const emb = await ctx.db.get("jobEmbeddings", hit.embeddingId);
      if (!emb) continue;
      const job = await ctx.db.get("jobs", emb.jobId);
      if (!job) continue;
      const company = await ctx.db.get("companies", job.companyId);
      const fit = scoreMatch(user, job);
      out.push({
        jobId: job._id,
        title: job.title,
        company: company?.name ?? null,
        location: job.location,
        remoteType: job.remoteType,
        seniority: job.seniority,
        similarity: hit.similarity,
        similarityPercent: similarityToPercent(hit.similarity),
        skillScore: fit.skillScore,
        matchedSkills: fit.matchedSkills,
        missingSkills: fit.missingSkills,
      });
    }
    return out;
  },
});

/**
 * Jobs closest in meaning to a candidate's profile, with a similarity
 * percentage. Live vector search, so it also works for jobs added after the
 * last match run.
 *
 * Run: npx convex run embeddings:similarJobs '{"clerkUserId":"user_...","limit":5}'
 */
export const similarJobs = internalAction({
  args: {
    clerkUserId: v.string(),
    limit: v.optional(v.number()),
    remoteType: v.optional(remoteType),
    seniority: v.optional(seniority),
  },
  returns: v.array(similarJob),
  handler: async (ctx, args): Promise<SimilarJob[]> => {
    const user = await ctx.runQuery(internal.users.getByClerkId, {
      clerkUserId: args.clerkUserId,
    });
    if (!user) throw new Error("No profile for that Clerk user.");
    const vector: number[] | null = await ctx.runQuery(internal.embeddings.getProfileVector, {
      userId: user._id,
    });
    if (!vector) throw new Error("This profile has no embedding yet. Run embedProfile first.");
    const limit = Math.min(Math.max(args.limit ?? 10, 1), 256);
    const extraFilters = Boolean(args.remoteType || args.seniority);
    // Vector-search filters on different fields are OR-ed, so only `status`
    // goes into the search; remoteType/seniority are applied afterwards, over
    // a wider result set so the limit still fills.
    const results = await ctx.vectorSearch("jobEmbeddings", "by_embedding", {
      vector,
      limit: extraFilters ? 256 : limit,
      filter: (q) => q.eq("status", "open"),
    });
    const hits = results.map((r) => ({ embeddingId: r._id, similarity: r._score }));
    const jobs: SimilarJob[] = await ctx.runQuery(internal.embeddings.loadSimilarJobs, {
      userId: user._id,
      hits,
    });
    return jobs
      .filter(
        (j) =>
          (!args.remoteType || j.remoteType === args.remoteType) &&
          (!args.seniority || j.seniority === args.seniority),
      )
      .slice(0, limit);
  },
});
