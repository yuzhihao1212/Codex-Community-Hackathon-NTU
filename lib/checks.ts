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
  const q = normalise(quote).replace(/^["'. \u2026\u300c\u300d]+|["'. \u2026\u300c\u300d]+$/g, "");
  const isCjk = /[\u4e00-\u9fff]/.test(q);
  const longEnough = isCjk ? q.replace(/\s+/g, "").length >= 8 : q.split(" ").length >= 4;
  return longEnough && normalise(source).includes(q);
}

const LINK = /(https?:\/\/|www\.)\S+|\b[\w.+-]+@[\w-]+\.[\w.]+\b/i;
const MARKUP = /<\/?[a-z][^>]*>|\[[^\]]+\]\([^)]+\)|```/i;

// Explicit score/grade/mark wording, e.g. "deserves 85%", "give it 7/10", "score: 8/10", "grade is B+".
const GRADE_PHRASE =
  /\b(?:grade|mark|score|rating|award|deserve|deserves|give|gives|get|gets|earn|earns|worth|rated|scored|marked|graded)\b[^.?!;\n]{0,28}?\b\d{1,3}(?:\.\d+)?\s?(?:%|\/\s?\d{1,3}\b|out of \d{1,3}\b)/i;
const GRADE_LABEL = /\b(?:grade|mark|score|rating)s?\s*(?:of|is|are|:|=)\s*(?:\d|[A-F][+-]?\b)/i;
// Standalone rubric-style fractions (e.g. "7/10", "4/5") not followed by counted factual nouns like "students" or "users".
const RUBRIC_FRACTION =
  /\b\d{1,2}\s*\/\s*(?:5|10|20|100)\b(?!\s*(?:students?|users?|queues?|tests?|people|participants?|respondents?|interviews?|loans?|books?|trials?|weeks?|days?|hours?|minutes?|seconds?|ms|requests?|stalls?|cases?|items?|samples?)\b)/i;
// Case-sensitive letter grade assignments so lowercase "a" is never flagged.
const LETTER_GRADE =
  /\b(?:[Gg]rade|[Mm]ark)\s+(?:of\s+|is\s+|:\s*)?[A-F][+-]?(?=\s|[.,!?;]|$)|\b(?:[Dd]eserves?|[Gg]ets?|[Ee]arns?|[Gg]ives?|[Ww]orth)\s+(?:an?\s+)?(?:[A-D][+-]|F)(?=\s|[.,!?;]|$)/;
// Overall winner or ranking language violates Product Rule #3 (no overall winner, no ranking).
const WINNER_OR_RANK =
  /\b(?:overall\s+winner|wins?\s+overall|clear\s+winner|is\s+the\s+winner|ranked?\s+#?\d|rank\s+1st|#1\s+project|total\s+score)\b/i;

/** Why a piece of model text can't be shown, or null when it can. */
export function unsafeText(text: string, maxChars: number): string | null {
  if (!text.trim()) return "empty";
  if (text.length > maxChars) return `over ${maxChars} characters`;
  if (LINK.test(text)) return "contains a link or address";
  if (MARKUP.test(text)) return "contains markup";
  return null;
}

/**
 * The product gives feedback, never grades or overall winners.
 * Factual project metrics (e.g. "latency dropped 40%", "14/20 students") are allowed.
 */
export function statesAGrade(text: string): boolean {
  return (
    GRADE_PHRASE.test(text) ||
    GRADE_LABEL.test(text) ||
    RUBRIC_FRACTION.test(text) ||
    LETTER_GRADE.test(text) ||
    WINNER_OR_RANK.test(text)
  );
}

const INTERNAL_PROJECT_LABEL = /\bproject\s+[12]\b/i;

/** True when Judge text leaks internal "Project 1" / "Project 2" slot labels instead of using project titles. */
export function leaksInternalLabel(text: string, allowedTitles: string[] = []): boolean {
  if (!INTERNAL_PROJECT_LABEL.test(text)) return false;
  const lower = text.toLowerCase();
  const allowed = allowedTitles.map((t) => t.toLowerCase());
  const matches = lower.match(/\bproject\s+[12]\b/g) ?? [];
  return matches.some((m) => !allowed.some((t) => t.includes(m)));
}

/**
 * The comparison runs twice with the projects in swapped places.
 * Same call both times: keep it. Different: too close to call.
 */
export function reconcile(first: Pick, second: Pick): { upperHand: Pick; stable: boolean } {
  return first === second ? { upperHand: first, stable: true } : { upperHand: "even", stable: false };
}
