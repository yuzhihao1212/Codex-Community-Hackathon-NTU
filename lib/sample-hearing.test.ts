import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_ADVOCATES, SAMPLE_REBUTTALS } from "./sample-hearing.ts";

test("every key word in the sample hearing is word for word in the line it's lifted from", () => {
  let seen = 0;
  for (const side of ["a", "b"] as const) {
    for (const point of SAMPLE_ADVOCATES[side].points) {
      for (const key of point.keys ?? []) {
        seen++;
        assert.ok(point.quotes[0]?.includes(key), key);
      }
    }
    for (const key of SAMPLE_REBUTTALS[side].keys ?? []) {
      seen++;
      assert.ok(SAMPLE_REBUTTALS[side].reply.includes(key), key);
    }
  }
  assert.ok(seen >= 3, "the quotes on stage have key words to lift");
});
