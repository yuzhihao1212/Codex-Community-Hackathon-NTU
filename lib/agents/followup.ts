// Interactive Cross-Examination Agent: lets a student question both advocates on any criterion
// after the initial hearing, with verbatim quote verification and a neutral Judge synthesis note.
import { z } from "zod";
import type { OutputGuardrail } from "@openai/agents";
import { leaksInternalLabel, statesAGrade, unsafeText } from "../checks.ts";
import { LIMITS, llmSettings } from "../config.ts";
import { fakeFollowUp } from "../fake.ts";
import { studentFollowUpJudgePrompt } from "../prompts.ts";
import type { Case, Criterion, FollowUpResult, FollowUpSide, ProgressSink, Side } from "../types.ts";
import { runAdvocateFollowUp } from "./advocate.ts";
import { runAgentWithRepair } from "./runner.ts";

const JudgeFollowUpNoteSchema = z.object({
  note: z.string(),
});

function createJudgeNoteGuardrail(titles: [string, string]): OutputGuardrail<typeof JudgeFollowUpNoteSchema> {
  return {
    name: "student_followup_judge_guardrail",
    async execute({ agentOutput }) {
      const note = agentOutput.note.trim();
      const issues: string[] = [];
      const bad = unsafeText(note, LIMITS.replyChars);
      if (bad) issues.push(`note is ${bad}`);
      if (statesAGrade(note)) issues.push("note must not state a grade, score, or overall winner");
      if (leaksInternalLabel(note, titles)) {
        issues.push(`note must use project titles ("${titles[0]}", "${titles[1]}"), not "Project 1/2"`);
      }
      return { tripwireTriggered: issues.length > 0, outputInfo: { issues } };
    },
  };
}

export async function runStudentFollowUpAgent(
  c: Case,
  criterion: Criterion,
  question: string,
  onProgress?: ProgressSink,
): Promise<FollowUpResult> {
  const fallback = fakeFollowUp(c, criterion, question, "fallback");
  const qItem = [{ criterionId: criterion.id, criterionName: criterion.name, question }];

  onProgress?.({
    step: "ask",
    agent: "Advocates",
    detail: `Both advocates searching ${c.projects.a.title} and ${c.projects.b.title} for verbatim evidence`,
    progress: 18,
    kind: "start",
  });

  // Step 1: Both advocates answer the student's question in parallel, quoting only their own text.
  let answered = 0;
  const trackAdv = (side: Side) => (list: Awaited<ReturnType<typeof runAdvocateFollowUp>>) => {
    answered++;
    const match = list.find((x) => x.criterionId === criterion.id);
    const qCount = match?.quotes.length ?? 0;
    onProgress?.({
      step: "ask",
      agent: `Advocate · ${c.projects[side].title}`,
      detail: qCount ? `Found ${qCount} verified ${qCount === 1 ? "quote" : "quotes"}` : "Checked project text",
      progress: answered === 1 ? 45 : 65,
      kind: "done",
    });
    return list;
  };

  const [resA, resB] = await Promise.all([
    runAdvocateFollowUp(c, "a", qItem).then(trackAdv("a")),
    runAdvocateFollowUp(c, "b", qItem).then(trackAdv("b")),
  ]);

  const toSide = (side: Side, list: typeof resA): FollowUpSide => {
    const match = list.find((x) => x.criterionId === criterion.id);
    if (!match) return fallback.advocates[side];
    return {
      side,
      answer: match.answer,
      quotes: match.quotes,
      droppedQuotes: match.droppedQuotes,
      source: "ai",
    };
  };

  const advocates: Record<Side, FollowUpSide> = {
    a: toSide("a", resA),
    b: toSide("b", resB),
  };

  // Step 2: Neutral Judge synthesizes what the verified evidence actually shows.
  const titles: [string, string] = [c.projects.a.title, c.projects.b.title];
  const prompt = studentFollowUpJudgePrompt(
    c.brief,
    criterion,
    c.projects.a,
    c.projects.b,
    question,
    { answer: advocates.a.answer, quotes: advocates.a.quotes },
    { answer: advocates.b.answer, quotes: advocates.b.quotes },
  );

  onProgress?.({
    step: "ask",
    agent: "Judge",
    detail: "Synthesizing verified evidence from both sides",
    progress: 78,
    kind: "start",
  });

  const note = await runAgentWithRepair({
    name: "JudgeFollowUpAgent",
    instructions: prompt.system,
    input: prompt.user,
    outputType: JudgeFollowUpNoteSchema,
    model: llmSettings().judgeModel,
    temperature: 0.1,
    outputGuardrails: [createJudgeNoteGuardrail(titles)],
    onRetry() {
      onProgress?.({
        step: "ask",
        agent: "Guardrail",
        detail: "Judge synthesis retrying plain-text and neutrality check",
        progress: 88,
        kind: "guardrail",
      });
    },
    parse(raw) {
      const text = raw.note.trim();
      const issues: string[] = [];
      const bad = unsafeText(text, LIMITS.replyChars);
      if (bad) issues.push(`note is ${bad}`);
      if (statesAGrade(text)) issues.push("note must not state a grade or winner");
      if (leaksInternalLabel(text, titles)) issues.push('note must not use "Project 1/2"');
      return issues.length ? { ok: false, issues } : { ok: true, value: text };
    },
  });

  onProgress?.({
    step: "ask",
    agent: "Judge",
    detail: "Follow-up ready",
    progress: 100,
    kind: "done",
  });

  return {
    criterionId: criterion.id,
    question,
    advocates,
    judgeNote: note ?? fallback.judgeNote,
    source: note ? "ai" : "fallback",
  };
}
