// Settings and limits in one place. Read at call time so tests can change the environment.

export const LIMITS = {
  briefChars: 8_000,
  projectChars: 24_000,
  titleChars: 80,
  minCriteria: 2,
  maxCriteria: 6,
  claimChars: 400,
  replyChars: 600,
  feedbackChars: 2_000,
  reviewsPerCase: 20,
  bodyBytes: 80_000,
};

/**
 * How long one AI call may take. A round makes each call up to twice, and a Netlify function is
 * cut off at 60 s, so two tries must fit: 2 x 25 s leaves room to save the result.
 */
export function llmTimeoutMs(): number {
  const set = Number(process.env.LLM_TIMEOUT_MS);
  return Number.isFinite(set) && set >= 1_000 ? set : 25_000;
}

/** Fake mode is on unless FAKE_AI is exactly "false". Local servers and tests never spend. */
export function fakeMode(): boolean {
  return process.env.FAKE_AI !== "false";
}

/**
 * A hosted demo that answers with labelled sample answers and never calls a model.
 * Off unless SAMPLE_SITE is exactly "true", so a deployed site can't slip into fake mode by accident.
 */
export function sampleSite(): boolean {
  return process.env.SAMPLE_SITE === "true";
}

/** Adaptive cross-examination runs on flipped criteria unless explicitly turned off. */
export function crossExamineEnabled(): boolean {
  return process.env.JUDGE_CROSS_EXAMINE !== "false";
}

export function llmSettings() {
  const model = process.env.LLM_MODEL ?? "";
  return {
    apiKey: process.env.LLM_API_KEY ?? "",
    baseUrl: (process.env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, ""),
    model,
    judgeModel: (process.env.LLM_JUDGE_MODEL ?? "").trim() || model,
    dailyCallCap: Number(process.env.LLM_DAILY_CALL_CAP ?? 400),
    responseFormat: process.env.LLM_RESPONSE_FORMAT === "json_object" ? ("json_object" as const) : ("json_schema" as const),
  };
}
