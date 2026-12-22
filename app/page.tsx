"use client";

// Step 1. Three circles to fill: your project, the brief, the other project.
import { Check, Plus, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/components/api";
import { Sprite, TreeAndGift } from "@/components/Festive";
import { Shell } from "@/components/Shell";
import type { Case, Project, Side } from "@/lib/types.ts";

type Draft = { brief: string; a: Project; b: Project };
type Slot = Side | "brief";
const EMPTY: Draft = { brief: "", a: { title: "", text: "" }, b: { title: "", text: "" } };
const LABEL: Record<Slot, string> = { a: "Your project", brief: "The brief", b: "The other project" };
const ACCEPT = ".txt,.md,text/plain,text/markdown";

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const baseName = (file: File) => file.name.replace(/\.[^.]+$/, "");

export default function Start() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [open, setOpen] = useState<Slot | null>(null);
  const [over, setOver] = useState<Slot | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  const textOf = (slot: Slot) => (slot === "brief" ? draft.brief : draft[slot].text);
  const setProject = (side: Side, change: Partial<Project>) =>
    setDraft((d) => ({ ...d, [side]: { ...d[side], ...change } }));

  async function take(slot: Slot, file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    if (slot === "brief") setDraft((d) => ({ ...d, brief: text }));
    else setDraft((d) => ({ ...d, [slot]: { text, title: d[slot].title || baseName(file) } }));
    setOpen(slot);
  }

  async function compare() {
    if (sending.current) return;
    const empty = (["a", "brief", "b"] as Slot[]).find((slot) => !textOf(slot).trim());
    if (empty) {
      setOpen(empty);
      setError(`${LABEL[empty]} is still empty.`);
      return;
    }
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      // The first circle is the student's own project.
      const created = await api<Case>("/cases", { ...draft, mine: "a" });
      router.push(`/case/${created.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
      sending.current = false;
    }
  }

  const drop = (slot: Slot) => {
    const filled = Boolean(textOf(slot).trim());
    const classes = ["drop", slot === "a" ? "" : slot, filled ? "filled" : "", over === slot ? "over" : ""];
    return (
      <button key={slot} type="button" className={classes.join(" ")} aria-expanded={open === slot}
        aria-controls="slot-panel" onClick={() => setOpen(open === slot ? null : slot)}
        onDragOver={(e) => { e.preventDefault(); setOver(slot); }}
        onDragLeave={() => setOver(null)}
        onDrop={(e) => { e.preventDefault(); setOver(null); take(slot, e.dataTransfer.files[0]); }}>
        {slot === "a" && <Sprite name="hat" px={5} className="drop-hat" />}
        {filled ? <Check size={28} aria-hidden /> : <Plus size={28} aria-hidden />}
        {slot !== "brief" && filled && draft[slot].title ? draft[slot].title : LABEL[slot]}
        {filled && <span className="words">{words(textOf(slot))} words</span>}
      </button>
    );
  };

  return (
    <Shell step={1} end={
      <button type="button" className="btn line" onClick={async () => {
        setDraft(await api<Draft>("/sample"));
        setOpen(null);
        setError("");
      }}>Try the sample</button>
    }>
      <h1>Two projects, one brief</h1>
      <p className="lede">You judge first. AI argues both sides. A professor has the last word.</p>

      <div className="drops">{(["a", "brief", "b"] as Slot[]).map(drop)}</div>

      {open && (
        <section className="panel" id="slot-panel" aria-label={LABEL[open]}>
          <div className="panel-head">
            <h2>{LABEL[open]}</h2>
            <button type="button" className="btn line" aria-label="Close" style={{ padding: 8 }} onClick={() => setOpen(null)}>
              <X size={18} aria-hidden />
            </button>
          </div>
          {open !== "brief" && (
            <label className="field">
              <span>Its name</span>
              <input type="text" value={draft[open].title} maxLength={80} autoComplete="off"
                onChange={(e) => setProject(open, { title: e.target.value })} />
            </label>
          )}
          <label className="field">
            <span>{open === "brief" ? "The brief or rubric" : "What it says"}</span>
            <textarea rows={9} value={textOf(open)} onChange={(e) => (open === "brief"
              ? setDraft({ ...draft, brief: e.target.value })
              : setProject(open, { text: e.target.value }))} />
          </label>
          <label className="file">
            <Upload size={16} aria-hidden />
            Use a text file
            <input type="file" accept={ACCEPT} onChange={(e) => { take(open, e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </section>
      )}

      <div className="foot">
        <span className="foot-left"><TreeAndGift />{error && <span className="error" role="alert">{error}</span>}</span>
        <button type="button" className="btn" aria-busy={busy} onClick={compare}>
          {busy ? "Reading the brief" : "Compare projects"}
        </button>
      </div>
    </Shell>
  );
}
