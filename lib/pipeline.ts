// Thin pipeline facade. Keeps the stable exports consumed by lib/cases.ts while delegating
// live multi-agent execution to the @openai/agents modules under lib/agents/.
import { runAdvocateAgent } from "./agents/advocate.ts";
import { runCriteriaAgent } from "./agents/criteria.ts";
import { runStudentFollowUpAgent } from "./agents/followup.ts";
import { runJudgeAgent } from "./agents/judge.ts";
import { runRebuttalAgent } from "./agents/rebuttal.ts";
import { fakeMode } from "./config.ts";
import { fakeAdvocate, fakeCriteria, fakeFollowUp, fakeRebuttal, fakeVerdicts } from "./fake.ts";
import { assertFakeAllowed } from "./llm.ts";
import { SAMPLE_ADVOCATES, SAMPLE_REBUTTALS, SAMPLE_VERDICTS, isSampleCase } from "./sample-hearing.ts";
import type { AdvocateCase, Case, Criterion, FollowUpResult, ProgressSink, Rebuttal, Side, Source, Verdict } from "./types.ts";

const SIDES: Side[] = ["a", "b"];

/**
 * Fake answers come back at once. On stage that hides the three rounds, so FAKE_DELAY_MS can hold
 * each one for a moment. It is 0 unless set, and never applies to live AI.
 */
const stagePause = (fraction = 1) =>
  new Promise((done) => setTimeout(done, Math.round((Number(process.env.FAKE_DELAY_MS) || 0) * fraction)));

export async function extractCriteria(brief: string): Promise<{ criteria: Criterion[]; source: Source }> {
  if (fakeMode()) {
    assertFakeAllowed();
    return { criteria: fakeCriteria(brief), source: "fake" };
  }
  return runCriteriaAgent(brief);
}

export async function runAdvocates(c: Case, onProgress?: ProgressSink): Promise<Record<Side, AdvocateCase>> {
  if (fakeMode()) {
    assertFakeAllowed();
    onProgress?.({
      step: "advocates",
      agent: "Advocates",
      detail: `Reading ${c.projects.a.title} and ${c.projects.b.title} for verbatim quotes`,
      progress: 12,
      kind: "start",
    });
    await stagePause(0.5);
    const result = isSampleCase(c)
      ? structuredClone(SAMPLE_ADVOCATES)
      : { a: fakeAdvocate(c, "a"), b: fakeAdvocate(c, "b") };
    const countA = result.a.points.reduce((n, p) => n + p.quotes.length, 0);
    onProgress?.({
      step: "advocates",
      agent: `Advocate · ${c.projects.a.title}`,
      detail: `${countA} verbatim quotes verified`,
      progress: 26,
      kind: "done",
    });
    await stagePause(0.5);
    const countB = result.b.points.reduce((n, p) => n + p.quotes.length, 0);
    onProgress?.({
      step: "advocates",
      agent: `Advocate · ${c.projects.b.title}`,
      detail: `${countB} verbatim quotes verified`,
      progress: 36,
      kind: "done",
    });
    return result;
  }
  const [a, b] = await Promise.all(SIDES.map((side) => runAdvocateAgent(c, side, onProgress)));
  return { a, b };
}

export async function runRebuttals(c: Case, onProgress?: ProgressSink): Promise<Record<Side, Rebuttal>> {
  const cases = c.hearing.advocates;
  if (!cases) throw new Error("advocates must run first");
  if (fakeMode()) {
    assertFakeAllowed();
    onProgress?.({
      step: "rebuttals",
      agent: "Rebuttals",
      detail: `Advocates answering each other and naming one thing to borrow`,
      progress: 45,
      kind: "start",
    });
    await stagePause();
    const result = isSampleCase(c)
      ? structuredClone(SAMPLE_REBUTTALS)
      : { a: fakeRebuttal(c, "a"), b: fakeRebuttal(c, "b") };
    onProgress?.({
      step: "rebuttals",
      agent: "Rebuttals",
      detail: `Both replies and concessions ready`,
      progress: 62,
      kind: "done",
    });
    return result;
  }
  const [a, b] = await Promise.all(SIDES.map((side) => runRebuttalAgent(c, side, cases, onProgress)));
  return { a, b };
}

export async function runVerdicts(c: Case, onProgress?: ProgressSink): Promise<Verdict[]> {
  if (!c.hearing.advocates || !c.hearing.rebuttals) throw new Error("rebuttals must run first");
  if (fakeMode()) {
    assertFakeAllowed();
    onProgress?.({
      step: "verdicts",
      agent: "Judge · dual-order",
      detail: `Comparing ${c.projects.a.title} and ${c.projects.b.title} twice in swapped order`,
      progress: 68,
      kind: "start",
    });
    await stagePause(0.5);
    const result = isSampleCase(c) ? structuredClone(SAMPLE_VERDICTS) : fakeVerdicts(c);
    onProgress?.({
      step: "verdicts",
      agent: "Reconciler",
      detail: `Checked order-swap stability across ${c.criteria.length} criteria`,
      progress: 88,
      kind: "done",
    });
    await stagePause(0.5);
    onProgress?.({
      step: "verdicts",
      agent: "Judge",
      detail: "All verdicts and next steps ready",
      progress: 100,
      kind: "done",
    });
    return result;
  }
  return runJudgeAgent(c, onProgress);
}

export async function runFollowUp(
  c: Case,
  criterionId: string,
  question: string,
  onProgress?: ProgressSink,
): Promise<FollowUpResult> {
  if (!c.studentPicks || !c.hearing.verdicts) throw new Error("initial hearing must finish first");
  const criterion = c.criteria.find((x) => x.id === criterionId);
  if (!criterion) throw new Error("unknown criterion");
  if (fakeMode()) {
    assertFakeAllowed();
    onProgress?.({
      step: "ask",
      agent: "Advocates",
      detail: `Searching ${c.projects.a.title} and ${c.projects.b.title} for verbatim evidence`,
      progress: 35,
      kind: "start",
    });
    await stagePause(0.5);
    const result = fakeFollowUp(c, criterion, question, "fake");
    onProgress?.({
      step: "ask",
      agent: "Judge",
      detail: "Synthesizing verified evidence from both sides",
      progress: 80,
      kind: "start",
    });
    await stagePause(0.3);
    onProgress?.({
      step: "ask",
      agent: "Judge",
      detail: "Follow-up ready",
      progress: 100,
      kind: "done",
    });
    return result;
  }
  return runStudentFollowUpAgent(c, criterion, question, onProgress);
}
