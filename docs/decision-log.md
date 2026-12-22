# Decision Log

Newest first. One entry per change that alters behaviour, the interface, data or the process.

## 2026-12-22 · Modular Multi-Agent Engine on `@openai/agents` with Judge Cross-Examination
- **From → to:** monolithic `lib/pipeline.ts` with raw `completeJson` calls, blind retries, whole-round fallback, and a Judge lacking the brief → modular `lib/agents/` (`runner`, `criteria`, `advocate`, `rebuttal`, `judge`) powered by `@openai/agents` + Zod strict `outputType` + `OutputGuardrail`, with `lib/pipeline.ts` kept as a thin 4-function facade.
- **Why:** decided in chat on 22 Dec to align with the Codex Community Hackathon, make the agent layer independently maintainable, and fix five concrete reliability gaps before running live AI.
- **Problems solved:**
  - `statesAGrade` previously rejected factual project percentages/ratios (e.g. `40% faster`, `14/20 students`) while missing letter grades (`A+`) and `"overall winner"` wording.
  - Judge lacked the original `brief` and advocate concessions, placed `upper_hand` before `reason`, lacked low-temperature stabilization, and risked leaking `"Project 1"` / `"Project 2"` slot labels.
  - One malformed verdict criterion previously downgraded the entire round to `fallback`; retries gave no failure feedback.
  - Flipped criteria immediately discarded nuance instead of testing whether a targeted evidence follow-up resolves the ambiguity.
- **Why this way:** `@openai/agents` + `OpenAIChatCompletionsModel` stays inside the single Next.js app (no extra Python service to deploy), keeps all network calls gated through `lib/llm.ts` (preserving `fakeMode`, `dailyCallCap`, timeout, and `fetch`-stubbed tests), and supports `LLM_RESPONSE_FORMAT=json_object` for non-strict OpenAI-compatible endpoints. Cross-examination is bounded to at most 1 round on at most 2 flipped criteria (toggleable via `JUDGE_CROSS_EXAMINE=false`).
- **Trade-offs:** adds `@openai/agents` and `zod` dependencies; when criteria flip under live AI with cross-examination enabled, extra calls run (1 questioner + 2 parallel follow-ups + 2 parallel swapped re-judges on disputed criteria only).
- **Risks to watch:** live latency if a slow model triggers both repair retries and cross-examination under Netlify's 60 s limit; can be bounded immediately with `JUDGE_CROSS_EXAMINE=false` or a fast model.
- **Verified:** 32/32 tests pass (5 new tests covering Repair Retry on leaked `"Project 1"`, Adaptive Cross-Examination resolving a flipped criterion, per-criterion partial fallback, metric-safe grade checks, and CJK quotes), `tsc --noEmit`, `eslint`, and `next build` all pass. First live run on `gpt-5.4` (`gpt-5.4-2026-03-05`) via `npm run eval:agents` (2 scenarios, 7 criteria) achieved 100% quote survival (28/28, including 1 live guardrail repair retry), 100% Judge stability (7/7), 1/1 cross-examination resolution on `C4`, 0/7 fallbacks, 4/4 match with the hand-written sample baseline, and resisted the prompt-injection scenario (step latency 3.4–17.6 s). Also verified end-to-end in the browser (`FAKE_AI=false`) across student judging, live 3-round hearing, professor blind review, and 3-voice reveal. Architecture and methodology documented in `docs/agent-architecture.md`.
- **Status:** committed on branch `agents-openai-sdk`.

## 2026-12-22 · A Hand-Written Sample Case for the Demo, No Deploy Today
- **From → to:** fake mode built thin answers for every case, and the plan was to deploy with live AI → the sample case now gets a hearing written by hand, `npm run stage` holds each round for 1.5 s, and the demo runs from a laptop. The Netlify deploy and the live AI run are both put off.
- **Why:** decided in chat on 22 Dec. The pitch is two minutes (intro, demo, closing) for a prototype, so a hardcoded case is enough.
- **Problem it solves:** a live run is 7 AI calls at up to 25 s each on a venue network that dropped two installs that morning, and fake mode's generated text was too thin to show ("QueueLess speaks for itself here").
- **Why this way:** recording one live run and replaying it would have shown real AI text, but needed a key, a paid run and new replay code. Deploying added a public URL nobody needs for a pitch.
- **Trade-offs:** the demo shows writing by a person, not by the model, and only for one case; any other input still gets the thin generated answers. Nothing about the AI's quality is shown or known. Judges can't open it on their own phones.
- **Risks to watch:** a judge asking "is that the AI?" The screen labels it "Sample answer"; answer plainly. If someone edits the sample texts, the hand-written hearing silently stops applying.
- **Verified:** 27 tests pass, including that every hand-written quote is word for word in its project and that non-sample work still gets generated answers. Walked in the browser at stage pace: three rounds show in turn, three of four rows open on disagreement. Also fixed in passing: rows no longer say "found nothing to quote" while the advocates are still working.
- **Status:** built, not committed. Not done: any live AI call, any deploy.

## 2026-12-22 · Cases on Netlify Blobs Once Deployed
- **From → to:** cases only as local files → the same `Store` interface with a third option, Netlify Blobs, chosen by `STORE=blobs`. Each review is now its own record in every store, instead of a list inside the case.
- **Why:** decided in chat on 22 Dec, so the professor's QR link opens on a judge's phone. Supersedes "Cases Stored as Local Files for Now" below for the deployed site; local work still uses files.
- **Problem it solves:** the link pointed at files on one laptop. And Blobs keeps only the last write to a key, so two professors answering together would have lost one review if reviews stayed inside the case.
- **Why this way:** Supabase is a real database with safe concurrent writes, but needs a project, a table and keys before anything works. Blobs needs no account, schema or secret beyond the Netlify site itself.
- **Trade-offs:** no queries, no locking, no automatic expiry; data sits in Netlify's default US region. Loading a case costs one read plus one list plus one read per review, every 4 s while the student's page is open. The AI timeout dropped from 90 s to 25 s per call so two tries fit Netlify's 60 s function limit; slow models will fall back more often. Way back: raise `LLM_TIMEOUT_MS` when not on Netlify.
- **Risks to watch:** reloading the student's page mid-round can run that round twice (2 extra AI calls). The 20-review cap and the daily call cap are both loose on Netlify. If reads get slow or costly, poll less often before reaching for a database.
- **Verified:** 25 tests pass, 11 of them new: the same checks on all three stores, including reviews sent at the same moment and a stale save that must not wipe a review, with the real Blobs client against the package's local test server. Six reviews sent at once to the running app on the file store all landed. Build, types and lint pass. Not verified: anything on Netlify itself (never deployed), the 60 s limit (read in Netlify's docs, not measured), store detection without `STORE` set.
- **Status:** built, not committed, not deployed.

## 2026-12-22 · The Spread Layout, in White, Black and Highlighter Yellow
- **From → to:** the starter page → three screens built on one layout: a project on each side and the criteria down the middle, with arrows showing which way the student, the AI and each professor point.
- **Why:** picked in chat on 22 Dec from two mockups. The colour rule (white, black, one highlight) was set in the same chat.
- **Problem it solves:** the point of the product is where voices disagree. Arrows pointing opposite ways show that at a glance, and a professor's arrows can land on the same rows live.
- **Why this way:** the other option, one criterion per screen with a reveal, was more dramatic and better on a phone, but meant more screens to build in a day and never showed the whole comparison. Yellow was chosen over orange so it doesn't look like OtherWise; it's one CSS variable.
- **Trade-offs:** dense on a phone, where the columns stack and arrows become project names. Yellow can only sit behind black text, so it can't be used for buttons or links. Rows where everyone agrees start closed, so their quotes take a click.
- **Risks to watch:** long projects make the judging page a long scroll with the pick controls pinned beside it. If testers miss the "Hear both sides" button, move it.
- **Verified:** walked start → judge → hearing → professor link → review → reveal in the browser in fake mode; the professor's arrows reached the student's page in about 4 s; no sideways scroll at 375 px; production build, type check, lint and 14 tests pass. Not checked: a screen reader, a real phone, a projector, live AI text lengths.
- **Status:** built, not committed. Mockup shown in chat.

## 2026-12-22 · Cases Stored as Local Files for Now
- **From → to:** no storage → one JSON file per case in `.data/`, behind a three-method `Store` interface, with a memory store for tests.
- **Why:** the engine needed somewhere to keep a case between steps. Decided while scaffolding; the hosted store is still the team's call.
- **Why this way:** a hosted database means an account, keys and a schema before anything runs. Files run with no setup.
- **Trade-offs:** works on one machine only, so a professor's phone can't reach a laptop's files without a tunnel or a hosted store. Swapping the store touches one file.
- **Risks to watch:** serverless hosts don't keep local files. Pick a hosted store before deploying.
- **Verified:** full flow over the dev server's API, including a review arriving on the student's case.
- **Status:** built, not committed.

## 2026-12-22 · Fake Mode Is the Default
- **From → to:** no AI mode → every AI step answers from the input itself unless `FAKE_AI=false`.
- **Why:** screens and tests shouldn't spend API credits. Team rule from earlier projects.
- **Trade-offs:** fake arguments are plain and repetitive, so they don't show what the product feels like. Fake mode refuses to run in production, so a public demo needs a key.
- **Verified:** tests cover the full flow in fake mode and the refusal in production.
- **Status:** built, not committed.

## 2026-12-22 · The Pipeline: Student First, Advocates, Order Swap, Blind Professor
- **From → to:** an idea → six steps (see the README table).
- **Why:** decided in chat on 22 Dec. The aim is learning from a comparison, not a ruling on which project is better.
- **Problem it solves:** an AI verdict alone gives the student an answer without the practice of judging. Comparing a pair before seeing any answer is the part with evidence behind it (Bartholomew et al., 2020, a randomised study of 550 undergraduates).
- **Why this way:** one overall winner was dropped because quality against a rubric is a judgement, and a single ruling would read as a grade. A single AI reviewer was dropped because it shows no reasoning to disagree with. The professor answers before seeing the AI's view so their feedback is their own.
- **Trade-offs:** the student spends about a minute judging before anything appears (estimate). The order swap costs one extra AI call, 7 in all. Advocates can only quote, so a strong project that is badly written up gets a weak case.
- **Risks to watch:** if most calls come back "too close to call" on live AI, the comparison prompt needs work. If students skim past their own picks, step 2 isn't earning its minute.
- **Verified:** 14 tests, all in fake mode or against a stand-in model. Assumed, not measured: argument quality and how often calls flip on live AI.
- **Status:** built, not committed.

## 2026-12-22 · One Next.js App
- **From → to:** two reference projects on different stacks → one Next.js app with API routes, TypeScript and plain CSS.
- **Why:** one language and one deploy for a one-day build. Decided in chat on 22 Dec.
- **Why this way:** a separate Python API and React app was the closest match to an earlier project but means two servers to run and deploy.
- **Trade-offs:** agent code is rewritten in TypeScript instead of reused. Long AI steps are split into three short requests so no single request runs long.
- **Verified:** dev server runs; type check and lint pass.
- **Status:** built, not committed.
