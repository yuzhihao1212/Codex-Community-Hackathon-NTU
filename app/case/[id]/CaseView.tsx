"use client";

// The student's page. First they judge, then the advocates speak, then a professor can be asked.
import { Check, Loader2 } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/components/api";
import { Board, Judge, aiVoice } from "@/components/Spread";
import type { Voice } from "@/components/Spread";
import type { Case, Pick, Step } from "@/lib/types.ts";

const STEPS: { step: Step; doing: string }[] = [
  { step: "advocates", doing: "Two advocates read the projects" },
  { step: "rebuttals", doing: "Each answers the other" },
  { step: "verdicts", doing: "Compare twice, in swapped order" },
];

function Share({ reviewKey }: { reviewKey: string }) {
  // Only shown after a click, so this never runs on the server.
  const url = `${window.location.origin}/review/${reviewKey}`;
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 0, width: 296, color: { dark: "#000000", light: "#ffffff" } }).then(setQr);
  }, [url]);
  return (
    <section className="share" aria-label="Send to a professor">
      {/* eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise */}
      {qr && <img src={qr} alt="QR code for the professor's link" />}
      <div>
        <h3>They read both projects and answer before seeing any of this.</h3>
        <label className="field" style={{ margin: "12px 0 0" }}>
          <span>Professor&apos;s link</span>
          <input type="text" readOnly value={url} onFocus={(e) => e.target.select()} />
        </label>
        <button type="button" className="btn line" onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}>{copied ? "Copied" : "Copy link"}</button>
      </div>
    </section>
  );
}

export function CaseView({ id }: { id: string }) {
  const [c, setCase] = useState<Case | null>(null);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const running = useRef(false);

  /** Runs whichever rounds are left, one request each, showing each as it lands. */
  const hear = useCallback(async (from: Case) => {
    if (running.current) return;
    running.current = true;
    setError("");
    try {
      let current = from;
      for (const { step } of STEPS) {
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

  // A professor may answer at any time once the link is out.
  const done = Boolean(c?.hearing.verdicts);
  useEffect(() => {
    if (!done) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") api<Case>(`/cases/${id}`).then(setCase).catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [done, id]);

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

  const header = (
    <header className="top">
      <Link href="/" className="wordmark">counterpart</Link>
      {done && (
        <button type="button" className="btn" aria-expanded={sharing} onClick={() => setSharing(!sharing)}>
          Send to a professor
        </button>
      )}
    </header>
  );

  if (!c) {
    return <main className="wrap">{header}{error && <p className="error" role="alert">{error}</p>}</main>;
  }

  if (!c.studentPicks) {
    return (
      <main className="wrap">
        {header}
        <Judge projects={c.projects} mine={c.mine} criteria={c.criteria} picks={picks} missing={missing}
          onPick={(criterion, pick) => {
            setPicks((now) => ({ ...now, [criterion]: pick }));
            setMissing((now) => now.filter((m) => m !== criterion));
          }}
          spineTop={<h2 style={{ marginBottom: 20 }}>Which is stronger?</h2>}
          spineBottom={<>
            <button type="button" className="btn wide" style={{ marginTop: 24 }} onClick={judge}>Hear both sides</button>
            {missing.length > 0 && (
              <p className="error" role="alert">
                {missing.length === 1 ? "One criterion still needs your pick." : `${missing.length} criteria still need your pick.`}
              </p>
            )}
            {error && <p className="error" role="alert">{error}</p>}
          </>} />
      </main>
    );
  }

  const voices: Voice[] = [{ who: "You", picks: c.studentPicks }, ...aiVoice(c.hearing),
    ...c.reviews.map((r) => ({ who: r.name, picks: r.picks }))];
  const waitingOn = STEPS.findIndex(({ step }) => !c.hearing[step]);

  return (
    <main className="wrap">
      {header}
      {sharing && <Share reviewKey={c.reviewKey} />}
      {!done && (
        <ol className="steps" aria-live="polite" style={{ marginBottom: 32 }}>
          {STEPS.map(({ step, doing }, i) => (
            <li key={step} className={i > waitingOn ? "waiting" : undefined}>
              {i < waitingOn ? <Check size={18} aria-label="Done" />
                : i === waitingOn && !error ? <Loader2 size={18} className="spin" aria-label="Working" />
                : <span style={{ width: 18 }} />}
              {doing}
            </li>
          ))}
        </ol>
      )}
      {error && (
        <div className="error" role="alert" style={{ marginBottom: 32 }}>
          <p>{error}</p>
          <button type="button" className="btn line" style={{ marginTop: 10 }} onClick={() => hear(c)}>Try again</button>
        </div>
      )}
      {/* Keyed on how many voices there are, so rows where a new voice disagrees open when it arrives. */}
      <Board key={voices.length} projects={c.projects} mine={c.mine} criteria={c.criteria} hearing={c.hearing}
        voices={voices} reviews={c.reviews} />
    </main>
  );
}
