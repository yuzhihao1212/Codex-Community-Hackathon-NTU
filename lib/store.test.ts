// The same checks run against all three stores. The Blobs store is tested with the real
// @netlify/blobs client talking to the local server that package ships for tests: nothing here
// touches Netlify or needs an account.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { getStore as openBlobs } from "@netlify/blobs";
import { BlobsServer } from "@netlify/blobs/server";
import { addReview, createCase, getCase, reviewerView, runStep, savePicks } from "./cases.ts";
import { SAMPLE_A, SAMPLE_B, SAMPLE_BRIEF } from "./sample.ts";
import { blobStore } from "./store-blobs.ts";
import type { Bucket } from "./store-blobs.ts";
import { fileStore, memoryStore, storeKind } from "./store.ts";
import type { Store } from "./store.ts";
import type { Case, Review } from "./types.ts";

const dir = await mkdtemp(join(tmpdir(), "counterpart-store-"));
const server = new BlobsServer({ directory: join(dir, "blobs"), token: "local-test-token", logger: () => {} });
const { port } = await server.start();
const local = `http://localhost:${port}`;
const writes: string[] = [];

/** The production bucket, pointed at the local server. Same store name and consistency. */
async function localBucket(): Promise<Bucket> {
  const bucket = openBlobs({
    name: "counterpart", consistency: "strong", siteID: "local-site", token: "local-test-token",
    edgeURL: local, uncachedEdgeURL: local, apiURL: local,
  }) as Bucket;
  return {
    get: (key, options) => bucket.get(key, options),
    list: (options) => bucket.list(options),
    setJSON: (key, value, options) => (writes.push(key), bucket.setJSON(key, value, options)),
  };
}

after(async () => {
  await server.stop();
  await rm(dir, { recursive: true, force: true });
  delete (globalThis as { __counterpartStore?: Store }).__counterpartStore;
});

const id = (n: number) => n.toString(16).padStart(20, "0");
const aCase = (n: number): Case => ({
  id: id(n), reviewKey: id(n + 1), createdAt: "2026-12-22T04:00:00.000Z", brief: "A brief.",
  projects: { a: { title: "A", text: "First." }, b: { title: "B", text: "Second." } }, mine: "a",
  criteria: [{ id: "c1", name: "Evidence", description: "" }], criteriaSource: "fake",
  studentPicks: null, hearing: {}, reviews: [],
});
const aReview = (n: number, at: string): Review => ({
  id: id(n), name: `Reviewer ${n}`, field: "", picks: { c1: "a" }, feedbackA: "x", feedbackB: "y", createdAt: at,
});

const stores: [string, Store][] = [
  ["memory", memoryStore()],
  ["file", fileStore(join(dir, "files"))],
  ["blobs", blobStore(localBucket)],
];

for (const [name, store] of stores) {
  test(`${name}: a saved case comes back, and only its review key opens it for a professor`, async () => {
    const c = aCase(100);
    await store.put(c);
    assert.deepEqual(await store.get(c.id), c);
    assert.equal(await store.get(id(999)), null);
    assert.equal(await store.get("../cases"), null);
    assert.equal(await store.idForReviewKey(c.reviewKey), c.id);
    assert.equal(await store.idForReviewKey(c.id), null);
  });

  test(`${name}: reviews sent at the same moment are all kept, oldest first`, async () => {
    const c = aCase(200);
    await store.put(c);
    await Promise.all([
      store.addReview(c.id, aReview(3, "2026-12-22T05:00:03.000Z")),
      store.addReview(c.id, aReview(1, "2026-12-22T05:00:01.000Z")),
      store.addReview(c.id, aReview(2, "2026-12-22T05:00:02.000Z")),
    ]);
    assert.deepEqual((await store.get(c.id))!.reviews.map((r) => r.name), ["Reviewer 1", "Reviewer 2", "Reviewer 3"]);
  });

  test(`${name}: saving the case again can't wipe a review that arrived meanwhile`, async () => {
    const stale = aCase(300);
    await store.put(stale);
    await store.addReview(stale.id, aReview(4, "2026-12-22T05:00:04.000Z"));
    // A round of the hearing finishes and saves the copy it loaded before the review came in.
    await store.put({ ...stale, studentPicks: { c1: "b" } });
    const now = (await store.get(stale.id))!;
    assert.deepEqual(now.studentPicks, { c1: "b" });
    assert.equal(now.reviews.length, 1);
    // And another case's reviews never leak into this one.
    assert.equal((await store.get(aCase(100).id))!.reviews.length, 0);
  });
}

test("blobs: the whole flow runs on it, with two professors answering at once", async () => {
  (globalThis as { __counterpartStore?: Store }).__counterpartStore = blobStore(localBucket);
  process.env.FAKE_AI = "true";
  const created = await createCase({ brief: SAMPLE_BRIEF, a: SAMPLE_A, b: SAMPLE_B, mine: "a" });
  const picks = Object.fromEntries(created.criteria.map((x) => [x.id, "a"]));
  await savePicks(created.id, { picks });
  for (const step of ["advocates", "rebuttals", "verdicts"]) await runStep(created.id, step);

  assert.equal((await reviewerView(created.reviewKey)).answered, false);
  const review = { picks, feedbackA: "Test with a real stall owner.", feedbackB: "Ask why loans didn't happen." };
  const [first] = await Promise.all([
    addReview(created.reviewKey, { ...review, name: "Dr Tan" }),
    addReview(created.reviewKey, { ...review, name: "Dr Lim" }),
  ]);
  const done = await getCase(created.id);
  assert.equal(done.hearing.verdicts?.length, created.criteria.length);
  assert.deepEqual(done.reviews.map((r) => r.name).sort(), ["Dr Lim", "Dr Tan"]);
  assert.equal((await reviewerView(created.reviewKey, first.id)).answered, true);
  // The case record is never rewritten to add a review.
  const caseWrites = writes.filter((key) => key === `cases/${created.id}`).length;
  assert.equal(caseWrites, 5, "one write each for create, picks and the three rounds");
});

test("the store is chosen by STORE, else by where it runs", () => {
  assert.equal(storeKind({}), "file");
  assert.equal(storeKind({ NETLIFY_BLOBS_CONTEXT: "abc" }), "blobs");
  assert.equal(storeKind({ NETLIFY: "true" }), "blobs");
  assert.equal(storeKind({ NETLIFY: "true", STORE: "memory" }), "memory");
  assert.equal(storeKind({ STORE: "blobs" }), "blobs");
  assert.equal(storeKind({ STORE: "nonsense" }), "file");
});
