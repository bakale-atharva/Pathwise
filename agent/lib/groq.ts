import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * Groq, called directly. Free plan only: Groq can't charge an account that has
 * no payment method, so never add a card or upgrade to the Developer plan for
 * this key. Each free chat model allows 1,000 requests a day (30 a minute),
 * twenty times OpenRouter's free daily cap.
 *
 * Groq has no embedding models; embeddings stay on OpenRouter's free model.
 */

// Free-plan chat models with tool calling (checked 2026-12-15).
const GROQ_FREE_MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b"] as const;

/** Groq's free chat models in preference order, or none without a key. */
export function groqFreeModels() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return [];
  const groq = createOpenAICompatible({
    name: "groq",
    baseURL: "https://api.groq.com/openai/v1",
    apiKey,
    includeUsage: true,
    // The SDK sends earlier reasoning back as `reasoning_content` on assistant
    // messages; Groq rejects that field in requests, so drop it.
    transformRequestBody: (body) => {
      if (!Array.isArray(body.messages)) return body;
      return {
        ...body,
        messages: body.messages.map((message: unknown) => {
          if (!message || typeof message !== "object" || !("reasoning_content" in message)) {
            return message;
          }
          const rest = { ...(message as Record<string, unknown>) };
          delete rest.reasoning_content;
          return rest;
        }),
      };
    },
  });
  return GROQ_FREE_MODELS.map((id) => groq(id));
}
