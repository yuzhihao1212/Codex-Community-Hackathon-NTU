// The only place that talks to a paid model. Powered by @openai/agents over any OpenAI-compatible
// Chat Completions endpoint. Fake mode never reaches this file's network call: callers check fakeMode() first.
import OpenAI from "openai";
import { Agent, OpenAIChatCompletionsModel, Runner } from "@openai/agents";
import type { OutputGuardrail } from "@openai/agents";
import type { z } from "zod";
import { fakeMode, llmSettings, llmTimeoutMs, sampleSite } from "./config.ts";

let day = "";
let callsToday = 0;

export class AiUnavailable extends Error {}

/**
 * Fake answers are for building and testing. A deployed site must never serve them as real, so production
 * refuses them. The one way in is SAMPLE_SITE=true: a demo site set up on purpose, where every answer is
 * still labelled as a sample (`source: "fake"`).
 */
export function assertFakeAllowed(): void {
  if (fakeMode() && process.env.NODE_ENV === "production" && !sampleSite()) {
    throw new AiUnavailable("Fake mode can't run in production. Set FAKE_AI=false and the LLM_ settings, or SAMPLE_SITE=true for a demo site.");
  }
}

function consumeDailyCall(): void {
  const { dailyCallCap } = llmSettings();
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) [day, callsToday] = [today, 0];
  if (callsToday >= dailyCallCap) throw new AiUnavailable("Daily AI call cap reached");
  callsToday++;
}

/** Strips optional ```json fences returned by some OpenAI-compatible providers. */
function stripCodeFence(content: string): string {
  return content.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, "");
}

/**
 * Normalises Chat Completions JSON responses so both real OpenAI-compatible providers and minimal
 * test stubs (`{ choices: [{ message: { content } }] }` without a JSON content-type header) work.
 */
async function normaliseChatResponse(res: Response, model: string): Promise<Response> {
  const rawText = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return new Response(rawText, { status: res.status, headers: res.headers });
  }
  const choices = Array.isArray(parsed.choices) ? parsed.choices : null;
  if (!choices) return new Response(rawText, { status: res.status, headers: res.headers });

  const normalisedChoices = choices.map((c, index) => {
    const item = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
    const msg = (item.message && typeof item.message === "object" ? item.message : {}) as Record<string, unknown>;
    const content = typeof msg.content === "string" ? stripCodeFence(msg.content) : msg.content;
    return {
      index: typeof item.index === "number" ? item.index : index,
      finish_reason: typeof item.finish_reason === "string" ? item.finish_reason : "stop",
      ...item,
      message: {
        role: typeof msg.role === "string" ? msg.role : "assistant",
        ...msg,
        content,
      },
    };
  });

  const payload = {
    id: typeof parsed.id === "string" ? parsed.id : `chatcmpl-${Date.now()}`,
    object: typeof parsed.object === "string" ? parsed.object : "chat.completion",
    created: typeof parsed.created === "number" ? parsed.created : Math.floor(Date.now() / 1000),
    model: typeof parsed.model === "string" ? parsed.model : model,
    ...parsed,
    choices: normalisedChoices,
  };
  return new Response(JSON.stringify(payload), {
    status: res.status,
    headers: { "content-type": "application/json" },
  });
}

/**
 * Wraps globalThis.fetch so every SDK call obeys fakeMode, dailyCallCap, timeout, status-only error
 * handling (never echoing student text), and optional json_object downgrade for older endpoints.
 */
function createGuardedFetch(model: string, responseFormat: "json_schema" | "json_object"): typeof fetch {
  return (async (url: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    if (fakeMode()) throw new AiUnavailable("LLM network call attempted in fake mode");
    consumeDailyCall();

    let nextInit = init;
    if (responseFormat === "json_object" && typeof init?.body === "string") {
      try {
        const body = JSON.parse(init.body) as Record<string, unknown>;
        if (body.response_format && typeof body.response_format === "object") {
          body.response_format = { type: "json_object" };
          nextInit = { ...init, body: JSON.stringify(body) };
        }
      } catch {
        // Leave body untouched if it isn't JSON.
      }
    }

    const timeoutSignal = AbortSignal.timeout(llmTimeoutMs());
    const signal = nextInit?.signal ? AbortSignal.any([nextInit.signal, timeoutSignal]) : timeoutSignal;
    const res = await globalThis.fetch(url, { ...nextInit, signal });
    // Log the status only: error bodies can echo student text.
    if (!res.ok) throw new Error(`LLM request failed with status ${res.status}`);
    return normaliseChatResponse(res, model);
  }) as typeof fetch;
}

export interface RunAgentOptions<TSchema extends z.ZodObject<z.ZodRawShape>> {
  name: string;
  instructions: string;
  input: string;
  outputType: TSchema;
  /** Optional model override (e.g. LLM_JUDGE_MODEL for heavier judge reasoning). Defaults to LLM_MODEL. */
  model?: string;
  temperature?: number;
  outputGuardrails?: OutputGuardrail<TSchema>[];
  maxTurns?: number;
}

export interface RunAgentResult<TOutput> {
  output: TOutput;
  durationMs: number;
}

/**
 * Runs a single @openai/agents Agent with Zod structured output and OutputGuardrails over any
 * OpenAI-compatible Chat Completions endpoint.
 */
export async function runStructuredAgent<TSchema extends z.ZodObject<z.ZodRawShape>>(
  options: RunAgentOptions<TSchema>,
): Promise<RunAgentResult<z.infer<TSchema>>> {
  if (fakeMode()) throw new AiUnavailable("runStructuredAgent was called in fake mode");
  const { apiKey, baseUrl, model, responseFormat } = llmSettings();
  const activeModel = options.model?.trim() || model;
  if (!apiKey || !activeModel) throw new AiUnavailable("LLM_API_KEY and LLM_MODEL must be set when FAKE_AI=false");

  const client = new OpenAI({
    apiKey,
    baseURL: baseUrl,
    maxRetries: 0,
    fetch: createGuardedFetch(activeModel, responseFormat),
  });
  const chatModel = new OpenAIChatCompletionsModel(client, activeModel);
  const agent = new Agent({
    name: options.name,
    instructions: options.instructions,
    model: chatModel,
    modelSettings: options.temperature !== undefined ? { temperature: options.temperature } : {},
    outputType: options.outputType,
    outputGuardrails: options.outputGuardrails ?? [],
  });
  const runner = new Runner({
    tracingDisabled: process.env.OPENAI_TRACING !== "true",
  });

  const started = Date.now();
  const result = await runner.run(agent, options.input, { maxTurns: options.maxTurns ?? 2 });
  if (!result.finalOutput) throw new Error(`${options.name} produced no structured output`);
  return {
    output: result.finalOutput as z.infer<TSchema>,
    durationMs: Date.now() - started,
  };
}

/** Legacy direct JSON helper kept for compatibility; routes through the same guarded fetch. */
export async function completeJson(prompt: { system: string; user: string }): Promise<unknown> {
  if (fakeMode()) throw new AiUnavailable("completeJson was called in fake mode");
  const { apiKey, baseUrl, model } = llmSettings();
  if (!apiKey || !model) throw new AiUnavailable("LLM_API_KEY and LLM_MODEL must be set when FAKE_AI=false");

  const guarded = createGuardedFetch(model, "json_object");
  const res = await guarded(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
    }),
  });
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content ?? "";
  return JSON.parse(stripCodeFence(content));
}

export function callsUsedToday(): number {
  return callsToday;
}
