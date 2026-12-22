// The deck: one press is one step. The 3D world moves between scenes; the words are page text pinned over it.
import { createWorld } from "./world.js";

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const still = /[?&]still/.test(location.search) || matchMedia("(prefers-reduced-motion: reduce)").matches;
if (still) document.documentElement.classList.add("still");

/* === THE STEPS ===
   scene: where the 3D world goes. clip: the recording that plays. say: the speaking note (press N). */
const STEPS = [
  { id: "s-title", scene: "title", say: "Wait here while you walk on. Press when you start speaking." },
  { id: "s-ask", scene: "ask", say: "Two student teams answered the same brief. One has 22 passing tests. The other ran a trial with 18 students, and two loans went wrong. On testing and evidence, which team would you back? (Pause for two beats.)" },
  { id: "s-turn", scene: "turn", say: "You just made a judgement call. Students get judged all the time and almost never practise judging." },
  { id: "s-name", scene: "turn", say: "This is Point of You. Y, O, U. Your view goes first." },
  { id: "s-call", scene: "clip", clip: "call", rail: 0, say: "QueueLess is my team. I pick a side on every criterion, and no AI gives a view until I do. Now two AI advocates argue one project each, starting with testing. Mine quotes my 22 tests. Theirs quotes a time zone bug, a test that failed, then a fix. Code checks every quote word for word. Today's answers are prepared samples, and the screen says so. Others have students compare. We make you commit first, then argue back." },
  { id: "s-differ", scene: "clip", clip: "differ", rail: 1, say: "Black chips are the AI. We split on two rows, and testing opens first. The AI's call: none of my tests checks whether a stall owner will tap in a lunch rush. Fair." },
  { id: "s-prof", scene: "clip", clip: "prof", rail: 2, say: "I can also ask a professor, who answers before seeing my picks or the AI's. Dr Tan is a sample reviewer today. With the AI on testing. Against both of us on design. On reflection, three voices, three answers." },
  { id: "s-next", scene: "clip", clip: "next", rail: 3, say: "Now the app asks me: keep my pick, or change it? On testing, that time zone bug changed my mind. On reflection, I'm keeping mine." },
  { id: "s-verdict", scene: "verdict", say: "No grade, no winner. I changed one pick of two, I can see the quote that did it, and I leave with a next step for every criterion." },
  { id: "s-end", scene: "end", say: "Point of You: you learn to judge by judging." },
];
const ASIDES = [
  { id: "q-how", scene: "aside", say: "How it works, in six steps." },
  { id: "q-real", scene: "aside", say: "What is real today, and what isn't yet." },
  { id: "q-chat", scene: "aside", say: "Why this isn't a chat window." },
];
const ALL = [...STEPS, ...ASIDES], MAIN = STEPS.length;

/* === FIXED STAGE: 1920×1080, scaled as a whole === */
const stage = $("#stage");
function fit() {
  const k = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
}
addEventListener("resize", fit);
fit();

/* === RECORDINGS: stored in this file as text, turned back into video here === */
const vids = {};
for (const el of $$("script[data-clip]")) {
  const raw = atob(el.textContent.trim()), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  el.textContent = "";
  const v = $("#v-" + el.dataset.clip);
  v.src = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
  v.closest(".slide").classList.add("has-clip");
  vids[el.dataset.clip] = v;
}
// A ring fills as a recording plays and turns lilac when it has finished: that's the cue to press.
const prog = $(".prog"), arc = $(".prog .arc");
function ringTick() {
  const v = vids[ALL[at].clip];
  const done = v ? v.ended || v.currentTime >= v.duration - 0.05 : false;
  arc.style.strokeDashoffset = v && v.duration ? String(100 - (100 * v.currentTime) / v.duration) : "100";
  prog.classList.toggle("done", done);
}
function playClip(name) {
  for (const k in vids) if (k !== name) { vids[k].pause(); vids[k].currentTime = 0; }
  const v = vids[name];
  if (!v) return;
  v.currentTime = still ? 1e6 : 0; // a still picture shows where the recording ends
  if (!still) v.play().catch(() => {});
}

/* === THE NAME: split "View" and "You" into letters, and measure them, so one can roll over into the other === */
const swap = $(".swap");
for (const part of swap.children) part.innerHTML = [...part.textContent].map((ch, i) => `<i style="--i:${i}">${ch}</i>`).join("");
swap.style.setProperty("--w-old", swap.children[0].offsetWidth + "px");
swap.style.setProperty("--w-new", swap.children[1].offsetWidth + "px");
let rolling;

/* === THE WORLD === */
const start = Math.max(0, Math.min(ALL.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
const world = createWorld($("canvas.scene"), { still, opening: start === 0 });
const pinned = $$("[data-pin]");
world.onFrame((w) => {
  if (w.open) document.documentElement.classList.add("opened");
  const p = w.pins(), slide = ALL[at].id;
  for (const el of pinned) {
    if (el.closest(".slide").id !== slide) continue;
    const key = el.dataset.pin, n = key.at(-1);
    const spot = key.startsWith("chip") ? p.chips[n] : key.startsWith("lane") ? p.lanes[n] : p[key];
    const dy = +(el.dataset.dy ?? 0);
    el.style.transform = `translate(${spot.x.toFixed(1)}px,${(spot.y + dy).toFixed(1)}px) translate(-50%,-50%)`;
    if (key.startsWith("chip")) el.style.visibility = spot.shown ? "visible" : "hidden";
  }
  if (ALL[at].clip) ringTick();
});

/* === THE PRESS === */
let at = -1, back = MAIN - 1;
const notes = $(".notes"), rail = $$(".rail li");
function show(i, instant = false) {
  i = Math.max(0, Math.min(ALL.length - 1, i));
  if (i === at) return;
  const was = ALL[at], now = ALL[i];
  at = i;
  for (const s of ALL) $("#" + s.id).classList.toggle("active", s === now);
  world.go(now.scene, instant || still);
  // The first recording opens out of the ring; the others change in place.
  $$(".clip").forEach((c) => c.classList.remove("lens"));
  if (now.clip && !was?.clip && !instant && !still) $("#" + now.id).classList.add("lens");
  document.body.classList.toggle("in-clip", !!now.clip);
  document.body.classList.toggle("in-aside", i >= MAIN);
  rail.forEach((li, n) => li.classList.toggle("on", n === now.rail));
  playClip(now.clip);
  // "Point of View" holds for a moment, then "View" rolls over into "You".
  clearTimeout(rolling);
  const name = $("#s-name");
  name.classList.remove("rolled");
  if (now.id === "s-name") rolling = setTimeout(() => name.classList.add("rolled"), still || instant ? 0 : 1900);
  notes.textContent = now.say;
  if (i < MAIN) back = i;
  history.replaceState(null, "", "#" + (i + 1));
}
const next = () => { if (at < MAIN - 1 || (at >= MAIN && at < ALL.length - 1)) show(at + 1); }; // the last slide of the pitch doesn't run on into the questions
const prev = () => { if (at !== MAIN) show(at - 1); else show(back); };

addEventListener("keydown", (e) => {
  if (editing || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === "ArrowRight" || k === " " || k === "PageDown" || k === "Enter") { e.preventDefault(); next(); }
  else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { e.preventDefault(); prev(); }
  else if (k === "Home") show(0);
  else if (k === "n" || k === "N") notes.hidden = !notes.hidden;
  else if (k === "q" || k === "Q") show(at >= MAIN ? back : MAIN);
  else if (k === "Escape" && at >= MAIN) show(back);
  else if (k === "r" || k === "R") playClip(ALL[at].clip);
  else if (k === "f" || k === "F") {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }
  else if (k === "e" || k === "E") toggleEdit();
});
// A click or a tap moves on. A swipe to the right goes back. The scroll wheel does nothing, so a stray scroll can't skip a slide.
let downX = null;
stage.addEventListener("pointerdown", (e) => { downX = e.clientX; });
stage.addEventListener("pointerup", (e) => {
  if (editing || downX === null) return;
  const dx = e.clientX - downX;
  downX = null;
  if (dx > 60) prev(); else next();
});

/* === EDIT THE WORDS (E): changes are kept in this browser === */
let editing = false;
const editable = $$("[data-e]"), KEY = "point-of-you-pitch-words";
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
  editable.forEach((el, i) => { if (typeof saved[i] === "string") el.innerHTML = saved[i]; });
} catch { /* nothing saved, or storage is off */ }
const original = editable.map((el) => el.innerHTML);
const button = $(".edit"), hot = $(".hot");
function toggleEdit() {
  editing = !editing;
  document.body.classList.toggle("editing", editing);
  button.setAttribute("aria-pressed", String(editing));
  editable.forEach((el) => { el.contentEditable = editing ? "plaintext-only" : "false"; });
  if (!editing) {
    const changed = {};
    editable.forEach((el, i) => { if (el.innerHTML !== original[i]) changed[i] = el.innerHTML; });
    try { localStorage.setItem(KEY, JSON.stringify(changed)); } catch { /* storage is off */ }
  }
}
button.addEventListener("click", (e) => { e.stopPropagation(); toggleEdit(); });
let hide;
const reveal = () => { clearTimeout(hide); button.classList.add("show"); };
const conceal = () => { hide = setTimeout(() => button.classList.remove("show"), 400); };
for (const el of [hot, button]) { el.addEventListener("mouseenter", reveal); el.addEventListener("mouseleave", conceal); }
addEventListener("keydown", (e) => { if (editing && e.key === "Escape") toggleEdit(); });

show(start, true);
