"use client";

// The board as a real object: a slab with a chip for every voice. Chips that agree stack, so a tall
// stack is agreement and chips apart are a split. Names and buttons stay page text, pinned to the scene.
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { BoardProps, Token } from "@/components/Board";
import { ACCENT, INK, LINE, PAPER, bounce, clamp, createStudio, lacquer, satin } from "@/components/three/studio";
import type { Studio } from "@/components/three/studio";
import type { Pick } from "@/lib/types.ts";

const COLUMNS: Pick[] = ["a", "even", "b"];
const COL_X = [0.35, 1.95, 3.45];
const WIDTH = 8.6, ROW = 1.08, TOP = -0.03;
const R = 0.4, H = 0.2, EDGE = 0.07; // a chip's radius, height and rounded edge

type Chip = {
  group: THREE.Group; kind: Token["kind"]; cell: string; n: number;
  home: THREE.Vector3; from: THREE.Vector3; mode: "drop" | "hop" | "rest";
  start: number; fall: number; time: number; landed: boolean; bump: number;
};
type Ring = { mesh: THREE.Mesh; start: number };

function roundedRect(w: number, d: number, r: number): THREE.Shape {
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

class BoardScene {
  private chips = new Map<string, Chip>();
  private slots: THREE.Mesh[] = [];
  private ripples: Ring[] = [];
  private faces = new Map<string, THREE.CanvasTexture>();
  private plate: THREE.Mesh;
  private rim: THREE.LatheGeometry;
  private cap = new THREE.CircleGeometry(R - EDGE, 64);
  private ripple = new THREE.RingGeometry(R + 0.02, R + 0.06, 64);
  private body = { you: lacquer(ACCENT), ai: lacquer(INK, 0.2), prof: lacquer(PAPER, 0.35) };
  private top = { you: satin(0xb69cff), ai: satin(0x1b1a20), prof: satin(0xffffff) };
  private slotIdle = new THREE.MeshBasicMaterial({ color: LINE });
  private slotHot = new THREE.MeshBasicMaterial({ color: INK });
  private now = 0;
  private first = true;
  private hot = "";
  private selected = -1;
  readonly depth: number;

  constructor(private studio: Studio, private rows: number) {
    const { scene, camera } = studio;
    this.depth = rows * ROW + 0.58;

    const slab = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRect(WIDTH, this.depth, 0.34),
        { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 6, curveSegments: 12 }),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.85 }));
    slab.rotation.x = -Math.PI / 2;
    slab.position.y = -0.3;
    slab.castShadow = slab.receiveShadow = true;
    scene.add(slab);

    const line = new THREE.MeshBasicMaterial({ color: LINE });
    for (let r = 1; r < rows; r++) {
      const rule = new THREE.Mesh(new THREE.BoxGeometry(WIDTH - 0.7, 0.004, 0.014), line);
      rule.position.set(0, TOP + 0.003, this.rowZ(r) - ROW / 2);
      scene.add(rule);
    }

    // The row you're reading sits on a grey plate that slides from row to row.
    this.plate = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(WIDTH - 0.36, ROW - 0.1, 0.24)),
      new THREE.MeshBasicMaterial({ color: 0xeceaf0, transparent: true, opacity: 0 }));
    this.plate.rotation.x = -Math.PI / 2;
    this.plate.position.y = TOP + 0.006;
    scene.add(this.plate);

    // An empty place for your chip, one per cell. Shown only while you're judging.
    const slot = new THREE.RingGeometry(R - 0.024, R, 64);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLUMNS.length; c++) {
        const mesh = new THREE.Mesh(slot, this.slotIdle);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(COL_X[c], TOP + 0.008, this.rowZ(r));
        mesh.visible = false;
        scene.add(mesh);
        this.slots.push(mesh);
      }
    }

    const profile: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI / 2; profile.push(new THREE.Vector2(R - EDGE + Math.cos(a) * EDGE, -H / 2 + EDGE + Math.sin(a) * EDGE)); }
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; profile.push(new THREE.Vector2(R - EDGE + Math.cos(a) * EDGE, H / 2 - EDGE + Math.sin(a) * EDGE)); }
    this.rim = new THREE.LatheGeometry(profile, 72);

    // Further back for a longer board, so every row stays in frame.
    const back = Math.max(1, this.depth / 4.9) * 1.07;
    studio.onFrame((now, dt) => {
      this.now = now;
      camera.position.set(studio.pointer.x * 2.2 + Math.sin(now / 5.2) * 0.3, (8.4 - studio.pointer.y * 1.1) * back, 8.6 * back);
      camera.lookAt(0, 0.22 * back, -0.18 * back);
      camera.updateMatrixWorld();
      this.frame(now, dt);
    });
  }

  rowZ(row: number) { return (row - (this.rows - 1) / 2) * ROW; }
  /** Points the page text is pinned to. */
  headAt(col: number) { return new THREE.Vector3(COL_X[col], 0.3, -this.depth / 2 - 0.25); }
  nameAt(row: number) { return new THREE.Vector3(-WIDTH / 2 + 0.42, TOP, this.rowZ(row)); }
  cellAt(row: number, col: number) { return new THREE.Vector3(COL_X[col], TOP, this.rowZ(row)); }

  private face(token: Token): THREE.CanvasTexture {
    const id = `${token.kind}:${token.label}`;
    let texture = this.faces.get(id);
    if (!texture) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const g = canvas.getContext("2d")!;
      g.fillStyle = g.strokeStyle = token.kind === "ai" ? "#ffffff" : "#16151a";
      if (token.kind === "prof") { g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke(); } // a professor is outlined
      g.font = `700 ${token.label.length > 2 ? 84 : 100}px "Avenir Next","Segoe UI",system-ui,sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(token.label, 128, 136);
      texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      this.faces.set(id, texture);
    }
    return texture;
  }

  private chip(token: Token): THREE.Group {
    const group = new THREE.Group();
    const rim = new THREE.Mesh(this.rim, this.body[token.kind]);
    const cap = new THREE.Mesh(this.cap, this.top[token.kind]);
    const name = new THREE.Mesh(this.cap, new THREE.MeshBasicMaterial({ map: this.face(token), transparent: true, toneMapped: false }));
    cap.rotation.x = name.rotation.x = -Math.PI / 2;
    cap.position.y = H / 2;
    name.position.y = H / 2 + 0.002;
    rim.castShadow = rim.receiveShadow = cap.receiveShadow = true;
    group.add(rim, cap, name);
    group.visible = false;
    this.studio.scene.add(group);
    return group;
  }

  /** Puts every voice's chips where they now stand. New chips drop in; a changed pick hops across. */
  sync(tokens: Token[], rowIds: string[], picking: boolean) {
    const wanted = new Set<string>();
    const fresh = tokens.filter((t) => rowIds.some((id) => t.picks[id] && !this.chips.has(`${t.id}:${id}`)));
    rowIds.forEach((rowId, row) => {
      COLUMNS.forEach((pick, col) => {
        tokens.filter((t) => t.picks[rowId] === pick).forEach((token, n) => {
          const id = `${token.id}:${rowId}`, cell = `${row}:${col}`;
          const home = new THREE.Vector3(COL_X[col], TOP + H / 2 + n * H, this.rowZ(row));
          wanted.add(id);
          const chip = this.chips.get(id);
          if (!chip) {
            // Your own pick lands at once. Other voices arrive one after another, row by row.
            const quick = picking && token.kind === "you";
            const wait = quick ? 0 : (this.first ? 0.35 : 0.1) + fresh.indexOf(token) * 0.7 + row * 0.16;
            this.chips.set(id, {
              group: this.chip(token), kind: token.kind, cell, n, home, from: home.clone(), mode: "drop",
              start: this.now + wait, fall: quick ? 2.2 : 4.6, time: quick ? 0.6 : 0.95, landed: false, bump: -9,
            });
          } else {
            if (chip.cell !== cell) {
              Object.assign(chip, { mode: "hop", start: this.now, cell });
              chip.from.copy(chip.group.position);
            }
            chip.n = n;
            chip.home.copy(home);
          }
        });
      });
    });
    for (const [id, chip] of this.chips) {
      if (wanted.has(id)) continue;
      this.studio.scene.remove(chip.group);
      this.chips.delete(id);
    }
    this.slots.forEach((slot, i) => {
      const cell = `${Math.floor(i / 3)}:${i % 3}`;
      slot.visible = picking && ![...this.chips.values()].some((chip) => chip.cell === cell);
    });
    this.first = false;
  }

  hover(cell: string) { this.hot = cell; }
  select(row: number) { this.selected = row; }

  private land(chip: Chip) {
    for (const other of this.chips.values()) if (other.cell === chip.cell && other.n <= chip.n) other.bump = this.now;
    if (chip.n > 0) return;
    const color = chip.kind === "you" ? ACCENT : chip.kind === "ai" ? INK : 0x8d8a96;
    const mesh = new THREE.Mesh(this.ripple, new THREE.MeshBasicMaterial({ color, transparent: true }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(chip.home.x, TOP + 0.01, chip.home.z);
    this.studio.scene.add(mesh);
    this.ripples.push({ mesh, start: this.now });
  }

  private frame(now: number, dt: number) {
    for (const chip of this.chips.values()) {
      const { group, home } = chip, t = now - chip.start;
      if (chip.mode === "drop") {
        const k = clamp(t / chip.time);
        group.visible = t >= 0;
        group.position.set(home.x, home.y + (1 - bounce(k)) * chip.fall, home.z);
        group.rotation.x = (1 - clamp(k * 2.75)) * Math.PI * 2; // one tumble, flat by the time it lands
        if (!chip.landed && k >= 1 / 2.75) { chip.landed = true; this.land(chip); }
        if (k >= 1) chip.mode = "rest";
      } else if (chip.mode === "hop") {
        const k = clamp(t / 0.42), ease = k * k * (3 - 2 * k), arc = Math.sin(Math.PI * k);
        group.position.lerpVectors(chip.from, home, ease);
        group.position.y += arc * 1.1;
        group.rotation.set(0, 0, arc * (home.x > chip.from.x ? -0.5 : 0.5));
        if (k >= 1) { chip.mode = "rest"; this.land(chip); }
      } else {
        group.position.lerp(home, 1 - Math.exp(-dt * 14));
        group.rotation.set(0, 0, 0);
      }
      // A stack gives a little when something lands on it.
      const since = now - chip.bump;
      group.scale.y = since < 0.7 ? 1 - Math.exp(-7 * since) * Math.sin(24 * since) * 0.2 : 1;
    }

    this.slots.forEach((slot, i) => {
      const hot = this.hot === `${Math.floor(i / 3)}:${i % 3}`;
      slot.material = hot ? this.slotHot : this.slotIdle;
      slot.scale.setScalar(slot.scale.x + ((hot ? 1.14 : 1) - slot.scale.x) * (1 - Math.exp(-dt * 18)));
    });

    const material = this.plate.material as THREE.MeshBasicMaterial;
    const show = this.selected >= 0;
    if (show) {
      const z = this.rowZ(this.selected);
      this.plate.position.z = material.opacity < 0.02 ? z : this.plate.position.z + (z - this.plate.position.z) * (1 - Math.exp(-dt * 12));
    }
    material.opacity += ((show ? 1 : 0) - material.opacity) * (1 - Math.exp(-dt * 10));

    this.ripples = this.ripples.filter(({ mesh, start }) => {
      const k = (now - start) / 0.7;
      if (k >= 1) {
        this.studio.scene.remove(mesh);
        (mesh.material as THREE.Material).dispose();
        return false;
      }
      mesh.scale.setScalar(1 + k * 0.9);
      (mesh.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.55;
      return true;
    });
  }

  dispose() {
    for (const texture of this.faces.values()) texture.dispose();
    for (const material of [...Object.values(this.body), ...Object.values(this.top), this.slotHot, this.slotIdle]) material.dispose();
    for (const geometry of [this.rim, this.cap, this.ripple]) geometry.dispose();
  }
}

export default function Board3D({ criteria, projects, tokens, selected, onSelect, onPick, missing = [] }: BoardProps) {
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<BoardScene | null>(null);
  const rows = criteria.length;
  const ids = criteria.map((x) => x.id).join("|");
  const column = (pick: Pick) => (pick === "even" ? "Too close" : projects[pick].title);

  useEffect(() => {
    const el = host.current;
    const studio = el && createStudio(el, 26);
    if (!el || !studio) return;
    const made = new BoardScene(studio, rows);
    board.current = made;
    // Pin each piece of page text to its point in the scene, every frame, as the camera drifts.
    // The list is read afresh each frame: a name turns from text into a button once the hearing starts.
    const points = new Map<string, THREE.Vector3>();
    studio.onFrame(() => {
      for (const node of el.querySelectorAll<HTMLElement>("[data-pin]")) {
        const pin = node.dataset.pin!;
        let point = points.get(pin);
        if (!point) {
          const [kind, row, col] = pin.split(":");
          point = kind === "head" ? made.headAt(+row) : kind === "name" ? made.nameAt(+row) : made.cellAt(+row, +col);
          points.set(pin, point);
        }
        const { x, y } = studio.project(point);
        node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
      el.parentElement!.dataset.ready = "true";
    });
    return () => {
      board.current = null;
      made.dispose();
      studio.dispose();
    };
  }, [rows]);

  useEffect(() => {
    board.current?.sync(tokens, ids.split("|"), Boolean(onPick));
  }, [tokens, ids, onPick]);
  useEffect(() => {
    board.current?.select(criteria.findIndex((x) => x.id === selected));
  }, [criteria, selected]);

  const hover = (cell: string) => board.current?.hover(cell);

  return (
    <div className="scene board3d"><div className="scene-stage" ref={host}>
      {COLUMNS.map((pick, col) => (
        <span key={pick} data-pin={`head:${col}`} className={pick === "even" ? "pin head close" : "pin head"} aria-hidden>{column(pick)}</span>
      ))}
      {criteria.map((criterion, row) => {
        const name = <>{criterion.name}{onPick && <span className="desc">{criterion.description}</span>}</>;
        const classes = ["pin name", selected === criterion.id ? "sel" : "", missing.includes(criterion.id) ? "missing" : ""].join(" ");
        return (
          <div key={criterion.id} id={`pick-${criterion.id}`} role="group" aria-label={criterion.name}>
            {onSelect
              ? <button type="button" data-pin={`name:${row}`} className={classes} aria-pressed={selected === criterion.id} onClick={() => onSelect(criterion.id)}>{name}</button>
              : <span data-pin={`name:${row}`} className={classes}>{name}</span>}
            {COLUMNS.map((pick, col) => {
              const here = tokens.filter((t) => t.picks[criterion.id] === pick);
              const pin = `cell:${row}:${col}`;
              if (!onPick) {
                return <span key={pick} data-pin={pin} className="pin cell" role="img"
                  aria-label={`${column(pick)}: ${here.map((t) => t.name).join(", ") || "nobody"}`} />;
              }
              return (
                <button key={pick} type="button" data-pin={pin} className="pin cell" aria-pressed={here.length > 0} aria-label={column(pick)}
                  onPointerEnter={() => hover(`${row}:${col}`)} onPointerLeave={() => hover("")}
                  onFocus={() => hover(`${row}:${col}`)} onBlur={() => hover("")}
                  onClick={() => onPick(criterion.id, pick)} />
              );
            })}
          </div>
        );
      })}
    </div></div>
  );
}
