// Five small Christmas loaders, one per kind of AI work. Only the live one moves.
// Ink line drawings, so they read as the AI at work. FESTIVE=false in Festive.tsx brings the plain spinner back.
import type { ReactNode } from "react";

export type ThinkingKind = "read" | "argue" | "reply" | "weigh" | "learn";

const DRAWINGS: Record<ThinkingKind, ReactNode> = {
  // A snowflake that turns: reading.
  read: <g className="think-turn"><path d="M14 4V24M5.3 9L22.7 19M5.3 19L22.7 9" /></g>,
  // Two baubles bobbing in turn: one advocate for each project.
  argue: <>
    <g className="think-bob"><path d="M8.5 8V10.5" /><circle className="think-solid" cx="8.5" cy="16" r="5" /></g>
    <g className="think-bob late"><path d="M19.5 8V10.5" /><circle cx="19.5" cy="16" r="5" /></g>
  </>,
  // A snowball thrown from one side to the other and back: each answers the other.
  reply: <>
    <circle className="think-solid" cx="5" cy="21" r="3" />
    <circle cx="23" cy="21" r="3" />
    <g className="think-toss-x"><circle className="think-toss-y think-solid" cx="5" cy="13" r="2.4" /></g>
  </>,
  // A bauble swinging like a pendulum: weighing it both ways round.
  weigh: <>
    <path d="M8 3H20" />
    <g className="think-swing"><path d="M14 3V15" /><circle className="think-solid" cx="14" cy="20" r="5" /></g>
  </>,
  // A present whose lid keeps lifting: something is on its way.
  learn: <>
    <rect x="6" y="13" width="16" height="11" />
    <path d="M14 13V24" />
    <g className="think-lid"><rect x="4" y="9" width="20" height="4" /></g>
  </>,
};

/** `live` moves; otherwise the drawing holds still, so a step that hasn't started shows what's coming. */
export function ThinkingIcon({ kind, live = true, size = 20 }: { kind: ThinkingKind; live?: boolean; size?: number }) {
  return (
    <svg className={live ? "think live" : "think"} width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      {DRAWINGS[kind]}
    </svg>
  );
}
