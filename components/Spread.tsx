"use client";

// The spread: project A on the left, project B on the right, the criteria down the spine.
// Judge is the page before anyone has answered. Board is the page after.
import { ArrowLeft, ArrowRight, ChevronDown, Equal } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import type { Criterion, Hearing, Pick, Project, Review, Side, Source } from "@/lib/types.ts";

type Projects = Record<Side, Project>;
type Picks = Record<string, Pick>;
export type Voice = { who: string; picks: Picks };

const SOURCE: Record<Source, string> = { ai: "AI", fake: "Sample answer", fallback: "Saved answer" };

function nameOf(pick: Pick, projects: Projects): string {
  return pick === "even" ? "Too close to call" : projects[pick].title;
}

/** An arrow towards the project on wide screens, where left and right mean something. Its name on narrow ones. */
function PickMark({ pick, projects }: { pick: Pick; projects: Projects }) {
  const Icon = pick === "a" ? ArrowLeft : pick === "b" ? ArrowRight : Equal;
  return (
    <>
      <Icon size={18} className="wide-only" role="img" aria-label={nameOf(pick, projects)} />
      <span className="narrow-only">{nameOf(pick, projects)}</span>
    </>
  );
}

function Titles({ projects, mine, tags }: { projects: Projects; mine: Side | null; tags?: Partial<Record<Side, string>> }) {
  const title = (side: Side) => (
    <div className="title">
      <h2>{projects[side].title}</h2>
      {mine === side && <span className="tag">yours</span>}
      {tags?.[side] && <span className="tag">{tags[side]}</span>}
    </div>
  );
  return (
    <div className="row head">
      {title("a")}
      <div className="spine" />
      {title("b")}
    </div>
  );
}

export function PickControl({ criterion, value, onChange, projects, missing }: {
  criterion: Criterion; value?: Pick; onChange: (pick: Pick) => void; projects: Projects; missing?: boolean;
}) {
  return (
    <div className={missing ? "pick missing" : "pick"} id={`pick-${criterion.id}`}>
      <h3>{criterion.name}</h3>
      <p className="small">{criterion.description}</p>
      <div className="seg" role="group" aria-label={`Stronger on ${criterion.name}`}>
        {(["a", "even", "b"] as Pick[]).map((pick) => (
          <button key={pick} type="button" aria-pressed={value === pick} onClick={() => onChange(pick)}>
            <PickMark pick={pick} projects={projects} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Both projects in full, with the picks down the spine. `under` puts something below each project. */
export function Judge({ projects, mine, criteria, picks, onPick, missing, spineTop, spineBottom, under }: {
  projects: Projects; mine: Side | null; criteria: Criterion[]; picks: Picks; onPick: (id: string, pick: Pick) => void;
  missing?: string[]; spineTop?: ReactNode; spineBottom?: ReactNode; under?: Record<Side, ReactNode>;
}) {
  return (
    <div className="spread">
      <Titles projects={projects} mine={mine} />
      <div className="row judge">
        <div className="stack">
          <div className="doc">{projects.a.text}</div>
          {under?.a}
        </div>
        <div className="spine spine-sticky">
          {spineTop}
          {criteria.map((criterion) => (
            <PickControl key={criterion.id} criterion={criterion} value={picks[criterion.id]} projects={projects}
              onChange={(pick) => onPick(criterion.id, pick)} missing={missing?.includes(criterion.id)} />
          ))}
          {spineBottom}
        </div>
        <div className="stack">
          <div className="doc">{projects.b.text}</div>
          {under?.b}
        </div>
      </div>
    </div>
  );
}

/** What was said about each criterion, and which way each voice points. Rows where voices differ start open. */
export function Board({ projects, mine, criteria, hearing, voices, reviews = [] }: {
  projects: Projects; mine: Side | null; criteria: Criterion[]; hearing: Hearing; voices: Voice[]; reviews?: Review[];
}) {
  const { advocates, rebuttals, verdicts } = hearing;
  const differs = (id: string) => new Set(voices.map((v) => v.picks[id]).filter(Boolean)).size > 1;
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(criteria.map((c, i) => [c.id, differs(c.id) || (i === 0 && !criteria.some((x) => differs(x.id)))])));

  const point = (side: Side, id: string) => {
    if (!advocates) return <div />; // still reading: say nothing yet
    const p = advocates[side].points.find((x) => x.criterionId === id);
    if (!p) return <p className="small">Its advocate found nothing in the project to quote here.</p>;
    return (
      <div>
        {p.quotes.map((q) => <p className="quote" key={q}><mark>{q}</mark></p>)}
        <p>{p.claim}</p>
      </div>
    );
  };
  const next = (side: Side, text: string) => (
    <div className="note">
      <h3>Next for {projects[side].title}</h3>
      <p>{text}</p>
    </div>
  );

  return (
    <div className="spread">
      <Titles projects={projects} mine={mine}
        tags={advocates && { a: SOURCE[advocates.a.source], b: SOURCE[advocates.b.source] }} />
      {advocates && (
        <div className="row head" style={{ paddingBottom: 24 }}>
          <p>{advocates.a.opening}</p>
          <div className="spine" />
          <p>{advocates.b.opening}</p>
        </div>
      )}

      {criteria.map((criterion) => {
        const verdict = verdicts?.find((v) => v.criterionId === criterion.id);
        const isOpen = open[criterion.id];
        return (
          <section className="row" key={criterion.id} aria-label={criterion.name}>
            <div>{isOpen && point("a", criterion.id)}</div>
            <div className="spine">
              <button type="button" className="crit" aria-expanded={isOpen}
                onClick={() => setOpen({ ...open, [criterion.id]: !isOpen })}>
                {criterion.name}
                <ChevronDown size={18} aria-hidden />
              </button>
              <ul className="voices">
                {voices.filter((v) => v.picks[criterion.id]).map((v) => (
                  <li key={v.who}>{v.who}<PickMark pick={v.picks[criterion.id]} projects={projects} /></li>
                ))}
              </ul>
            </div>
            <div>{isOpen && point("b", criterion.id)}</div>
            {isOpen && verdict && (
              <div className="full stack" style={{ marginTop: 16 }}>
                <p><span className="tag">{SOURCE[verdict.source]}</span> {verdict.reason}</p>
                {mine ? next(mine, mine === "a" ? verdict.nextStepA : verdict.nextStepB) : (
                  <div className="spread">
                    {next("a", verdict.nextStepA)}
                    <div />
                    {next("b", verdict.nextStepB)}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}

      {rebuttals && (
        <section className="row" aria-label="The advocates answer each other">
          {(["a", "spine", "b"] as const).map((side) => side === "spine" ? (
            <h3 className="spine" key={side}>The advocates answer each other</h3>
          ) : (
            <div className="stack" key={side}>
              <p>{rebuttals[side].reply}</p>
              <div className="note">
                <h3>What {projects[side].title} could borrow</h3>
                <p>{rebuttals[side].learn}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {reviews.map((review) => (
        <section className="row" key={review.id} aria-label={`Feedback from ${review.name}`}>
          <p>{review.feedbackA}</p>
          <div className="spine">
            <h3>{review.name}</h3>
            <p className="small">{review.field}</p>
          </div>
          <p>{review.feedbackB}</p>
        </section>
      ))}
    </div>
  );
}

/** Turns the AI's verdicts into a voice, so it sits in the spine beside the people. */
export function aiVoice(hearing: Hearing): Voice[] {
  return hearing.verdicts
    ? [{ who: "AI", picks: Object.fromEntries(hearing.verdicts.map((v) => [v.criterionId, v.upperHand])) }]
    : [];
}
