// Thin pipeline facade. Keeps the 4 stable exports consumed by lib/cases.ts while delegating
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
import type { AdvocateCase, Case, Criterion, FollowUpResult, Rebuttal, Side, Source, Verdict } from "./types.ts";

const SIDES: Side[] = ["a", "b"];

/**
 * Fake answers come back at once. On stage that hides the three rounds, so FAKE_DELAY_MS can hold
 * each one for a moment. It is 0 unless set, and never applies to live AI.
 */
const stagePause = () => new Promise((done) => setTimeout(done, Number(process.env.FAKE_DELAY_MS) || 0));

export async function extractCriteria(brief: string): Promise<{ criteria: Criterion[]; source: Source }> {
  if (fakeMode()) {
    assertFakeAllowed();
    return { criteria: fakeCriteria(brief), source: "fake" };
  }
  return runCriteriaAgent(brief);
}

export async function runAdvocates(c: Case): Promise<Record<Side, AdvocateCase>> {
  if (fakeMode()) {
    assertFakeAllowed();
    await stagePause();
    return isSampleCase(c) ? structuredClone(SAMPLE_ADVOCATES) : { a: fakeAdvocate(c, "a"), b: fakeAdvocate(c, "b") };
  }
  const [a, b] = await Promise.all(SIDES.map((side) => runAdvocateAgent(c, side)));
  return { a, b };
}

export async function runRebuttals(c: Case): Promise<Record<Side, Rebuttal>> {
  const cases = c.hearing.advocates;
  if (!cases) throw new Error("advocates must run first");
  if (fakeMode()) {
    assertFakeAllowed();
    await stagePause();
    return isSampleCase(c) ? structuredClone(SAMPLE_REBUTTALS) : { a: fakeRebuttal(c, "a"), b: fakeRebuttal(c, "b") };
  }
  const [a, b] = await Promise.all(SIDES.map((side) => runRebuttalAgent(c, side, cases)));
  return { a, b };
}

export async function runVerdicts(c: Case): Promise<Verdict[]> {
  if (!c.hearing.advocates || !c.hearing.rebuttals) throw new Error("rebuttals must run first");
  if (fakeMode()) {
    assertFakeAllowed();
    await stagePause();
    return isSampleCase(c) ? structuredClone(SAMPLE_VERDICTS) : fakeVerdicts(c);
  }
  return runJudgeAgent(c);
}

export async function runFollowUp(c: Case, criterionId: string, question: string): Promise<FollowUpResult> {
  if (!c.studentPicks || !c.hearing.verdicts) throw new Error("initial hearing must finish first");
  const criterion = c.criteria.find((x) => x.id === criterionId);
  if (!criterion) throw new Error("unknown criterion");
  if (fakeMode()) {
    assertFakeAllowed();
    await stagePause();
    return fakeFollowUp(c, criterion, question, "fake");
  }
  return runStudentFollowUpAgent(c, criterion, question);
}
