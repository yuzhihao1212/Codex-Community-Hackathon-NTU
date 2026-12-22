// Everything a route may do to a case. Routes stay thin; the rules live here and are tested here.
import { randomUUID } from "node:crypto";
import { unsafeText } from "./checks.ts";
import { LIMITS } from "./config.ts";
import { extractCriteria, runAdvocates, runFollowUp, runRebuttals, runVerdicts } from "./pipeline.ts";
import { SAMPLE_REVIEW, isSampleCase } from "./sample-hearing.ts";
import { getStore } from "./store.ts";
import type { Case, FollowUpResult, Pick, ProgressSink, Project, Review, Side, Step } from "./types.ts";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const key = () => randomUUID().replace(/-/g, "").slice(0, 20);
const text = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const PICKS = new Set<unknown>(["a", "b", "even"]);

function project(raw: unknown, fallbackTitle: string): Project {
  const p = (raw ?? {}) as Record<string, unknown>;
  const body = text(p.text, LIMITS.projectChars);
  if (body.length < 200) throw new HttpError(400, `${fallbackTitle} needs at least 200 characters of text.`);
  return { title: text(p.title, LIMITS.titleChars) || fallbackTitle, text: body };
}

function picks(raw: unknown, c: Case): Record<string, Pick> {
  const given = (raw ?? {}) as Record<string, unknown>;
  const out: Record<string, Pick> = {};
  for (const criterion of c.criteria) {
    if (!PICKS.has(given[criterion.id])) throw new HttpError(400, `Pick a side for "${criterion.name}".`);
    out[criterion.id] = given[criterion.id] as Pick;
  }
  return out;
}

async function load(id: string): Promise<Case> {
  const c = await getStore().get(id);
  if (!c) throw new HttpError(404, "That comparison doesn't exist.");
  return c;
}

export async function createCase(body: Record<string, unknown>): Promise<Case> {
  const brief = text(body.brief, LIMITS.briefChars);
  if (brief.length < 40) throw new HttpError(400, "The brief needs at least 40 characters.");
  const projects = { a: project(body.a, "Project A"), b: project(body.b, "Project B") };
  const { criteria, source } = await extractCriteria(brief);
  const c: Case = {
    id: key(), reviewKey: key(), createdAt: new Date().toISOString(),
    brief, projects, mine: body.mine === "a" || body.mine === "b" ? (body.mine as Side) : null,
    criteria, criteriaSource: source, studentPicks: null, hearing: {}, reviews: [],
  };
  await getStore().put(c);
  return c;
}

export const getCase = load;

/** The student judges first. Picks are final once the advocates have spoken. */
export async function savePicks(id: string, body: Record<string, unknown>): Promise<Case> {
  const c = await load(id);
  if (c.hearing.advocates) throw new HttpError(409, "The advocates have already spoken, so picks are locked.");
  c.studentPicks = picks(body.picks, c);
  await getStore().put(c);
  return c;
}

/**
 * The second look. After the hearing the student keeps or changes their pick on each row where the AI
 * saw it differently. The first picks are never rewritten, so the change can be seen. It's asked once.
 */
export async function saveSecondLook(id: string, body: Record<string, unknown>): Promise<Case> {
  const c = await load(id);
  const verdicts = c.hearing.verdicts;
  if (!c.studentPicks || !verdicts) throw new HttpError(409, "Hear both sides first.");
  if (c.finalPicks) throw new HttpError(409, "You've already taken your second look.");
  const given = (body.picks ?? {}) as Record<string, unknown>;
  const final = { ...c.studentPicks };
  for (const verdict of verdicts) {
    const before = c.studentPicks[verdict.criterionId];
    if (before === verdict.upperHand) continue;
    const now = given[verdict.criterionId];
    if (now !== before && now !== verdict.upperHand) {
      const name = c.criteria.find((x) => x.id === verdict.criterionId)?.name ?? verdict.criterionId;
      throw new HttpError(400, `Keep or change your pick for "${name}".`);
    }
    final[verdict.criterionId] = now as Pick;
  }
  c.finalPicks = final;
  await getStore().put(c);
  return c;
}

const ORDER: Step[] = ["advocates", "rebuttals", "verdicts"];

/** Runs one round of the hearing. Each round runs once; asking again returns what's stored. */
export async function runStep(id: string, step: string, onProgress?: ProgressSink): Promise<Case> {
  if (!ORDER.includes(step as Step)) throw new HttpError(404, "Unknown step.");
  const c = await load(id);
  if (!c.studentPicks) throw new HttpError(409, "Make your own picks first.");
  const before = ORDER[ORDER.indexOf(step as Step) - 1];
  if (before && !c.hearing[before]) throw new HttpError(409, `Run ${before} first.`);
  if (c.hearing[step as Step]) return c;
  if (step === "advocates") c.hearing.advocates = await runAdvocates(c, onProgress);
  if (step === "rebuttals") c.hearing.rebuttals = await runRebuttals(c, onProgress);
  if (step === "verdicts") c.hearing.verdicts = await runVerdicts(c, onProgress);
  await getStore().put(c);
  return c;
}

/**
 * Interactive Cross-Examination: after the student has judged and heard both sides, they can ask
 * both advocates a targeted follow-up question on any criterion. Stateless so Blobs never race.
 */
export async function askFollowUp(
  id: string,
  body: Record<string, unknown>,
  onProgress?: ProgressSink,
): Promise<FollowUpResult> {
  const c = await load(id);
  if (!c.studentPicks) throw new HttpError(409, "Make your own picks first.");
  if (!c.hearing.verdicts) throw new HttpError(409, "Finish the initial hearing first.");
  const criterionId = text(body.criterionId, 20);
  if (!c.criteria.some((x) => x.id === criterionId)) {
    throw new HttpError(400, "Choose a valid criterion to question.");
  }
  const question = text(body.question, 240);
  if (question.length < 5) throw new HttpError(400, "Ask a question of at least 5 characters.");
  const bad = unsafeText(question, 240);
  if (bad) throw new HttpError(400, `Keep the question plain text (${bad}).`);
  return runFollowUp(c, criterionId, question, onProgress);
}

/**
 * What a professor may see. Before they answer: the brief, the criteria and both projects, nothing
 * else. After they answer (they hold their review's id): the student's picks and the AI's view too.
 */
export async function reviewerView(reviewKey: string, reviewId?: string) {
  const id = await getStore().idForReviewKey(reviewKey);
  if (!id) throw new HttpError(404, "That review link doesn't exist.");
  const c = await load(id);
  const base = { brief: c.brief, criteria: c.criteria, projects: c.projects };
  const mine = reviewId ? c.reviews.find((r) => r.id === reviewId) : undefined;
  // The sample case offers a hand-written answer to fill in. It says nothing about the student's or the AI's view.
  if (!mine) return { ...base, answered: false as const, sampleAnswer: isSampleCase(c) ? SAMPLE_REVIEW : undefined };
  return { ...base, answered: true as const, review: mine, studentPicks: c.studentPicks, hearing: c.hearing };
}

export async function addReview(reviewKey: string, body: Record<string, unknown>): Promise<Review> {
  const id = await getStore().idForReviewKey(reviewKey);
  if (!id) throw new HttpError(404, "That review link doesn't exist.");
  const c = await load(id);
  if (c.reviews.length >= LIMITS.reviewsPerCase) throw new HttpError(409, "This comparison has enough reviews.");
  const feedbackA = text(body.feedbackA, LIMITS.feedbackChars), feedbackB = text(body.feedbackB, LIMITS.feedbackChars);
  if (!feedbackA || !feedbackB) throw new HttpError(400, "Write a line of feedback for each project.");
  const review: Review = {
    id: key(),
    name: text(body.name, 80) || "A reviewer",
    field: text(body.field, 80),
    picks: picks(body.picks, c),
    feedbackA, feedbackB,
    createdAt: new Date().toISOString(),
  };
  // Its own record, not a rewrite of the case: see Store.addReview.
  await getStore().addReview(c.id, review);
  return review;
}
