// The studio every 3D scene is shot in: one renderer, a small room to reflect, a key light,
// and a floor that shows nothing but shadows. Words never go in here: they stay as page text.
import * as THREE from "three";

export const INK = 0x17161c;
export const ACCENT = 0xa98bff;
export const PAPER = 0xf6f5f8;
export const LINE = 0xd5d3da;

/** A glossy painted surface, for the things you can pick up. */
export const lacquer = (color: number, roughness = 0.28) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: 0.08 });
/** A soft surface, for a chip's top so its name stays readable. */
export const satin = (color: number) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.45 });

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(Math.max(x, lo), hi);
/** How a dropped thing settles: one big bounce, two small ones. */
export function bounce(x: number): number {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

export type Studio = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  width: number;
  height: number;
  /** Where the pointer is on the page, eased, from -0.5 to 0.5. */
  pointer: { x: number; y: number };
  /** Called before every frame with the time and the time since the last frame, in seconds. */
  onFrame: (fn: (now: number, dt: number) => void) => void;
  /** Where a point in the scene lands on the page, in pixels from the host's top left. */
  project: (point: THREE.Vector3) => { x: number; y: number };
  dispose: () => void;
};

let supported: boolean | null = null;
/** True when this browser can draw the scenes at all. Checked once. */
export function hasWebGL(): boolean {
  if (supported === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      supported = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

export function createStudio(host: HTMLElement, fov: number): Studio | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);

  // The room: grey walls and four soft boxes. x, y, z, width, height, depth, brightness.
  const room = new THREE.Scene();
  const made: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
  const box = (w: number, h: number, d: number, material: THREE.MeshBasicMaterial) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    made.push(mesh);
    room.add(mesh);
    return mesh;
  };
  box(40, 24, 40, new THREE.MeshBasicMaterial({ color: 0x4d4b57, side: THREE.BackSide }));
  for (const [x, y, z, w, h, d, glow] of [
    [0, 9, -12, 12, 0.5, 1.4, 7], [-15, 5, 4, 0.4, 9, 12, 6], [14, 6, 6, 0.4, 7, 9, 3.5], [0, 10, 14, 14, 0.4, 6, 3],
  ]) {
    box(w, h, d, new THREE.MeshBasicMaterial({ color: new THREE.Color(glow, glow, glow) })).position.set(x, y, z);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(room, 0.03);
  scene.environment = reflection.texture;
  pmrem.dispose();
  for (const mesh of made) { mesh.geometry.dispose(); mesh.material.dispose(); }

  const key = new THREE.DirectionalLight(0xffffff, 3);
  key.position.set(-4, 9, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 });
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xd6d3e0, 1.15));

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.36;
  floor.receiveShadow = true;
  scene.add(floor);

  const studio: Studio = {
    scene, camera, width: 1, height: 1, pointer: { x: 0, y: 0 },
    onFrame: (fn) => { frames.push(fn); },
    project: (point) => {
      at.copy(point).project(camera);
      return { x: (at.x * 0.5 + 0.5) * studio.width, y: (-at.y * 0.5 + 0.5) * studio.height };
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      window.removeEventListener("pointermove", move);
      scene.traverse((thing) => {
        const mesh = thing as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const material of [mesh.material].flat()) {
          (material as THREE.MeshBasicMaterial | undefined)?.map?.dispose();
          material?.dispose();
        }
      });
      reflection.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
  const frames: ((now: number, dt: number) => void)[] = [];
  const at = new THREE.Vector3();
  const target = { x: 0, y: 0 };
  const move = (e: PointerEvent) => {
    target.x = e.clientX / window.innerWidth - 0.5;
    target.y = e.clientY / window.innerHeight - 0.5;
  };
  window.addEventListener("pointermove", move);

  const fit = () => {
    studio.width = host.clientWidth || 1;
    studio.height = host.clientHeight || 1;
    renderer.setSize(studio.width, studio.height);
    camera.aspect = studio.width / studio.height;
    camera.updateProjectionMatrix();
  };
  const resize = new ResizeObserver(fit);
  resize.observe(host);
  fit();

  let raf = 0;
  let last = performance.now();
  const frame = (time: number) => {
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    studio.pointer.x += (target.x - studio.pointer.x) * 0.06;
    studio.pointer.y += (target.y - studio.pointer.y) * 0.06;
    for (const fn of frames) fn(time / 1000, dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return studio;
}
