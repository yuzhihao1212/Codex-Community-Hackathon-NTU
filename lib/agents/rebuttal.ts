// Rebuttal Agents: each advocate replies once to the other's case and names one thing to borrow.
import { z } from "zod";
import type { OutputGuardrail } from "@openai/agents";
import { statesAGrade, unsafeText } from "../checks.ts";
import { LIMITS } from "../config.ts";
import { fakeRebuttal } from "../fake.ts";
import { rebuttalPrompt } from "../prompts.ts";
import type { AdvocateCase, Case, ProgressSink, Rebuttal, Side } from "../types.ts";
import { runAgentWithRepair } from "./runner.ts";

const other = (side: Side): Side => (side === "a" ? "b" : "a");

const RebuttalOutputSchema = z.object({
  reply: z.string(),
  learn: z.string(),
  learn_criterion_id: z.string(),
});

function createRebuttalGuardrail(criterionIds: Set<string>): OutputGuardrail<typeof RebuttalOutputSchema> {
  return {
    name: "rebuttal_policy_guardrail",
    async execute({ agentOutput }) {
      const issues: string[] = [];
      const reply = agentOutput.reply.trim();
      const learn = agentOutput.learn.trim();
      const id = agentOutput.learn_criterion_id.trim();
      const replyIssue = unsafeText(reply, LIMITS.replyChars);
      const learnIssue = unsafeText(learn, LIMITS.claimChars);
      if (replyIssue) issues.push(`reply is ${replyIssue}`);
      if (learnIssue) issues.push(`learn is ${learnIssue}`);
      if (statesAGrade(reply) || statesAGrade(learn)) {
        issues.push("reply and learn must not contain grades, scores, or overall winner statements");
      }
      if (!criterionIds.has(id)) {
        issues.push(`learn_criterion_id "${id}" must be one of: ${[...criterionIds].join(", ")}`);
      }
      return { tripwireTriggered: issues.length > 0, outputInfo: { issues } };
    },
  };
}

export async function runRebuttalAgent(
  c: Case,
  side: Side,
  cases: Record<Side, AdvocateCase>,
  onProgress?: ProgressSink,
): Promise<Rebuttal> {
  const ids = new Set(c.criteria.map((x) => x.id));
  const ownTitle = c.projects[side].title;
  const otherTitle = c.projects[other(side)].title;
  const label = `Rebuttal · ${ownTitle}`;
  const prompt = rebuttalPrompt(
    c.projects[side],
    c.projects[other(side)],
    cases[side],
    cases[other(side)],
    c.criteria,
  );

  onProgress?.({
    step: "rebuttals",
    agent: label,
    detail: `Answering ${otherTitle} and naming one thing to borrow`,
    progress: side === "a" ? 44 : 48,
    kind: "start",
  });

  const result = await runAgentWithRepair({
    name: `RebuttalAgent_${side.toUpperCase()}`,
    instructions: prompt.system,
    input: prompt.user,
    outputType: RebuttalOutputSchema,
    temperature: 0.35,
    outputGuardrails: [createRebuttalGuardrail(ids)],
    onRetry() {
      onProgress?.({
        step: "rebuttals",
        agent: "Guardrail",
        detail: `${ownTitle} reply retrying policy check`,
        progress: 52,
        kind: "guardrail",
      });
    },
    parse(raw) {
      const reply = raw.reply.trim();
      const learn = raw.learn.trim();
      const learnCriterionId = raw.learn_criterion_id.trim();
      const issues: string[] = [];
      if (unsafeText(reply, LIMITS.replyChars)) issues.push("reply failed plain-text/length check");
      if (unsafeText(learn, LIMITS.claimChars)) issues.push("learn failed plain-text/length check");
      if (statesAGrade(reply) || statesAGrade(learn)) issues.push("must not state grades or overall winner");
      if (!ids.has(learnCriterionId)) issues.push("learn_criterion_id must match a provided criterion id");
      if (issues.length) return { ok: false, issues };
      return { ok: true, value: { side, reply, learn, learnCriterionId, source: "ai" as const } };
    },
  });

  const finalRebuttal = result ?? fakeRebuttal(c, side, "fallback");
  onProgress?.({
    step: "rebuttals",
    agent: label,
    detail: `Reply to ${otherTitle} ready`,
    progress: side === "a" ? 56 : 62,
    kind: "done",
  });
  return finalRebuttal;
}
