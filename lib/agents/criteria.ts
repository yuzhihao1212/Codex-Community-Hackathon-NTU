// Criteria Extractor Agent: reads assessment criteria from a project brief using @openai/agents.
import { z } from "zod";
import type { OutputGuardrail } from "@openai/agents";
import { unsafeText } from "../checks.ts";
import { LIMITS } from "../config.ts";
import { fakeCriteria } from "../fake.ts";
import { criteriaPrompt } from "../prompts.ts";
import type { Criterion, Source } from "../types.ts";
import { runAgentWithRepair } from "./runner.ts";

const CriteriaOutputSchema = z.object({
  criteria: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
    }),
  ),
});

const criteriaGuardrail: OutputGuardrail<typeof CriteriaOutputSchema> = {
  name: "criteria_guardrail",
  async execute({ agentOutput }) {
    const valid = agentOutput.criteria.filter(
      (c) => !unsafeText(c.name.trim(), 80) && !unsafeText(c.description.trim(), 300),
    );
    const issues: string[] = [];
    if (valid.length < LIMITS.minCriteria) {
      issues.push(`Need at least ${LIMITS.minCriteria} plain-text criteria (got ${valid.length}).`);
    }
    return {
      tripwireTriggered: issues.length > 0,
      outputInfo: { issues },
    };
  },
};

export async function runCriteriaAgent(brief: string): Promise<{ criteria: Criterion[]; source: Source }> {
  const prompt = criteriaPrompt(brief);
  const criteria = await runAgentWithRepair({
    name: "CriteriaExtractorAgent",
    instructions: prompt.system,
    input: prompt.user,
    outputType: CriteriaOutputSchema,
    temperature: 0.1,
    outputGuardrails: [criteriaGuardrail],
    parse(raw) {
      const seen = new Set<string>();
      const found: Criterion[] = [];
      for (const item of raw.criteria) {
        const name = item.name.trim();
        const description = item.description.trim();
        if (unsafeText(name, 80) || unsafeText(description, 300)) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        found.push({ id: `C${found.length + 1}`, name, description });
        if (found.length >= LIMITS.maxCriteria) break;
      }
      if (found.length < LIMITS.minCriteria) {
        return { ok: false, issues: [`Return at least ${LIMITS.minCriteria} distinct, plain-text criteria.`] };
      }
      return { ok: true, value: found };
    },
  });
  return criteria ? { criteria, source: "ai" } : { criteria: fakeCriteria(brief), source: "fallback" };
}
