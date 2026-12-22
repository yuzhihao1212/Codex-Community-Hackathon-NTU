// Fake mode: canned answers built from the input itself, so it works for any brief and any two
// projects, costs nothing and is the same every time. Also the fallback when live output fails its checks.
import type { AdvocateCase, Case, Criterion, FollowUpResult, FollowUpSide, Pick, Rebuttal, Side, Source, Verdict } from "./types.ts";

const other = (side: Side): Side => (side === "a" ? "b" : "a");

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 6 && s.length <= 260);
}

function keywords(criterion: Criterion): string[] {
  return `${criterion.name} ${criterion.description}`.toLowerCase().match(/[a-z]{5,}/g) ?? [];
}

function hits(text: string, words: string[]): number {
  const lower = text.toLowerCase();
  return words.reduce((n, w) => n + (lower.includes(w.slice(0, 5)) ? 1 : 0), 0);
}

export function fakeCriteria(brief: string): Criterion[] {
  const listed = brief
    .split("\n")
    .map((line) => line.match(/^\s*(?:\d+[.)]|[-*\u2022])\s+(.{3,})$/)?.[1])
    .filter((line): line is string => Boolean(line))
    .slice(0, 6)
    .map((line) => {
      const [name, ...rest] = line.split(/:\s+/);
      return { name: name.slice(0, 60), description: rest.join(": ") || name };
    });
  const found = listed.length >= 2 ? listed : [
    { name: "Problem and users", description: "A clear problem and evidence of who has it." },
    { name: "Technical quality", description: "Sound design and choices that are explained." },
    { name: "Evidence", description: "Proof that it works." },
    { name: "Communication", description: "Clear, honest writing." },
  ];
  return found.map((c, i) => ({ id: `C${i + 1}`, ...c }));
}

export function fakeAdvocate(c: Case, side: Side, source: Source = "fake"): AdvocateCase {
  const project = c.projects[side];
  const pool = sentences(project.text);
  const points = c.criteria.flatMap((criterion, i) => {
    const words = keywords(criterion);
    const best = [...pool].sort((x, y) => hits(y, words) - hits(x, words))[0] ?? pool[i % Math.max(pool.length, 1)];
    return best
      ? [{ criterionId: criterion.id, claim: `On ${criterion.name.toLowerCase()}, ${project.title} speaks for itself here.`, quotes: [best] }]
      : [];
  });
  return {
    side,
    opening: `${project.title} answers the brief with work you can point to.`,
    points,
    droppedQuotes: 0,
    source,
  };
}

export function fakeRebuttal(c: Case, side: Side, source: Source = "fake"): Rebuttal {
  const mine = c.projects[side].title, theirs = c.projects[other(side)].title;
  const criterion = c.criteria[side === "a" ? c.criteria.length - 1 : 0];
  return {
    side,
    reply: `${theirs} makes a fair point, but ${mine} backs its claims with what it actually did.`,
    learn: `Borrow how ${theirs} handles ${criterion.name.toLowerCase()}.`,
    learnCriterionId: criterion.id,
    source,
  };
}

/** Counts criterion words in each project. Deterministic, so swapping the order never flips it. */
export function fakeVerdicts(c: Case, source: Source = "fake"): Verdict[] {
  return c.criteria.map((criterion) => {
    const words = keywords(criterion);
    const a = hits(c.projects.a.text, words), b = hits(c.projects.b.text, words);
    const upperHand: Pick = Math.abs(a - b) < 1 ? "even" : a > b ? "a" : "b";
    const name = criterion.name.toLowerCase();
    return {
      criterionId: criterion.id,
      upperHand,
      reason: upperHand === "even"
        ? `Both projects say about as much on ${name}.`
        : `${c.projects[upperHand].title} says more that bears on ${name}.`,
      nextStepA: `Add one concrete example of ${name} to ${c.projects.a.title}.`,
      nextStepB: `Add one concrete example of ${name} to ${c.projects.b.title}.`,
      stable: true,
      source,
    };
  });
}

/** Deterministic offline follow-up answer built from matching project sentences. */
export function fakeFollowUp(c: Case, criterion: Criterion, question: string, source: Source = "fake"): FollowUpResult {
  const qWords = `${question} ${criterion.name}`.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const answerSide = (side: Side): FollowUpSide => {
    const project = c.projects[side];
    const pool = sentences(project.text);
    const ranked = [...pool].sort((x, y) => hits(y, qWords) - hits(x, qWords));
    const best = ranked[0];
    const matched = best && hits(best, qWords) > 0;
    return {
      side,
      answer: matched
        ? `On that question, ${project.title} points directly to what it recorded in the text.`
        : `${project.title} does not directly address this specific question in its write-up.`,
      quotes: matched && best ? [best] : [],
      droppedQuotes: 0,
      source,
    };
  };
  const a = answerSide("a");
  const b = answerSide("b");
  const judgeNote =
    a.quotes.length && b.quotes.length
      ? `Both ${c.projects.a.title} and ${c.projects.b.title} touch on this point; compare the quoted evidence above to see which answers your question more directly.`
      : a.quotes.length
        ? `${c.projects.a.title} gives text addressing your question, while ${c.projects.b.title} leaves this point unaddressed.`
        : b.quotes.length
          ? `${c.projects.b.title} gives text addressing your question, while ${c.projects.a.title} leaves this point unaddressed.`
          : `Neither ${c.projects.a.title} nor ${c.projects.b.title} directly answers this question in the submitted text.`;
  return {
    criterionId: criterion.id,
    question,
    advocates: { a, b },
    judgeNote,
    source,
  };
}
