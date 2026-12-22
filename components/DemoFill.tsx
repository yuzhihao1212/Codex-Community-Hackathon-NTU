"use client";

// The demo helper: a dashed F in the bar that fills the screen it's on, so a run-through takes one press a screen.
// The F key does the same outside a text box. Each screen decides what "fill" means and only fills what's empty.
// It shows in fake mode only, so a live run never has it.
import { useEffect, useRef, useState } from "react";
import { api } from "@/components/api";

let asked: Promise<boolean> | null = null;
const fakeMode = () => (asked ??= api<{ fill: boolean }>("/demo").then((d) => d.fill).catch(() => false));

export function DemoFill({ onFill, always = false }: {
  onFill: () => void;
  /** Show it whatever the mode: the sample case's professor page always offers its sample answer. */
  always?: boolean;
}) {
  const [fake, setFake] = useState(false);
  const fill = useRef(onFill);
  useEffect(() => { fill.current = onFill; });
  useEffect(() => { fakeMode().then(setFake); }, []);
  const on = always || fake;

  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "f" || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      e.preventDefault();
      fill.current();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [on]);

  if (!on) return null;
  return (
    <button type="button" className="btn line dash fill" aria-label="Fill this screen with sample answers"
      aria-keyshortcuts="F" onClick={() => fill.current()}>F</button>
  );
}
