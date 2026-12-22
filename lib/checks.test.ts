import assert from "node:assert/strict";
import { test } from "node:test";
import { leaksInternalLabel, quoteIsIn, reconcile, statesAGrade, unsafeText } from "./checks.ts";

const source = "We interviewed 14 students outside the canteen at lunch.\nNine said they\u2019d skipped lunch.";

test("a quote copied from the project is kept, whatever its case, spacing or outer punctuation", () => {
  assert.equal(quoteIsIn('"interviewed 14 students outside the canteen."', source), true);
  assert.equal(quoteIsIn("INTERVIEWED 14   STUDENTS outside the canteen", source), true);
  assert.equal(quoteIsIn("Nine said they'd skipped lunch", source), true);
});

test("an invented or altered quote is rejected", () => {
  assert.equal(quoteIsIn("We interviewed 40 students outside the canteen", source), false);
  assert.equal(quoteIsIn("students loved the app and used it daily", source), false);
});

test("a quote under four words is too short to count as evidence", () => {
  assert.equal(quoteIsIn("14 students", source), false);
});

test("Chinese quotes are verified by character length rather than spaces", () => {
  const zh = "我们在食堂门口采访了十四名学生，并记录了六十次排队等待时间。";
  assert.equal(quoteIsIn("在食堂门口采访了十四名学生", zh), true);
  assert.equal(quoteIsIn("采访了学生", zh), false);
});

test("the order swap keeps a call that holds and voids one that flips", () => {
  assert.deepEqual(reconcile("a", "a"), { upperHand: "a", stable: true });
  assert.deepEqual(reconcile("even", "even"), { upperHand: "even", stable: true });
  assert.deepEqual(reconcile("a", "b"), { upperHand: "even", stable: false });
  assert.deepEqual(reconcile("b", "even"), { upperHand: "even", stable: false });
});

test("links, markup, empty and over-long text can't be shown", () => {
  assert.ok(unsafeText("see https://example.com now", 100));
  assert.ok(unsafeText("<b>bold</b> claim", 100));
  assert.ok(unsafeText("   ", 100));
  assert.ok(unsafeText("x".repeat(101), 100));
  assert.equal(unsafeText("A plain, specific sentence.", 100), null);
});

test("text that states a grade, score or overall winner is caught, while factual metrics are allowed", () => {
  assert.equal(statesAGrade("This deserves 85% on testing."), true);
  assert.equal(statesAGrade("I would give it 7/10."), true);
  assert.equal(statesAGrade("Score: 9/10 for evidence."), true);
  assert.equal(statesAGrade("It deserves an A+ for clarity."), true);
  assert.equal(statesAGrade("QueueLess is the overall winner here."), true);

  assert.equal(statesAGrade("They timed 60 queues and interviewed 14 students."), false);
  assert.equal(statesAGrade("Caching cut average latency by 40% during lunch rush."), false);
  assert.equal(statesAGrade("90% of surveyed students wanted shorter queues."), false);
  assert.equal(statesAGrade("14/20 students finished the task without help."), false);
  assert.equal(statesAGrade("This is a strong, concrete reflection."), false);
});

test("internal Project 1 / Project 2 slot labels are flagged unless a project is actually named that", () => {
  assert.equal(leaksInternalLabel("Project 1 provides stronger user interviews.", ["QueueLess", "ShelfShare"]), true);
  assert.equal(leaksInternalLabel("Compare with project 2's trial.", ["QueueLess", "ShelfShare"]), true);
  assert.equal(leaksInternalLabel("QueueLess provides stronger user interviews.", ["QueueLess", "ShelfShare"]), false);
  assert.equal(leaksInternalLabel("Project 1 ran 14 interviews.", ["Project 1", "Project 2"]), false);
});
