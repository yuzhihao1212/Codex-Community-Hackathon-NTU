// Cases on Netlify Blobs, so the professor's link opens from any phone.
//
// Blobs has no locking: the last write to a key wins. So nothing here reads a record, changes it
// and writes it back while someone else might do the same. A case is written by the one student
// who owns it, and every review is a record of its own.
import type { Store } from "./store.ts";
import type { Case, Review } from "./types.ts";

/** The few Blobs calls this file needs. Tests pass a stand-in; production passes the real store. */
export interface Bucket {
  get(key: string, options: { type: "json" }): Promise<unknown>;
  setJSON(key: string, value: unknown, options?: { onlyIfNew?: boolean }): Promise<unknown>;
  list(options: { prefix: string }): Promise<{ blobs: { key: string }[] }>;
}

const KEY = /^[a-f0-9]{20}$/;

/**
 * One site-wide store, read with strong consistency: a professor often opens the link seconds
 * after the case is saved, and the default (eventual) can serve an older copy for up to a minute.
 * No region is passed, so Netlify keeps it in its default region next to the functions.
 */
export async function netlifyBucket(): Promise<Bucket> {
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name: "counterpart", consistency: "strong" }) as Bucket;
}

export function blobStore(open: () => Promise<Bucket>): Store {
  let opened: Promise<Bucket> | undefined;
  const bucket = () => (opened ??= open());
  const read = async <T>(key: string) => (await (await bucket()).get(key, { type: "json" })) as T | null;

  return {
    get: async (id) => {
      if (!KEY.test(id)) return null;
      const b = await bucket();
      // The trailing slash matters: without it one case's prefix could match another's keys.
      const [c, listed] = await Promise.all([read<Case>(`cases/${id}`), b.list({ prefix: `reviews/${id}/` })]);
      if (!c) return null;
      const reviews = await Promise.all(listed.blobs.map(({ key }) => read<Review>(key)));
      return {
        ...c,
        reviews: reviews.filter((r) => r !== null).sort((x, y) => x.createdAt.localeCompare(y.createdAt)),
      };
    },
    put: async (c) => {
      const b = await bucket();
      await b.setJSON(`cases/${c.id}`, { ...c, reviews: [] });
      // Written once and never changed, so a second save doesn't spend a write on it.
      await b.setJSON(`review-keys/${c.reviewKey}`, { id: c.id }, { onlyIfNew: true });
    },
    idForReviewKey: async (key) => (KEY.test(key) ? (await read<{ id: string }>(`review-keys/${key}`))?.id ?? null : null),
    addReview: async (id, review) => {
      if (!KEY.test(id) || !KEY.test(review.id)) return;
      await (await bucket()).setJSON(`reviews/${id}/${review.id}`, review, { onlyIfNew: true });
    },
  };
}
