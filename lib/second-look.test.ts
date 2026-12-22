import assert from "node:assert/strict";
import { test } from "node:test";
import { HttpError, createCase, runStep, savePicks, saveSecondLook } from "./cases.ts";
import { SAMPLE_A, SAMPLE_B, SAMPLE_BRIEF } from "./sample.ts";

process.env.STORE = "memory";
const status = (code: number) => (e: unknown) => e instanceof HttpError && e.status === code;
// The sample's AI calls are a, b, b, even. These picks differ from it on C3 and C4.
const first = { C1: "a", C2: "b", C3: "a", C4: "a" };

async function heard() {
  const c = await createCase({ brief: SAMPLE_BRIEF, a: SAMPLE_A, b: SAMPLE_B, mine: "a" });
  await savePicks(c.id, { picks: first });
  await runStep(c.id, "advocates");
  await runStep(c.id, "rebuttals");
  return c.id;
}

test("the second look waits for the hearing, and never rewrites the first picks", async () => {
  const id = await heard();
  await assert.rejects(saveSecondLook(id, { picks: { C3: "b", C4: "a" } }), status(409));
  await runStep(id, "verdicts");
  const c = await saveSecondLook(id, { picks: { C3: "b", C4: "a" } });
  assert.deepEqual(c.studentPicks, first);
  assert.deepEqual(c.finalPicks, { C1: "a", C2: "b", C3: "b", C4: "a" });
  await assert.rejects(saveSecondLook(id, { picks: { C3: "a", C4: "a" } }), status(409));
});

test("the second look needs an answer on every row that differs, and only keep or the AI's call", async () => {
  const id = await heard();
  await runStep(id, "verdicts");
  await assert.rejects(saveSecondLook(id, { picks: { C3: "b" } }), status(400));
  await assert.rejects(saveSecondLook(id, { picks: { C3: "even", C4: "a" } }), status(400));
  // A row where the student and the AI agreed can't be changed here.
  const c = await saveSecondLook(id, { picks: { C1: "b", C3: "a", C4: "even" } });
  assert.deepEqual(c.finalPicks, { C1: "a", C2: "b", C3: "a", C4: "even" });
});
