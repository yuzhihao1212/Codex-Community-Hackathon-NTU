import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { HttpError, addReview, createCase, getCase, reviewerView, runStep, savePicks } from "./cases.ts";
import { quoteIsIn } from "./checks.ts";
import { AiUnavailable } from "./llm.ts";
import { SAMPLE_A, SAMPLE_B, SAMPLE_BRIEF } from "./sample.ts";
import type { Case, Pick } from "./types.ts";

process.env.STORE = "memory";
const input = { brief: SAMPLE_BRIEF, a: SAMPLE_A, b: SAMPLE_B, mine: "a" };
const allPicks = (c: Case, pick: Pick) => Object.fromEntries(c.criteria.map((x) => [x.id, pick]));
const status = (code: number) => (e: unknown) => e instanceof HttpError && e.status === code;
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  process.env.FAKE_AI = "true";
  delete process.env.JUDGE_CROSS_EXAMINE;
  delete (process.env as Record<string, string | undefined>).NODE_ENV;
  delete process.env.SAMPLE_SITE;
});

async function judged(): Promise<Case> {
  const c = await createCase(input);
  return savePicks(c.id, { picks: allPicks(c, "a") });
}

test("fake mode runs the whole flow, and every quote is really in its own project", async () => {
  let c = await judged();
  assert.equal(c.criteria.length, 4);
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);
  assert.equal(c.hearing.verdicts?.length, 4);
  for (const side of ["a", "b"] as const) {
    const points = c.hearing.advocates![side].points;
    assert.ok(points.length > 0);
    for (const p of points) for (const q of p.quotes) assert.ok(quoteIsIn(q, c.projects[side].text), q);
    assert.equal(c.hearing.advocates![side].source, "fake");
  }
});

test("the sample case gets its hand-written hearing, and every part of it points at a real criterion", async () => {
  let c = await judged();
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);
  const ids = c.criteria.map((x) => x.id);
  for (const side of ["a", "b"] as const) {
    // Every criterion once. The order is the advocate's own: it leads with the point the hearing stages.
    assert.deepEqual(c.hearing.advocates![side].points.map((p) => p.criterionId).sort(), ids);
    assert.ok(ids.includes(c.hearing.rebuttals![side].learnCriterionId));
  }
  assert.deepEqual(c.hearing.verdicts!.map((v) => v.criterionId), ids);
  assert.deepEqual(c.hearing.verdicts!.map((v) => v.upperHand), ["a", "b", "b", "even"]);
  assert.equal(c.hearing.verdicts![3].stable, false);
});

test("fake mode still answers for work that isn't the sample", async () => {
  const mine = { title: "My Project", text: `${SAMPLE_A.text}\n\nWe also added a dark mode after two students asked for one.` };
  let c = await createCase({ ...input, a: mine });
  c = await savePicks(c.id, { picks: allPicks(c, "b") });
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);
  assert.match(c.hearing.advocates!.a.opening, /My Project/);
  assert.equal(c.hearing.verdicts?.length, 4);
  for (const p of c.hearing.advocates!.a.points) for (const q of p.quotes) assert.ok(quoteIsIn(q, mine.text), q);
});

test("no agent runs before the student has judged", async () => {
  const c = await createCase(input);
  await assert.rejects(runStep(c.id, "advocates"), status(409));
});

test("rounds run in order, and picks lock once the advocates have spoken", async () => {
  const c = await judged();
  await assert.rejects(runStep(c.id, "verdicts"), status(409));
  await runStep(c.id, "advocates");
  await assert.rejects(savePicks(c.id, { picks: allPicks(c, "b") }), status(409));
});

test("picks must cover every criterion", async () => {
  const c = await createCase(input);
  await assert.rejects(savePicks(c.id, { picks: { C1: "a" } }), status(400));
});

test("a professor sees no picks and no AI view until they have answered", async () => {
  let c = await judged();
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  const before = await reviewerView(c.reviewKey);
  assert.equal(before.answered, false);
  assert.ok(!("hearing" in before) && !("studentPicks" in before));
  assert.ok(!JSON.stringify(before).includes(c.id), "the student's key must not leak to the reviewer");

  const review = await addReview(c.reviewKey, {
    name: "Dr Tan", field: "Software Engineering", picks: allPicks(c, "b"),
    feedbackA: "Test with a real stall owner.", feedbackB: "Find out why replies didn't become loans.",
  });
  const after = await reviewerView(c.reviewKey, review.id);
  assert.equal(after.answered, true);
  assert.ok("hearing" in after && after.hearing.verdicts);
  assert.equal((await getCase(c.id)).reviews.length, 1);
});

test("the student's key doesn't open the professor's link, and a made-up review id reveals nothing", async () => {
  const c = await judged();
  await assert.rejects(reviewerView(c.id), status(404));
  assert.equal((await reviewerView(c.reviewKey, "0".repeat(20))).answered, false);
});

test("fake mode refuses to run in production", async () => {
  (process.env as Record<string, string>).NODE_ENV = "production";
  await assert.rejects(createCase(input), AiUnavailable);
});

test("a sample site may run fake mode in production, only when SAMPLE_SITE is exactly true, and labels every answer", async () => {
  (process.env as Record<string, string>).NODE_ENV = "production";
  for (const almost of ["1", "TRUE", "yes", ""]) {
    process.env.SAMPLE_SITE = almost;
    await assert.rejects(createCase(input), AiUnavailable, `SAMPLE_SITE=${almost}`);
  }
  process.env.SAMPLE_SITE = "true";
  let c = await judged();
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);
  for (const side of ["a", "b"] as const) assert.equal(c.hearing.advocates![side].source, "fake");
  for (const v of c.hearing.verdicts!) assert.equal(v.source, "fake");
});

/** A stand-in model. It invents one quote per advocate and always favours whichever project is shown first. */
function stubModel() {
  let calls = 0;
  globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
    calls++;
    const { messages } = JSON.parse(init?.body ?? "{}");
    const system: string = messages[0].content, user = JSON.parse(messages[1].content);
    let out: unknown;
    if (system.startsWith("You read a project brief")) {
      out = { criteria: [{ name: "Problem and users", description: "A clear problem." }, { name: "Testing", description: "Proof it works." }] };
    } else if (system.includes("reply once")) {
      out = { reply: "Their survey is thin next to our interviews.", learn: "Run a trial with real users.", learn_criterion_id: "C2" };
    } else if (system.startsWith("You compare")) {
      out = { criteria: user.criteria.map((c: { id: string }) => ({
        criterion_id: c.id,
        reason: `${user.project_1.title} shows more concrete detail than ${user.project_2.title}.`,
        next_step_1: "Keep testing with real users.",
        next_step_2: "Add concrete evidence.",
        upper_hand: "1",
      })) };
    } else {
      const real = user.your_project.text.split(". ")[0];
      out = { opening: "It answers the brief.", points: [
        { criterion_id: "C1", claim: "It knows its users.", quotes: [real, "Students rated the app five stars out of five"] },
        { criterion_id: "C2", claim: "It is well tested.", quotes: ["Every test passed on every device we tried"] },
      ] };
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }] }));
  }) as typeof fetch;
  return () => calls;
}

test("live: invented quotes are removed, and a call that follows position becomes too close to call", async () => {
  process.env.FAKE_AI = "false";
  process.env.JUDGE_CROSS_EXAMINE = "false";
  process.env.LLM_API_KEY = "test-key";
  process.env.LLM_MODEL = "test-model";
  const calls = stubModel();

  let c = await judged();
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  const a = c.hearing.advocates!.a;
  assert.equal(a.source, "ai");
  assert.equal(a.points.length, 1, "the point with only an invented quote is dropped");
  assert.equal(a.points[0].quotes.length, 1);
  assert.equal(a.droppedQuotes, 2);

  for (const v of c.hearing.verdicts!) {
    assert.equal(v.upperHand, "even");
    assert.equal(v.stable, false);
  }
  assert.equal(calls(), 7, "one criteria call, two advocates, two rebuttals, two comparisons");

  await runStep(c.id, "verdicts");
  assert.equal(calls(), 7, "a finished round never runs, or spends, twice");
});

test("only the sample case offers the reviewer a sample answer, and it answers every criterion", async () => {
  const sample = await judged();
  const view = await reviewerView(sample.reviewKey);
  assert.equal(view.answered, false);
  const offered = view.answered ? undefined : view.sampleAnswer;
  assert.ok(offered);
  assert.deepEqual(Object.keys(offered.picks).sort(), sample.criteria.map((x) => x.id).sort());
  const review = await addReview(sample.reviewKey, offered);
  assert.match(review.field, /sample/);

  const other = await createCase({ ...input, a: { title: "Mine", text: `${SAMPLE_A.text} One more line.` } });
  const plain = await reviewerView(other.reviewKey);
  assert.equal(plain.answered ? "answered" : plain.sampleAnswer, undefined);
});
