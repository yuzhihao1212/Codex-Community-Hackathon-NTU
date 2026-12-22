"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/components/api";
import type { Case, Project, Side } from "@/lib/types.ts";

type Draft = { brief: string; a: Project; b: Project };
const EMPTY: Draft = { brief: "", a: { title: "", text: "" }, b: { title: "", text: "" } };

function FilePicker({ onText }: { onText: (text: string, name: string) => void }) {
  return (
    <label className="file">
      <Upload size={16} aria-hidden />
      Use a text file
      <input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={async (e) => {
        const file = e.target.files?.[0];
        if (file) onText(await file.text(), file.name.replace(/\.[^.]+$/, ""));
        e.target.value = "";
      }} />
    </label>
  );
}

export default function Start() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [mine, setMine] = useState<Side | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  const setProject = (side: Side, change: Partial<Project>) =>
    setDraft((d) => ({ ...d, [side]: { ...d[side], ...change } }));

  async function compare() {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const created = await api<Case>("/cases", { ...draft, mine });
      router.push(`/case/${created.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
      sending.current = false;
    }
  }

  const project = (side: Side, label: string) => (
    <div>
      <label className="field">
        <span>{label}</span>
        <input type="text" value={draft[side].title} maxLength={80} autoComplete="off"
          onChange={(e) => setProject(side, { title: e.target.value })} />
      </label>
      <label className="field">
        <span>What it says</span>
        <textarea className="doc-input" rows={14} value={draft[side].text}
          onChange={(e) => setProject(side, { text: e.target.value })} />
      </label>
      <FilePicker onText={(text, name) => setProject(side, { text, title: draft[side].title || name })} />
    </div>
  );

  return (
    <main className="wrap">
      <header className="top">
        <span className="wordmark">counterpart</span>
        <button type="button" className="btn line" onClick={async () => {
          setDraft(await api<Draft>("/sample"));
          setMine("a");
          setError("");
        }}>Try the sample</button>
      </header>

      <h1>Two projects, one brief. You judge first.</h1>

      <div style={{ margin: "40px 0 32px" }}>
        <label className="field">
          <span>The brief or rubric</span>
          <textarea rows={6} value={draft.brief} onChange={(e) => setDraft({ ...draft, brief: e.target.value })} />
        </label>
        <FilePicker onText={(brief) => setDraft({ ...draft, brief })} />
      </div>

      <div className="spread">
        <div className="row">
          {project("a", "First project")}
          <div className="spine spine-sticky">
            <h3>Which one is yours?</h3>
            <div className="seg" role="group" aria-label="Which one is yours?">
              {([["a", "First"], [null, "Neither"], ["b", "Second"]] as const).map(([side, label]) => (
                <button key={label} type="button" aria-pressed={mine === side} onClick={() => setMine(side)}>{label}</button>
              ))}
            </div>
            <button type="button" className="btn wide" style={{ marginTop: 24 }} aria-busy={busy} onClick={compare}>
              {busy ? "Reading the brief" : "Compare projects"}
            </button>
            {error && <p className="error" role="alert">{error}</p>}
          </div>
          {project("b", "Second project")}
        </div>
      </div>
    </main>
  );
}
