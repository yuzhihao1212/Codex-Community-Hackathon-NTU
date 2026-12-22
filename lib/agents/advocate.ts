// Advocate Agents: one isolated advocate per project, plus targeted cross-examination responder.
// Every point must keep at least one exact word-for-word quote verified against its own project.
import { z } from "zod";
import type { OutputGuardrail } from "@openai/agents";
import { quoteIsIn, statesAGrade, unsafeText } from "../checks.ts";
import { LIMITS } from "../config.ts";
import { fakeAdvocate } from "../fake.ts";
import { advocatePrompt, followUpAdvocatePrompt } from "../prompts.ts";
import type { AdvocateCase, Case, Point, ProgressSink, Side } from "../types.ts";
import { runAgentWithRepair } from "./runner.ts";

const AdvocateOutputSchema = z.object({
  opening: z.string(),
  points: z.array(
    z.object({
      criterion_id: z.string(),
      claim: z.string(),
      quotes: z.array(z.string()),
    }),
  ),
});

function createAdvocateGuardrail(projectText: string, criterionIds: Set<string>): OutputGuardrail<typeof AdvocateOutputSchema> {
  return {
    name: "advocate_verbatim_evidence_guardrail",
    async execute({ agentOutput }) {
      const issues: string[] = [];
      const openingIssue = unsafeText(agentOutput.opening.trim(), 240);
      if (openingIssue) issues.push(`opening is ${openingIssue}`);
      if (statesAGrade(agentOutput.opening)) issues.push("opening must not state a grade, score, or overall winner");

      let survivingPoints = 0;
      for (const p of agentOutput.points) {
        const id = p.criterion_id.trim();
        const claim = p.claim.trim();
        if (!criterionIds.has(id)) continue;
        if (unsafeText(claim, LIMITS.claimChars) || statesAGrade(claim)) continue;
        const verified = p.quotes.map((q) => q.trim()).filter(Boolean).slice(0, 2).filter((q) => quoteIsIn(q, projectText));
        if (verified.length > 0) survivingPoints++;
      }
      if (survivingPoints === 0) {
        issues.push("No point had a valid claim with an exact word-for-word quote from your_project.text (at least 4 words).");
      }
      return { tripwireTriggered: issues.length > 0, outputInfo: { issues } };
    },
  };
}

export async function runAdvocateAgent(c: Case, side: Side, onProgress?: ProgressSink): Promise<AdvocateCase> {
  const project = c.projects[side];
  const ids = new Set(c.criteria.map((x) => x.id));
  const prompt = advocatePrompt(project, c.criteria, c.brief);
  const label = `Advocate · ${project.title}`;

  onProgress?.({
    step: "advocates",
    agent: label,
    detail: `Reading ${project.title} and extracting verbatim quotes`,
    progress: side === "a" ? 10 : 14,
    kind: "start",
  });

  const result = await runAgentWithRepair({
    name: `AdvocateAgent_${side.toUpperCase()}`,
    instructions: prompt.system,
    input: prompt.user,
    outputType: AdvocateOutputSchema,
    temperature: 0.35,
    outputGuardrails: [createAdvocateGuardrail(project.text, ids)],
    onRetry() {
      onProgress?.({
        step: "advocates",
        agent: "Guardrail",
        detail: `${project.title} advocate retrying to satisfy verbatim quote check`,
        progress: 20,
        kind: "guardrail",
      });
    },
    parse(raw) {
      const opening = raw.opening.trim();
      const openingIssue = unsafeText(opening, 240);
      if (openingIssue || statesAGrade(opening)) {
        return { ok: false, issues: [openingIssue ? `opening is ${openingIssue}` : "opening must not state a grade or winner"] };
      }
      let dropped = 0;
      const points: Point[] = [];
      for (const p of raw.points) {
        const criterionId = p.criterion_id.trim();
        const claim = p.claim.trim();
        if (!ids.has(criterionId) || points.some((x) => x.criterionId === criterionId)) continue;
        if (unsafeText(claim, LIMITS.claimChars) || statesAGrade(claim)) continue;
        const given = p.quotes.map((q) => q.trim()).filter(Boolean).slice(0, 2);
        // Core product rule: an advocate can only quote what its own project really says.
        const quotes = given.filter((q) => quoteIsIn(q, project.text));
        dropped += given.length - quotes.length;
        if (quotes.length) points.push({ criterionId, claim, quotes });
      }
      if (!points.length) {
        return { ok: false, issues: ["Include at least one point with an exact verbatim quote from your_project.text."] };
      }
      return { ok: true, value: { side, opening, points, droppedQuotes: dropped, source: "ai" as const } };
    },
  });

  const finalCase = result ?? fakeAdvocate(c, side, "fallback");
  const kept = finalCase.points.reduce((n, p) => n + p.quotes.length, 0);
  const dropNote = finalCase.droppedQuotes > 0 ? `, ${finalCase.droppedQuotes} unverified removed` : "";
  onProgress?.({
    step: "advocates",
    agent: label,
    detail: `${kept} verbatim ${kept === 1 ? "quote" : "quotes"} verified${dropNote}`,
    progress: side === "a" ? 26 : 36,
    kind: "done",
  });
  return finalCase;
}

const FollowUpOutputSchema = z.object({
  answers: z.array(
    z.object({
      criterion_id: z.string(),
      answer: z.string(),
      quotes: z.array(z.string()),
    }),
  ),
});

export interface FollowUpResponse {
  criterionId: string;
  answer: string;
  quotes: string[];
  droppedQuotes: number;
}

/**
 * Used during Judge Adaptive Cross-Examination and Student Follow-Up: each advocate answers
 * targeted questions on specific criteria, with every quote verified word for word against its project.
 */
export async function runAdvocateFollowUp(
  c: Case,
  side: Side,
  questions: { criterionId: string; criterionName: string; question: string }[],
): Promise<FollowUpResponse[]> {
  const project = c.projects[side];
  const ids = new Set(questions.map((q) => q.criterionId));
  const prompt = followUpAdvocatePrompt(project, questions);

  const result = await runAgentWithRepair({
    name: `AdvocateFollowUp_${side.toUpperCase()}`,
    instructions: prompt.system,
    input: prompt.user,
    outputType: FollowUpOutputSchema,
    temperature: 0.25,
    maxAttempts: 2,
    parse(raw) {
      const out: FollowUpResponse[] = [];
      for (const item of raw.answers) {
        const criterionId = item.criterion_id.trim();
        const answer = item.answer.trim();
        if (!ids.has(criterionId) || out.some((x) => x.criterionId === criterionId)) continue;
        if (unsafeText(answer, LIMITS.claimChars) || statesAGrade(answer)) continue;
        const given = item.quotes.map((q) => q.trim()).filter(Boolean).slice(0, 2);
        const quotes = given.filter((q) => quoteIsIn(q, project.text));
        out.push({ criterionId, answer, quotes, droppedQuotes: given.length - quotes.length });
      }
      return out.length ? { ok: true, value: out } : { ok: false, issues: ["Provide plain-text answers for the requested criteria."] };
    },
  });

  return result ?? [];
}
