// The agents. Each step: ask the model, check what came back in code, retry once, then fall back.
// Reference pipelines: TriVerity (advocates -> rebuttal round -> ruling, every output checked)
// and OtherWise (a person answers before seeing what the AI made).
import { LIMITS, fakeMode } from "./config.ts";
import { quoteIsIn, reconcile, statesAGrade, unsafeText } from "./checks.ts";
import { fakeAdvocate, fakeCriteria, fakeRebuttal, fakeVerdicts } from "./fake.ts";
import { SAMPLE_ADVOCATES, SAMPLE_REBUTTALS, SAMPLE_VERDICTS, isSampleCase } from "./sample-hearing.ts";
import { AiUnavailable, assertFakeAllowed, completeJson } from "./llm.ts";
import { advocatePrompt, criteriaPrompt, rebuttalPrompt, verdictPrompt } from "./prompts.ts";
import type { AdvocateCase, Case, Criterion, Pick, Point, Rebuttal, Side, Source, Verdict } from "./types.ts";

const SIDES: Side[] = ["a", "b"];
const other = (side: Side): Side => (side === "a" ? "b" : "a");
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Run a live attempt up to twice. A null result means the output failed its checks. */
async function live<T>(name: string, attempt: () => Promise<T | null>): Promise<T | null> {
  for (let i = 0; i < 2; i++) {
    try {
      const result = await attempt();
      if (result) return result;
    } catch (error) {
      if (error instanceof AiUnavailable) throw error;
      console.warn(`[pipeline] ${name} attempt ${i + 1} failed: ${error instanceof Error ? error.name : "error"}`);
    }
  }
  return null;
}

export async function extractCriteria(brief: string): Promise<{ criteria: Criterion[]; source: Source }> {
  if (fakeMode()) {
    assertFakeAllowed();
    return { criteria: fakeCriteria(brief), source: "fake" };
  }
  const criteria = await live("criteria", async () => {
    const raw = obj(await completeJson(criteriaPrompt(brief)));
    const found = list(raw.criteria)
      .map(obj)
      .map((c) => ({ name: str(c.name), description: str(c.description) }))
      .filter((c) => !unsafeText(c.name, 80) && !unsafeText(c.description, 300))
      .slice(0, LIMITS.maxCriteria)
      .map((c, i) => ({ id: `C${i + 1}`, ...c }));
    return found.length >= LIMITS.minCriteria ? found : null;
  });
  return criteria ? { criteria, source: "ai" } : { criteria: fakeCriteria(brief), source: "fallback" };
}

async function advocate(c: Case, side: Side): Promise<AdvocateCase> {
  const project = c.projects[side];
  const ids = new Set(c.criteria.map((x) => x.id));
  const result = await live(`advocate ${side}`, async () => {
    const raw = obj(await completeJson(advocatePrompt(project, c.criteria, c.brief)));
    const opening = str(raw.opening);
    if (unsafeText(opening, 240)) return null;
    let dropped = 0;
    const points: Point[] = [];
    for (const p of list(raw.points).map(obj)) {
      const criterionId = str(p.criterion_id), claim = str(p.claim);
      if (!ids.has(criterionId) || points.some((x) => x.criterionId === criterionId)) continue;
      if (unsafeText(claim, LIMITS.claimChars) || statesAGrade(claim)) continue;
      const given = list(p.quotes).map(str).filter(Boolean).slice(0, 2);
      // The core check: an advocate can only quote what its own project really says.
      const quotes = given.filter((q) => quoteIsIn(q, project.text));
      dropped += given.length - quotes.length;
      if (quotes.length) points.push({ criterionId, claim, quotes });
    }
    return points.length ? { side, opening, points, droppedQuotes: dropped, source: "ai" as Source } : null;
  });
  return result ?? fakeAdvocate(c, side, "fallback");
}

async function rebut(c: Case, side: Side, cases: Record<Side, AdvocateCase>): Promise<Rebuttal> {
  const ids = new Set(c.criteria.map((x) => x.id));
  const result = await live(`rebuttal ${side}`, async () => {
    const raw = obj(await completeJson(
      rebuttalPrompt(c.projects[side], c.projects[other(side)], cases[side], cases[other(side)], c.criteria),
    ));
    const reply = str(raw.reply), learn = str(raw.learn), learnCriterionId = str(raw.learn_criterion_id);
    if (unsafeText(reply, LIMITS.replyChars) || unsafeText(learn, LIMITS.claimChars)) return null;
    if (statesAGrade(reply) || statesAGrade(learn) || !ids.has(learnCriterionId)) return null;
    return { side, reply, learn, learnCriterionId, source: "ai" as Source };
  });
  return result ?? fakeRebuttal(c, side, "fallback");
}

type RawVerdict = { upperHand: Pick; reason: string; nextStepA: string; nextStepB: string };

/** One comparison with `first` shown as Project 1. Returns calls mapped back to sides a and b. */
async function compare(c: Case, first: Side): Promise<Map<string, RawVerdict> | null> {
  const { advocates, rebuttals } = c.hearing;
  if (!advocates || !rebuttals) return null;
  const second = other(first);
  const pack = (s: Side) => ({ project: c.projects[s], advocate: advocates[s], rebuttal: rebuttals[s] });
  const raw = obj(await completeJson(verdictPrompt(pack(first), pack(second), c.criteria)));
  const calls = new Map<string, RawVerdict>();
  for (const v of list(raw.criteria).map(obj)) {
    const hand = str(v.upper_hand);
    const upperHand: Pick | null = hand === "1" ? first : hand === "2" ? second : hand === "even" ? "even" : null;
    const reason = str(v.reason), step1 = str(v.next_step_1), step2 = str(v.next_step_2);
    if (!upperHand || [reason, step1, step2].some((t) => unsafeText(t, LIMITS.claimChars) || statesAGrade(t))) continue;
    calls.set(str(v.criterion_id), {
      upperHand, reason,
      nextStepA: first === "a" ? step1 : step2,
      nextStepB: first === "a" ? step2 : step1,
    });
  }
  return c.criteria.every((x) => calls.has(x.id)) ? calls : null;
}

async function weigh(c: Case): Promise<Verdict[]> {
  // Run it twice with the projects in swapped places, at the same time. Position must not decide.
  const [ab, ba] = await Promise.all([
    live("verdicts a-first", () => compare(c, "a")),
    live("verdicts b-first", () => compare(c, "b")),
  ]);
  if (!ab || !ba) return fakeVerdicts(c, "fallback");
  return c.criteria.map((criterion) => {
    const one = ab.get(criterion.id)!, two = ba.get(criterion.id)!;
    const { upperHand, stable } = reconcile(one.upperHand, two.upperHand);
    return {
      criterionId: criterion.id,
      upperHand,
      reason: stable ? one.reason : "The call changed when the two projects swapped places, so it is too close to call.",
      nextStepA: one.nextStepA,
      nextStepB: one.nextStepB,
      stable,
      source: "ai",
    };
  });
}

/**
 * Fake answers come back at once. On stage that hides the three rounds, so FAKE_DELAY_MS can hold
 * each one for a moment. It is 0 unless set, and never applies to live AI.
 */
const stagePause = () => new Promise((done) => setTimeout(done, Number(process.env.FAKE_DELAY_MS) || 0));

export async function runAdvocates(c: Case): Promise<Record<Side, AdvocateCase>> {
  if (fakeMode()) {
    assertFakeAllowed();
    await stagePause();
    return isSampleCase(c) ? structuredClone(SAMPLE_ADVOCATES) : { a: fakeAdvocate(c, "a"), b: fakeAdvocate(c, "b") };
  }
  const [a, b] = await Promise.all(SIDES.map((side) => advocate(c, side)));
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
  const [a, b] = await Promise.all(SIDES.map((side) => rebut(c, side, cases)));
  return { a, b };
}

export async function runVerdicts(c: Case): Promise<Verdict[]> {
  if (!c.hearing.advocates || !c.hearing.rebuttals) throw new Error("rebuttals must run first");
  if (fakeMode()) {
    assertFakeAllowed();
    await stagePause();
    return isSampleCase(c) ? structuredClone(SAMPLE_VERDICTS) : fakeVerdicts(c);
  }
  return weigh(c);
}
