import assert from "node:assert/strict";
import { test } from "node:test";
import { quoteIsIn, reconcile, statesAGrade, unsafeText } from "./checks.ts";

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

test("text that states a grade is caught, and ordinary numbers are not", () => {
  assert.equal(statesAGrade("This deserves 85% on testing."), true);
  assert.equal(statesAGrade("I would give it 7/10."), true);
  assert.equal(statesAGrade("They timed 60 queues and interviewed 14 students."), false);
});
