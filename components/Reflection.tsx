"use client";

import { useState } from "react";
import type { Case, Pick } from "@/lib/types.ts";

type Answer = Pick | "unsure";
type Note = { answer?: Answer; reason: string };
const options: Answer[] = ["a", "even", "b", "unsure"];
const limit = 500;

// Only mounted after the student has fetched the case and opened Next steps.
// The original picks and the professor's view never read from this store.
function loadNotes(data: Case, key: string) {
  const notes: Record<string, Note> = {};
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) || "{}");
    for (const { id } of data.criteria) {
      const note = stored?.[id];
      if (options.includes(note?.answer) && typeof note.reason === "string" &&
          note.reason.trim() && note.reason.length <= limit) {
        notes[id] = { answer: note.answer, reason: note.reason };
      }
    }
  } catch { /* Session storage may be disabled. The rest of the page still works. */ }
  return notes;
}

export function Reflection({ data, initialId }: { data: Case; initialId: string }) {
  const key = "point-of-you:reflection:" + data.id;
  const [id, setId] = useState(initialId);
  const [notes, setNotes] = useState(() => loadNotes(data, key));
  const [drafts, setDrafts] = useState<Record<string, Note>>({});
  const [error, setError] = useState("");
  const first = data.studentPicks?.[id];
  if (!first) return null;

  const saved = notes[id];
  const editing = !saved || !!drafts[id];
  const draft = drafts[id] ?? saved ?? { reason: "" };
  const label = (a: Answer) => a === "unsure" ? "I need more evidence"
    : a === "even" ? "Too close to call" : data.projects[a].title;

  function edit(change: Partial<Note>) {
    setDrafts({ ...drafts, [id]: { ...draft, ...change } });
    setError("");
  }

  function discardDraft() {
    const rest = { ...drafts };
    delete rest[id];
    setDrafts(rest);
    setError("");
  }

  function save() {
    if (!draft.answer) return setError("Choose your current view first.");
    if (!draft.reason.trim()) return setError("Name one detail that matters to your decision.");
    const next = { ...notes, [id]: { answer: draft.answer, reason: draft.reason.trim() } };
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      return setError("Your browser could not save this note. Copy it before leaving this step.");
    }
    setNotes(next);
    discardDraft();
  }

  return (
    <section className="card reflection" aria-label="Your reflection">
      <div className="reflect-row">
        <h2>{editing ? "What’s your call now?" : "Your reflection"}</h2>
        <select aria-label="Criterion to revisit" value={id} onChange={e => {
          setId(e.target.value);
          setError("");
        }}>
          {data.criteria.map(c => (
            <option key={c.id} value={c.id}>{c.name}{notes[c.id] ? " (saved)" : ""}</option>
          ))}
        </select>
      </div>
      <div className="reflect-picks" aria-live="polite">
        <span>First pick &nbsp;<strong>{label(first)}</strong></span>
        {!editing && saved.answer && <span>Now &nbsp;<strong>{label(saved.answer)}</strong></span>}
      </div>
      {editing ? (
        <form onSubmit={e => { e.preventDefault(); save(); }}>
          <div className="choices" role="group" aria-label="Your current view">
            {options.map(a => (
              <button type="button" key={a} className="choice" aria-pressed={draft.answer === a}
                onClick={() => edit({ answer: a })}>{label(a)}</button>
            ))}
          </div>
          <details key={id}>
            <summary>Review the evidence</summary>
            <div className="grid2">
              {(["a", "b"] as const).map(side => {
                const quotes = data.hearing.advocates?.[side].points.find(p => p.criterionId === id)?.quotes;
                return (
                  <div key={side}>
                    <h3>{data.projects[side].title}</h3>
                    {quotes?.length ? quotes.map((q, i) => <p className="quote" key={i}><mark>{q}</mark></p>)
                      : <p className="small">No quote for this criterion.</p>}
                  </div>
                );
              })}
            </div>
          </details>
          <label className="field">
            <span>{draft.answer === "unsure" ? "What evidence would help you decide?" :
              "Which detail matters most to your decision, and why?"}</span>
            <textarea rows={2} value={draft.reason} maxLength={limit} onChange={e => edit({ reason: e.target.value })} />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="reflect-row">
            <p className="small soft">Optional. Saved in this tab only.</p>
            <div className="reflect-row">
              {saved && <button type="button" className="btn line" onClick={discardDraft}>Cancel</button>}
              <button className="btn" type="submit">Save reflection</button>
            </div>
          </div>
        </form>
      ) : (
        <>
          <p className="reflect-note">{saved.reason}</p>
          <div className="reflect-row">
            <p className="small soft" role="status">Saved in this tab only.</p>
            <button type="button" className="btn line" onClick={() => edit({})}>Edit reflection</button>
          </div>
        </>
      )}
    </section>
  );
}
