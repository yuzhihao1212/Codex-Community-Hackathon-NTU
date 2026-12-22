"use client";

// The board: one row per criterion, one column per answer. Each voice puts a token where it stands,
// so agreement and disagreement show as tokens sitting together or apart.
import { Sprite } from "@/components/Festive";
import type { Criterion, Hearing, Pick, Project, Side } from "@/lib/types.ts";

export type Token = {
  id: string;
  /** What the token says: "You", "AI", or a reviewer's initials. */
  label: string;
  name: string;
  kind: "you" | "ai" | "prof";
  picks: Record<string, Pick>;
};

const COLUMNS: Pick[] = ["a", "even", "b"];

export function initials(name: string): string {
  const letters = name.split(/\s+/).filter(Boolean).map((word) => word[0].toUpperCase());
  return letters.slice(0, 2).join("") || "?";
}

/** The AI's token, once the comparison has run. */
export function aiToken(hearing: Hearing): Token[] {
  if (!hearing.verdicts) return [];
  return [{
    id: "ai", label: "AI", name: "The AI's view", kind: "ai",
    picks: Object.fromEntries(hearing.verdicts.map((v) => [v.criterionId, v.upperHand])),
  }];
}

export function Board({ criteria, projects, tokens, selected, onSelect, onPick, missing = [], legend = true }: {
  criteria: Criterion[];
  projects: Record<Side, Project>;
  tokens: Token[];
  selected?: string;
  onSelect?: (criterionId: string) => void;
  /** When given, the board is where you judge: pressing a cell puts your token there. */
  onPick?: (criterionId: string, pick: Pick) => void;
  missing?: string[];
  legend?: boolean;
}) {
  const column = (pick: Pick) => (pick === "even" ? "Too close" : projects[pick].title);

  return (
    <div className="board">
      <div className="brow head" aria-hidden>
        <span />
        {COLUMNS.map((pick) => <span key={pick} className={pick === "even" ? "close" : undefined}>{column(pick)}</span>)}
      </div>
      {criteria.map((criterion, row) => {
        const classes = ["brow", selected === criterion.id ? "sel" : "", missing.includes(criterion.id) ? "missing" : ""];
        const name = <>{criterion.name}{onPick && <span className="desc">{criterion.description}</span>}</>;
        return (
          <div key={criterion.id} id={`pick-${criterion.id}`} className={classes.join(" ")}
            role="group" aria-label={criterion.name}>
            {onSelect
              ? <button type="button" className="name" aria-pressed={selected === criterion.id} onClick={() => onSelect(criterion.id)}>{name}</button>
              : <span className="name">{name}</span>}
            {COLUMNS.map((pick) => {
              const here = tokens.filter((t) => t.picks[criterion.id] === pick);
              const marks = here.map((t) => (
                <span key={t.id} className={`tok ${t.kind === "you" ? "" : t.kind}`} title={t.name}
                  // The AI's tokens land row by row, so the eye can follow them down the board.
                  style={{ animationDelay: t.kind === "you" ? undefined : `${row * 220}ms` }}>
                  {t.label}
                </span>
              ));
              if (!onPick) {
                return <div key={pick} className="cell" aria-label={`${column(pick)}: ${here.map((t) => t.name).join(", ") || "nobody"}`}>{marks}</div>;
              }
              return (
                <button key={pick} type="button" className="cell" aria-pressed={here.length > 0}
                  aria-label={column(pick)} onClick={() => onPick(criterion.id, pick)}>
                  {marks.length ? marks : <span className="slot" />}
                </button>
              );
            })}
          </div>
        );
      })}
      {legend && tokens.length > 1 && (
        <ul className="legend" aria-label="Who is who">
          {tokens.map((t) => (
            <li key={t.id}><span className={`tok still ${t.kind === "you" ? "" : t.kind}`}>{t.label}</span>{t.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

const SOURCE = { ai: "AI", fake: "Sample answer", fallback: "Saved answer" } as const;

/** What was said about one criterion: each advocate's quotes and claim, then the AI's call. */
export function Detail({ criterion, projects, hearing, mine, festive }: {
  criterion: Criterion; projects: Record<Side, Project>; hearing: Hearing; mine: Side | null;
  /** Stands a snowman on each advocate's card, facing the other. Decoration only. */
  festive?: boolean;
}) {
  const { advocates, verdicts } = hearing;
  if (!advocates) return null; // still reading: say nothing yet
  const verdict = verdicts?.find((v) => v.criterionId === criterion.id);

  const side = (s: Side) => {
    const point = advocates[s].points.find((p) => p.criterionId === criterion.id);
    return (
      <div className="card" key={s}>
        {festive && <Sprite name="snowman" px={3} tone={s === "a" ? "lilac" : "ink"} className={`advocate ${s}`} />}
        <div className="who">
          <span className={s === "a" ? "dot" : "dot b"} />
          For {projects[s].title}
          <span className="pill plain" style={{ marginLeft: "auto" }}>{SOURCE[advocates[s].source]}</span>
        </div>
        {point ? (
          <>
            {point.quotes.map((q) => <p className="quote" key={q}><mark>{q}</mark></p>)}
            <p className="small">{point.claim}</p>
          </>
        ) : <p className="small soft">Its advocate found nothing in the project to quote here.</p>}
      </div>
    );
  };
  const next = (s: Side, text: string) => <p className="next" key={s}>Next for {projects[s].title}: {text}</p>;

  return (
    <section className="detail" aria-label={`What was said about ${criterion.name}`} aria-live="polite">
      <div className="sides">{side("a")}{side("b")}</div>
      {verdict && (
        <div className="call" key={criterion.id}>
          <span className="tok ai" title={SOURCE[verdict.source]}>AI</span>
          <div>
            <p>{verdict.reason}</p>
            {mine
              ? next(mine, mine === "a" ? verdict.nextStepA : verdict.nextStepB)
              : [next("a", verdict.nextStepA), next("b", verdict.nextStepB)]}
          </div>
        </div>
      )}
    </section>
  );
}
