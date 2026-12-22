"use client";

// The hearing, played out. The two advocates are the logo's two discs, facing each other, and one speaks at a time:
// each puts down a quote, each answers the other, then the AI's chip lands beside yours.
// A line stays until the student presses Next, so it can be read at their own pace. Its key words then
// leave the line and collect under the advocate who said them, so nothing read is lost.
import { Check, Loader2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { FESTIVE } from "@/components/Festive";
import { ThinkingIcon } from "@/components/Thinking";
import type { ThinkingKind } from "@/components/Thinking";
import type { Case, Pick, Side, Step } from "@/lib/types.ts";

export const ROUNDS: { step: Step; kind: ThinkingKind; doing: string }[] = [
  { step: "advocates", kind: "argue", doing: "Two advocates read the projects" },
  { step: "rebuttals", kind: "reply", doing: "Each answers the other" },
  { step: "verdicts", kind: "weigh", doing: "Compare twice, in swapped order" },
];
const SOURCE = { ai: "AI", fake: "Sample answer", fallback: "Saved answer" } as const;
/** Who speaks on each beat. The fifth beat is the AI's call. */
const SPEAKER: (Side | null)[] = ["a", "b", "a", "b", null];
/** The quiet before the first advocate speaks, in milliseconds. After that the student sets the pace. */
const QUIET = 500;

/** Words kept from a line. Lifted from a project's quote, or from the advocate's own reply. */
type Kept = { id: string; side: Side; text: string; quoted: boolean };

/** A line with its key words marked. A key that isn't in the line word for word is left unmarked. */
function marked(text: string, keys: string[] = []): ReactNode[] {
  const parts: ReactNode[] = [];
  let rest = text;
  for (let n = 0; ; n++) {
    let at = -1, hit = "";
    for (const key of keys) {
      const i = key ? rest.indexOf(key) : -1;
      if (i >= 0 && (at < 0 || i < at)) { at = i; hit = key; }
    }
    if (at < 0) break;
    if (at > 0) parts.push(rest.slice(0, at));
    parts.push(<b className="spar-k" key={n}>{hit}</b>);
    rest = rest.slice(at + hit.length);
  }
  parts.push(rest);
  return parts;
}

export function Rounds({ c, stuck, onEnd }: {
  c: Case;
  /** A round failed, so nothing more is coming until the student tries again. */
  stuck: boolean;
  /** The last line has been said, or the student skipped ahead. */
  onEnd: () => void;
}) {
  const { advocates, rebuttals, verdicts } = c.hearing;
  /** The beat on stage. -1 is the quiet before the first advocate speaks. */
  const [beat, setBeat] = useState(-1);
  const [kept, setKept] = useState<Kept[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  /** Where each key word sat in the line, so its chip can fly from there. */
  const flights = useRef(new Map<string, DOMRect>());
  /** How many beats the rounds that have come back can fill. */
  const ready = !advocates ? 0 : !rebuttals ? 2 : !verdicts ? 4 : 5;

  // Only the first line comes by itself. Every line after it waits for Next.
  useEffect(() => {
    if (beat >= 0 || ready < 1) return;
    const timer = setTimeout(() => setBeat(0), QUIET);
    return () => clearTimeout(timer);
  }, [beat, ready]);

  // Next takes the keyboard as soon as there's a line, so Space or Enter turns the page.
  useEffect(() => {
    if (beat === 0) nextButton.current?.focus({ preventScroll: true });
  }, [beat]);

  // A chip is drawn in its place under the disc, then flown there from where its words sat in the line.
  useLayoutEffect(() => {
    const from = flights.current;
    flights.current = new Map();
    if (!from.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [id, was] of from) {
      const chip = stage.current?.querySelector<HTMLElement>(`[data-keep="${id}"]`);
      if (!chip) continue;
      const now = chip.getBoundingClientRect();
      chip.animate(
        [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)`, opacity: 0.85 }, { transform: "none", opacity: 1 }],
        { duration: 550, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
      );
    }
  }, [kept]);

  // One criterion is argued on stage: the first that both advocates found words for. The board shows the rest.
  const quoted = (side: Side, id: string) => advocates?.[side].points.find((p) => p.criterionId === id && p.quotes.length > 0);
  // It's the point the student's own advocate leads with, so the stage argues what that side thinks matters most.
  const own: Side = c.mine ?? "a";
  const led = advocates?.[own].points.find((p) => quoted("a", p.criterionId) && quoted("b", p.criterionId));
  const criterion = c.criteria.find((x) => x.id === led?.criterionId) ?? c.criteria[0];
  const verdict = verdicts?.find((v) => v.criterionId === criterion.id);
  const speaker = beat < 0 ? null : SPEAKER[beat];
  const round = beat < 2 ? 0 : beat < 4 ? 1 : 2;
  /** The next line is here, or this was the last one. Until then Next waits for the round to come back. */
  const canGo = beat >= 0 && (beat === 4 || beat + 1 < ready);

  function next() {
    if (!canGo) return;
    if (beat === 4) return onEnd();
    if (speaker) {
      // The marked words leave with the line. A line with none marked keeps its whole quote.
      let lifted = [...(stage.current?.querySelectorAll<HTMLElement>(".spar-mid .spar-k") ?? [])];
      if (!lifted.length) lifted = [...(stage.current?.querySelectorAll<HTMLElement>(".spar-mid .quote mark") ?? [])];
      const chips = lifted.map((el, i) => ({ id: `${beat}-${i}`, side: speaker, text: el.textContent ?? "", quoted: beat < 2 }));
      lifted.forEach((el, i) => flights.current.set(`${beat}-${i}`, el.getBoundingClientRect()));
      if (chips.length) setKept((now) => [...now, ...chips]);
    }
    setBeat(beat + 1);
  }

  let line = null;
  if (speaker && advocates && beat < 2) {
    const point = quoted(speaker, criterion.id);
    line = (
      <div className={`card spar-say ${speaker}`} key={beat}>
        <div className="who">
          <span className="spar-sr">For {c.projects[speaker].title}, on </span>{criterion.name}
          <span className="pill plain" style={{ marginLeft: "auto" }}>{SOURCE[advocates[speaker].source]}</span>
        </div>
        {point ? (
          <>
            {/* One quote on stage, so it can be read in the time it has. The card below the board keeps them all. */}
            <p className="quote"><mark>{marked(point.quotes[0], point.keys)}</mark></p>
            <p>{point.claim}</p>
          </>
        ) : <p className="soft">Its advocate found nothing in the project to quote here.</p>}
      </div>
    );
  } else if (speaker && rebuttals) {
    line = (
      <div className={`card spar-say ${speaker}`} key={beat}>
        <div className="who">
          <span className="spar-sr">For {c.projects[speaker].title}, </span>Answering {c.projects[speaker === "a" ? "b" : "a"].title}
          <span className="pill plain" style={{ marginLeft: "auto" }}>{SOURCE[rebuttals[speaker].source]}</span>
        </div>
        <p>{marked(rebuttals[speaker].reply, rebuttals[speaker].keys)}</p>
      </div>
    );
  } else if (beat === 4 && verdict) {
    const slots: [Pick, string][] = [["a", c.projects.a.title], ["even", "Too close"], ["b", c.projects.b.title]];
    line = (
      <div className="spar-call" key="call">
        <div className="who">{criterion.name}</div>
        <div className="spar-slots">
          {slots.map(([pick, name]) => (
            <div className="spar-slot" key={pick}>
              {name}
              <div className="spar-well">
                {c.studentPicks?.[criterion.id] === pick && <span className="tok still">You</span>}
                {verdict.upperHand === pick && <span className="tok ai" title={SOURCE[verdict.source]}>AI</span>}
              </div>
            </div>
          ))}
        </div>
        <p>{verdict.reason}</p>
      </div>
    );
  }

  return (
    <>
      <ol className="rounds">
        {ROUNDS.map(({ step, kind, doing }, i) => (
          <li key={step} className={i < round ? "done" : i === round ? "doing" : "waiting"}>
            <span className="mark">
              {/* Each round has its own small loader. It moves only while the AI is working on that round. */}
              {i < round ? <Check size={16} aria-label="Done" />
                : FESTIVE ? <ThinkingIcon kind={kind} size={24}
                    live={!stuck && !c.hearing[step] && (i === 0 || Boolean(c.hearing[ROUNDS[i - 1].step]))} />
                : i === round && !c.hearing[step] && !stuck ? <Loader2 size={16} className="spin" aria-label="Working" /> : null}
            </span>
            {doing}
          </li>
        ))}
      </ol>
      <div className={speaker ? "spar talking" : "spar"} ref={stage}>
        {(["a", "b"] as Side[]).map((side) => (
          <div className={`spar-who ${side}${speaker === side ? " on" : ""}`} key={side}>
            <span className="spar-disc" aria-hidden><span className="spar-eye" /></span>
            For {c.projects[side].title}
            {kept.some((k) => k.side === side) && (
              <ul className="spar-keep" aria-label={`Key words from the advocate for ${c.projects[side].title}`}>
                {kept.filter((k) => k.side === side).map((k) => (
                  <li key={k.id} data-keep={k.id} className={k.quoted ? "spar-chip" : "spar-chip plain"}>{k.text}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
        <div className="spar-mid" aria-live="polite">{line}</div>
      </div>
      <div className="foot">
        <span>{verdicts && beat < 4 && <button type="button" className="btn line" onClick={onEnd}>Skip to the board</button>}</span>
        {/* Not `disabled`: that would drop the keyboard's place while a round is still coming back. */}
        <button type="button" className="btn" ref={nextButton} aria-disabled={!canGo} onClick={next}>
          {beat === 4 ? "See the board" : "Next"}
        </button>
      </div>
    </>
  );
}
