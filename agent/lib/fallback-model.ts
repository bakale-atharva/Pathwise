import type { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { APICallError } from "ai";
import type { EveLanguageModel } from "eve";

type Model = ReturnType<ReturnType<typeof createOpenAICompatible>>;
type CallOptions = Parameters<Model["doGenerate"]>[0];

/**
 * Worth trying the next model: rate limited (429, e.g. a free daily cap),
 * too large for a free per-minute token limit (413), refused (404:
 * OpenRouter's $0 price cap found no free endpoint), or the
 * provider is down (5xx), or Groq rejected the model's own output because it
 * called a tool that doesn't exist (400 "tool call validation failed"; another
 * model may get it right). Anything else, like a bad request, is a real error.
 */
function shouldFallBack(error: unknown): boolean {
  if (!APICallError.isInstance(error)) return false;
  const status = error.statusCode ?? 0;
  if (status === 400 && /tool call validation failed/i.test(error.message + (error.responseBody ?? ""))) {
    return true;
  }
  // 413: too large for this model's free per-minute token limit (Groq's free
  // plan allows 8K tokens a minute); a model with a bigger window may take it.
  return status === 429 || status === 413 || status === 404 || status >= 500;
}

async function firstThatAnswers<T>(models: readonly Model[], call: (m: Model) => PromiseLike<T>): Promise<T> {
  let lastError: unknown;
  for (const model of models) {
    try {
      return await call(model);
    } catch (error) {
      lastError = error;
      if (!shouldFallBack(error)) throw error;
      console.warn(`[model] ${model.provider}/${model.modelId} unavailable, trying the next free model.`);
    }
  }
  throw lastError;
}

/**
 * One model made of several: each call goes to the first model that answers.
 * Streaming falls through too, since rate limits fail before the stream starts.
 */
export function fallbackModel(models: readonly Model[]): EveLanguageModel {
  const [first] = models;
  if (!first) throw new Error("fallbackModel needs at least one model.");
  if (models.length === 1) return first;

  // The full AI SDK model shape (the SDK reads supportedUrls), which is wider
  // than eve's EveLanguageModel type.
  const model = {
    specificationVersion: first.specificationVersion,
    provider: first.provider,
    modelId: models.map((m) => m.modelId).join(" | "),
    get supportedUrls() {
      return first.supportedUrls;
    },
    doGenerate: (options: CallOptions) => firstThatAnswers(models, (m) => m.doGenerate(options)),
    doStream: (options: CallOptions) => firstThatAnswers(models, (m) => m.doStream(options)),
  };
  return model;
}
