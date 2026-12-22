"use client";

// Interactive Cross-Examination: lets the student question both advocates on the selected criterion.
// Answers use only verbatim-verified quotes from each project, followed by a neutral Judge note.
import { Loader2, MessageSquare } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { AgentProgress } from "@/components/AgentProgress";
import { apiStream } from "@/components/api";
import type { AgentProgressEvent, Criterion, FollowUpResult, Project, Side, Source } from "@/lib/types.ts";

const SOURCE: Record<Source, string> = { ai: "AI", fake: "Sample answer", fallback: "Saved answer" };

export function AskAdvocates({ caseId, criterion, projects }: {
  caseId: string;
  criterion: Criterion;
  projects: Record<Side, Project>;
}) {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [askEvents, setAskEvents] = useState<AgentProgressEvent[]>([]);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<Record<string, FollowUpResult[]>>({});

  const items = history[criterion.id] ?? [];
  const suggestions = [
    `What concrete evidence supports each team on ${criterion.name.toLowerCase()}?`,
    `What risk or gap is still untested in ${projects.a.title} and ${projects.b.title}?`,
  ];

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setAskEvents([]);
    setError("");
    try {
      const result = await apiStream<FollowUpResult>(
        `/cases/${caseId}/ask`,
        { criterionId: criterion.id, question: trimmed },
        (ev) => setAskEvents((prev) => [...prev.slice(-8), ev]),
      );
      setHistory((prev) => ({ ...prev, [criterion.id]: [result, ...(prev[criterion.id] ?? [])] }));
      setQuestion("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
      setAskEvents([]);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submit(question);
  }

  return (
    <section
      aria-label={`Question both advocates on ${criterion.name}`}
      style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--line)" }}
    >
      <div className="who" style={{ marginBottom: 8 }}>
        <MessageSquare size={16} aria-hidden />
        <span>Test the evidence on {criterion.name}</span>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            className="btn line"
            style={{ padding: "6px 12px", fontSize: 13, fontWeight: 600, textAlign: "left" }}
            disabled={busy}
            onClick={() => submit(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "stretch" }}>
        <label className="field" style={{ flex: "1 1 260px", marginBottom: 0 }}>
          <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
            Ask both advocates a follow-up question
          </span>
          <input
            type="text"
            value={question}
            maxLength={240}
            disabled={busy}
            placeholder={`Ask both advocates about ${criterion.name.toLowerCase()}…`}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </label>
        <button type="submit" className="btn" aria-busy={busy} disabled={busy || question.trim().length < 5}>
          {busy && <Loader2 size={16} className="spin" aria-hidden />}
          {busy ? "Checking both projects" : "Ask both advocates"}
        </button>
      </form>

      {busy && <AgentProgress compact events={askEvents} fallbackLabel="Checking both projects" />}
      {error && <p className="error" role="alert" style={{ marginTop: 10 }}>{error}</p>}

      {items.map((item, idx) => (
        <div key={`${item.question}-${idx}`} style={{ marginTop: 16 }}>
          <p className="small" style={{ fontWeight: 700, marginBottom: 10 }}>You asked: “{item.question}”</p>
          <div className="sides">
            {(["a", "b"] as Side[]).map((side) => {
              const ans = item.advocates[side];
              return (
                <div className="card" key={side}>
                  <div className="who">
                    <span className={side === "a" ? "dot" : "dot b"} />
                    For {projects[side].title}
                    <span className="pill plain" style={{ marginLeft: "auto" }}>{SOURCE[ans.source]}</span>
                  </div>
                  {ans.quotes.map((q) => <p className="quote" key={q}><mark>{q}</mark></p>)}
                  <p className="small">{ans.answer}</p>
                  {ans.droppedQuotes > 0 && (
                    <p className="small soft" style={{ marginTop: 6 }}>
                      Code removed {ans.droppedQuotes} unverified {ans.droppedQuotes === 1 ? "quote" : "quotes"}.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="call">
            <span className="tok ai still" title={SOURCE[item.source]}>AI</span>
            <p className="small">{item.judgeNote}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
