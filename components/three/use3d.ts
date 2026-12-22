"use client";

// Decides, in the browser, whether a screen gets its 3D scene or the flat version of the same thing.
import { useSyncExternalStore } from "react";
import { hasWebGL } from "@/components/three/studio";

const WIDE = "(min-width: 900px)";
const STILL = "(prefers-reduced-motion: reduce)";

function subscribe(changed: () => void) {
  const queries = [window.matchMedia(WIDE), window.matchMedia(STILL)];
  for (const query of queries) query.addEventListener("change", changed);
  return () => { for (const query of queries) query.removeEventListener("change", changed); };
}

/**
 * True for a wide window that can draw WebGL and hasn't asked for less motion.
 * Null until the browser has answered, so nothing flat flashes up first.
 */
export function use3D(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches && !window.matchMedia(STILL).matches && hasWebGL(),
    () => null,
  );
}
