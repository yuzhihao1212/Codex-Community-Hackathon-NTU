// A made-up brief and two made-up projects, for demos, fake mode and tests. No real student's work.
import type { Project } from "./types.ts";

export const SAMPLE_BRIEF = `Campus Life App: Team Project Brief

Build a small app that fixes one everyday problem for students on campus. You will be assessed on four things.

1. Problem and users: a clear problem, backed by talking to the students who have it.
2. Technical design: sensible structure, and choices you can explain.
3. Testing and evidence: proof that it works, including tests that could have failed.
4. Reflection: an honest account of what went wrong and what you would change.`;

export const SAMPLE_A: Project = {
  title: "QueueLess",
  text: `QueueLess shows how long each canteen stall's queue is, so students can decide where to eat before they walk over.

We interviewed 14 students outside the canteen at lunch and timed 60 queues over one week. Nine of the 14 said they had skipped lunch at least once this term because the queue was too long. The longest queue we timed was 23 minutes.

The app is a React page backed by one small server. Stall owners tap a button when the queue passes a marked line on the floor, and the server turns those taps into a wait estimate. We chose taps over cameras because cameras raised privacy concerns with the canteen manager.

We wrote 22 unit tests for the estimate and all of them pass. We did not test with real stall owners during a lunch rush, so we don't know if they will remember to tap when they are busy.

Looking back, we spent three weeks on the estimate and only two days on the stall owner's screen. If we started again we would put a paper prototype in front of a stall owner in week one.`,
};

export const SAMPLE_B: Project = {
  title: "ShelfShare",
  text: `ShelfShare lets students lend and borrow textbooks within their own course, so nobody buys a book they need for six weeks.

The idea came from our own experience of paying for books we barely opened. We ran a survey in our class group chat and 31 students replied, and most of them said books cost too much.

The system has a mobile app, an API and a database, each in its own service, with a message queue between the API and the notification worker. We documented every design choice as a short decision record, including why we rejected a single-server design after a load test showed it slowed down at 200 users.

We ran a two-week trial with 18 students in one course. Eleven books changed hands. Two loans went wrong because the reminder arrived after the due date, and we traced that to a time zone bug, wrote a test that failed, then fixed it.

We built for 200 users before we had 20. The queue and the separate services cost us about two weeks that should have gone into finding out why most survey replies never turned into a loan.`,
};
