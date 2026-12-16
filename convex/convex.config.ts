import { defineApp } from "convex/server";
import { v } from "convex/values";

// Env vars this backend expects, validated at deploy time. Set the values per
// deployment with `npx convex env set NAME` (never commit them).
const app = defineApp({
  env: {
    // Clerk Frontend API URL, used by auth.config.ts.
    CLERK_FRONTEND_API_URL: v.string(),
    // OpenRouter key, used for free embedding models (embeddings.ts).
    OPENROUTER_API_KEY: v.string(),
    // Shared secret the eve agent sends with every agentApi call.
    AGENT_API_SECRET: v.string(),
    // Shared secret the Next.js server sends with every employerJobs call
    // (lib/employer.ts), separate from the agent's.
    EMPLOYER_API_SECRET: v.string(),
  },
});

export default app;
