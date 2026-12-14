import {
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import { db, uid, timestamp, Store } from "./store";
import type { LlmCall } from "./types";
export type FaultMode = "none" | "primary" | "all";
export const primaryModel = () =>
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const fallbackModel = () =>
  process.env.GEMINI_FALLBACK_MODEL || "gemini-3.1-flash-lite";
const lastRequest = new Map<string, number>();
export function modelPrice(model: string) {
  if (model.includes("3.5-flash-lite")) return { input: 0.3, output: 2.5 };
  if (model.includes("3.6-flash")) return { input: 0.75, output: 3.75 };
  // Unknown models must not receive fabricated estimates.
  return null;
}
export function estimateCost(model: string, input: number, output: number) {
  const rate = modelPrice(model);
  return rate ? (input * rate.input + output * rate.output) / 1000000 : 0;
}
function cleanError(error: unknown) {
  let message = error instanceof Error ? error.message : "Model request failed";
  if (process.env.GEMINI_API_KEY)
    message = message.replaceAll(process.env.GEMINI_API_KEY, "[redacted]");
  return message.replace(/key=[^&\s"']+/gi, "key=[redacted]").slice(0, 400);
}
export async function callModel(
  params: GenerateContentParameters,
  purpose: string,
  leadId: string | null = null,
  store = db,
  injected = false,
) {
  const minInterval = Number(process.env.GEMINI_MIN_INTERVAL_MS || 0);
  if (!injected && minInterval > 0) {
    const wait = Math.max(
      0,
      (lastRequest.get(params.model) || 0) + minInterval - Date.now(),
    );
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequest.set(params.model, Date.now());
  }
  const started = Date.now();
  const entry: LlmCall = {
    id: uid(),
    lead_id: leadId,
    model: params.model,
    purpose,
    input_tokens: 0,
    output_tokens: 0,
    latency_ms: 0,
    estimated_cost_usd: 0,
    actual_cost_usd: process.env.GEMINI_BILLING_TIER === "free" ? 0 : null,
    success: false,
    error: "",
    created_at: timestamp(),
  };
  try {
    if (injected) throw new Error("Injected model failure (demo control)");
    if (!process.env.GEMINI_API_KEY)
      throw new Error("GEMINI_API_KEY is not configured");
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await client.models.generateContent({
      ...params,
      config: {
        ...params.config,
        httpOptions: {
          timeout: 18000,
          retryOptions: { attempts: 1 },
          ...params.config?.httpOptions,
        },
      },
    });
    entry.input_tokens = response.usageMetadata?.promptTokenCount ?? 0;
    entry.output_tokens =
      (response.usageMetadata?.candidatesTokenCount ?? 0) +
      (response.usageMetadata?.thoughtsTokenCount ?? 0);
    entry.estimated_cost_usd = estimateCost(
      params.model,
      entry.input_tokens,
      entry.output_tokens,
    );
    entry.success = true;
    return response;
  } catch (error) {
    entry.error = cleanError(error);
    throw new Error(entry.error);
  } finally {
    entry.latency_ms = Date.now() - started;
    await store.insert("llm_calls", entry);
  }
}
export async function callWithRecovery(
  params: Omit<GenerateContentParameters, "model">,
  leadId: string,
  store = db,
  fault: FaultMode = "none",
  deadline = Date.now() + 45000,
): Promise<{ response: GenerateContentResponse; model: string }> {
  let last: unknown;
  const models = [primaryModel(), primaryModel(), fallbackModel()];
  for (let i = 0; i < models.length; i++) {
    if (Date.now() > deadline - 2000) break;
    const model = models[i];
    try {
      const response = await callModel(
        {
          ...params,
          model,
          config: {
            ...params.config,
            httpOptions: {
              timeout: Math.min(
                i === 1 ? 10000 : 18000,
                deadline - Date.now() - 1000,
              ),
              retryOptions: { attempts: 1 },
            },
          },
        },
        i === 2 ? "conversation_fallback" : "conversation",
        leadId,
        store,
        fault === "all" || (fault === "primary" && i < 2),
      );
      return { response, model };
    } catch (error) {
      last = error;
      const transient =
        /500|502|503|504|timeout|fetch|injected|network/i.test(String(error)) &&
        !/429/.test(String(error));
      if (i === 0 && !transient) i = 1;
      if (i === 0) await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  throw last ?? new Error("Conversation time budget exceeded");
}
