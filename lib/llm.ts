// The only place that talks to a paid model. Any OpenAI-compatible chat endpoint works.
// Fake mode never reaches this file's network call: callers check fakeMode() first.
import { fakeMode, llmSettings, llmTimeoutMs } from "./config.ts";

let day = "";
let callsToday = 0;

export class AiUnavailable extends Error {}

/** Fake answers are for building and testing. A deployed site must never serve them as real. */
export function assertFakeAllowed(): void {
  if (fakeMode() && process.env.NODE_ENV === "production") {
    throw new AiUnavailable("Fake mode can't run in production. Set FAKE_AI=false and the LLM_ settings.");
  }
}

export async function completeJson(prompt: { system: string; user: string }): Promise<unknown> {
  if (fakeMode()) throw new AiUnavailable("completeJson was called in fake mode");
  const { apiKey, baseUrl, model, dailyCallCap } = llmSettings();
  if (!apiKey || !model) throw new AiUnavailable("LLM_API_KEY and LLM_MODEL must be set when FAKE_AI=false");

  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) [day, callsToday] = [today, 0];
  if (callsToday >= dailyCallCap) throw new AiUnavailable("Daily AI call cap reached");
  callsToday++;

  const res = await fetch(`${baseUrl}/chat/completions`, {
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
    signal: AbortSignal.timeout(llmTimeoutMs()),
  });
  // Log the status only: error bodies can echo student text.
  if (!res.ok) throw new Error(`LLM request failed with status ${res.status}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content ?? "";
  return JSON.parse(content.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ""));
}

export function callsUsedToday(): number {
  return callsToday;
}
