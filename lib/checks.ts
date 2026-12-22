// Deterministic checks on what the model writes. The model argues; this code decides what is kept.
import type { Pick } from "./types.ts";

export function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** True when the quote appears word for word in the source (ignoring case, spacing and outer punctuation). */
export function quoteIsIn(quote: string, source: string): boolean {
  const q = normalise(quote).replace(/^["'. \u2026]+|["'. \u2026]+$/g, "");
  return q.split(" ").length >= 4 && normalise(source).includes(q);
}

const LINK = /(https?:\/\/|www\.)\S+|\b[\w.+-]+@[\w-]+\.[\w.]+\b/i;
const MARKUP = /<\/?[a-z][^>]*>|\[[^\]]+\]\([^)]+\)|```/i;
const GRADE = /\b\d{1,3}\s?(%|\/\s?\d{1,3}\b)|\b(grade|mark|score)s?\s+(of|is|:)\b/i;

/** Why a piece of model text can't be shown, or null when it can. */
export function unsafeText(text: string, maxChars: number): string | null {
  if (!text.trim()) return "empty";
  if (text.length > maxChars) return `over ${maxChars} characters`;
  if (LINK.test(text)) return "contains a link or address";
  if (MARKUP.test(text)) return "contains markup";
  return null;
}

/** The product gives feedback, never grades. Verdict text that states a mark is rejected. */
export function statesAGrade(text: string): boolean {
  return GRADE.test(text);
}

/**
 * The comparison runs twice with the projects in swapped places.
 * Same call both times: keep it. Different: too close to call.
 */
export function reconcile(first: Pick, second: Pick): { upperHand: Pick; stable: boolean } {
  return first === second ? { upperHand: first, stable: true } : { upperHand: "even", stable: false };
}
