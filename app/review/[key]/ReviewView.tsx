"use client";

// The professor's page, built for a phone. They read, answer, and only then see the student's and the AI's view.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/components/api";
import { Board, Detail, aiToken } from "@/components/Board";
import { DemoFill } from "@/components/DemoFill";
import type { Token } from "@/components/Board";
import { Shell } from "@/components/Shell";
import type { Criterion, Hearing, Pick, Project, Review, Side } from "@/lib/types.ts";

type Answer = { name: string; field: string; feedbackA: string; feedbackB: string };
type View = { brief: string; criteria: Criterion[]; projects: Record<Side, Project> } & (
  | { answered: false; sampleAnswer?: Answer & { picks: Record<string, Pick> } }
  | { answered: true; review: Review; studentPicks: Record<string, Pick> | null; hearing: Hearing });

/** What the demo F writes on a case that isn't the sample one. */
const DEMO_ANSWER: Answer = {
  name: "Demo reviewer",
  field: "Demo answer, not a real review",
  feedbackA: "This is a demo answer. A real reviewer would name one thing this project did well and one thing to do next.",
  feedbackB: "This is a demo answer. A real reviewer would name one thing this project did well and one thing to do next.",
};

export function ReviewView({ reviewKey, answeredAs }: { reviewKey: string; answeredAs?: string }) {
  const router = useRouter();
  const [view, setView] = useState<View | null>(null);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [form, setForm] = useState<Answer>({ name: "", field: "", feedbackA: "", feedbackB: "" });
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const sending = useRef(false);
  const sendButton = useRef<HTMLButtonElement>(null);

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

  if (!view) return <Shell narrow>{error && <p className="error" role="alert">{error}</p>}</Shell>;

  if (view.answered) {
    const tokens: Token[] = [
      // Same colours as the student's board, since both can be on one screen: the outline is the professor, lilac is the student.
      { id: "you", label: "You", name: "Your answer", kind: "prof", picks: view.review.picks },
      ...(view.studentPicks ? [{ id: "student", label: "St", name: "The student's call", kind: "you" as const, picks: view.studentPicks }] : []),
      ...aiToken(view.hearing),
    ];
    const selected = view.criteria.find((x) => x.id === chosen) ?? view.criteria[0];
    return (
      <Shell narrow>
        <h1>Sent. Here&apos;s how the student and the AI saw it.</h1>
        <Board criteria={view.criteria} projects={view.projects} tokens={tokens}
          selected={view.hearing.advocates ? selected.id : undefined} onSelect={view.hearing.advocates ? setChosen : undefined} />
        <Detail criterion={selected} projects={view.projects} hearing={view.hearing} mine={null} />
      </Shell>
    );
  }

  const sample = view.sampleAnswer;
  const text = (key: keyof Answer, label: string, rows?: number) => (
    <label className="field">
      <span>{label}</span>
      {rows
        ? <textarea rows={rows} value={form[key]} maxLength={2000} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        : <input type="text" value={form[key]} maxLength={80} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}
    </label>
  );
  const read = (title: string, body: string) => (
    <details className="read" key={title}>
      <summary>{title}</summary>
      <p>{body}</p>
    </details>
  );
  const choices: [Pick, string][] = [["a", view.projects.a.title], ["even", "Too close"], ["b", view.projects.b.title]];

  return (
    <Shell narrow end={(
      // The sample case has a hand-written answer. Any other case gets a plain one that says it's a demo.
      <DemoFill always={Boolean(sample)} onFill={() => {
        const { picks: demoPicks, ...rest } = sample ?? {
          ...DEMO_ANSWER, picks: Object.fromEntries(view.criteria.map((x) => [x.id, "even" as Pick])),
        };
        setPicks((now) => ({ ...demoPicks, ...now }));
        setForm((now) => ({
          name: now.name.trim() ? now.name : rest.name, field: now.field.trim() ? now.field : rest.field,
          feedbackA: now.feedbackA.trim() ? now.feedbackA : rest.feedbackA,
          feedbackB: now.feedbackB.trim() ? now.feedbackB : rest.feedbackB,
        }));
        setMissing([]);
        requestAnimationFrame(() => sendButton.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
      }} />
    )}>
      <p className="soft">A student is asking</p>
      <h1>Which of these two is stronger?</h1>
      {read("The brief", view.brief)}
      {read(view.projects.a.title, view.projects.a.text)}
      {read(view.projects.b.title, view.projects.b.text)}

      {view.criteria.map((criterion) => (
        <div key={criterion.id} id={`pick-${criterion.id}`} role="group" aria-label={criterion.name}
          className={missing.includes(criterion.id) ? "card ask missing" : "card ask"}>
          <h3>{criterion.name}</h3>
          <p className="small soft">{criterion.description}</p>
          <div className="choices">
            {choices.map(([pick, label]) => (
              <button key={pick} type="button" className="choice" aria-pressed={picks[criterion.id] === pick}
                onClick={() => {
                  setPicks((now) => ({ ...now, [criterion.id]: pick }));
                  setMissing((now) => now.filter((m) => m !== criterion.id));
                }}>{label}</button>
            ))}
          </div>
        </div>
      ))}

      <div style={{ marginTop: 24 }}>
        {text("feedbackA", `Your feedback for ${view.projects.a.title}`, 4)}
        {text("feedbackB", `Your feedback for ${view.projects.b.title}`, 4)}
        {text("name", "Your name")}
        {text("field", "Your field")}
      </div>
      <div className="foot" style={{ paddingTop: 8 }}>
        <span>
          {missing.length > 0 && (
            <span className="error" role="alert">
              {missing.length === 1 ? "One criterion still needs your pick." : `${missing.length} criteria still need your pick.`}
            </span>
          )}
          {error && <span className="error" role="alert">{error}</span>}
        </span>
        <button type="button" className="btn" ref={sendButton} onClick={send}>Send feedback</button>
      </div>
    </Shell>
  );
}
