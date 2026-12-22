"use client";

// The window every page sits in: wordmark, the four steps, and room beside it for a phone.
import Link from "next/link";
import type { ReactNode } from "react";
import { FESTIVE, Sprite } from "@/components/Festive";
import { Mark } from "@/components/Logo";

// A professor is not a step: the student may ask for one from step 3 on, and nothing waits on it.
const STEPS = ["Files", "Your call", "Both sides", "Next steps"];

export function Shell({ step, stepsHidden, quiet, onHome, reach = 0, onStep, end, side, narrow, children }: {
  /** The step the person is on, 1 to 4. Leave out for pages outside the student's flow. */
  step?: number;
  /** Keeps the stepper's room but hides it, so the start page doesn't jump when the menu opens into step 1. */
  stepsHidden?: boolean;
  /** Hides the logo in the bar while the start page shows it at full size. */
  quiet?: boolean;
  /** What pressing the logo does when the page is already the start page. */
  onHome?: () => void;
  /** The furthest step they may jump to. Steps 1 and 2 are never revisited: picks are final. */
  reach?: number;
  onStep?: (step: number) => void;
  end?: ReactNode;
  side?: ReactNode;
  /** A reading column, for the professor's page. */
  narrow?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="stage">
      <main className={narrow ? "window narrow" : "window"}>
        <header className="bar">
          <Link href="/" className={quiet ? "wordmark veil" : "wordmark unveil"}
            onClick={onHome && ((e) => { e.preventDefault(); onHome(); })}>
            <Mark />Point of You
          </Link>
          {step && (
            <ol className={stepsHidden ? "stepper veil" : "stepper unveil"} aria-label="Steps">
              {STEPS.map((label, i) => {
                const n = i + 1;
                const state = n < step ? "done" : n === step ? "now" : "";
                const inner = <><span className="n">{n}</span>{label}</>;
                return (
                  <li key={label} aria-current={n === step ? "step" : undefined}>
                    {onStep && n >= 3 && n <= reach && n !== step
                      ? <button type="button" className={`step ${state}`} onClick={() => onStep(n)}>{inner}</button>
                      : <span className={`step ${state}`}>{inner}</span>}
                  </li>
                );
              })}
            </ol>
          )}
          {end && <div className="bar-end">{end}</div>}
        </header>
        {FESTIVE && step === 2 && (
          <div className="hang" aria-hidden>
            <span><i style={{ height: 30 }} /><Sprite name="bauble" px={3} /></span>
            <span><i style={{ height: 54 }} /><Sprite name="bauble" px={3} tone="lilac" /></span>
          </div>
        )}
        {children}
      </main>
      {side}
    </div>
  );
}
