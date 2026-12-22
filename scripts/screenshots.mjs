// Takes the README's screenshots from the real app, in one run, into docs/screenshots/.
// Needs Chrome and the app in stage mode (fake answers, no paid call): npm run stage -- --port 3210
// Run it from the repo root: node scripts/screenshots.mjs
// It makes a fresh sample case each time, so it never touches a case someone is using.
import { open, wait } from "../docs/slides/point-of-you-pitch/record/cdp.mjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = process.env.APP ?? "http://localhost:3210", W = 1280, H = 800;
const out = process.env.OUT ?? path.join(root, "docs/screenshots"); // OUT=/some/folder walks the path without replacing the README's screenshots
fs.mkdirSync(out, { recursive: true });
const scratch = path.join(root, "docs/slides/point-of-you-pitch/record/out");
fs.mkdirSync(scratch, { recursive: true });
process.chdir(scratch); // the browser's throwaway profile lands here, out of git

const mode = await fetch(APP + "/api/demo").then((r) => r.json());
if (!mode.fill) throw new Error("The app isn't in fake mode. Screenshots would spend on a live model, so this stops here.");

const p = await open(APP + "/", { w: W, h: H, flag: 2, port: 9391 });
const quiet = () => p.js(`(()=>{const s=document.createElement('style');s.textContent='button.fill{visibility:hidden!important}:focus-visible{outline-color:transparent!important}html{scrollbar-width:none}';document.head.append(s)})()`);
const button = (text) => `([...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)}))`;
const at = async (sel, inPhone = false) => {
  const pick = sel.startsWith("(") ? sel : `document.querySelector(${JSON.stringify(sel)})`;
  const r = await p.js(inPhone
    ? `(()=>{const f=window.document.querySelector('iframe'),document=f.contentDocument,e=${pick};if(!e)return null;const o=f.getBoundingClientRect(),b=e.getBoundingClientRect();return[o.left+b.left+b.width/2,o.top+b.top+b.height/2]})()`
    : `(()=>{const e=${pick};if(!e)return null;const b=e.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]})()`);
  if (!r) throw new Error("nothing matches " + sel);
  return r;
};
const tap = async (sel, inPhone = false) => { const [x, y] = await at(sel, inPhone); await p.click(x, y); };
const until = async (test, ms = 20000) => {
  const t = Date.now();
  while (Date.now() - t < ms) { if (await p.js(`!!(${test})`)) return; await wait(40); }
  throw new Error("timed out waiting for " + test);
};
const scroll = async (top) => { await p.js(`scrollTo({top:${top}})`); await wait(500); };
const heading = (text) => `document.querySelector('h1')?.textContent.includes(${JSON.stringify(text)})`;
const park = () => p.mouse("mouseMoved", 640, 400); // the pointer rests mid-screen, so a 3D scene sits level
const shot = async (name) => { await park(); await wait(400); await p.shot(path.join(out, name + ".png")); console.log(name); };

// 1. The logo as a menu. Its opening plays once a visit; wait it out.
await until(`document.querySelector('.zone.menu')`);
await quiet();
await wait(2500);
await shot("01-start-menu");

// 2. Step 1: the three circles, filled with the sample.
await tap("button.drop.a");
await until(heading("Two projects, one brief"));
await until(`document.querySelector('button.fill')`);
await wait(1600);
await p.js(`document.querySelector('button.fill').click()`);
await wait(1200);
await shot("02-files");

// 3. Step 2: a fresh sample case, a pick on every row.
const sample = await fetch(APP + "/api/sample").then((r) => r.json());
const made = await fetch(APP + "/api/cases", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...sample, mine: "a" }) }).then((r) => r.json());
await p.cmd("Page.navigate", { url: `${APP}/case/${made.id}` });
await until(`document.querySelector('[data-pin="cell:3:0"]')`);
await quiet();
await wait(3200); // the 3D board settles
await scroll(326);
for (const [row, col] of [[0, 0], [1, 2], [2, 0], [3, 0]]) { await tap(`[data-pin="cell:${row}:${col}"]`); await wait(500); }
await wait(900);
await scroll(0);
await shot("03-your-call");

// 4. Step 3: the hearing, with each advocate's quote down.
await scroll(326);
await tap(button("Hear both sides"));
await until(heading("Hearing both sides"));
await until(`document.querySelector('.spar-mid .card')`);
await until(button("Skip to the board"));
await wait(1500);
await tap(button("Next"));
await wait(3000);
await scroll(0);
await shot("04-hearing");

// 5. The board: your chips and the AI's.
await tap(button("Skip to the board"));
await until(heading("differ"));
await wait(3500);
await shot("05-board");

// 6. One criterion: both advocates' quotes and the AI's call.
await scroll(400);
await shot("06-detail");

// 7. A professor answers on a phone beside the board.
await scroll(99999);
await tap(button("Ask a professor"));
await until(`document.querySelector('iframe')?.contentDocument?.querySelector('button.fill')`);
await wait(1500);
await p.js(`document.querySelector('iframe').contentDocument.querySelector('button.fill').click()`);
await wait(1500);
await scroll(0);
await tap(button("Send feedback"), true);
await until(`document.body.textContent.includes('Dr Tan')`);
await wait(3800);
await shot("07-professor");

// 8. The second look: keep or change each pick where the AI differed.
await p.js(`document.getElementById('second').scrollIntoView({block:'center'})`);
await wait(700);
await tap(`(document.querySelectorAll('#second button')[1])`); // testing: change to ShelfShare
await wait(800);
await tap(`(document.querySelectorAll('#second button')[2])`); // reflection: keep QueueLess
await wait(800);
await shot("08-second-look");

// 9. Step 4: next steps, which open on what changed.
await tap(button("See next steps"));
await until(`document.body.textContent.includes('You changed 1 of 2')`);
await wait(1500);
await scroll(0);
await shot("09-next-steps");

console.log("page errors:", p.errs.length ? p.errs : "none");
p.close();
process.exit();
