import { defineAgent } from "eve";
import { freeModel } from "./lib/openrouter";

// Free OpenRouter model only. Never use a gateway string like "openai/...":
// that routes through Vercel AI Gateway, which is paid.
export default defineAgent({
  model: freeModel(),
  // OpenRouter's free endpoints may serve less than the model's full context;
  // keep this conservative so eve compacts in time.
  modelContextWindowTokens: 128_000,
});
