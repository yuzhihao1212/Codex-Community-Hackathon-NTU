"use client";

// The start page. It opens as the logo: two discs and a ring, each one a button.
// "New comparison" pulls them apart into step 1's three circles: your project, the brief, the other project.
import { Check, History, Play, Plus, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/components/api";
import { DemoFill } from "@/components/DemoFill";
import { FESTIVE, Sprite, TreeAndGift } from "@/components/Festive";
import { Shell } from "@/components/Shell";
import { ThinkingIcon } from "@/components/Thinking";
import type { Case, Project, Side } from "@/lib/types.ts";

type Draft = { brief: string; a: Project; b: Project };
type Slot = Side | "brief";
/** boot: nothing drawn yet. intro: the small logo, once a visit. menu: the logo at full size. files: step 1. */
type View = "boot" | "intro" | "menu" | "files";
const EMPTY: Draft = { brief: "", a: { title: "", text: "" }, b: { title: "", text: "" } };
const LABEL: Record<Slot, string> = { a: "Your project", brief: "The brief", b: "The other project" };
const ACCEPT = ".txt,.md,text/plain,text/markdown";
const TAGLINE = "You judge first. AI argues both sides. A professor can weigh in.";
const OPENED = "poy-opened"; // this visit has seen the logo open
const LAST = "poy-last-case"; // the case this browser made last

// Storage can be switched off in the browser. The menu works without it.
function recall(store: "local" | "session", key: string) {
  try { return window[`${store}Storage`].getItem(key); } catch { return null; }
}
function remember(store: "local" | "session", key: string, value: string) {
  try { window[`${store}Storage`].setItem(key, value); } catch { /* nothing to do */ }
}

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
  const [view, setView] = useState<View>("boot");
  const [lastCase, setLastCase] = useState<string | null>(null);
  const playIntro = useRef<boolean | null>(null);
  const files = view === "files";

  // The logo opens by itself once a visit. Later visits, and reduced motion, start at the menu.
  useEffect(() => {
    if (playIntro.current === null) {
      playIntro.current = !recall("session", OPENED) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      remember("session", OPENED, "1");
    }
    const intro = playIntro.current;
    const timers = [window.setTimeout(() => {
      setLastCase(recall("local", LAST));
      setView(intro ? "intro" : "menu");
    }, 0)];
    if (intro) timers.push(window.setTimeout(() => setView((v) => (v === "intro" ? "menu" : v)), 1400));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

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
      remember("local", LAST, created.id);
      router.push(`/case/${created.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
      sending.current = false;
    }
  }

  async function sample() {
    setOpen(null);
    try {
      setDraft(await api<Draft>("/sample"));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
    setView("files");
  }

  /** The demo F: the sample goes into whatever is still empty. What you typed stays. */
  async function fill() {
    try {
      const sampled = await api<Draft>("/sample");
      setDraft((d) => ({
        brief: d.brief.trim() ? d.brief : sampled.brief,
        a: d.a.text.trim() ? d.a : { text: sampled.a.text, title: d.a.title.trim() || sampled.a.title },
        b: d.b.text.trim() ? d.b : { text: sampled.b.text, title: d.b.title.trim() || sampled.b.title },
      }));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
  }

  // On the menu the three shapes are the lilac disc, the ring and the black disc of the logo.
  function choose(slot: Slot) {
    if (slot === "a") setView("files");
    else if (slot === "b") sample();
    else if (lastCase) router.push(`/case/${lastCase}`);
  }

  const drop = (slot: Slot) => {
    const filled = Boolean(textOf(slot).trim());
    const classes = ["drop", slot, filled ? "filled" : "", over === slot ? "over" : ""];
    return (
      <button key={slot} type="button" className={classes.join(" ")}
        aria-expanded={files ? open === slot : undefined} aria-controls={files ? "slot-panel" : undefined}
        aria-label={!files && slot === "brief" ? "Open your last case" : undefined}
        disabled={!files && slot === "brief" && !lastCase}
        onClick={() => (files ? setOpen(open === slot ? null : slot) : choose(slot))}
        onDragOver={files ? (e) => { e.preventDefault(); setOver(slot); } : undefined}
        onDragLeave={files ? () => setOver(null) : undefined}
        onDrop={files ? (e) => { e.preventDefault(); setOver(null); take(slot, e.dataTransfer.files[0]); } : undefined}>
        {slot === "a" && <Sprite name="hat" px={5} className="drop-hat" />}
        <span className="face files">
          {filled ? <Check size={28} aria-hidden /> : <Plus size={28} aria-hidden />}
          {slot !== "brief" && filled && draft[slot].title ? draft[slot].title : LABEL[slot]}
          {filled && <span className="words">{words(textOf(slot))} words</span>}
        </span>
        <span className="face menu">
          {slot === "a" && <><Plus size={28} aria-hidden />New comparison</>}
          {slot === "b" && <><Play size={28} aria-hidden />Try the sample</>}
          {slot === "brief" && lastCase && <History size={40} aria-hidden />}
        </span>
      </button>
    );
  };

  return (
    <Shell step={1} stepsHidden={!files} quiet={view === "boot" || view === "intro"} end={files && <DemoFill onFill={fill} />}
      onHome={() => { setOpen(null); setView("menu"); }}>
      <h1 className={files ? "unveil" : "veil"}>Two projects, one brief</h1>
      <p className={files ? "lede unveil" : "lede veil"}>{TAGLINE}</p>

      <div className={`zone ${view}`}>
        <div className="drops">
          {(["a", "brief", "b"] as Slot[]).map(drop)}
          <span className="lens" aria-hidden />
        </div>
        <p className="brand-name" aria-hidden>Point of You</p>
        <p className="tagline">{TAGLINE}</p>
      </div>

      {files && open && (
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

      <div className={files ? "foot unveil" : "foot veil"}>
        <span className="foot-left"><TreeAndGift />{error && <span className="error" role="alert">{error}</span>}</span>
        <button type="button" className="btn" aria-busy={busy} onClick={compare}>
          {busy ? <>{FESTIVE && <ThinkingIcon kind="read" />}Reading the brief</> : "Compare projects"}
        </button>
      </div>
    </Shell>
  );
}
