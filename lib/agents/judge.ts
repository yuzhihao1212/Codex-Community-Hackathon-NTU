// Judge Agent: Evidence-Before-Verdict Dual-Order Comparison + Adaptive Cross-Examination.
// Pattern:
//   1. Parallel swapped-order comparison: (A, B) and (B, A) at low temperature (0.1).
//   2. Stable criteria settle immediately; only flipped criteria (up to 2) trigger 1 round of
//      targeted cross-examination where both advocates supply verified quotes, followed by a swapped re-check.
//   3. Criteria that still flip become "even" with a symmetric, informative reason (never a grade).
//   4. Per-criterion partial fallback ensures one malformed item never downgrades the whole hearing.
import { z } from "zod";
import type { OutputGuardrail } from "@openai/agents";
import { leaksInternalLabel, reconcile, statesAGrade, unsafeText } from "../checks.ts";
import { LIMITS, crossExamineEnabled, llmSettings } from "../config.ts";
import { fakeVerdicts } from "../fake.ts";
import { crossExamQuestionPrompt, verdictPrompt } from "../prompts.ts";
import type { Case, Criterion, Pick, ProgressSink, Side, Verdict } from "../types.ts";
import { runAdvocateFollowUp } from "./advocate.ts";
import type { FollowUpResponse } from "./advocate.ts";
import { runAgentWithRepair } from "./runner.ts";

const other = (side: Side): Side => (side === "a" ? "b" : "a");
const MAX_CROSS_EXAM_CRITERIA = 2;

const VerdictOutputSchema = z.object({
  criteria: z.array(
    z.object({
      criterion_id: z.string(),
      reason: z.string(),
      next_step_1: z.string(),
      next_step_2: z.string(),
      upper_hand: z.enum(["1", "2", "even"]),
    }),
  ),
});

const CrossExamQuestionsSchema = z.object({
  questions: z.array(
    z.object({
      criterion_id: z.string(),
      question: z.string(),
    }),
  ),
});

type RawVerdict = {
  upperHand: Pick;
  reason: string;
  nextStepA: string;
  nextStepB: string;
};

type CompareResult = {
  calls: Map<string, RawVerdict>;
  complete: boolean;
};

function validateVerdictRows(
  raw: z.infer<typeof VerdictOutputSchema>,
  first: Side,
  criteria: Criterion[],
  titles: [string, string],
): { calls: Map<string, RawVerdict>; issues: string[] } {
  const second = other(first);
  const expectedIds = new Set(criteria.map((x) => x.id));
  const calls = new Map<string, RawVerdict>();
  const issues: string[] = [];

  for (const v of raw.criteria) {
    const id = v.criterion_id.trim();
    if (!expectedIds.has(id) || calls.has(id)) continue;
    const upperHand: Pick = v.upper_hand === "1" ? first : v.upper_hand === "2" ? second : "even";
    const reason = v.reason.trim();
    const step1 = v.next_step_1.trim();
    const step2 = v.next_step_2.trim();

    const rowIssues: string[] = [];
    for (const [label, text] of [
      ["reason", reason],
      ["next_step_1", step1],
      ["next_step_2", step2],
    ] as const) {
      const bad = unsafeText(text, LIMITS.claimChars);
      if (bad) rowIssues.push(`${id}.${label} is ${bad}`);
      if (statesAGrade(text)) rowIssues.push(`${id}.${label} must not state a grade, score, or overall winner`);
      if (leaksInternalLabel(text, titles)) {
        rowIssues.push(`${id}.${label} must use actual project titles ("${titles[0]}", "${titles[1]}"), not "Project 1/2"`);
      }
    }
    if (rowIssues.length) {
      issues.push(...rowIssues);
      continue;
    }
    calls.set(id, {
      upperHand,
      reason,
      nextStepA: first === "a" ? step1 : step2,
      nextStepB: first === "a" ? step2 : step1,
    });
  }

  const missing = criteria.filter((x) => !calls.has(x.id)).map((x) => x.id);
  if (missing.length) issues.push(`Missing valid verdict entries for: ${missing.join(", ")}`);
  return { calls, issues };
}

/** One comparison pass with `first` shown as project_1. Keeps partial valid rows as a fallback buffer. */
async function compareOrder(
  c: Case,
  first: Side,
  criteria: Criterion[],
  followUp?: Record<Side, FollowUpResponse[]>,
  labelSuffix = "",
  onRetry?: () => void,
): Promise<CompareResult> {
  const { advocates, rebuttals } = c.hearing;
  if (!advocates || !rebuttals) return { calls: new Map(), complete: false };

  const second = other(first);
  const titles: [string, string] = [c.projects[first].title, c.projects[second].title];
  const pack = (s: Side) => ({
    project: c.projects[s],
    advocate: advocates[s],
    rebuttal: rebuttals[s],
    followUp: followUp?.[s],
  });
  const prompt = verdictPrompt(pack(first), pack(second), criteria, c.brief);
  let bestPartial = new Map<string, RawVerdict>();

  const guardrail: OutputGuardrail<typeof VerdictOutputSchema> = {
    name: `judge_guardrail_${first}_first${labelSuffix}`,
    async execute({ agentOutput }) {
      const { calls, issues } = validateVerdictRows(agentOutput, first, criteria, titles);
      if (calls.size > bestPartial.size) bestPartial = calls;
      return { tripwireTriggered: issues.length > 0, outputInfo: { issues } };
    },
  };

  const full = await runAgentWithRepair({
    name: `JudgeAgent_${first.toUpperCase()}First${labelSuffix}`,
    instructions: prompt.system,
    input: prompt.user,
    outputType: VerdictOutputSchema,
    model: llmSettings().judgeModel,
    temperature: 0.1,
    outputGuardrails: [guardrail],
    onRetry: onRetry ? () => onRetry() : undefined,
    parse(raw) {
      const { calls, issues } = validateVerdictRows(raw, first, criteria, titles);
      if (calls.size > bestPartial.size) bestPartial = calls;
      return issues.length === 0 ? { ok: true, value: calls } : { ok: false, issues };
    },
  });

  if (full) return { calls: full, complete: true };
  return { calls: bestPartial, complete: false };
}

function buildTieReason(one: RawVerdict, two: RawVerdict, crossExamined: boolean): string {
  const prefix = crossExamined
    ? "Even after follow-up, the call shifted on order swap, so it is too close to call."
    : "The call shifted when the two projects swapped places, so it is too close to call.";
  const summary = one.reason !== two.reason ? `${prefix} ${one.reason}` : `${prefix} ${one.reason}`;
  return summary.length <= LIMITS.claimChars ? summary : prefix;
}

async function generateCrossExamQuestions(
  c: Case,
  disputed: { criterion: Criterion; one: RawVerdict; two: RawVerdict }[],
): Promise<Map<string, string>> {
  const titles: [string, string] = [c.projects.a.title, c.projects.b.title];
  const ids = new Set(disputed.map((d) => d.criterion.id));
  const prompt = crossExamQuestionPrompt(
    c.brief,
    titles[0],
    titles[1],
    disputed.map((d) => ({
      criterion: d.criterion,
      reasonAFirst: d.one.reason,
      reasonBFirst: d.two.reason,
    })),
  );

  const questions = await runAgentWithRepair({
    name: "JudgeCrossExamQuestioner",
    instructions: prompt.system,
    input: prompt.user,
    outputType: CrossExamQuestionsSchema,
    model: llmSettings().judgeModel,
    temperature: 0.2,
    maxAttempts: 1,
    parse(raw) {
      const map = new Map<string, string>();
      for (const q of raw.questions) {
        const id = q.criterion_id.trim();
        const text = q.question.trim();
        if (!ids.has(id) || map.has(id)) continue;
        if (unsafeText(text, 220) || statesAGrade(text) || leaksInternalLabel(text, titles)) continue;
        map.set(id, text);
      }
      return map.size > 0 ? { ok: true, value: map } : { ok: false, issues: ["Provide neutral plain-text follow-up questions."] };
    },
  });

  return questions ?? new Map();
}

/**
 * Full Judge pipeline:
 *   Pass 1: dual-order comparison (A,B) and (B,A) in parallel.
 *   Pass 2 (optional, bounded to <=2 flipped criteria): Judge questions both advocates, then re-judges swapped.
 *   Assembly: per-criterion reconciliation + partial fallback only on missing criteria.
 */
export async function runJudgeAgent(c: Case, onProgress?: ProgressSink): Promise<Verdict[]> {
  onProgress?.({
    step: "verdicts",
    agent: "Judge · dual-order",
    detail: `Comparing ${c.projects.a.title} and ${c.projects.b.title} twice in swapped order`,
    progress: 66,
    kind: "start",
  });

  let completedPasses = 0;
  const passDone = (first: Side) => {
    completedPasses++;
    onProgress?.({
      step: "verdicts",
      agent: `Judge · ${c.projects[first].title} first`,
      detail: `Weighed ${c.criteria.length} criteria (${completedPasses}/2 swapped passes)`,
      progress: completedPasses === 1 ? 75 : 83,
      kind: "done",
    });
  };
  const passRetry = (first: Side) => {
    onProgress?.({
      step: "verdicts",
      agent: "Guardrail",
      detail: `Judge (${c.projects[first].title} first) retrying format and no-grade check`,
      progress: 72,
      kind: "guardrail",
    });
  };

  const [ab, ba] = await Promise.all([
    compareOrder(c, "a", c.criteria, undefined, "", () => passRetry("a")).then((r) => {
      passDone("a");
      return r;
    }),
    compareOrder(c, "b", c.criteria, undefined, "", () => passRetry("b")).then((r) => {
      passDone("b");
      return r;
    }),
  ]);
  const fallbacks = new Map(fakeVerdicts(c, "fallback").map((v) => [v.criterionId, v]));

  // Identify flipped criteria eligible for targeted cross-examination.
  const disputed: { criterion: Criterion; one: RawVerdict; two: RawVerdict }[] = [];
  for (const criterion of c.criteria) {
    const one = ab.calls.get(criterion.id);
    const two = ba.calls.get(criterion.id);
    if (!one || !two) continue;
    const { stable } = reconcile(one.upperHand, two.upperHand);
    if (!stable && disputed.length < MAX_CROSS_EXAM_CRITERIA) {
      disputed.push({ criterion, one, two });
    }
  }

  const rejudgedA = new Map<string, RawVerdict>();
  const rejudgedB = new Map<string, RawVerdict>();
  const askedQuestions = new Map<string, string>();

  if (crossExamineEnabled() && disputed.length > 0) {
    const names = disputed.map((d) => d.criterion.name).join(", ");
    onProgress?.({
      step: "verdicts",
      agent: "Cross-examination",
      detail: `Swapped passes split on ${names} — Judge drafting targeted follow-up`,
      progress: 86,
      kind: "cross_exam",
    });

    const questions = await generateCrossExamQuestions(c, disputed);
    const active = disputed.filter((d) => questions.has(d.criterion.id));
    if (active.length > 0) {
      const qList = active.map((d) => ({
        criterionId: d.criterion.id,
        criterionName: d.criterion.name,
        question: questions.get(d.criterion.id)!,
      }));
      for (const q of qList) askedQuestions.set(q.criterionId, q.question);

      onProgress?.({
        step: "verdicts",
        agent: "Advocates · follow-up",
        detail: `Both advocates searching project texts to answer the Judge's question`,
        progress: 90,
        kind: "cross_exam",
      });

      const [followA, followB] = await Promise.all([
        runAdvocateFollowUp(c, "a", qList),
        runAdvocateFollowUp(c, "b", qList),
      ]);

      if (followA.length > 0 || followB.length > 0) {
        onProgress?.({
          step: "verdicts",
          agent: "Judge · re-check",
          detail: `Re-weighing disputed criteria in swapped order with new verified quotes`,
          progress: 95,
          kind: "cross_exam",
        });
        const subset = active.map((d) => d.criterion);
        const [reA, reB] = await Promise.all([
          compareOrder(c, "a", subset, { a: followA, b: followB }, "_Rejudge"),
          compareOrder(c, "b", subset, { a: followA, b: followB }, "_Rejudge"),
        ]);
        for (const [k, v] of reA.calls) rejudgedA.set(k, v);
        for (const [k, v] of reB.calls) rejudgedB.set(k, v);
      }
    }
  } else {
    onProgress?.({
      step: "verdicts",
      agent: "Reconciler",
      detail: `Order-swap check complete across ${c.criteria.length} criteria`,
      progress: 96,
      kind: "done",
    });
  }

  const verdicts: Verdict[] = c.criteria.map((criterion) => {
    const hadCrossExam = rejudgedA.has(criterion.id) && rejudgedB.has(criterion.id);
    const one = hadCrossExam ? rejudgedA.get(criterion.id)! : ab.calls.get(criterion.id);
    const two = hadCrossExam ? rejudgedB.get(criterion.id)! : ba.calls.get(criterion.id);

    if (!one || !two) return fallbacks.get(criterion.id)!;

    const { upperHand, stable } = reconcile(one.upperHand, two.upperHand);
    const followUpQuestion = askedQuestions.get(criterion.id);
    // Symmetric next-step selection: when unstable, take A's step from A-first and B's step from B-first.
    const nextStepA = one.nextStepA;
    const nextStepB = stable ? one.nextStepB : two.nextStepB;

    return {
      criterionId: criterion.id,
      upperHand,
      reason: stable ? one.reason : buildTieReason(one, two, hadCrossExam),
      nextStepA,
      nextStepB,
      stable,
      source: "ai",
      ...(hadCrossExam ? { crossExamined: true } : {}),
      ...(followUpQuestion ? { followUpQuestion } : {}),
    };
  });

  onProgress?.({
    step: "verdicts",
    agent: "Judge",
    detail: "All verdicts and next steps ready",
    progress: 100,
    kind: "done",
  });
  return verdicts;
}
