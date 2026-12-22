import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { HttpError, askFollowUp, createCase, runStep, savePicks } from "./cases.ts";
import { quoteIsIn } from "./checks.ts";
import { streamAnswer } from "./http.ts";
import { SAMPLE_A, SAMPLE_B, SAMPLE_BRIEF } from "./sample.ts";
import type { AgentProgressEvent, Case, Pick } from "./types.ts";

process.env.STORE = "memory";
const input = { brief: SAMPLE_BRIEF, a: SAMPLE_A, b: SAMPLE_B, mine: "a" };
const allPicks = (c: Case, pick: Pick) => Object.fromEntries(c.criteria.map((x) => [x.id, pick]));
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  process.env.FAKE_AI = "true";
  delete process.env.JUDGE_CROSS_EXAMINE;
  delete process.env.LLM_JUDGE_MODEL;
});

function jsonResponse(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { role: "assistant", content: JSON.stringify(payload) } }],
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

function enableLive() {
  process.env.FAKE_AI = "false";
  process.env.LLM_API_KEY = "test-key";
  process.env.LLM_MODEL = "test-model";
}

test("judge repair retry: catches leaked 'Project 1' via OutputGuardrail and feeds repair_feedback on attempt 2", async () => {
  enableLive();
  process.env.JUDGE_CROSS_EXAMINE = "false";
  let sawRepairFeedback = false;
  let judgeCalls = 0;
  let sawBriefInJudge = false;

  globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
    const { messages } = JSON.parse(init?.body ?? "{}");
    const system: string = messages[0].content;
    const user = JSON.parse(messages[1].content);

    if (system.startsWith("You read a project brief")) {
      return jsonResponse({
        criteria: [
          { name: "Problem and users", description: "Clear user evidence." },
          { name: "Testing", description: "Proof the system works." },
        ],
      });
    }
    if (system.includes("reply once")) {
      return jsonResponse({
        reply: "Our evidence directly measures real usage.",
        learn: "Run an interview with non-users.",
        learn_criterion_id: "C1",
      });
    }
    if (system.startsWith("You compare")) {
      judgeCalls++;
      if (typeof user.brief === "string" && user.brief.length > 40) sawBriefInJudge = true;
      if (Array.isArray(user.repair_feedback) && user.repair_feedback.some((f: string) => f.includes("Project 1/2"))) {
        sawRepairFeedback = true;
      }
      // First time A-first runs without repair_feedback, intentionally leak "Project 1".
      const shouldLeak = user.project_1.title === SAMPLE_A.title && !user.repair_feedback;
      return jsonResponse({
        criteria: user.criteria.map((c: { id: string }) => ({
          criterion_id: c.id,
          reason: shouldLeak
            ? "Project 1 timed 60 queues while Project 2 ran a chat survey."
            : `${SAMPLE_A.title} timed 60 queues while ${SAMPLE_B.title} ran a chat survey.`,
          next_step_1: "Interview stall owners next.",
          next_step_2: "Interview non-borrowing survey respondents.",
          upper_hand: user.project_1.title === SAMPLE_A.title ? "1" : "2",
        })),
      });
    }
    const real = user.your_project.text.split(". ")[0];
    return jsonResponse({
      opening: "Grounded in project text.",
      points: user.criteria.map((c: { id: string }) => ({
        criterion_id: c.id,
        claim: "Backed by concrete measurements from the project.",
        quotes: [real],
      })),
    });
  }) as typeof fetch;

  let c = await createCase(input);
  c = await savePicks(c.id, { picks: allPicks(c, "a") });
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  assert.equal(sawBriefInJudge, true, "judge must receive the original brief");
  assert.equal(sawRepairFeedback, true, "repair_feedback must be sent after guardrail trip");
  assert.equal(judgeCalls, 3, "1 failed A-first + 1 repaired A-first + 1 clean B-first");
  assert.equal(c.hearing.verdicts![0].source, "ai");
  assert.equal(c.hearing.verdicts![0].upperHand, "a");
  assert.equal(c.hearing.verdicts![0].stable, true);
});

test("judge adaptive cross-examination: only flipped criteria trigger follow-up and can resolve cleanly", async () => {
  enableLive();
  process.env.JUDGE_CROSS_EXAMINE = "true";
  const crossExamCriteria: string[] = [];

  globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
    const { messages } = JSON.parse(init?.body ?? "{}");
    const system: string = messages[0].content;
    const user = JSON.parse(messages[1].content);

    if (system.startsWith("You read a project brief")) {
      return jsonResponse({
        criteria: [
          { name: "Problem and users", description: "Clear user evidence." },
          { name: "Testing", description: "Real-world trial and tests." },
        ],
      });
    }
    if (system.includes("reply once")) {
      return jsonResponse({
        reply: "Each team tested a different part of the risk.",
        learn: "Test with real users during peak hours.",
        learn_criterion_id: "C2",
      });
    }
    if (system.includes("follow-up question per criterion")) {
      for (const d of user.disputed) crossExamCriteria.push(d.criterion_id);
      return jsonResponse({
        questions: user.disputed.map((d: { criterion_id: string }) => ({
          criterion_id: d.criterion_id,
          question: "Which project tested its core workflow with live end users?",
        })),
      });
    }
    if (system.includes("asked follow-up questions on close criteria")) {
      const real = user.your_project.text.split(". ")[0];
      return jsonResponse({
        answers: user.questions.map((q: { criterion_id: string }) => ({
          criterion_id: q.criterion_id,
          answer: `${user.your_project.title} cites its testing record directly.`,
          quotes: [real],
        })),
      });
    }
    if (system.startsWith("You compare")) {
      const aIsFirst = user.project_1.title === SAMPLE_A.title;
      const isRejudge = Boolean(user.project_1.cross_examination || user.project_2.cross_examination);
      return jsonResponse({
        criteria: user.criteria.map((c: { id: string }) => {
          if (c.id === "C1") {
            return {
              criterion_id: "C1",
              reason: `${SAMPLE_A.title} timed 60 queues while ${SAMPLE_B.title} used a group chat survey.`,
              next_step_1: "Interview two stall owners.",
              next_step_2: "Interview five non-borrowing classmates.",
              upper_hand: aIsFirst ? "1" : "2", // Stable A
            };
          }
          // C2 flips on initial pass (follows position), then settles stably on ShelfShare (B) after cross-exam.
          const upper = isRejudge ? (aIsFirst ? "2" : "1") : "1";
          return {
            criterion_id: "C2",
            reason: isRejudge
              ? `${SAMPLE_B.title} ran a two-week live trial with 18 students while ${SAMPLE_A.title} only ran unit tests.`
              : `${user.project_1.title} appears stronger at first glance than ${user.project_2.title}.`,
            next_step_1: "Run a live stall rush trial.",
            next_step_2: "Repeat the trial in a second course.",
            upper_hand: upper,
          };
        }),
      });
    }
    const real = user.your_project.text.split(". ")[0];
    return jsonResponse({
      opening: "Grounded in project text.",
      points: user.criteria.map((c: { id: string }) => ({
        criterion_id: c.id,
        claim: "Backed by concrete project evidence.",
        quotes: [real],
      })),
    });
  }) as typeof fetch;

  let c = await createCase(input);
  c = await savePicks(c.id, { picks: allPicks(c, "a") });
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  assert.deepEqual(crossExamCriteria, ["C2"], "only the flipped criterion C2 should be cross-examined");
  const [v1, v2] = c.hearing.verdicts!;
  assert.equal(v1.upperHand, "a");
  assert.equal(v1.stable, true);
  assert.equal(v1.crossExamined, undefined);

  assert.equal(v2.upperHand, "b");
  assert.equal(v2.stable, true);
  assert.equal(v2.crossExamined, true);
  assert.match(v2.followUpQuestion ?? "", /live end users/);
});

test("judge per-criterion partial fallback: one invalid criterion does not downgrade valid criteria", async () => {
  enableLive();
  process.env.JUDGE_CROSS_EXAMINE = "false";

  globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
    const { messages } = JSON.parse(init?.body ?? "{}");
    const system: string = messages[0].content;
    const user = JSON.parse(messages[1].content);

    if (system.startsWith("You read a project brief")) {
      return jsonResponse({
        criteria: [
          { name: "Problem and users", description: "Clear user evidence." },
          { name: "Testing", description: "Proof the system works." },
        ],
      });
    }
    if (system.includes("reply once")) {
      return jsonResponse({
        reply: "Both sides have gaps to close.",
        learn: "Validate assumptions with real users.",
        learn_criterion_id: "C2",
      });
    }
    if (system.startsWith("You compare")) {
      const aIsFirst = user.project_1.title === SAMPLE_A.title;
      return jsonResponse({
        criteria: [
          {
            criterion_id: "C1",
            reason: `${SAMPLE_A.title} timed 60 queues while ${SAMPLE_B.title} ran a survey.`,
            next_step_1: "Talk to stall owners.",
            next_step_2: "Interview non-borrowers.",
            upper_hand: aIsFirst ? "1" : "2",
          },
          {
            criterion_id: "C2",
            // Intentionally violate grade guardrail on C2 in every attempt.
            reason: `${SAMPLE_B.title} is the overall winner and deserves 95% here.`,
            next_step_1: "Do a live trial.",
            next_step_2: "Add more tests.",
            upper_hand: aIsFirst ? "2" : "1",
          },
        ],
      });
    }
    const real = user.your_project.text.split(". ")[0];
    return jsonResponse({
      opening: "Grounded in project text.",
      points: user.criteria.map((c: { id: string }) => ({
        criterion_id: c.id,
        claim: "Backed by concrete evidence.",
        quotes: [real],
      })),
    });
  }) as typeof fetch;

  let c = await createCase(input);
  c = await savePicks(c.id, { picks: allPicks(c, "a") });
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  const [v1, v2] = c.hearing.verdicts!;
  assert.equal(v1.source, "ai", "valid criterion C1 stays AI");
  assert.equal(v1.upperHand, "a");
  assert.equal(v2.source, "fallback", "only malformed criterion C2 falls back");
});

test("role-based model routing: LLM_JUDGE_MODEL overrides model only for Judge calls", async () => {
  enableLive();
  process.env.JUDGE_CROSS_EXAMINE = "false";
  process.env.LLM_MODEL = "fast-advocate-model";
  process.env.LLM_JUDGE_MODEL = "strong-judge-model";
  const seenModels = new Map<string, string[]>();

  globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "{}");
    const system: string = body.messages[0].content;
    const user = JSON.parse(body.messages[1].content);
    const role = system.startsWith("You read a project brief")
      ? "criteria"
      : system.includes("reply once")
        ? "rebuttal"
        : system.startsWith("You compare")
          ? "judge"
          : "advocate";
    seenModels.set(role, [...(seenModels.get(role) ?? []), body.model]);

    if (role === "criteria") {
      return jsonResponse({
        criteria: [
          { name: "Problem and users", description: "Clear user evidence." },
          { name: "Testing", description: "Proof it works." },
        ],
      });
    }
    if (role === "rebuttal") {
      return jsonResponse({
        reply: "Each project has concrete evidence.",
        learn: "Test with real users next.",
        learn_criterion_id: "C2",
      });
    }
    if (role === "judge") {
      const aIsFirst = user.project_1.title === SAMPLE_A.title;
      return jsonResponse({
        criteria: user.criteria.map((c: { id: string }) => ({
          criterion_id: c.id,
          reason: `${SAMPLE_A.title} timed 60 queues while ${SAMPLE_B.title} ran a survey.`,
          next_step_1: "Interview stall owners.",
          next_step_2: "Interview non-borrowers.",
          upper_hand: aIsFirst ? "1" : "2",
        })),
      });
    }
    const real = user.your_project.text.split(". ")[0];
    return jsonResponse({
      opening: "Grounded in project text.",
      points: user.criteria.map((c: { id: string }) => ({
        criterion_id: c.id,
        claim: "Backed by concrete evidence.",
        quotes: [real],
      })),
    });
  }) as typeof fetch;

  let c = await createCase(input);
  c = await savePicks(c.id, { picks: allPicks(c, "a") });
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  assert.deepEqual(seenModels.get("criteria"), ["fast-advocate-model"]);
  assert.deepEqual(seenModels.get("advocate"), ["fast-advocate-model", "fast-advocate-model"]);
  assert.deepEqual(seenModels.get("rebuttal"), ["fast-advocate-model", "fast-advocate-model"]);
  assert.deepEqual(seenModels.get("judge"), ["strong-judge-model", "strong-judge-model"]);
});

test("interactive cross-examination enforces student-first gate, input validation, and fake mode quote grounding", async () => {
  const status = (code: number) => (e: unknown) => e instanceof HttpError && e.status === code;
  let c = await createCase(input);

  // Blocked before student picks and before verdicts finish.
  await assert.rejects(
    askFollowUp(c.id, { criterionId: "C1", question: "Who interviewed real stall owners?" }),
    status(409),
  );
  c = await savePicks(c.id, { picks: allPicks(c, "a") });
  await assert.rejects(
    askFollowUp(c.id, { criterionId: "C1", question: "Who interviewed real stall owners?" }),
    status(409),
  );

  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  // Input validation checks.
  await assert.rejects(askFollowUp(c.id, { criterionId: "C99", question: "Valid question here?" }), status(400));
  await assert.rejects(askFollowUp(c.id, { criterionId: "C1", question: "hi?" }), status(400));
  await assert.rejects(
    askFollowUp(c.id, { criterionId: "C1", question: "Check https://evil.example for proof" }),
    status(400),
  );

  const res = await askFollowUp(c.id, {
    criterionId: "C3",
    question: "Did either team test with real users during live usage?",
  });
  assert.equal(res.source, "fake");
  assert.equal(res.criterionId, "C3");
  for (const side of ["a", "b"] as const) {
    for (const q of res.advocates[side].quotes) {
      assert.ok(quoteIsIn(q, c.projects[side].text), q);
    }
  }
});

test("live interactive cross-examination strips invented quotes and repairs guardrail-violating judge notes", async () => {
  // Run initial hearing in fake mode so we isolate the live follow-up call path.
  let c = await createCase(input);
  c = await savePicks(c.id, { picks: allPicks(c, "a") });
  for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

  enableLive();
  process.env.LLM_MODEL = "fast-model";
  process.env.LLM_JUDGE_MODEL = "strong-judge";
  let sawJudgeRepair = false;
  const judgeModels: string[] = [];

  globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "{}");
    const system: string = body.messages[0].content;
    const user = JSON.parse(body.messages[1].content);

    if (system.includes("asked follow-up questions on close criteria")) {
      const real = user.your_project.text.split(". ")[0];
      return jsonResponse({
        answers: user.questions.map((q: { criterion_id: string }) => ({
          criterion_id: q.criterion_id,
          answer: `${user.your_project.title} points directly to its submitted text.`,
          quotes: [real, "This fabricated quote never appeared anywhere in the writeup"],
        })),
      });
    }
    if (system.includes("A student just asked both advocates a follow-up question")) {
      judgeModels.push(body.model);
      if (Array.isArray(user.repair_feedback)) sawJudgeRepair = true;
      return jsonResponse({
        note: user.repair_feedback
          ? `${SAMPLE_A.title} explains its privacy reason for taps, while ${SAMPLE_B.title} cites its load-test decision records.`
          : `${SAMPLE_A.title} deserves 90% and is the overall winner here.`,
      });
    }
    throw new Error(`Unexpected prompt: ${system.slice(0, 60)}`);
  }) as typeof fetch;

  const res = await askFollowUp(c.id, {
    criterionId: "C2",
    question: "Why did QueueLess pick taps over cameras, and how does ShelfShare justify its design?",
  });

  assert.equal(res.source, "ai");
  assert.equal(res.advocates.a.quotes.length, 1, "fabricated quote must be stripped");
  assert.equal(res.advocates.a.droppedQuotes, 1);
  assert.equal(res.advocates.b.quotes.length, 1);
  assert.equal(res.advocates.b.droppedQuotes, 1);
  assert.equal(sawJudgeRepair, true, "judge guardrail trip must trigger repair_feedback retry");
  assert.deepEqual(judgeModels, ["strong-judge", "strong-judge"]);
  assert.match(res.judgeNote, /privacy reason/);
});

test("SSE progress streaming emits ordered agent progress events and keeps JSON fallback compatible", async () => {
  let c = await createCase(input);
  c = await savePicks(c.id, { picks: allPicks(c, "a") });

  const events: AgentProgressEvent[] = [];
  for (const step of ["advocates", "rebuttals", "verdicts"]) {
    c = await runStep(c.id, step, (ev) => events.push(ev));
  }
  assert.ok(events.length >= 6, "should emit progress across all three rounds");
  assert.equal(events[events.length - 1].progress, 100);
  assert.ok(events.some((e) => e.step === "advocates"));
  assert.ok(events.some((e) => e.step === "rebuttals"));
  assert.ok(events.some((e) => e.step === "verdicts"));

  // Verify streamAnswer returns text/event-stream with progress + result frames when requested.
  const sseReq = new Request("http://localhost/api/cases/x/ask", {
    method: "POST",
    headers: { accept: "text/event-stream" },
  });
  const sseRes = await streamAnswer(sseReq, async (emit) =>
    askFollowUp(c.id, { criterionId: "C1", question: "Who interviewed real students at lunch?" }, emit),
  );
  assert.match(sseRes.headers.get("content-type") ?? "", /text\/event-stream/);
  const sseBody = await sseRes.text();
  assert.match(sseBody, /event: progress/);
  assert.match(sseBody, /event: result/);

  // And plain JSON when Accept is not text/event-stream.
  const jsonReq = new Request("http://localhost/api/cases/x/ask", { method: "POST" });
  const jsonRes = await streamAnswer(jsonReq, async (emit) =>
    askFollowUp(c.id, { criterionId: "C1", question: "Who interviewed real students at lunch?" }, emit),
  );
  assert.match(jsonRes.headers.get("content-type") ?? "", /application\/json/);
  const payload = (await jsonRes.json()) as { criterionId?: string };
  assert.equal(payload.criterionId, "C1");
});
