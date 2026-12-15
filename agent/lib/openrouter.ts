import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * OpenRouter, called directly (not through Vercel AI Gateway).
 * Only free models are allowed, so a misconfiguration can never bill anyone.
 *
 * Free models often hit upstream rate limits (HTTP 429). OpenRouter's `models`
 * field tries each listed model in order, so a busy model falls through to the
 * next one. Every entry is checked to be ":free".
 */
const DEFAULT_FREE_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";

// Free models that answered with tool calls when this was set up (2026-12-15).
const FREE_FALLBACKS = [
  "nvidia/nemotron-3.5-lightning:free",
  "recursive/flint-v1.1:free",
  "z-ai/glm-5.3:free",
];

function assertFree(id: string) {
  if (!id.endsWith(":free")) {
    throw new Error(
      `OpenRouter model "${id}" is not a free model. Only ids ending in ":free" are allowed.`,
    );
  }
}

export function freeModel(id = process.env.OPENROUTER_MODEL || DEFAULT_FREE_MODEL) {
  const models = [id, ...FREE_FALLBACKS.filter((m) => m !== id)];
  models.forEach(assertFree);

  const openrouter = createOpenAICompatible({
    name: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
    includeUsage: true,
    // OpenRouter allows at most 3 entries in `models`. `max_price` of 0 makes
    // OpenRouter refuse (404) any request a free endpoint can't serve, so a
    // paid endpoint is never used, whatever the model id says.
    transformRequestBody: (body) => ({
      ...body,
      models: models.slice(0, 3),
      provider: { max_price: { prompt: 0, completion: 0, request: 0, image: 0 } },
    }),
  });

  return openrouter(id);
}
