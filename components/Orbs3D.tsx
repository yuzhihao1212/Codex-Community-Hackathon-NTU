"use client";

// Step 1 as real objects: three glossy orbs to fill. Each orb's button is page HTML, kept exactly over it,
// so clicks, drops, focus and the words all work as they would on a flat circle.
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import * as THREE from "three";
import { ACCENT, INK, PAPER, createStudio, lacquer } from "@/components/three/studio";

export type OrbState = { filled: boolean; open: boolean; over: boolean };
type Orb = {
  mesh: THREE.Mesh; halo: THREE.Mesh; x: number; r: number;
  scale: number; lift: number; jump: number; speed: number; ring: number; filled: boolean;
};

const ORBS = [
  { id: "a", x: -3.1, r: 1.25, color: ACCENT, rough: 0.28 },
  { id: "brief", x: 0, r: 0.74, color: PAPER, rough: 0.35 },
  { id: "b", x: 3.1, r: 1.25, color: INK, rough: 0.2 },
] as const;

/** `children` are the three buttons, each marked `data-orb` with the id of the orb it sits on. */
export default function Orbs3D({ state, busy, children }: {
  state: Record<string, OrbState>;
  /** While the brief is being read, the three orbs circle each other. */
  busy: boolean;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ state, busy });
  useEffect(() => { live.current = { state, busy }; });

  useEffect(() => {
    const el = host.current;
    const studio = el && createStudio(el, 30);
    if (!el || !studio) return;
    const { scene, camera } = studio;
    const ink = lacquer(INK, 0.3);
    const orbs: Orb[] = ORBS.map((o) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(o.r, 96, 64), lacquer(o.color, o.rough));
      mesh.castShadow = true;
      // A ring circles the orb you have open.
      const halo = new THREE.Mesh(new THREE.TorusGeometry(o.r * 1.22, 0.022, 12, 96), ink);
      halo.castShadow = true;
      scene.add(mesh, halo);
      return { mesh, halo, x: o.x, r: o.r, scale: 1, lift: 0, jump: 0, speed: 0, ring: 0, filled: live.current.state[o.id].filled };
    });
    const buttons = ORBS.map((o) => el.querySelector<HTMLElement>(`[data-orb="${o.id}"]`));
    let hot = "";
    const enter = (e: Event) => { hot = (e.target as HTMLElement).closest<HTMLElement>("[data-orb]")?.dataset.orb ?? ""; };
    const leave = () => { hot = ""; };
    el.addEventListener("pointerover", enter);
    el.addEventListener("focusin", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focusout", leave);

    const right = new THREE.Vector3(), edge = new THREE.Vector3();
    let orbit = 0; // 0: each orb in its place. 1: all three circling the middle.
    studio.onFrame((now, dt) => {
      camera.position.set(studio.pointer.x * 1.6 + Math.sin(now / 5.2) * 0.2, 2.1 - studio.pointer.y * 0.8, 8.9);
      camera.lookAt(0, 1.05, 0);
      camera.updateMatrixWorld();
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      const ease = (rate: number) => 1 - Math.exp(-dt * rate);
      orbit += ((live.current.busy ? 1 : 0) - orbit) * ease(4);
      el.classList.toggle("busy", live.current.busy);

      orbs.forEach((orb, i) => {
        const { filled, open, over } = live.current.state[ORBS[i].id];
        if (filled && !orb.filled) orb.speed = 4.2; // a hop when its text arrives
        orb.filled = filled;
        orb.speed -= 14 * dt;
        orb.jump = Math.max(0, orb.jump + orb.speed * dt);
        if (orb.jump === 0) orb.speed = Math.max(orb.speed, 0);
        const near = hot === ORBS[i].id;
        orb.scale += ((over ? 1.14 : near ? 1.06 : 1) * (1 - orbit * 0.45) - orb.scale) * ease(12);
        orb.lift += ((near || over ? 0.16 : 0) - orb.lift) * ease(10);
        orb.ring += ((open && !live.current.busy ? 1 : 0) - orb.ring) * ease(9);

        const angle = now * 2.6 + i * (Math.PI * 2 / 3);
        const rest = orb.r + 0.25 + Math.sin(now / 0.9 + i * 2.1) * 0.1 + orb.lift + orb.jump;
        orb.mesh.position.set(
          orb.x * (1 - orbit) + Math.cos(angle) * 1.5 * orbit,
          rest * (1 - orbit) + 1.45 * orbit,
          Math.sin(angle) * 1.5 * orbit,
        );
        orb.mesh.scale.setScalar(orb.scale);
        orb.halo.position.copy(orb.mesh.position);
        orb.halo.rotation.set(Math.PI / 2 - 0.45, now * 0.9 + i, 0);
        orb.halo.scale.setScalar(orb.scale * (0.6 + orb.ring * 0.4));
        orb.halo.visible = orb.ring > 0.02;

        // Keep the button exactly over its orb: same centre, same size on the page.
        const button = buttons[i];
        if (!button) return;
        const centre = studio.project(orb.mesh.position);
        const side = studio.project(edge.copy(orb.mesh.position).addScaledVector(right, orb.r * orb.scale));
        const size = Math.round(Math.abs(side.x - centre.x) * 2);
        button.style.width = button.style.height = `${size}px`;
        button.style.transform = `translate(${Math.round(centre.x - size / 2)}px, ${Math.round(centre.y - size / 2)}px)`;
      });
      el.parentElement!.dataset.ready = "true";
    });
    return () => {
      el.removeEventListener("pointerover", enter);
      el.removeEventListener("focusin", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focusout", leave);
      studio.dispose();
    };
  }, []);

  return <div className="scene orbs3d"><div className="scene-stage" ref={host}>{children}</div></div>;
}
