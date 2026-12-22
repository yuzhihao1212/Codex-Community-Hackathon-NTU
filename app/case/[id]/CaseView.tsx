"use client";

// The student's page, steps 2 to 4: judge, hear both sides, see what to do next.
// Asking a professor is an extra, open from step 3 on. It isn't a step and nothing waits on it.
import { Check, Loader2, Smartphone, UserPlus, X } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/components/api";
import { Reflection } from "@/components/Reflection";
import { Board, Detail, aiToken, initials } from "@/components/Board";
import type { Token } from "@/components/Board";
import { FESTIVE, Sprite } from "@/components/Festive";
import { Shell } from "@/components/Shell";
import type { Case, Pick, Side, Step } from "@/lib/types.ts";

const ROUNDS: { step: Step; doing: string }[] = [
  { step: "advocates", doing: "Two advocates read the projects" },
  { step: "rebuttals", doing: "Each answers the other" },
  { step: "verdicts", doing: "Compare twice, in swapped order" },
];
const SOURCE = { ai: "AI", fake: "Sample answers", fallback: "Saved answers" } as const;

/** The professor's link for a real phone. Only rendered in the browser, after the hearing. */
function Share({ url }: { url: string }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 0, width: 264, color: { dark: "#16151a", light: "#ffffff" } }).then(setQr);
  }, [url]);
  return (
    <details className="share">
      <summary>Send it to a real phone</summary>
      <div className="share-body">
        {/* eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise */}
        {qr && <img src={qr} alt="QR code for the professor's link" />}
        <div>
          <label className="field">
            <span>Professor&apos;s link</span>
            <input type="text" readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <button type="button" className="btn line" onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}>{copied ? "Copied" : "Copy link"}</button>
        </div>
      </div>
    </details>
  );
}

export function CaseView({ id }: { id: string }) {
  const [c, setCase] = useState<Case | null>(null);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [at, setStep] = useState(3);
  const setAt = (step: number) => {
    setStep(step);
    window.scrollTo({ top: 0 });
  };
  const [chosen, setChosen] = useState<string | null>(null);
  /** The professor's phone and link are out. The student opens them; they never open by themselves. */
  const [asking, setAsking] = useState(false);
  const running = useRef(false);

  /** Runs whichever rounds are left, one request each, showing each as it lands. */
  const hear = useCallback(async (from: Case) => {
    if (running.current) return;
    running.current = true;
    setError("");
    try {
      let current = from;
      for (const { step } of ROUNDS) {
        if (current.hearing[step]) continue;
        current = await api<Case>(`/cases/${id}/steps/${step}`, undefined, "POST");
        setCase(current);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      running.current = false;
    }
  }, [id]);

  useEffect(() => {
    api<Case>(`/cases/${id}`)
      .then((loaded) => {
        setCase(loaded);
        // Picks were made but the page was closed mid-hearing: carry on.
        if (loaded.studentPicks && !loaded.hearing.verdicts) hear(loaded);
      })
      .catch((e: Error) => setError(e.message));
  }, [id, hear]);

  // A professor may answer at any time once the link is out. Look more often while the phone is on screen.
  const done = Boolean(c?.hearing.verdicts);
  useEffect(() => {
    if (!done) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") api<Case>(`/cases/${id}`).then(setCase).catch(() => {});
    }, asking ? 1500 : 4000);
    return () => clearInterval(timer);
  }, [done, id, asking]);

  async function judge() {
    if (!c) return;
    const left = c.criteria.filter((x) => !picks[x.id]).map((x) => x.id);
    setMissing(left);
    if (left.length) {
      document.getElementById(`pick-${left[0]}`)?.scrollIntoView({ block: "center" });
      return;
    }
    try {
      const saved = await api<Case>(`/cases/${id}/picks`, { picks });
      setCase(saved);
      hear(saved);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
  }

  if (!c) return <Shell step={2}>{error && <p className="error" role="alert">{error}</p>}</Shell>;

  if (!c.studentPicks) {
    const mine: Token = { id: "you", label: "You", name: "Your call", kind: "you", picks };
    return (
      <Shell step={2}>
        <h1>Which is stronger?</h1>
        <div className="docs">
          {(["a", "b"] as Side[]).map((side) => (
            <article className="card" key={side}>
              <div className="doc-head">
                <span className={side === "a" ? "dot" : "dot b"} />
                <h2>{c.projects[side].title}</h2>
                {c.mine === side && <span className="pill">Yours</span>}
              </div>
              <div className="doc-text" tabIndex={0}>{c.projects[side].text}</div>
            </article>
          ))}
        </div>
        <Board criteria={c.criteria} projects={c.projects} tokens={[mine]} missing={missing} legend={false}
          onPick={(criterion, pick) => {
            setPicks((now) => ({ ...now, [criterion]: pick }));
            setMissing((now) => now.filter((m) => m !== criterion));
          }} />
        <div className="foot">
          <span>
            {missing.length > 0 && (
              <span className="error" role="alert">
                {missing.length === 1 ? "One criterion still needs your pick." : `${missing.length} criteria still need your pick.`}
              </span>
            )}
            {error && <span className="error" role="alert">{error}</span>}
          </span>
          <button type="button" className="btn" onClick={judge}>Hear both sides</button>
        </div>
      </Shell>
    );
  }

  const { advocates, rebuttals, verdicts } = c.hearing;
  const ai = aiToken(c.hearing);
  const tokens: Token[] = [
    { id: "you", label: "You", name: "Your call", kind: "you", picks: c.studentPicks }, ...ai,
    ...c.reviews.map((r): Token => ({ id: r.id, label: initials(r.name), name: r.name, kind: "prof", picks: r.picks })),
  ];
  const apart = ai.length ? c.criteria.filter((x) => c.studentPicks?.[x.id] !== ai[0].picks[x.id]) : [];
  const selected = c.criteria.find((x) => x.id === chosen) ?? apart[0] ?? c.criteria[0];
  const waitingOn = ROUNDS.findIndex(({ step }) => !c.hearing[step]);
  const total = c.criteria.length;

  const headline = at === 4 ? "What to do next"
    : !done ? "Hearing both sides"
    : apart.length === 0 ? `You and the AI agree on all ${total}`
    : `You and the AI differ on ${apart.length} of ${total}`;

  const reviewUrl = typeof window === "undefined" ? "" : `${window.location.origin}/review/${c.reviewKey}`;
  const phone = done && asking && (
    <aside className="phone" aria-label="The professor's phone">
      <div className="phone-cap"><Smartphone size={18} aria-hidden />Professor answering</div>
      <div className="phone-body">
        <div className="phone-frame"><iframe src={`/review/${c.reviewKey}`} title="The professor's page" /></div>
        <Sprite name="bow" px={4} className="phone-bow" />
      </div>
    </aside>
  );
  const sides: Side[] = c.mine ? [c.mine] : ["a", "b"];
  const other = (side: Side): Side => (side === "a" ? "b" : "a");

  return (
    <Shell step={done ? at : 3} reach={done ? 4 : 0} onStep={setAt} side={phone}
      end={verdicts && verdicts[0]?.source !== "ai" && <span className="pill">{SOURCE[verdicts[0].source]}</span>}>
      <h1>{headline}</h1>
      {!done && (
        <ol className="rounds" aria-live="polite">
          {ROUNDS.map(({ step, doing }, i) => (
            <li key={step} className={i < waitingOn ? "done" : i === waitingOn ? "doing" : "waiting"}>
              <span className="mark">
                {i < waitingOn ? <Check size={16} aria-label="Done" />
                  : i === waitingOn && !error ? <Loader2 size={16} className="spin" aria-label="Working" /> : null}
              </span>
              {doing}
            </li>
          ))}
        </ol>
      )}
      {error && (
        <div className="error" role="alert" style={{ marginBottom: 24 }}>
          <p>{error}</p>
          <button type="button" className="btn line" style={{ marginTop: 10 }} onClick={() => hear(c)}>Try again</button>
        </div>
      )}

      {at === 3 && (
        <>
          <Board key="board" criteria={c.criteria} projects={c.projects} tokens={tokens}
            selected={advocates ? selected.id : undefined} onSelect={advocates ? setChosen : undefined} />
          <Detail criterion={selected} projects={c.projects} hearing={c.hearing} mine={c.mine} festive={at === 3} />
          {rebuttals && (
            <details className="read" style={{ marginTop: 24 }}>
              <summary>How each advocate answered the other</summary>
              <div className="sides" style={{ marginTop: 12 }}>
                {(["a", "b"] as Side[]).map((side) => (
                  <div className="card" key={side}>
                    <div className="who"><span className={side === "a" ? "dot" : "dot b"} />For {c.projects[side].title}</div>
                    <p className="small">{rebuttals[side].reply}</p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </>
      )}

      {at === 4 && verdicts && (
        <>
          <Reflection key={c.id} data={c} initialId={selected.id} />
          {sides.map((side) => (
            <section className="section" key={side} style={{ marginTop: 8 }}>
              <h2>For {c.projects[side].title}</h2>
              <ol className="steps-list">
                {verdicts.map((v, i) => (
                  <li key={v.criterionId}>
                    <span className="n">{i + 1}</span>
                    <div>
                      <div className="crit">{c.criteria.find((x) => x.id === v.criterionId)?.name}</div>
                      {side === "a" ? v.nextStepA : v.nextStepB}
                    </div>
                  </li>
                ))}
              </ol>
              {rebuttals && (
                <div className="card gifted" style={{ marginTop: FESTIVE ? 34 : 20 }}>
                  <Sprite name="gift" px={3} className="card-gift" />
                  <div className="who"><span className={other(side) === "a" ? "dot" : "dot b"} />Worth borrowing from {c.projects[other(side)].title}</div>
                  <p>{rebuttals[side].learn}</p>
                </div>
              )}
            </section>
          ))}
          {c.reviews.map((review) => (
            <section className="section" key={review.id}>
              <h2>From {review.name}</h2>
              {review.field && <p className="small soft" style={{ margin: "-10px 0 14px" }}>{review.field}</p>}
              <div className="grid2">
                {(["a", "b"] as Side[]).map((side) => (
                  <div className="card" key={side}>
                    <div className="who"><span className={side === "a" ? "dot" : "dot b"} />{c.projects[side].title}</div>
                    <p>{side === "a" ? review.feedbackA : review.feedbackB}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      {done && asking && (
        <section className="ask" id="ask" aria-label="Ask a professor">
          <p className="small soft">A professor reads both projects and answers before seeing your picks or the AI&apos;s.</p>
          {reviewUrl && <Share url={reviewUrl} />}
        </section>
      )}

      {done && (
        <div className="foot">
          <button type="button" className="btn line" aria-expanded={asking} aria-controls="ask" onClick={() => setAsking(!asking)}>
            {asking ? <X size={18} aria-hidden /> : <UserPlus size={18} aria-hidden />}
            {asking ? "Close the professor\u2019s page" : "Ask a professor"}
          </button>
          {at === 3 && <button type="button" className="btn" onClick={() => setAt(4)}>See next steps</button>}
          {at === 4 && <Link href="/" className="btn line">Start a new comparison</Link>}
        </div>
      )}
    </Shell>
  );
}
