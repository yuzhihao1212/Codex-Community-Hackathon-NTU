// Records the four demo clips from the real app, in one run, with a drawn pointer.
// Needs Chrome, ffmpeg and the app in stage mode (fake answers, no paid call): npm run stage -- --port 3210
// Run it from this folder: node rec.mjs   Then build the deck: node ../build.mjs
// It makes a fresh sample case each time, so it never touches a case someone is using.
// If an earlier run left its browser open on port 9380, give this one another: CDP_PORT=9381 node rec.mjs
import { open, wait } from "./cdp.mjs";
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const APP = process.env.APP ?? "http://localhost:3210", W = 1280, H = 720, DSF = +(process.env.DSF ?? 2);
const out = path.join(here, "out");
fs.mkdirSync(out, { recursive: true });
process.chdir(out); // the browser's throwaway profile and the frames land here, out of git

const mode = await fetch(APP + "/api/demo").then((r) => r.json());
if (!mode.fill) throw new Error("The app isn't in fake mode. Recording would spend on a live model, so this stops here.");
const sample = await fetch(APP + "/api/sample").then((r) => r.json());
const made = await fetch(APP + "/api/cases", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...sample, mine: "a" }) }).then((r) => r.json());
const PORT = +(process.env.CDP_PORT ?? 9380);
const p = await open(`${APP}/case/${made.id}`, { w: W, h: H, flag: DSF, port: PORT });
// A fresh browser profile can take longer than open() waits. What's added below must land on the case page, not the blank one.
for (let i = 0; i < 150 && !(await p.js(`location.pathname.startsWith('/case/')&&document.readyState==='complete'&&!!document.querySelector('h1')`)); i++) await wait(100);

/* === A POINTER THE AUDIENCE CAN FOLLOW, and the demo helper hidden === */
const css = `button.fill{visibility:hidden!important}:focus-visible{outline-color:transparent!important}html{scrollbar-width:none}
#cur{position:fixed;left:0;top:0;z-index:2147483647;width:30px;height:30px;pointer-events:none;filter:drop-shadow(0 2px 3px rgb(0 0 0/.35));opacity:0}#cur.on{opacity:1}
#rip{position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px;border-radius:50%;border:3px solid #16151a;opacity:0;pointer-events:none;z-index:2147483646}`;
await p.js(`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);
const c=document.createElement('div');c.id='cur';c.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2.5 19.5 13l-6.800 1.200 3.600 7.100-3 1.500-3.600-7.200L4 20.400z" fill="#16151a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';document.body.append(c);
const r=document.createElement('div');r.id='rip';document.body.append(r);
window.__pt=(x,y)=>{c.style.transform='translate('+(x-5)+'px,'+(y-3)+'px)'};
window.__rip=(x,y)=>{r.style.left=x+'px';r.style.top=y+'px';r.animate([{opacity:.7,transform:'scale(.3)'},{opacity:0,transform:'scale(1.3)'}],{duration:450,easing:'ease-out'})}})()`);

let cur = [1000, 320];
const glide = async (x, y, ms = 620) => {
  const [a, b] = cur, n = Math.max(1, Math.round(ms / 16)), t0 = Date.now();
  for (let i = 1; i <= n; i++) {
    const t = i / n, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, X = a + (x - a) * e, Y = b + (y - b) * e;
    p.js(`__pt(${X.toFixed(1)},${Y.toFixed(1)})`);
    await p.mouse("mouseMoved", X, Y);
    const d = t0 + i * 16 - Date.now();
    if (d > 0) await wait(d);
  }
  cur = [x, y];
};
const button = (text) => `([...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)}))`;
/** The middle of an element on the page. `inPhone` looks inside the professor's phone and adds the frame's place. */
const at = async (sel, inPhone = false) => {
  const pick = sel.startsWith("(") ? sel : `document.querySelector(${JSON.stringify(sel)})`;
  const r = await p.js(inPhone
    ? `(()=>{const f=window.document.querySelector('iframe'),document=f.contentDocument,e=${pick};if(!e)return null;const o=f.getBoundingClientRect(),b=e.getBoundingClientRect();return[o.left+b.left+b.width/2,o.top+b.top+b.height/2]})()`
    : `(()=>{const e=${pick};if(!e)return null;const b=e.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]})()`);
  if (!r) throw new Error("nothing matches " + sel);
  return r;
};
const tap = async (sel, ms = 620, inPhone = false) => {
  const [x, y] = await at(sel, inPhone);
  await glide(x, y, ms);
  await wait(120);
  p.js(`__rip(${x},${y})`);
  await p.mouse("mousePressed", x, y);
  await wait(60);
  await p.mouse("mouseReleased", x, y);
};
const until = async (test, ms = 20000) => {
  const t = Date.now();
  while (Date.now() - t < ms) { if (await p.js(`!!(${test})`)) return; await wait(40); }
  throw new Error("timed out waiting for " + test);
};
const scroll = async (top, ms = 850) => { await p.js(`scrollTo({top:${top},behavior:'smooth'})`); await wait(ms); };
const heading = (text) => `document.querySelector('h1')?.textContent.includes(${JSON.stringify(text)})`;

/* === CAPTURE: every frame the browser paints, with its time === */
let frames = [], rec = false, n = 0, dir;
p.on["Page.screencastFrame"] = (f) => {
  p.cmd("Page.screencastFrameAck", { sessionId: f.sessionId });
  if (!rec) return;
  const fn = `${String(n++).padStart(5, "0")}.jpg`;
  fs.writeFileSync(`${dir}/${fn}`, Buffer.from(f.data, "base64"));
  frames.push([fn, f.metadata.timestamp]);
};
const begin = async (k) => {
  dir = "fr-" + k; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); frames = []; n = 0;
  await p.js(`document.getElementById('cur').classList.add('on');__pt(${cur})`);
  await p.cmd("Page.startScreencast", { format: "jpeg", quality: 94, maxWidth: W * DSF, maxHeight: H * DSF, everyNthFrame: 1 });
  rec = true;
  await wait(60);
  await p.js(`__pt(${cur[0] + 0.5},${cur[1]})`); // a nudge, so the first frame is painted at once
};
const end = async () => { await wait(50); const t = Date.now() / 1000; rec = false; await p.cmd("Page.stopScreencast"); return t; };

/* === THE FOUR CLIPS. Each starts where the last one stopped === */
const CLIPS = {
  // Your call: a pick on every row, then the hearing starts and each advocate puts down a quote.
  async call() {
    await until(`document.querySelector('[data-pin="cell:3:0"]')`);
    await wait(3200); // the 3D board settles
    await begin("call");
    await wait(900);
    await scroll(326, 1000);
    for (const [row, col] of [[0, 0], [1, 2], [2, 0], [3, 0]]) { await tap(`[data-pin="cell:${row}:${col}"]`, 520); await wait(430); }
    await wait(500);
    await tap(button("Hear both sides"), 700);
    await until(heading("Hearing both sides"));
    await until(`document.querySelector('.spar-mid .card')`);
    await wait(2400);
    await tap(button("Next"), 700); // the other project's advocate puts down its quote
    await wait(3000);
  },
  // Both sides: the board, where the AI's chips land beside yours, then the testing row's quotes and the AI's call.
  async differ() {
    await until(button("Skip to the board"));
    await begin("differ");
    await wait(500);
    await tap(button("Skip to the board"), 800);
    await until(heading("differ"));
    await glide(1120, 420, 700);
    await wait(3300);
    await scroll(400, 1100);
    const [qx, qy] = await at(`([...document.querySelectorAll('.detail .card')][1]?.querySelector('.quote'))`);
    await glide(qx + 40, qy + 20, 900);
    await wait(1500);
    const [cx, cy] = await at(".detail .call p");
    await glide(cx - 120, cy + 6, 900);
    await wait(2200);
  },
  // Ask a professor: the phone swings in, a sample answer goes in, and the professor's chips land on the board.
  async prof() {
    await begin("prof");
    await wait(400);
    await scroll(99999, 900);
    await tap(button("Ask a professor"), 700);
    await until(`document.querySelector('iframe')?.contentDocument?.querySelector('button.fill')`);
    await wait(1500);
    await scroll(0, 1000);
    await tap("button.fill", 800, true);
    await wait(1500); // the phone scrolls itself down to Send feedback, and drags the page behind it along
    await scroll(0, 900); // so bring the whole board back before the professor's chips land on it
    await tap(button("Send feedback"), 700, true);
    await until(`[...document.querySelectorAll('.legend, .board')].some(e=>e.textContent.includes('Dr Tan'))||document.body.textContent.includes('Dr Tan')`);
    await wait(3800); // the pointer rests on the phone: far out to the left it tilts the 3D board until its row names slip
  },
  // The second look: keep or change each pick where the AI differed. Then next steps, which open on what changed.
  async next() {
    await begin("next");
    await wait(400);
    await p.js(`document.getElementById('second').scrollIntoView({block:'center',behavior:'smooth'})`);
    await wait(1100);
    await tap(`(document.querySelectorAll('#second button')[1])`, 800); // testing: change to ShelfShare
    await wait(1000);
    await tap(`(document.querySelectorAll('#second button')[2])`, 700); // reflection: keep QueueLess
    await wait(900);
    await tap(button("See next steps"), 800);
    await until(`document.body.textContent.includes('You changed 1 of 2')`);
    await glide(420, 300, 900);
    await wait(3000);
  },
};

const only = process.argv.slice(2), spans = {}, rates = {};
for (const k of Object.keys(CLIPS)) {
  await CLIPS[k]();
  const stop = await end();
  let f = frames.filter((x) => x[1]).sort((a, b) => a[1] - b[1]);
  f = f.filter((x, i) => !i || x[1] - f[i - 1][1] > 0.002);
  let list = "";
  f.forEach((x, i) => { list += `file '${x[0]}'\nduration ${(i < f.length - 1 ? f[i + 1][1] - x[1] : Math.max(0.2, stop - x[1])).toFixed(4)}\n`; });
  list += `file '${f.at(-1)[0]}'\n`;
  fs.writeFileSync(`${dir}/list.txt`, list);
  spans[k] = stop - f[0][1];
  rates[k] = f.length / spans[k];
  console.log(k, f.length, "frames,", spans[k].toFixed(1) + " s,", (f.length / spans[k]).toFixed(1) + " fps");
}
console.log("page errors:", p.errs.length ? p.errs : "none");
p.close();
// The profile holds Chrome's own scripts, which the project's lint would read as ours. Remove it once Chrome has let go.
await wait(1500);
try { fs.rmSync(`prof${PORT}`, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
// A run with a page error (a build error mid-take, say) or a clip that ran long is thrown away,
// so it can never replace good clips. Normal lengths are 14 to 21 s; a busy machine stretches them.
// Name clips to keep only those from a take: node rec.mjs call differ
// Under 20 frames a second the drawn pointer stutters.
const slow = Object.entries(spans).filter(([k, s]) => (!only.length || only.includes(k)) && (s > 23 || rates[k] < 20)).map(([k, s]) => `${k} ${s.toFixed(0)} s at ${rates[k].toFixed(0)} fps`);
if (p.errs.length || slow.length) {
  console.error("Not kept:", p.errs.length ? `${p.errs.length} page error(s)` : "", slow.length ? `too long or too choppy: ${slow.join(", ")}` : "", "\nclips/ is unchanged. Fix the app or wait for the machine to calm down, then run again.");
  process.exit(1);
}
for (const k of Object.keys(CLIPS)) {
  if (only.length && !only.includes(k)) continue;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `fr-${k}/list.txt`, "-vf", "fps=30,scale=2560:-2:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-tune", "animation", "-g", "60", "-movflags", "+faststart", `${k}.mp4`]);
  fs.copyFileSync(`${k}.mp4`, path.join(here, "../clips", `${k}.mp4`));
  console.log(k, (fs.statSync(`${k}.mp4`).size / 1e6).toFixed(2) + " MB");
}
process.exit();
