"use client";

// The hearing, played out. The two advocates are the logo's two discs, facing each other, and one speaks at a time:
// each puts down a quote, each answers the other, then the AI's chip lands beside yours.
// A line is on stage alone, so the page holds the board back until the last one has been said.
import { Check, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
/** How long a line stays on stage, in milliseconds. */
const LINE = 2000, CALL = 1800, QUIET = 500;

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
  const since = useRef<number | null>(null);
  /** How many beats the rounds that have come back can fill. */
  const ready = !advocates ? 0 : !rebuttals ? 2 : !verdicts ? 4 : 5;

  useEffect(() => {
    since.current ??= performance.now();
    const next = beat + 1;
    if (next < 5 && next >= ready) return; // the next round isn't back yet
    const stay = beat < 0 ? QUIET : beat === 4 ? CALL : LINE;
    const timer = setTimeout(() => {
      if (next === 5) return onEnd();
      since.current = performance.now();
      setBeat(next);
    }, Math.max(0, stay - (performance.now() - since.current)));
    return () => clearTimeout(timer);
  }, [beat, ready, onEnd]);

  // One criterion is argued on stage: the first that both advocates found words for. The board shows the rest.
  const quoted = (side: Side, id: string) => advocates?.[side].points.find((p) => p.criterionId === id && p.quotes.length > 0);
  const criterion = c.criteria.find((x) => quoted("a", x.id) && quoted("b", x.id)) ?? c.criteria[0];
  const verdict = verdicts?.find((v) => v.criterionId === criterion.id);
  const speaker = beat < 0 ? null : SPEAKER[beat];
  const round = beat < 2 ? 0 : beat < 4 ? 1 : 2;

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
            <p className="quote"><mark>{point.quotes[0]}</mark></p>
            <p>{point.claim}</p>
          </>
        ) : <p className="soft">Its advocate found nothing in the project to quote here.</p>}
      </div>
    );
  } else if (speaker && rebuttals) {
    line = (
      <div className={`card spar-say ${speaker}`} key={beat}>
        <div className="who">
          <span className="spar-sr">For {c.projects[speaker].title}, answering</span>
          <span className="pill plain" style={{ marginLeft: "auto" }}>{SOURCE[rebuttals[speaker].source]}</span>
        </div>
        <p>{rebuttals[speaker].reply}</p>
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
              {/* Each round has its own small loader. It moves while its round is on stage and holds still before. */}
              {i < round ? <Check size={16} aria-label="Done" />
                : FESTIVE ? <ThinkingIcon kind={kind} live={i === round && !stuck} size={24} />
                : i === round && !c.hearing[step] && !stuck ? <Loader2 size={16} className="spin" aria-label="Working" /> : null}
            </span>
            {doing}
          </li>
        ))}
      </ol>
      <div className={speaker ? "spar talking" : "spar"}>
        {(["a", "b"] as Side[]).map((side) => (
          <div className={`spar-who ${side}${speaker === side ? " on" : ""}`} key={side}>
            <span className="spar-disc" aria-hidden><span className="spar-eye" /></span>
            For {c.projects[side].title}
          </div>
        ))}
        <div className="spar-mid" aria-live="polite">{line}</div>
      </div>
      {verdicts && beat < 4 && (
        <div className="foot">
          <span />
          <button type="button" className="btn line" onClick={onEnd}>Skip to the board</button>
        </div>
      )}
    </>
  );
}
