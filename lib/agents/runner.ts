// Shared execution harness for @openai/agents: Repair Retry with structured guardrail feedback
// and privacy-safe diagnostics (never logs student text).
import { OutputGuardrailTripwireTriggered } from "@openai/agents";
import type { OutputGuardrail } from "@openai/agents";
import type { z } from "zod";
import { AiUnavailable, runStructuredAgent } from "../llm.ts";

export interface RepairRunOptions<TSchema extends z.ZodObject<z.ZodRawShape>, TDomain> {
  name: string;
  instructions: string;
  /** JSON-encoded payload. On retry, a sibling `repair_feedback` array is attached cleanly. */
  input: string;
  outputType: TSchema;
  model?: string;
  temperature?: number;
  outputGuardrails?: OutputGuardrail<TSchema>[];
  /**
   * Transforms validated SDK output into the domain object, or returns `{ issues }` to trigger
   * a targeted repair retry with concrete error reasons.
   */
  parse: (output: z.infer<TSchema>) => { ok: true; value: TDomain } | { ok: false; issues: string[] };
  maxAttempts?: number;
  /** Invoked when a guardrail or validation check triggers a repair retry. */
  onRetry?: (attempt: number, issues: string[]) => void;
}

function attachRepairFeedback(jsonInput: string, issues: string[]): string {
  try {
    const parsed = JSON.parse(jsonInput) as Record<string, unknown>;
    return JSON.stringify({ ...parsed, repair_feedback: issues.slice(0, 6) });
  } catch {
    return jsonInput;
  }
}

function extractGuardrailIssues(error: unknown): string[] {
  if (error instanceof OutputGuardrailTripwireTriggered) {
    const info = error.result?.output?.outputInfo as { issues?: unknown } | undefined;
    if (Array.isArray(info?.issues)) {
      const list = info.issues.filter((x): x is string => typeof x === "string" && x.length > 0);
      if (list.length) return list;
    }
    return ["Output tripped guardrail checks; follow every rule strictly."];
  }
  return ["Previous response was invalid or malformed JSON; return a valid JSON object matching the schema."];
}

/**
 * Runs an @openai/agents Agent up to `maxAttempts` times (default 2).
 * When an output guardrail trips or domain validation fails, feeds the exact issues back on the next attempt.
 */
export async function runAgentWithRepair<TSchema extends z.ZodObject<z.ZodRawShape>, TDomain>(
  opts: RepairRunOptions<TSchema, TDomain>,
): Promise<TDomain | null> {
  const maxAttempts = opts.maxAttempts ?? 2;
  let repairIssues: string[] = [];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const input = repairIssues.length ? attachRepairFeedback(opts.input, repairIssues) : opts.input;
    try {
      const { output } = await runStructuredAgent({
        name: opts.name,
        instructions: opts.instructions,
        input,
        outputType: opts.outputType,
        model: opts.model,
        temperature: opts.temperature,
        outputGuardrails: opts.outputGuardrails,
      });
      const parsed = opts.parse(output);
      if (parsed.ok) return parsed.value;
      repairIssues = parsed.issues;
      console.warn(`[agents] ${opts.name} attempt ${attempt} rejected: ${repairIssues.join("; ")}`);
      if (attempt < maxAttempts) opts.onRetry?.(attempt, repairIssues);
    } catch (error) {
      if (error instanceof AiUnavailable) throw error;
      repairIssues = extractGuardrailIssues(error);
      const label = error instanceof Error ? error.name : "Error";
      console.warn(`[agents] ${opts.name} attempt ${attempt} failed (${label}): ${repairIssues.join("; ")}`);
      if (attempt < maxAttempts) opts.onRetry?.(attempt, repairIssues);
    }
  }
  return null;
}
