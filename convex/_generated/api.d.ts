/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as agentApi from "../agentApi.js";
import type * as applications from "../applications.js";
import type * as coverLetters from "../coverLetters.js";
import type * as embeddings from "../embeddings.js";
import type * as employerJobs from "../employerJobs.js";
import type * as jobs from "../jobs.js";
import type * as lib_docs from "../lib/docs.js";
import type * as lib_embeddingText from "../lib/embeddingText.js";
import type * as lib_matching from "../lib/matching.js";
import type * as lib_resumeEdits from "../lib/resumeEdits.js";
import type * as lib_resumes from "../lib/resumes.js";
import type * as lib_skillGaps from "../lib/skillGaps.js";
import type * as lib_trustedServer from "../lib/trustedServer.js";
import type * as lib_users from "../lib/users.js";
import type * as matches from "../matches.js";
import type * as resumeSuggestions from "../resumeSuggestions.js";
import type * as resumes from "../resumes.js";
import type * as seed from "../seed.js";
import type * as seedData from "../seedData.js";
import type * as skillGaps from "../skillGaps.js";
import type * as users from "../users.js";
import type * as validators from "../validators.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  agentApi: typeof agentApi;
  applications: typeof applications;
  coverLetters: typeof coverLetters;
  embeddings: typeof embeddings;
  employerJobs: typeof employerJobs;
  jobs: typeof jobs;
  "lib/docs": typeof lib_docs;
  "lib/embeddingText": typeof lib_embeddingText;
  "lib/matching": typeof lib_matching;
  "lib/resumeEdits": typeof lib_resumeEdits;
  "lib/resumes": typeof lib_resumes;
  "lib/skillGaps": typeof lib_skillGaps;
  "lib/trustedServer": typeof lib_trustedServer;
  "lib/users": typeof lib_users;
  matches: typeof matches;
  resumeSuggestions: typeof resumeSuggestions;
  resumes: typeof resumes;
  seed: typeof seed;
  seedData: typeof seedData;
  skillGaps: typeof skillGaps;
  users: typeof users;
  validators: typeof validators;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
