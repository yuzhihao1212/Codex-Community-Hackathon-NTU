// The hearing for the sample case, written by hand. Fake mode serves it when the two projects are
// exactly the sample ones, so a demo shows a full, readable comparison with no AI call.
// Every quote below must appear word for word in lib/sample.ts: a test checks that.
import { SAMPLE_A, SAMPLE_B } from "./sample.ts";
import type { AdvocateCase, Case, Pick, Rebuttal, Side, Verdict } from "./types.ts";

/** True only for the untouched sample: same two texts, same side, and the four criteria it expects. */
export function isSampleCase(c: Case): boolean {
  return c.projects.a.text === SAMPLE_A.text && c.projects.b.text === SAMPLE_B.text
    && c.criteria.length === 4 && c.criteria.every((x, i) => x.id === `C${i + 1}`);
}

export const SAMPLE_ADVOCATES: Record<Side, AdvocateCase> = {
  a: {
    side: "a", droppedQuotes: 0, source: "fake",
    opening: "QueueLess started by standing in the queue with a stopwatch. It knows who has the problem and how bad it gets.",
    points: [
      // Testing comes first: the hearing stages the point the student's own advocate leads with.
      {
        criterionId: "C3",
        claim: "The estimate is covered by tests, and the team says plainly what is still untested.",
        keys: ["22 unit tests"],
        quotes: ["We wrote 22 unit tests for the estimate and all of them pass."],
      },
      {
        criterionId: "C1",
        claim: "The team measured the problem before building anything: real students, real queues, real numbers.",
        keys: ["14 students", "60 queues"],
        quotes: [
          "We interviewed 14 students outside the canteen at lunch and timed 60 queues over one week.",
          "Nine of the 14 said they had skipped lunch at least once this term because the queue was too long.",
        ],
      },
      {
        criterionId: "C2",
        claim: "The design is small on purpose, and its one big choice comes with a reason.",
        quotes: ["We chose taps over cameras because cameras raised privacy concerns with the canteen manager."],
      },
      {
        criterionId: "C4",
        claim: "The reflection names where the time went and what the team would do in week one instead.",
        quotes: ["If we started again we would put a paper prototype in front of a stall owner in week one."],
      },
    ],
  },
  b: {
    side: "b", droppedQuotes: 0, source: "fake",
    opening: "ShelfShare put the app in students' hands for two weeks and wrote down what broke.",
    points: [
      {
        criterionId: "C1",
        claim: "The problem comes from the team's own course, and 31 classmates answered the survey.",
        keys: ["31 students replied"],
        quotes: ["We ran a survey in our class group chat and 31 students replied, and most of them said books cost too much."],
      },
      {
        criterionId: "C2",
        claim: "Every design choice is written down, and one of them was changed by a measurement.",
        quotes: ["We documented every design choice as a short decision record, including why we rejected a single-server design after a load test showed it slowed down at 200 users."],
      },
      {
        criterionId: "C3",
        claim: "A real trial found a real bug, and the fix began with a test that failed first.",
        keys: ["time zone bug", "a test that failed"],
        quotes: [
          "Two loans went wrong because the reminder arrived after the due date, and we traced that to a time zone bug, wrote a test that failed, then fixed it.",
          "We ran a two-week trial with 18 students in one course.",
        ],
      },
      {
        criterionId: "C4",
        claim: "The team admits it built for a scale it didn't have, and counts what that cost.",
        quotes: ["We built for 200 users before we had 20."],
      },
    ],
  },
};

export const SAMPLE_REBUTTALS: Record<Side, Rebuttal> = {
  a: {
    side: "a", source: "fake",
    reply: "A survey in a group chat tells you books cost too much. It doesn't tell you anyone will lend one. ShelfShare's own trial shows the gap: 31 replies, 11 loans, and the team says it never found out why.",
    learn: "Run a trial with real users, as ShelfShare did. One lunch rush with a stall owner would answer the question QueueLess left open.",
    learnCriterionId: "C3",
  },
  b: {
    side: "b", source: "fake",
    reply: "Twenty-two passing tests show the sums are right. They can't show that a stall owner will tap during a rush, and QueueLess says so itself. ShelfShare's evidence comes from people using it.",
    learn: "Talk to users before building, as QueueLess did. Fourteen interviews and 60 timed queues say more than a group-chat survey.",
    learnCriterionId: "C1",
  },
};

export const SAMPLE_VERDICTS: Verdict[] = [
  {
    criterionId: "C1", upperHand: "a", stable: true, source: "fake",
    reason: "QueueLess interviewed students and timed 60 queues. ShelfShare's survey shows that books cost too much, but not that students would lend them.",
    nextStepA: "Interview two stall owners as well. They're users too, and nobody has asked them yet.",
    nextStepB: "Interview five of the students who replied to the survey but never borrowed a book.",
  },
  {
    criterionId: "C2", upperHand: "b", stable: true, source: "fake",
    reason: "Both explain their choices. ShelfShare wrote each one down and changed one after a load test, though the team says the design was bigger than it needed.",
    nextStepA: "Write a short decision record for taps over cameras, and say what would change your mind.",
    nextStepB: "Say which services you'd merge if you rebuilt this for 20 users.",
  },
  {
    criterionId: "C3", upperHand: "b", stable: true, source: "fake",
    reason: "ShelfShare's trial found a bug, and its fix began with a test that failed. All 22 of QueueLess's tests pass, and none of them checks whether a stall owner will tap in a lunch rush.",
    nextStepA: "Run one lunch rush with a real stall owner and count the taps they miss.",
    nextStepB: "Add a test for each loan that went wrong, then rerun the trial with a second course.",
  },
  {
    criterionId: "C4", upperHand: "even", stable: false, source: "fake",
    reason: "This call changed when the two projects swapped places, so it's too close to call. Both name a real mistake and what it cost.",
    nextStepA: "Say what the two days on the stall owner's screen taught you.",
    nextStepB: "Say what you'd have learned in the two weeks the message queue cost.",
  },
];

/**
 * A reviewer's answer for the sample case, written by hand, so a demo doesn't spend a minute typing.
 * The professor's page fills it in when the dashed F is pressed. The field says it's a sample.
 */
export const SAMPLE_REVIEW = {
  name: "Dr Tan",
  field: "Software engineering (sample reviewer)",
  picks: { C1: "a", C2: "a", C3: "b", C4: "b" } as Record<string, Pick>,
  feedbackA: "You measured the problem before you built anything, and it shows. Now put it in front of one stall owner for a full lunch rush and write down what breaks.",
  feedbackB: "Your trial found a real bug and you fixed it properly. Next, say who lends and who only borrows: 18 students is enough to see that pattern.",
};
