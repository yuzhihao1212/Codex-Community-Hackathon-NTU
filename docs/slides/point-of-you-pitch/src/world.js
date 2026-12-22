// The one 3D space every scene is shot in. The same three shapes carry the whole pitch:
// the lilac disc is you, the white disc is the other project, the ring is the brief.
// Words never go in here. The deck pins page text over the canvas, using the positions this file reports.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const YOU = 0xb69cff, OTHER = 0xf6f5f8, INK = 0x17161c;
const R = 1.8, DEPTH = 0.3;
export const PX = 1080 / (2 * 12 * Math.tan((15 * Math.PI) / 180)); // stage pixels per world unit, at the picture plane

/* === WHERE EVERYTHING SITS IN EACH SCENE ===
   mx, my, ms: the mark's place and size. ry: its turn. spread: how far each disc is from the mark's middle.
   ring: the ring's size. board: the slab's height (it waits below the picture). snow: how bright. fall: how fast. */
const SCENES = {
  title: { mx: 2.75, my: 0, ms: 0.9, ry: -0.22, spread: 1, ring: 1, board: -7, snow: 1, fall: 1 },
  ask: { mx: 0, my: 0.42, ms: 1, ry: 0, spread: 3.6, ring: 2.2, board: -7, snow: 0.7, fall: 1 },
  turn: { mx: 3.2, my: 0, ms: 0.72, ry: -0.22, spread: 1, ring: 1, board: -7, snow: 1, fall: 1 },
  clip: { mx: -5.02, my: 2.74, ms: 0.1, ry: 0, spread: 1, ring: 1, board: -7, snow: 0.28, fall: 0.6 },
  verdict: { mx: -5.02, my: 2.74, ms: 0, ry: 0, spread: 1, ring: 1, board: -0.5, snow: 0.7, fall: 1 },
  end: { mx: 0, my: 0.98, ms: 0.76, ry: -0.22, spread: 1, ring: 1, board: -7, snow: 1, fall: 0 },
  aside: { mx: -5.02, my: 2.74, ms: 0.1, ry: 0, spread: 1, ring: 1, board: -7, snow: 0.2, fall: 0.6 },
};

/** A value that travels to its target like something with a little weight: it overshoots slightly, then settles. */
class Spring {
  constructor(x) { this.x = x; this.v = 0; this.to = x; }
  step(dt, k = 62, c = 13.5) { this.v += (-k * (this.x - this.to) - c * this.v) * dt; this.x += this.v * dt; }
  snap() { this.x = this.to; this.v = 0; }
}
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** How a dropped chip settles: one big bounce, two small ones. Same curve as the app's board. */
function bounce(x) {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

export function createWorld(canvas, { still = false, opening = true } = {}) {
  /* === RENDERER AND LIGHT === */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(1920, 1080, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 100);
  camera.position.set(0, 0, 12);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-4, 6, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5 });
  const rim = new THREE.PointLight(YOU, 60, 30); // a lilac light from behind, so edges glow against the dark
  rim.position.set(6, -2, -4);
  scene.add(key, rim);

  /* === THE MARK === */
  const paint = (color, roughness = 0.28) =>
    new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true });
  const mark = new THREE.Group();
  scene.add(mark);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true });
  const fading = [white];
  function disc(color, z) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, DEPTH, 96), paint(color));
    mesh.rotation.x = Math.PI / 2;
    const holder = new THREE.Group();
    holder.position.z = z;
    holder.add(mesh);
    // A little snow settled on top: a row of soft lumps. The only Christmas thing on the shapes themselves.
    for (let i = 0; i < 13; i++) {
      const a = Math.PI / 2 + (i - 6) * 0.105, r = 0.2 - Math.abs(i - 6) * 0.017 + (i % 3) * 0.022;
      const lump = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), white);
      lump.position.set(Math.cos(a) * (R + r * 0.25), Math.sin(a) * (R + r * 0.25), 0);
      lump.scale.set(1.25, 0.62, 1.15);
      lump.rotation.z = a - Math.PI / 2;
      holder.add(lump);
    }
    mark.add(holder);
    fading.push(mesh.material);
    return holder;
  }
  const other = disc(OTHER, -0.2), you = disc(YOU, 0.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 24, 64), paint(OTHER));
  ring.position.z = 0.62;
  mark.add(ring);
  fading.push(ring.material);

  /* === THE BOARD: one row, three answers, a chip for each voice === */
  const board = new THREE.Group();
  board.rotation.x = 1.0; // tipped towards us, so we look down on it
  scene.add(board);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.24, 2.1), new THREE.MeshPhysicalMaterial({ color: 0xf6f5f8, roughness: 0.55, clearcoat: 0.3 }));
  slab.receiveShadow = true;
  board.add(slab);
  const lane = new THREE.MeshBasicMaterial({ color: 0xd5d3da });
  for (const x of [-1.3, 1.3]) { // two fine lines mark the three answers
    const rule = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.005, 1.5), lane);
    rule.position.set(x, 0.123, 0);
    board.add(rule);
  }
  function chip(x, build) {
    const g = new THREE.Group();
    build(g);
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    g.userData.x = x;
    board.add(g);
    return g;
  }
  const puck = (r, h, color) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }));
  const chips = [
    chip(-2.6, (g) => g.add(puck(0.52, 0.26, YOU))), // you: QueueLess
    chip(0, (g) => g.add(puck(0.52, 0.26, INK))), // the AI: too close
    chip(2.6, (g) => { const top = puck(0.41, 0.3, 0xffffff); g.add(puck(0.52, 0.24, INK), top); }), // a professor: white with a black ring
  ];

  /* === SNOW: most of it gathers into the mark once, at the opening. The rest keeps falling === */
  const N = 3200, STAY = 230;
  const start = SCENES.title;
  const from = new Float32Array(N * 3), to = new Float32Array(N * 3), tint = new Float32Array(N * 3), seed = new Float32Array(N * 4);
  const rand = (a, b) => a + Math.random() * (b - a);
  const cY = new THREE.Color(YOU), cO = new THREE.Color(OTHER), cS = new THREE.Color(0xffffff);
  const turn = new THREE.Matrix4().makeRotationY(start.ry);
  const spot = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    from.set([rand(-11, 11), rand(-5, 5), rand(-4, 3)], i * 3);
    seed.set([rand(0.25, 0.7), rand(0, 6.28), Math.random(), rand(0.6, 1.7)], i * 4);
    let c = cS;
    spot.set(0, 0, 0);
    if (i >= STAY) {
      const share = (i - STAY) / (N - STAY), a = rand(0, 6.28);
      if (share < 0.08) { const r = 0.34 + rand(-0.1, 0.1); spot.set(Math.cos(a) * r, Math.sin(a) * r, 0.62); c = cO; }
      else { const mine = share < 0.54, r = R * Math.sqrt(Math.random()); spot.set((mine ? -1 : 1) + Math.cos(a) * r, Math.sin(a) * r, (mine ? 0.2 : -0.2) + DEPTH / 2); c = mine ? cY : cO; }
      spot.applyMatrix4(turn).multiplyScalar(start.ms);
      spot.x += start.mx; spot.y += start.my;
    }
    to.set([spot.x, spot.y, spot.z], i * 3);
    tint.set([c.r, c.g, c.b], i * 3);
  }
  const flakes = new THREE.BufferGeometry();
  flakes.setAttribute("position", new THREE.BufferAttribute(from, 3));
  flakes.setAttribute("to", new THREE.BufferAttribute(to, 3));
  flakes.setAttribute("tint", new THREE.BufferAttribute(tint, 3));
  flakes.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
  const snow = new THREE.Points(flakes, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { fallen: { value: 0 }, now: { value: 0 }, gather: { value: 0 }, fade: { value: 0 }, level: { value: 1 }, stay: { value: STAY }, px: { value: 13 * renderer.getPixelRatio() } },
    vertexShader: `
      attribute vec3 to; attribute vec3 tint; attribute vec4 seed;
      uniform float fallen, now, gather, fade, level, stay, px;
      varying vec3 vTint; varying float vAlpha;
      void main() {
        // Falling: down at its own speed, swaying a little, and round again from the top.
        vec3 p = position;
        p.y = mod(p.y - fallen * seed.x + 5.0, 10.0) - 5.0;
        p.x += sin(now * 0.5 + seed.y) * 0.25;
        float mine = step(stay, float(gl_VertexID));            // 1 for the ones that gather
        float g = clamp(gather * 1.6 - seed.z * 0.6, 0.0, 1.0);  // each sets off at its own moment
        g = g * g * (3.0 - 2.0 * g) * mine;
        p = mix(p, to, g);
        vTint = mix(vec3(1.0), tint, g);
        vAlpha = mix(0.85 * level, 1.0, g) * (1.0 - fade * mine);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = px * seed.w * mix(1.0, 0.75, g) * (12.0 / -mv.z);
      }`,
    fragmentShader: `
      varying vec3 vTint; varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vTint, vAlpha * smoothstep(0.5, 0.34, d));
      }`,
  }));
  snow.frustumCulled = false;
  scene.add(snow);

  /* === MOVING BETWEEN SCENES === */
  const at = Object.fromEntries(Object.keys(start).map((k) => [k, new Spring(start[k])]));
  let name = "title", entered = 0, clock = 0, fallen = 0, born = opening && !still ? 0 : -99, chipsOut = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => { pointer.tx = e.clientX / innerWidth - 0.5; pointer.ty = e.clientY / innerHeight - 0.5; });
  const listeners = [];

  function go(next, instant = false) {
    if (!SCENES[next]) return;
    const s = SCENES[next];
    for (const k in s) { at[k].to = s[k]; if (instant || still) at[k].snap(); }
    if (next === "verdict" && name !== "verdict") entered = clock;
    if (next !== "verdict" && instant) entered = -99;
    name = next;
    if (still) draw(0);
  }

  const v = new THREE.Vector3();
  /** Where a point in the scene lands on the 1920×1080 slide. */
  function pin(object, dx = 0, dy = 0, dz = 0) {
    object.updateWorldMatrix(true, false);
    v.set(dx, dy, dz).applyMatrix4(object.matrixWorld).project(camera);
    return { x: (v.x + 1) * 960, y: (1 - v.y) * 540 };
  }

  function draw(dt) {
    clock += dt;
    for (const k in at) at[k].step(dt);
    fallen += dt * Math.max(0, at.fall.x);
    // The opening, once: snow gathers into the mark, then the solid shapes take over.
    const t = clock - born;
    const arrive = born < 0 ? 1 : ease((t - 3.0) / 0.7);
    const u = snow.material.uniforms;
    u.now.value = clock; u.fallen.value = fallen;
    u.gather.value = born < 0 ? 1 : ease((t - 1.1) / 2.2);
    u.fade.value = arrive;
    u.level.value = Math.max(0, at.snow.x);
    for (const m of fading) { m.opacity = arrive; m.transparent = arrive < 1; }
    mark.visible = arrive > 0 && at.ms.x > 0.004;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const loose = name === "ask" || name === "clip" || still ? 0 : 1; // text sits on the discs in "ask", so they hold still
    mark.position.set(at.mx.x, at.my.x, 0);
    mark.scale.setScalar(Math.max(0.0001, at.ms.x) * (0.94 + 0.06 * arrive));
    mark.rotation.y = at.ry.x + loose * (pointer.x * 0.4 + Math.sin(clock * 0.4) * 0.035);
    mark.rotation.x = loose * pointer.y * 0.25;
    you.position.x = -at.spread.x;
    other.position.x = at.spread.x;
    ring.scale.setScalar(at.ring.x);

    // The board rises into the picture, and a chip drops for each voice in turn.
    board.position.y = at.board.x;
    board.visible = at.board.x > -6.5;
    const leaving = name === "verdict" ? 0 : 1;
    chipsOut += (leaving - chipsOut) * Math.min(1, dt * 6);
    chips.forEach((c, i) => {
      const since = still && name === "verdict" ? 9 : clock - entered - 0.55 - i * 0.42;
      const k = since <= 0 ? 0 : bounce(Math.min(1, since / 0.85));
      c.visible = since > 0 && chipsOut < 0.98;
      c.position.set(c.userData.x, 0.12 + 0.13 + (1 - k) * 5.5, 0);
      c.scale.setScalar(1 - chipsOut);
    });

    renderer.render(scene, camera);
    for (const fn of listeners) fn(world);
  }

  let last = 0;
  function loop(ms) {
    const dt = Math.min(0.033, (ms - last) / 1000 || 0);
    last = ms;
    draw(dt);
    requestAnimationFrame(loop);
  }

  const world = {
    go,
    /** Called after every frame, so the deck can pin its words to the shapes. */
    onFrame: (fn) => listeners.push(fn),
    pins: () => ({
      you: pin(you), other: pin(other), ring: pin(ring),
      chips: chips.map((c) => ({ ...pin(c, 0, 0.14, 0), shown: c.visible && c.position.y < 0.6 })),
      lanes: chips.map((c) => pin(board, c.userData.x, 0.12, -1.05)),
      discR: R * PX * at.ms.x,
    }),
    get scene() { return name; },
    /** True once the opening has finished, so the words know when to arrive. */
    get open() { return born < 0 || clock - born > 3.2; },
    skipOpening() { born = -99; },
  };
  if (still) { go("title", true); } else requestAnimationFrame(loop);
  return world;
}
