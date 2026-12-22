"use client";

// The professor's page. They see the brief and both projects, answer, and only then see the rest.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/components/api";
import { Board, Judge, aiVoice } from "@/components/Spread";
import type { Voice } from "@/components/Spread";
import type { Criterion, Hearing, Pick, Project, Review, Side } from "@/lib/types.ts";

type View = {
  brief: string; criteria: Criterion[]; projects: Record<Side, Project>;
} & ({ answered: false } | { answered: true; review: Review; studentPicks: Record<string, Pick> | null; hearing: Hearing });

export function ReviewView({ reviewKey, answeredAs }: { reviewKey: string; answeredAs?: string }) {
  const router = useRouter();
  const [view, setView] = useState<View | null>(null);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [form, setForm] = useState({ name: "", field: "", feedbackA: "", feedbackB: "" });
  const [error, setError] = useState("");
  const sending = useRef(false);

  useEffect(() => {
    api<View>(`/review/${reviewKey}${answeredAs ? `?review=${answeredAs}` : ""}`)
      .then(setView)
      .catch((e: Error) => setError(e.message));
  }, [reviewKey, answeredAs]);

  async function send() {
    if (!view || sending.current) return;
    const left = view.criteria.filter((x) => !picks[x.id]).map((x) => x.id);
    setMissing(left);
    if (left.length) {
      document.getElementById(`pick-${left[0]}`)?.scrollIntoView({ block: "center" });
      return;
    }
    sending.current = true;
    setError("");
    try {
      const review = await api<Review>(`/review/${reviewKey}`, { ...form, picks });
      setView(await api<View>(`/review/${reviewKey}?review=${review.id}`));
      router.replace(`/review/${reviewKey}?review=${review.id}`);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      sending.current = false;
    }
  }

  const header = <header className="top"><span className="wordmark">counterpart</span></header>;
  if (!view) return <main className="wrap">{header}{error && <p className="error" role="alert">{error}</p>}</main>;

  if (view.answered) {
    const voices: Voice[] = [
      { who: "You", picks: view.review.picks },
      ...(view.studentPicks ? [{ who: "The student", picks: view.studentPicks }] : []),
      ...aiVoice(view.hearing),
    ];
    return (
      <main className="wrap">
        {header}
        <h1 style={{ marginBottom: 40 }}>Sent. Here&apos;s how the student and the AI saw it.</h1>
        <Board projects={view.projects} mine={null} criteria={view.criteria} hearing={view.hearing}
          voices={voices} reviews={[view.review]} />
      </main>
    );
  }

  const text = (key: keyof typeof form, label: string, rows?: number) => (
    <label className="field">
      <span>{label}</span>
      {rows
        ? <textarea rows={rows} value={form[key]} maxLength={2000} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        : <input type="text" value={form[key]} maxLength={80} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}
    </label>
  );

  return (
    <main className="wrap">
      {header}
      <h1>A student would value your view on these two.</h1>
      <details style={{ margin: "32px 0" }}>
        <summary style={{ cursor: "pointer", fontWeight: 500 }}>The brief they were given</summary>
        <p className="doc" style={{ marginTop: 12, maxWidth: "70ch" }}>{view.brief}</p>
      </details>
      <Judge projects={view.projects} mine={null} criteria={view.criteria} picks={picks} missing={missing}
        onPick={(criterion, pick) => {
          setPicks((now) => ({ ...now, [criterion]: pick }));
          setMissing((now) => now.filter((m) => m !== criterion));
        }}
        under={{
          a: text("feedbackA", `Your feedback for ${view.projects.a.title}`, 5),
          b: text("feedbackB", `Your feedback for ${view.projects.b.title}`, 5),
        }}
        spineTop={<h2 style={{ marginBottom: 20 }}>Which is stronger?</h2>}
        spineBottom={<div style={{ marginTop: 24 }}>
          {text("name", "Your name")}
          {text("field", "Your field")}
          <button type="button" className="btn wide" onClick={send}>Send feedback</button>
          {missing.length > 0 && (
            <p className="error" role="alert">
              {missing.length === 1 ? "One criterion still needs your pick." : `${missing.length} criteria still need your pick.`}
            </p>
          )}
          {error && <p className="error" role="alert">{error}</p>}
        </div>} />
    </main>
  );
}
