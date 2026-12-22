// Where cases live. One small interface, three places to keep them:
// files in .data/ for local work, memory for tests, Netlify Blobs once it's deployed.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { blobStore, netlifyBucket } from "./store-blobs.ts";
import type { Case, Review } from "./types.ts";

export interface Store {
  /** The case with every review received so far, oldest first. */
  get(id: string): Promise<Case | null>;
  /** Saves the case itself. Reviews are never written here: see addReview. */
  put(c: Case): Promise<void>;
  /** The professor's link carries reviewKey, never the student's id. */
  idForReviewKey(reviewKey: string): Promise<string | null>;
  /**
   * Each review is its own record, so two professors answering at the same moment can't
   * overwrite each other, and a review can't be lost to a round of the hearing saving the case.
   */
  addReview(id: string, review: Review): Promise<void>;
}

const KEY = /^[a-f0-9]{20}$/;
export const validKey = (key: string): boolean => KEY.test(key);

export const oldestFirst = (reviews: Review[]): Review[] =>
  reviews.sort((x, y) => x.createdAt.localeCompare(y.createdAt));

export function memoryStore(): Store {
  const cases = new Map<string, Case>(), keys = new Map<string, string>(), reviews = new Map<string, Review[]>();
  return {
    get: async (id) => {
      const c = cases.get(id);
      return c ? structuredClone({ ...c, reviews: oldestFirst([...(reviews.get(id) ?? [])]) }) : null;
    },
    put: async (c) => void (cases.set(c.id, structuredClone({ ...c, reviews: [] })), keys.set(c.reviewKey, c.id)),
    idForReviewKey: async (key) => keys.get(key) ?? null,
    addReview: async (id, review) => void reviews.set(id, [...(reviews.get(id) ?? []), structuredClone(review)]),
  };
}

export function fileStore(dir: string): Store {
  const read = async <T>(path: string): Promise<T | null> => {
    try { return JSON.parse(await readFile(path, "utf8")) as T; } catch { return null; }
  };
  const write = async (folder: string, name: string, value: unknown) => {
    await mkdir(join(dir, folder), { recursive: true });
    await writeFile(join(dir, folder, `${name}.json`), JSON.stringify(value, null, 2));
  };
  return {
    get: async (id) => {
      if (!validKey(id)) return null;
      const c = await read<Case>(join(dir, "cases", `${id}.json`));
      if (!c) return null;
      const folder = join(dir, "reviews", id);
      const names = await readdir(folder).catch(() => [] as string[]);
      const reviews = await Promise.all(names.map((name) => read<Review>(join(folder, name))));
      return { ...c, reviews: oldestFirst(reviews.filter((r) => r !== null)) };
    },
    put: async (c) => {
      await write("cases", c.id, { ...c, reviews: [] });
      await write("review-keys", c.reviewKey, { id: c.id });
    },
    idForReviewKey: async (key) =>
      validKey(key) ? (await read<{ id: string }>(join(dir, "review-keys", `${key}.json`)))?.id ?? null : null,
    addReview: async (id, review) => {
      if (validKey(id) && validKey(review.id)) await write(join("reviews", id), review.id, review);
    },
  };
}

/**
 * STORE wins when set. Without it: Blobs wherever Netlify's own settings are present, files
 * everywhere else. Set STORE=blobs on the deployed site anyway, so this never has to guess.
 */
export function storeKind(env: Record<string, string | undefined> = process.env): "memory" | "file" | "blobs" {
  if (env.STORE === "memory" || env.STORE === "file" || env.STORE === "blobs") return env.STORE;
  const onNetlify = env.NETLIFY_BLOBS_CONTEXT || env.NETLIFY || env.NETLIFY_DEV
    || (globalThis as { netlifyBlobsContext?: string }).netlifyBlobsContext;
  return onNetlify ? "blobs" : "file";
}

// Kept on globalThis so Next's dev reloads don't wipe the memory store.
const holder = globalThis as { __counterpartStore?: Store };

export function getStore(): Store {
  const kind = storeKind();
  holder.__counterpartStore ??=
    kind === "memory" ? memoryStore()
    : kind === "blobs" ? blobStore(netlifyBucket)
    : fileStore(process.env.DATA_DIR ?? join(process.cwd(), ".data"));
  return holder.__counterpartStore;
}
