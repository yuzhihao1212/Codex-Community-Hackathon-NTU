// The shapes every part of the app shares. Keep this file free of logic.

export type Side = "a" | "b";
/** Which project has the upper hand on one criterion. "even" means too close to call. */
export type Pick = Side | "even";
/** Who wrote a piece of text: the live model, fake mode, or the fallback after a failed check. */
export type Source = "ai" | "fake" | "fallback";
export type Step = "advocates" | "rebuttals" | "verdicts";

export interface Project {
  title: string;
  text: string;
}

export interface Criterion {
  id: string; // "C1", "C2", ...
  name: string;
  description: string;
}

export interface Point {
  criterionId: string;
  claim: string;
  /** Only quotes found word for word in the advocate's own project survive. */
  quotes: string[];
  /** Words to lift out of the first quote on stage. The screen marks one only if it's in the quote word for word. */
  keys?: string[];
}

export interface AdvocateCase {
  side: Side;
  opening: string;
  points: Point[];
  /** Quotes the model gave that were not in the project, so the code removed them. */
  droppedQuotes: number;
  source: Source;
}

export interface Rebuttal {
  side: Side;
  reply: string;
  /** Words to lift out of the reply on stage, word for word. */
  keys?: string[];
  /** One thing this advocate's own project could learn from the other one. */
  learn: string;
  learnCriterionId: string;
  source: Source;
}

export interface Verdict {
  criterionId: string;
  upperHand: Pick;
  reason: string;
  nextStepA: string;
  nextStepB: string;
  /** False when the call flipped after the projects swapped places, so the code set it to "even". */
  stable: boolean;
  source: Source;
  /** True when the Judge triggered targeted advocate cross-examination for this criterion. */
  crossExamined?: boolean;
  /** The targeted question posed by the Judge during cross-examination, if triggered. */
  followUpQuestion?: string;
}

export interface Hearing {
  advocates?: Record<Side, AdvocateCase>;
  rebuttals?: Record<Side, Rebuttal>;
  verdicts?: Verdict[];
}

export interface FollowUpSide {
  side: Side;
  answer: string;
  /** Only quotes found word for word in this side's project text survive. */
  quotes: string[];
  droppedQuotes: number;
  source: Source;
}

export interface FollowUpResult {
  criterionId: string;
  question: string;
  advocates: Record<Side, FollowUpSide>;
  judgeNote: string;
  source: Source;
}

export interface AgentProgressEvent {
  step: Step | "ask";
  agent: string;
  detail: string;
  /** 0 to 100 progress across the current flow. */
  progress: number;
  kind?: "start" | "done" | "guardrail" | "cross_exam";
}

export type ProgressSink = (event: AgentProgressEvent) => void;

export interface Review {
  id: string;
  name: string;
  field: string;
  picks: Record<string, Pick>;
  feedbackA: string;
  feedbackB: string;
  createdAt: string;
}

export interface Case {
  id: string; // the student's key
  reviewKey: string; // the professor's key, a different secret
  createdAt: string;
  brief: string;
  projects: Record<Side, Project>;
  /** Which project is the student's own, if either. */
  mine: Side | null;
  criteria: Criterion[];
  criteriaSource: Source;
  /** Null until the student has judged. No agent runs before that. */
  studentPicks: Record<string, Pick> | null;
  /** The student's picks after the hearing: kept or changed on each row where the AI saw it differently. The first picks stay as they were. */
  finalPicks?: Record<string, Pick>;
  hearing: Hearing;
  reviews: Review[];
}
