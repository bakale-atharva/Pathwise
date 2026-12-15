import { defineAgent } from "eve";
import { fallbackModel } from "./lib/fallback-model";
import { groqFreeModels } from "./lib/groq";
import { freeModel } from "./lib/openrouter";

// Free models only. Groq's free plan goes first (1,000 requests a day per
// model) and OpenRouter's free models catch anything Groq turns away, which
// leaves OpenRouter's small daily cap for embeddings. Never use a gateway
// string like "openai/...": that routes through Vercel AI Gateway, which is paid.
export default defineAgent({
  model: fallbackModel([...groqFreeModels(), freeModel()]),
  // OpenRouter's free endpoints may serve less than the model's full context;
  // keep this conservative so eve compacts in time.
  modelContextWindowTokens: 128_000,
});
