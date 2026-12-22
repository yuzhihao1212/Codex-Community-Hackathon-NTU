# Decision Log

Newest first. One entry per change that alters behaviour, the interface, data or the process.

## 2026-12-22 · A Public Showcase Repo with No Code, Drafted
- **From → to:** one private repo → a second folder beside it, `../PointOfYou-showcase`, holding a README, a LICENSE, the nine screenshots, the cover and the pipeline diagram. No code, no `AGENTS.md`, no decision log, no deck. It isn't a git repo yet and nothing is on GitHub.
- **Why:** ZhiHao chose "Draft showcase repo" in chat on 22 Dec, after the README entry below offered it. It's what TriVerity has.
- **Problem it solves:** the code repo is private, so there's nothing to link from a profile, a CV or a hackathon gallery.
- **Why this way:** making this repo public lost: it would publish the code, the decision log and the stage notes in one step. The showcase README drops the run, API and deploy sections and adds a problem statement, a team table and a licence line.
- **Trade-offs:** a public page with no code exposed. Costs: a second README to keep in step with this one, and 2.3 MB of screenshots copied by hand when they're retaken.
- **Risks to watch:** the team table lists only the two names in the git history, with roles read off commit subjects, and the licence names "the Point of You team"; both need ZhiHao's check before it goes public. Its "Status of the Numbers" makes no claim about a live run, so it holds whichever branch ships.
- **Verified:** every image the README links exists in the folder. Not checked: how it renders on GitHub.
- **Status:** drafted, not a repo yet, not published. Updated the same day: ZhiHao gave the four members (Yu ZhiHao, Yuhao Zhu, Casey, Joyce) and asked for a licence that stops use without permission, so both repos now carry an all-rights-reserved `LICENSE` naming the four, and a Team section with names only. Roles were dropped because only two could be read from the git history. An open-source licence lost: each one grants use. Cost: nobody can build on it without asking, and GitHub's terms still let people view and fork a public repo.

## 2026-12-22 · The README Becomes a Showcase Page
- **From → to:** a text-only README that opened on a paragraph and went straight to the pipeline table → a README laid out like TriVerity's: a cover (`docs/screenshots/cover.svg`), the tagline and thesis, a made-up-data notice, a table of what the code holds to, six screenshots in a grid, a pipeline diagram (`docs/pipeline.svg`), "What It Won't Do", a repository layout, "What's Next" and "Built With". The run, stage, API and deploy sections keep their words. `scripts/screenshots.mjs` retakes the nine screenshots in `docs/screenshots/`. The API table gains the second-look call, and `package.json` gets a description.
- **Why:** ZhiHao asked in chat on 22 Dec to polish the repo for showcase "similar like how TriVerity did".
- **Problem it solves:** a visitor had to run the app to see it. Nothing on the repo's front page showed the board, the hearing or the professor's phone.
- **Why this way:** the fresh judge's screenshots (14:38) lost: they predate the second look and the chip fixes. A cover shot from the pitch deck lost: it caught the snow mid-gather with no words, in a look that isn't the app's. A Mermaid diagram lost to a drawn SVG, which uses the app's own colours for you, the AI, a professor and code. A team section and a `LICENSE` were added later the same day; see the entry above. A separate public showcase repo with no code (what TriVerity has) is not made; that's ZhiHao's call.
- **Trade-offs:** the front page now shows the product. Costs: 2.3 MB of PNGs in the repo, and screenshots that go stale when those screens change (about a minute to retake). The cover and diagram are SVGs set in Avenir Next, so off a Mac they fall back to another sans. The README is longer.
- **Risks to watch:** the "How It Works" table and "Status of the Numbers" describe `ui-3d-studio`. `main` has PR #3's agent pipeline (a follow-up round, a reported live run), so both need rewriting when `main` is merged in, and the README will conflict there. Every screenshot is sample data; the notice under the title says so.
- **Verified:** the nine screenshots were taken by the script from the app in fake mode and each was looked at; the cover and diagram were rendered and looked at. The three rules in the top table were matched to tests in `lib/checks.test.ts` and `lib/cases.test.ts`. Lint, types and 31 tests pass. No paid call. Not checked: how the README renders on GitHub (light and dark), and `next build` (the shared checkout had a dev server running on `.next`).
- **Status:** built on `ui-3d-studio`, not committed.

## 2026-12-22 · The Deck's Backup Slides Follow the Merged Agent Pipeline
- **From → to:** "How It Works" said a flipped call is simply dropped, and "What Is Real Today" listed a run against a real model under "Not Yet" → card 4 now says a flip gets one follow-up before it becomes too close to call, a live run on four test pairs moves to "Built and Tested", and "Not Yet" names repeat live runs and checking the AI's calls against a person's.
- **Why:** PR #3 (merged to `main` 22 Dec) added the Judge's follow-up round and reports a live run on `gpt-5.4`. ZhiHao approved the slide update in chat after a read of that PR.
- **Problem it solves:** a judge who asks "have you run it on a real model?" would have been shown a slide saying no, minutes after a teammate says yes.
- **Why this way:** the slide carries no figures. The PR's "100% stable" counts rows after the follow-up (11 of 13 held on the first pass), comes from one run, and has no results file in the repo, so quoting it would invite a question we can't answer from the screen.
- **Trade-offs:** the slides now describe `main`, and the follow-up round isn't on `ui-3d-studio` until `main` is merged in. The live-run line rests on a teammate's report, not on anything rerun here.
- **Risks to watch:** if the follow-up round is switched off for the demo (`JUDGE_CROSS_EXAMINE=false`), card 4 is wrong again. The first recording still shows the old round loaders, replaced in `1f022e4`.
- **Verified:** rebuilt; both slides viewed as stills at 1920×1080, card 4 fits in three lines, lint clean. No live call made. Not rehearsed.
- **Status:** built, not committed.

## 2026-12-22 · One Loader: The Logo, Taken Apart
- **From → to:** five Christmas line drawings (one per kind of AI work), three of them in a row of circles above the hearing that ticked off each round. Now one loader everywhere: the logo's lilac disc, black disc and ring spin as three dots, then close into the mark. The hearing shows it beside one line naming the round the AI is on; the line goes when the last round is back. Step 1's button uses the same loader.
- **Why:** ZhiHao asked in chat on 22 Dec to simplify the loading animation "like OtherWise", then for "3 dots morphing and spinning", and picked this from two mockups.
- **Problem it solves:** the row of rounds was a second stepper under the real one, and each drawing had to be learnt. OtherWise waits with one pulsing dot and one line.
- **Why this way:** a single pulsing dot (OtherWise's own) and three small dots in a row were mocked up first and passed over for something with more character. Three ink dots that orbit and merge lost to this: it could be any app's spinner, while these three shapes are what the AI is reading.
- **Trade-offs:** about 45 fewer lines, and one loader to keep where there were five. The cost: a student no longer sees "Compare twice, in swapped order" until that round starts, and nothing ticks off the rounds that are done. One cycle is 3 s, so a short wait shows only part of it. Lilac now appears in a loader, where the old rule kept loaders in ink; it still means your project.
- **Risks to watch:** at 20 px in the button the ring is under 6 px across; if it reads as a smudge, use a plainer loader there. The pitch deck's recordings still show the old row of circles until they're recorded again.
- **Verified:** in the browser on fake data (`npm run stage`, each round held 1.5 s) at 1280 px: step 1's button showed the loader beside "Reading the brief"; on the hearing the line read "Two advocates read the projects", "Each answers the other", "Compare twice, in swapped order" at 0, 1.5 and 3 s and was gone at 4.6 s, and the stage below never moved. No console errors. Lint, types and 31 tests pass. Not checked: a failed round, reduced motion, Safari or Firefox, a real phone, a live case.
- **Status:** built on `ui-3d-studio`, not committed. Mockups were shown in chat.

## 2026-12-22 · A Second Look: Keep or Change Your Pick After the Hearing
- **From → to:** picks were final and step 4 was a to-do list. Now, on each row where the AI saw it differently, step 3 ends with a card: the quote against your pick, and "Keep" or "Change to". Step 4 opens with "You changed 1 of 2 picks after hearing both sides" and the quote behind each change. The first picks are stored untouched beside the final ones (`finalPicks`).
- **Why:** the fresh judge's hardest question was what shows students judge better afterwards; nothing recorded a changed mind. ZhiHao chose a card per row over moving the chip on the board (chat, 22 Dec).
- **Problem it solves:** "you learn to judge by judging" had nothing on screen to show for it, and the demo ended on admin buttons.
- **Why this way:** moving the chip lost: nothing tells you it can move, and you could leave without deciding. Offering all three answers lost: the question is keep, or go where the argument pointed.
- **Trade-offs:** two more presses and one more thing to scroll to; the stage script drops a line to fit. It's asked once and can't be undone. The board still shows the first picks.
- **Risks to watch:** a count of changed picks must never read as a score: keeping a pick is shown as plainly as changing one. Rows where you and the AI agreed aren't asked, so agreement goes unexamined.
- **Verified:** in the browser on fake data: next steps wouldn't open until both rows were answered, and step 4 showed "You changed 1 of 2". Two new tests: it waits for the hearing, never rewrites the first picks, is asked once, and takes only keep or the AI's call. 31 tests pass. Not checked: 375 px wide, the professor's page (unchanged), a live case.
- **Status:** built on `ui-3d-studio`, not committed.

## 2026-12-22 · The Pitch Runs from One HTML Deck, with the App Recorded
- **From → to:** the two-minute pitch was a live click-through of the app (`docs/demo-script.md`) → one file, `docs/slides/point-of-you-pitch.html`: nine presses, with the app shown as four recordings made in stage mode. The live app stays open behind it for questions.
- **Why:** ZhiHao asked in chat for an HTML deck, slightly Christmas, with 3D, particles and morphs, and for the app to be recorded "so it doesn't depend on live app calls".
- **Problem it solves:** the live run is about a dozen presses across two pages, on a venue network that dropped two installs that morning. One mis-click or slow load costs a large part of a two-minute slot.
- **Why this way:** three looks were mocked up. Night studio won (ZhiHao's pick): a dark stage, the logo's two discs and ring as 3D objects, and snow that gathers into the logo. Light studio (the closest to the app, and the one recommended) and Pixel winter lost. Title and closing slides around a live demo, and the live app inside the deck, were both dropped because they still need the server.
- **Trade-offs:** needs no server or network on stage and plays the same every time. Costs a 17 MB file, a look that differs from the app's light studio, and recordings that go stale when those screens change (record again with `node record/rec.mjs`, about 2 minutes, then `node build.mjs`). The room watches a recording, not the product running.
- **Risks to watch:** the recordings use the hand-written sample answers; the deck says so under every one. A judge may ask to see it live. The recordings run 71 s of the 120 s slot. They show the app as it stood around `738a242`, so record again after any change to those screens.
- **Verified:** built; walked in headless Chrome in real time: all nine presses, the four recordings play, Q, Esc, R and N work, nothing sits off the stage. Each claim on the question slides was checked against the tests in `lib/`. No paid call: the recorder refuses to run unless the app is in fake mode. Not checked: on a projector, in Safari or Firefox, or timed against the spoken script.
- **Status:** committed `55f5aa8`.

## 2026-12-22 · The Demo Tells One Story: Testing
- **From → to:** the hearing staged "Problem and users", where the student and the AI agree, while the pitch opens on testing. Now the hearing stages the point the student's own advocate leads with, and the sample leads with testing. In the professor's page after sending, the professor's chips are outlined and the student's are lilac, as on the student's board. Only quotes leave key-word chips; replies leave none. The AI's reason in the detail is larger. Five pitch lines now match the product.
- **Why:** a fresh judge (Opus subagent that saw only the pitch, README and 13 screens, 22 Dec) found the story switched rows, two lilac "You" chips meant different people, a reply's chip put ShelfShare's numbers under QueueLess, and pitch lines contradicted the README. ZhiHao asked to fix all of it (chat).
- **Problem it solves:** the audience was asked about 22 tests against a trial, then watched an argument about interviews.
- **Why this way:** picking the row where student and AI differ lost: the AI's call isn't back when the hearing starts. Hiding the board while the professor answers lost for today: the phone is a staging device, and the professor's real page shows nothing until they send.
- **Trade-offs:** the staged row now depends on the order an advocate gives its points, which a live model may not make meaningful. The piles are smaller (1 chip against 2).
- **Risks to watch:** step 2's project cards still clip the testing facts below the fold, and the last screen is still a to-do list; both are open.
- **Verified:** in the browser on fake data: the hearing staged testing (22 unit tests, then the time zone bug), its AI call showed You and AI apart, the detail's AI line read "in a lunch rush" in larger type, and the phone showed the professor outlined and the student lilac. 29 tests pass, one updated because point order now carries meaning. Not checked: 375 px wide, a live case.
- **Status:** built on `ui-3d-studio`, not committed.

## 2026-12-22 · Hearing Lines Wait for Next, and Their Key Words Collect
- **From → to:** each line of the hearing left after 2 s and the next replaced it. Now a line stays until the student presses Next (Space or Enter work: Next takes the keyboard). Its key words are underlined, and on Next they fly out and collect under the disc of the advocate who said them. The last press is "See the board".
- **Why:** ZhiHao found the hearing too fast to read (chat, 22 Dec), then proposed lifting key words into a list so things visibly happen. They picked this over each whole line dropping into a list.
- **Problem it solves:** the sample lines are 31 to 37 words, about 8 to 10 s of reading, and they stayed for 2 s. Whatever you hadn't read was gone.
- **Why this way:** a timer sized to each line lost: any timer is wrong for someone, and it would stretch a stage run to about 45 s. AI-written takeaways lost: they'd be claims with no quote. Key words must be in the line word for word; the screen ignores any that aren't, and a test checks the sample's.
- **Trade-offs:** five presses where there were none, and the hearing no longer plays by itself. Key words are hand-marked for the sample only; a live case has none, so its whole quote lands as the chip (clipped to three lines) and replies leave nothing. Asking the model for key words is a prompt change not made here.
- **Risks to watch:** two piles can read as a score. Each side speaks twice, so they stay near even, and there are no counts; never add one. The round loaders now move only while the AI is working on that round.
- **Verified:** in the browser on fake data: a line stayed until pressed, Space turned all five pages, chips landed under the right disc (lilac for quotes, grey for replies), a non-sample case kept its whole quote, and the chip was mid-flight right after the press. Types, lint and 29 tests pass. Not checked: 375 px wide, reduced motion, a live case.
- **Status:** built on `ui-3d-studio`, not committed.

## 2026-12-22 · A Dashed F Fills the Screen for Demo Runs
- **From → to:** a run-through meant pressing Try the sample, picking four rows by hand and pressing "Fill a sample answer" on the professor's page. Now a dashed F in the bar fills the screen it's on: step 1 (brief and both projects), step 2 (the stage script's four picks) and the professor's page (name, picks, both feedback boxes). The F key does the same outside a text box. It replaces "Fill a sample answer".
- **Why:** ZhiHao asked for a quick way to fill each text box while testing (chat, 22 Dec). They picked one F per screen over an F on every box.
- **Problem it solves:** every test run and rehearsal repeated the same typing and clicking, and a used case can't be replayed because picks are final.
- **Why this way:** an F on every box lost: step 1 alone would take six presses, and it adds five or more controls. An auto-run of the whole flow lost: it would skip the student judging first, which is the product's point.
- **Trade-offs:** fills all or nothing, so mixing your own text with sample text means editing after. It only fills what's empty and never overwrites. One extra request (`/api/demo`) per page load.
- **Risks to watch:** it shows in fake mode only, plus the sample case's professor page as before. If a judge asks what F is, say it's a demo helper. With the phone beside the board, the F key doesn't reach the phone: click the F in it.
- **Verified:** in the browser on fake data: F key on step 1 filled all three circles, F key on step 2 gave QueueLess, ShelfShare, QueueLess, QueueLess, and the F in the professor's phone filled four picks and four boxes. Types, lint and tests pass. Not checked: a live-mode server hiding the button, 375 px wide.
- **Status:** built on `ui-3d-studio`, not committed.

## 2026-12-22 · Each Round Gets Its Own Small Christmas Loader
- **From → to:** one spinner in the round list while a round was out, and an empty circle before it → each round's mark holds its own ink drawing: two baubles bobbing (the advocates), a snowball thrown across (the replies), a bauble swinging (the compare). It moves while its round is on stage, holds still before, and becomes the tick after. The "Reading the brief" button gets a turning snowflake. The marks grew from 28 to 34 px to fit.
- **Why:** asked for in chat on 22 Dec: Christmas loading animations for the AI's stages, so the wait feels interactive. "Five small loaders" picked from a two-option mockup.
- **Problem it solves:** the same spinner on every round said nothing about what the AI was doing.
- **Why this way:** the other option, a tree that fills with decorations, needed about 220 px that the two discs already use. The mockup used a red highlight; it's built in ink, because the accent means "you" and black is the AI. They aren't pixel sprites, because a sprite never animates and carries no meaning, and these show state.
- **Trade-offs:** about 45 lines of component and 18 of styles. The loader now moves for the whole time a round is on stage, so it no longer tells "waiting on the AI" apart from "playing the lines". A fifth drawing (a present, for writing next steps) is built and unused, since no round does only that. `FESTIVE = false` brings the spinner back.
- **Risks to watch:** at 24 px the two baubles may read as two dots from the back of a room.
- **Verified:** in fake mode in the built-in browser: the bauble, snowball and swing rounds seen moving in turn, the tick on a finished round, no console errors. Types, lint and tests pass. Not checked: the snowflake on the start button, reduced motion, 375 px wide, a production build.
- **Status:** built on branch `ui-xmas-thinking-loaders`, not committed.

## 2026-12-22 · The Hearing Is Played Out by Two Discs, One Line at a Time
- **From → to:** a three-line checklist that ticks while the rounds run, with the board already on screen → the logo's two discs face each other and speak one at a time (a quote each, a reply each, then the AI's chip landing beside yours on one criterion), and the board appears when the last line has been said. A "Skip to the board" button shows once the answers are in.
- **Why:** asked for in chat on 22 Dec: make the build striking and practical, with each project as a character. Option A ("one voice at a time") picked from a two-option mockup.
- **Problem it solves:** the hearing was the flattest moment of the demo, a wait with a spinner, and the two advocates were only two cards of text.
- **Why this way:** a battle between the two characters was proposed and turned down: a fight needs a winner, which breaks "no grades, no overall winner" and turns the story from the student's judgement into the AI picking a champion. Option B (both sides' lines stack side by side and stay) lost to A on the day because A reads better from the back of a room. Two earlier ideas, rows that rise where voices split and a chip that opens its quote, were mocked up and not built.
- **Trade-offs:** the hearing takes 11.5 s from the button to the board in stage mode (measured once in the browser), up from about 4.5 s, so about 7 s more of a two-minute demo; the skip button is the way back. Only the first criterion both advocates quoted is argued on stage, with one quote each; the cards under the board still show every quote. The board no longer sits under the rounds while they run. About 130 lines of component and 30 of styles.
- **Risks to watch:** two seconds is short for a long quote or reply on a projector; if the audience can't read it, raise `LINE` in `components/Rounds.tsx`. A live run returns rounds more slowly, and the stage then waits on a line until the next round is back.
- **Verified:** in fake mode in the built-in browser: the full path from four picks through "Hear both sides" to the board, the resume path after a reload, the skip button, and 375 px wide with no sideways scroll. Types, lint, tests and build pass. Not checked: a live run, a screen reader, reduced motion by hand, the projector.
- **Status:** built on branch `ui-3d-studio`, not committed. Flat discs only; the 3D orbs in `components/Orbs3D.tsx` are still unused.

## 2026-12-22 · Modular Multi-Agent Engine on `@openai/agents` with Judge Cross-Examination
- **From → to:** monolithic `lib/pipeline.ts` with raw `completeJson` calls, blind retries, whole-round fallback, and a Judge lacking the brief → modular `lib/agents/` (`runner`, `criteria`, `advocate`, `rebuttal`, `judge`) powered by `@openai/agents` + Zod strict `outputType` + `OutputGuardrail`, with `lib/pipeline.ts` kept as a thin 4-function facade.
- **Why:** decided in chat on 22 Dec to align with the Codex Community Hackathon, make the agent layer independently maintainable, and fix five concrete reliability gaps before running live AI.
- **Problems solved:**
  - `statesAGrade` previously rejected factual project percentages/ratios (e.g. `40% faster`, `14/20 students`) while missing letter grades (`A+`) and `"overall winner"` wording.
  - Judge lacked the original `brief` and advocate concessions, placed `upper_hand` before `reason`, lacked low-temperature stabilization, and risked leaking `"Project 1"` / `"Project 2"` slot labels.
  - One malformed verdict criterion previously downgraded the entire round to `fallback`; retries gave no failure feedback.
  - Flipped criteria immediately discarded nuance instead of testing whether a targeted evidence follow-up resolves the ambiguity.
- **Why this way:** `@openai/agents` + `OpenAIChatCompletionsModel` stays inside the single Next.js app (no extra Python service to deploy), keeps all network calls gated through `lib/llm.ts` (preserving `fakeMode`, `dailyCallCap`, timeout, and `fetch`-stubbed tests), supports optional role-based routing (`LLM_JUDGE_MODEL`) so Judge calls can use a stronger model while Advocates stay fast, adds an explicit anti-length-bias rule, and supports `LLM_RESPONSE_FORMAT=json_object` for non-strict OpenAI-compatible endpoints. Cross-examination is bounded to at most 1 round on at most 2 flipped criteria (toggleable via `JUDGE_CROSS_EXAMINE=false`).
- **Trade-offs:** adds `@openai/agents` and `zod` dependencies; when criteria flip under live AI with cross-examination enabled, extra calls run (1 questioner + 2 parallel follow-ups + 2 parallel swapped re-judges on disputed criteria only).
- **Risks to watch:** live latency if a slow model triggers both repair retries and cross-examination under Netlify's 60 s limit; can be bounded immediately with `JUDGE_CROSS_EXAMINE=false` or a fast model.
- **Verified:** 34/34 tests pass (6 new tests covering Repair Retry on leaked `"Project 1"`, Adaptive Cross-Examination resolving a flipped criterion, per-criterion partial fallback, `LLM_JUDGE_MODEL` role-based routing, metric-safe grade checks, and CJK quotes), `tsc --noEmit`, `eslint`, and `next build` all pass. Live benchmark on `gpt-5.4` (`gpt-5.4-2026-03-05`) via `npm run eval:agents` across 4 scenarios / 13 criteria (sample balance, metrics + prompt injection, length bias, and evenly matched strong pair) achieved 97.9% quote survival (47/48, with 1 altered quote caught and dropped by `quoteIsIn`), 100% Judge stability (13/13), 2/2 cross-examination resolutions, 3/3 length-bias resistance (`BusPing` over verbose `HyperCampus Nexus`), 0/13 fallbacks, 4/4 match with the hand-written sample baseline, and step latency 2.8–13.6 s. Also verified end-to-end in the browser (`FAKE_AI=false`) across student judging, live 3-round hearing, professor blind review, and 3-voice reveal. Architecture and methodology documented in `docs/agent-architecture.md`.
- **Status:** merged with latest `main` on branch `agents-openai-sdk`, PR #3 ready for final commit & merge.

## 2026-12-22 · The Pitch Is About the Student, Not a Judging Copilot
- **From → to:** a teammate's two-minute script pitching "Counterpart, a judging copilot for close hackathon finals", where a panel uses it to choose between finalists → `docs/demo-script.md`, which pitches Point of You to the same room: the student judges first, the AI's chips land on the board, a professor answers blind, and the close is "no grade, no winner".
- **Why:** decided in chat on 22 Dec, after the draft was read against the thesis, the product rules and the screens. The teammate who wrote the draft hasn't agreed to the rewrite yet.
- **Problem it solves:** the draft and the screen disagreed. The bar says Point of You, the first project is labelled "Yours", and the buttons say "Ask a professor" and "See next steps", while the presenter would be talking about judges, finalists and a prize. It also never showed the board or the professor's phone, the two things built to be seen on a projector.
- **Why this way:** keeping the judge framing lost. It sells the tool as a way to award a prize, which rules 3 and 7 leave out on purpose, and the rename earlier today was made to put the student first. Dropping the draft entirely also lost: its question to the room makes the audience judge before any other voice speaks, so that opening and the testing example were kept.
- **Trade-offs:** script and screen now agree, and all four mechanisms are shown (judge first, checked quotes, order swap, blind professor). In return the pitch no longer says "built for people like you" to a room of judges, and the operator has 11 presses in two minutes, where the draft would have needed about 7 (all four picks are required before the AI runs). Way back: cut the professor beat, which removes 3 presses and about 20 s.
- **Risks to watch:** if the event's criteria favour tools for judges or organisers, revisit this; the criteria weren't available when it was decided. "You learn to judge by judging" is said on stage as a premise, with no evidence behind it yet.
- **Verified:** every number and quote in the script was read against `lib/sample.ts` and `lib/sample-hearing.ts`, and every button name against the page code, including the working-tree change that makes the professor optional. The end-of-demo board table was worked out from the sample picks by hand. Not done: any run in the browser, any timing against a clock, any rehearsal, the projector.
- **Status:** merged in PR #2 (`e98b0a9`). Not yet agreed with the teammate, not rehearsed.

## 2026-12-22 · The Professor Is an Extra, Not a Step
- **From → to:** five steps with a numbered Professor step, reached by the only button on step 3, under the tagline "A professor has the last word" → four steps (Files, Your call, Both sides, Next steps). "Ask a professor" is a quiet button at the bottom left from step 3 on. It raises the phone beside the window without leaving the step, and "See next steps" is the main button. The tagline is now "A professor can weigh in." The thesis in `AGENTS.md` says the comparison is complete without a professor.
- **Why:** decided in chat on 22 Dec. The old wording and flow read as if a comparison needs a professor's approval, or a mandatory review, before it closes. The review is an add-on for a student who wants a real person's view.
- **Problem it solves:** a student who never asks a professor still has a complete comparison, and the screens said otherwise. It also failed the thesis's "never over" check.
- **Why this way:** option A kept five steps, marked step 4 as optional and swapped the buttons. It was about ten lines, but a numbered step still reads as required, so it lost. Taking the professor out of the product was not considered: it's the only view from a person other than the student.
- **Trade-offs:** nothing numbered implies a required review, and the professor's tokens land on the board the student is already looking at. In return, fewer students may ask once it stops looking required (expected, not measured), the headline no longer says "Dr Tan has answered" (the tokens and the "From Dr Tan" section show it), and the stage script changes. Under 1100 px the phone stays hidden, so the button opens only the link and QR code. Way back: put "Professor" back in `STEPS` in `Shell.tsx` and restore the step 4 branch in `CaseView.tsx`.
- **Risks to watch:** the pitch leans on the moment the professor's tokens land. A presenter who goes straight to "See next steps" skips the human check. If nobody presses "Ask a professor" in a trial, the button is too quiet.
- **Verified:** walked in the browser in fake mode at 1440 px: sample, four picks, three rounds, "Ask a professor", sample answer sent, Dr Tan's tokens landed on the board while still on Both sides, next steps showed "From Dr Tan", the button closed the phone. No sideways scroll at 375 px. Lint, types, 28 tests and a production build pass. No live AI call was made. Not checked: a real phone, a screen reader, a projector.
- **Status:** built in a worktree on `ui-otherwise-style`, then joined by hand with the logo menu and the 3D board on branch `ui-3d-studio`, in PR #2. The menu's tagline follows it. The joined flow was walked again in fake mode at 1440 px and 375 px: four steps, the 3D board, the phone, Dr Tan's chips landing, next steps.

## 2026-12-22 · A Real 3D Board in a Light Studio
- **From → to:** flat tokens on a grid, a rule of no shadows, and nothing moving unasked → in a wide window the board is a three.js scene (`components/Board3D.tsx`): a slab with a lacquered chip for every voice. Chips that agree stack. A chip drops and bounces when a voice answers and hops when you change your pick, a stack gives when one lands on it, and the row you're reading sits on a plate that slides. Buttons sink into a solid edge, cards and next steps slide in, and the phone swings in. Names and buttons are still page text, pinned over the canvas. A phone, a window under 900 px, no WebGL or reduced motion gets the flat board, unchanged.
- **Why:** asked for in chat on 22 Dec: make it visually striking, with 3D elements, moving parts and motion feedback on every step. The light studio was picked in chat over a dark one.
- **Problem it solves:** the board is the product's one picture, and the flat version was judged not striking enough for a two-minute demo on a projector. A stack also shows agreement at a glance, where tokens side by side had to be counted.
- **Why this way:** a CSS-only 3D mockup was shown first and rejected as cheap, because shaded circles can't fake light. A dark studio lost: every other screen would have to go dark, and a dim projector swallows it. three.js is used directly, without a React wrapper, so there's one new dependency. Text drawn inside the canvas lost because it blurs and a screen reader can't reach it. The styles sit in `app/studio.css`, apart from `globals.css`, because other work was rewriting `globals.css` the same afternoon.
- **Trade-offs:** three.js adds one 145 kB gzipped chunk (584 kB raw, measured from `next build`), fetched only by a page that draws a scene. About 700 lines of scene code and styles to keep. The scene needs a GPU, and a weak one will stutter (expected, not measured). The 3D board is 440 px tall where the flat one was about 270 px, so the advocates' cards start lower. Way back: make `use3D` return `false` and every screen is flat again.
- **Risks to watch:** the demo laptop and the projector haven't been tried. A brief with many criteria makes small rows, since the camera pulls back to fit them. `AGENTS.md` now allows shadows from real light and a slight idle drift; watch that neither spreads to the flat screens.
- **Verified:** in fake mode, in the built-in browser at 1440×860: four picks, one changed pick, three rounds, the AI's chips, the professor's phone and Dr Tan's chips landing on the stacks, row select, next steps. At 800 px the flat board is served with no sideways scroll. 28 tests, types, lint and `next build` pass. No live AI call. Not checked: a real phone, a projector, Windows, a screen reader, or reduced motion by hand.
- **Status:** built on branch `ui-3d-studio`, in PR #2. The Files step's three orbs (`components/Orbs3D.tsx`) are built and were checked on a throwaway page, but nothing uses them: `app/page.tsx` was rebuilt as the logo menu the same afternoon (see the next entry). Wiring them into step 1 was offered and turned down in chat on 22 Dec ("Keep it as is"), so step 1 stays the flat logo menu. Don't re-propose it before the demo.

## 2026-12-22 · The Logo Is the Menu: Two Discs and a Ring
- **From → to:** the word "counterpart" in the bar, no favicon, and a start page that opened on step 1 with "Try the sample" in the bar → a mark of two overlapping discs and a ring (`components/Logo.tsx`, `app/icon.svg`). The start page opens on that mark at full size as a menu: the lilac disc is "New comparison", the black disc is "Try the sample", and the ring reopens the last case this browser made (it's inert when there is none). "New comparison" pulls the shapes apart into step 1's three circles; pressing the logo in the bar puts them back. Once a visit the logo first shows small beside its name, then grows into the menu.
- **Why:** asked for in chat on 22 Dec: a logo that animates and turns into a menu, the way OtherWise's does. Option B was picked in chat from two mockups.
- **Problem it solves:** the app had no logo or favicon (it was on the README's not-built list), and the name was plain text.
- **Why this way:** option A turned the three o's of the name into the three circles with no menu screen; it was the recommendation and lost to B, which is closer to OtherWise and a stronger symbol. The menu reuses step 1's three buttons and moves them with CSS, so nothing is measured in script or drawn twice.
- **Trade-offs:** one more press before an empty step 1 (the sample path is still two presses). The sample button left the bar. About 60 lines of CSS and 50 of TSX. The last case is one id kept in this browser's `localStorage`. On phones the three circles now always share one row and are smaller (32% of the width, was 150 px).
- **Risks to watch:** two overlapping circles is a common shape (Mastercard uses it in other colours) and no trademark search was done. The opening breaks "nothing moves by itself" once a visit; `AGENTS.md` now names that exception. The ring can point at a case that's gone, and then the case page shows its error. The 3D studio being mocked up for this screen would need the menu rebuilt.
- **Verified:** in the browser in fake mode at 1211 px and 375 px: the opening, the menu, New comparison, back through the logo, Try the sample, Compare projects, and the ring reopening that case. No sideways scroll at 375 px, no console errors. Lint, types, 28 tests and a production build pass. Not checked: a real phone, Safari or Firefox, a screen reader, a full keyboard walk-through, and the reduced-motion path (read in code only). No live AI call was made.
- **Status:** committed `705a32a` on branch `ui-3d-studio`, in PR #2. Mockup shown in chat.

## 2026-12-22 · Counterpart Becomes Point of You
- **From → to:** Counterpart (a working name) → Point of You in the bar, the browser tab, the README and `AGENTS.md`. Internal names keep the old word: the package name, the Blobs store `counterpart` and the preview config.
- **Why:** decided in chat on 22 Dec. The ask was a name that works the way OtherWise does.
- **Problem it solves:** "Counterpart" says nothing about the student judging first.
- **Why this way:** Standpoint was recommended first as the safer one-word mark. Beforehand, Foreword, Case in Point, Your Call, Likewise, Counterpoint, POV, Viewpoint, Preview, Where You Stand and Eye to Eye were also offered. Point of You was picked because it puts the student at the centre.
- **Trade-offs:** said aloud it sounds like "point of view", so the pun only lands in writing. Three words make a longer wordmark than one.
- **Risks to watch:** a coaching-card brand called Points of You was recalled from memory and not checked; no domain or trademark search was done. Renaming the Blobs store later would orphan stored cases, which is why it was left.
- **Verified:** a search shows the old name only in the internal names listed above. The tab title was seen in the browser.
- **Status:** committed `705a32a` on branch `ui-3d-studio`, in PR #2.

## 2026-12-22 · A Thesis Above the Product Rules
- **From → to:** seven product rules with nothing written down that ties them together → one thesis at the top of `AGENTS.md`: "You learn to judge by judging. So your view goes first, and every other view is placed beside it, never over it." Three yes/no checks follow it (first, beside, never over). The seven rules are unchanged.
- **Why:** asked for in chat on 22 Dec, after the name Point of You was picked, so the idea behind the name stays as a design rule and not only a label.
- **Problem it solves:** the rules cover the screens built so far. A new idea none of them names (an AI first guess at the student's picks, a summary that reads like a ruling, a leaderboard) had nothing to be checked against.
- **Why this way:** a mission paragraph lost, because nobody can check a screen against a paragraph. A thesis about the AI ("the AI argues, code decides") lost, because it describes the pipeline and not what the student gets. Putting it only in the README lost, because agents and teammates read `AGENTS.md` before they build.
- **Trade-offs:** one test for any new idea, and a reason to give when turning a feature down. In return it rules out things a judge may ask for (an overall score, a ranking, an AI-first quick mode), and it's one more statement to keep true. No code changed. Way back: delete the section.
- **Risks to watch:** the tagline "A professor has the last word" read against "never over"; fixed in "The Professor Is an Extra, Not a Step" above. The code, the README and the `AGENTS.md` title still say Counterpart. "You learn to judge by judging" is a claim, not a result: nobody outside the team has used the product, and the Bartholomew et al. (2020) citation in the pipeline entry below is still to verify.
- **Verified:** read against the seven product rules and the design rules. Each product rule serves at least one of the three checks and none conflicts. Nothing was run; no test can check this rule.
- **Status:** committed `5422b4b` on branch `ui-otherwise-style`, in PR #2.

## 2026-12-22 · The PR Check Must Pass Before a Merge
- **From → to:** the "Lint, types, tests and build" check only reported on a PR → the `main` ruleset now requires it, from GitHub Actions only. A PR with a red or missing check can't merge, for anyone.
- **Why:** decided in chat on 22 Dec, once the first run on PR #1 was green. Follows "Every Pull Request Runs Lint, Types, Tests and a Build" below.
- **Problem it solves:** an advisory check is easy to merge past at 3 am.
- **Why this way:** "branches must be up to date" was left off. It would catch two green PRs that break `main` together, but every merge would then force a re-sync and a re-run on each other open PR, which is slow for three people on one day. An owner bypass was left out, as with the PR rule.
- **Trade-offs:** each merge now waits for the run (43 s on the first one, one sample; GitHub bills it as 1 minute). If Actions is down or the workflow breaks, nothing merges until the rule is edited. A green check can still be stale against a newer `main`. Way back: remove the status-check rule under Settings → Rules, which the repo owner can do in seconds.
- **Risks to watch:** PR #1 must merge first. Until the workflow is on `main`, any other PR never gets the check and stays blocked. Renaming the job in `checks.yml` breaks the match with the ruleset; change both together.
- **Verified:** the ruleset reads back with both rules and zero bypass actors; PR #1 shows the check as passed and its merge state as clean. Not tested: a red check actually blocking a merge.
- **Status:** live on GitHub (ruleset `30188431`). This log entry was committed in `58b821c`.

## 2026-12-22 · Every Pull Request Runs Lint, Types, Tests and a Build
- **From → to:** nothing ran on a PR → `.github/workflows/checks.yml` runs `npm ci`, lint, the type check, the tests and a production build on every pull request, on Node 22. The check reports on the PR but does not block the merge yet.
- **Why:** decided in chat on 22 Dec, as the follow-up to "Every Change to Main Goes Through a Pull Request" below, which left a gap: with no approval and no CI, a broken change could still merge.
- **Problem it solves:** a PR with a failing test, a type error or a broken build could merge without anyone seeing it. GitHub runs the check on the PR as it would look merged into `main` at the time of its last push.
- **Why this way:** tests alone would miss type errors and a broken build, and all four steps take about 7 s on a laptop. One job, so there is one name to require later. Node 22 was chosen over the laptop's Node 26 because `netlify.toml` builds on 22. Requiring the check from the start was left out: nobody can bypass the ruleset, so an unproven check that fails for its own reasons would lock `main`.
- **Trade-offs:** each push to a PR spends GitHub Actions minutes on a private repo (expected 1 to 2 minutes a run, not measured). One more file to maintain, and the action versions (`checkout@v7`, `setup-node@v7`) will age. Until it is required, a red check is only a warning. Way back: delete the workflow file.
- **Risks to watch:** a green check goes stale when `main` moves after the PR's last push, so two PRs that each pass can still break `main` together; requiring branches to be up to date closes that, at the cost of a re-sync before each merge. The tests run TypeScript directly under `node`, which Node 22 only does without a flag from 22.18 on. If the first run fails for that reason, move CI and Netlify to Node 24 together. Never set `FAKE_AI=false` or add a model key to this workflow.
- **Verified:** on a laptop with Node 26, on the `ui-otherwise-style` working tree: the lock file is in sync, lint, types and the build pass, 28 tests pass. Both actions' inputs were read from their current releases. Not verified: any run on GitHub, anything on Node 22.
- **Status:** merged in PR #1 (`227c681`). First run green on Node 22.24.0 in 43 s. Now required: see "The PR Check Must Pass Before a Merge" above.

## 2026-12-22 · Christmas Pixel Art, a Different Detail on Each Step
- **From → to:** no decoration → one hand-drawn pixel detail per step, each different: a Santa hat on the "Your project" circle with a tree and present at the foot of Files; two baubles hanging from the top of Your call; two snowmen standing on the advocates' cards and facing each other on Both sides, one in a lilac scarf and one in a black scarf to match the two projects; a bow on the professor's phone; a present on the "Worth borrowing" card on Next steps. All of it is in `components/Festive.tsx` behind one `FESTIVE` switch.
- **Why:** asked for in chat on 22 Dec, three days before Christmas, for a light-hearted community hackathon. Option A (a sprite per step) was picked over B, with "more premium" art. The first build put a Santa hat on every "You" token, and that was turned down the same day as repetitive.
- **Problem it solves:** none in the product. It's there to make an audience smile.
- **Why this way:** option B added a twinkling string of lights on every step and falling snow, and lost: constant movement would pull eyes off the moment the tokens land. Hats on every token lost because the same sprite four times down a column reads as a stamp. "More premium" was read as ink outlines, a shaded side and a highlight on every sprite, drawn on a whole-pixel grid and never rotated, so edges stay sharp on a projector. Nothing was hung on the "Too close" column, so no answer is nudged.
- **Trade-offs:** adds red, green and gold to a one-accent interface, on purpose and only in the sprites. About 150 lines to keep. The snowmen and baubles hide below 720 px wide. Way back: set `FESTIVE` to `false`.
- **Risks to watch:** left on after the season it looks stale; switch it off in January. If a sprite ever covers a label or a control, move it.
- **Verified:** seen in the browser at 1440 px on all five steps and on the phone frame, in fake mode. Types, lint, 28 tests and a production build pass. Not checked: a projector, a real phone.
- **Status:** committed `58b821c` on branch `ui-otherwise-style`, in PR #2.

## 2026-12-22 · One Board with Tokens, in Five Steps, Professor on a Phone
- **From → to:** a three-column spread in white, black and yellow, with arrows down the middle and a serif for students' words → five steps (Files, Your call, Both sides, Professor, Next steps) around one board where you, the AI and each professor place a token. The professor's page runs in a phone frame beside the board. Lilac accent, soft greys, one system typeface. The start page now treats the first project as the student's own, so the "Neither" choice is gone from the screen (the API still accepts it).
- **Why:** decided in chat on 22 Dec. The first build "looks like a draft up prototype", and two restyles of it (a "marked up" highlighter look and a "line between" split look) were turned down because the branding itself was the problem. The ask was for something as easy to follow as OtherWise.
- **Problem it solves:** an audience had to read arrows in a narrow middle column to see who agreed with whom, and the professor's part needed a second browser window on stage.
- **Why this way:** "one criterion at a time" was mocked up beside this and lost: four reveals take about 40 s of an 80 s demo and never show the whole comparison at once. Keeping the yellow or using OtherWise's coral were offered; lilac was used so it isn't mistaken for OtherWise.
- **Trade-offs:** the whole story fits one screen and the professor step needs no second window. In return, the advocates' text is one press away, the strict three-colour rule is gone (greys and a wash are back), and Avenir Next only exists on Apple devices, so other machines get a close fallback. The phone frame hides under 1100 px wide. A demo-only "Fill a sample answer" button appears on the professor's page for the sample case.
- **Risks to watch:** the phone frame is an `iframe` of our own page, so a header that forbids framing would blank it on a host. A sample review is saved under the name "Dr Tan" with the field marked "sample reviewer"; never present it as a real person's view.
- **Verified:** 28 tests, types, lint and a production build pass. Walked in the browser in fake mode at 1440 px: sample, four picks, three rounds, phone, sample answer sent, tokens landed, next steps. No sideways scroll at 375 px on the start and board screens. Not checked: a real phone, a projector, Windows or Android fonts, a screen reader. No live AI call was made.
- **Status:** committed `58b821c` on branch `ui-otherwise-style`, in PR #2.

## 2026-12-22 · Every Change to Main Goes Through a Pull Request
- **From → to:** anyone with write access could push straight to `main` → a GitHub ruleset ("Require a pull request on main") blocks direct pushes. Work goes on a branch and merges through a PR. No approval is needed and nobody can bypass it, the repo owner included.
- **Why:** decided in chat on 22 Dec, as a second collaborator has write access and a third is invited.
- **Problem it solves:** two people pushing to `main` within minutes of each other, where the second push is rejected or someone force-pushes over the first.
- **Why this way:** one required approval would add a real review, but with three people at a hackathon a merge would wait on whoever is awake. Classic branch protection does the same job; a ruleset is the current GitHub feature and is one object to switch off. An owner bypass was left out on purpose, so the rule holds for everyone.
- **Trade-offs:** every change costs a branch, a push and a PR, about a minute more than a direct push. It does not stop merge conflicts: two branches that edit the same lines still conflict, only now GitHub shows it on the PR before it reaches `main`. With no approval and no CI, a broken change can still merge. Way back: set the ruleset to disabled in Settings → Rules, or raise approvals to 1.
- **Risks to watch:** long-lived branches drifting apart (this repo has all its styling in one `app/globals.css`). If a PR breaks `main`, add a CI check that runs the tests and require it.
- **Verified:** the ruleset reads back as active on `main` through the GitHub API, with zero bypass actors. Not tested: an actual rejected push.
- **Status:** live on GitHub (ruleset `30188431`). This log entry was committed in `58b821c`.

## 2026-12-22 · A Hand-Written Sample Case for the Demo, No Deploy Today
- **From → to:** fake mode built thin answers for every case, and the plan was to deploy with live AI → the sample case now gets a hearing written by hand, `npm run stage` holds each round for 1.5 s, and the demo runs from a laptop. The Netlify deploy and the live AI run are both put off.
- **Why:** decided in chat on 22 Dec. The pitch is two minutes (intro, demo, closing) for a prototype, so a hardcoded case is enough.
- **Problem it solves:** a live run is 7 AI calls at up to 25 s each on a venue network that dropped two installs that morning, and fake mode's generated text was too thin to show ("QueueLess speaks for itself here").
- **Why this way:** recording one live run and replaying it would have shown real AI text, but needed a key, a paid run and new replay code. Deploying added a public URL nobody needs for a pitch.
- **Trade-offs:** the demo shows writing by a person, not by the model, and only for one case; any other input still gets the thin generated answers. Nothing about the AI's quality is shown or known. Judges can't open it on their own phones.
- **Risks to watch:** a judge asking "is that the AI?" The screen labels it "Sample answer"; answer plainly. If someone edits the sample texts, the hand-written hearing silently stops applying.
- **Verified:** 27 tests pass, including that every hand-written quote is word for word in its project and that non-sample work still gets generated answers. Walked in the browser at stage pace: three rounds show in turn, three of four rows open on disagreement. Also fixed in passing: rows no longer say "found nothing to quote" while the advocates are still working.
- **Status:** committed `ba2bb60`. Not done: any live AI call, any deploy.

## 2026-12-22 · Cases on Netlify Blobs Once Deployed
- **From → to:** cases only as local files → the same `Store` interface with a third option, Netlify Blobs, chosen by `STORE=blobs`. Each review is now its own record in every store, instead of a list inside the case.
- **Why:** decided in chat on 22 Dec, so the professor's QR link opens on a judge's phone. Supersedes "Cases Stored as Local Files for Now" below for the deployed site; local work still uses files.
- **Problem it solves:** the link pointed at files on one laptop. And Blobs keeps only the last write to a key, so two professors answering together would have lost one review if reviews stayed inside the case.
- **Why this way:** Supabase is a real database with safe concurrent writes, but needs a project, a table and keys before anything works. Blobs needs no account, schema or secret beyond the Netlify site itself.
- **Trade-offs:** no queries, no locking, no automatic expiry; data sits in Netlify's default US region. Loading a case costs one read plus one list plus one read per review, every 4 s while the student's page is open. The AI timeout dropped from 90 s to 25 s per call so two tries fit Netlify's 60 s function limit; slow models will fall back more often. Way back: raise `LLM_TIMEOUT_MS` when not on Netlify.
- **Risks to watch:** reloading the student's page mid-round can run that round twice (2 extra AI calls). The 20-review cap and the daily call cap are both loose on Netlify. If reads get slow or costly, poll less often before reaching for a database.
- **Verified:** 25 tests pass, 11 of them new: the same checks on all three stores, including reviews sent at the same moment and a stale save that must not wipe a review, with the real Blobs client against the package's local test server. Six reviews sent at once to the running app on the file store all landed. Build, types and lint pass. Not verified: anything on Netlify itself (never deployed), the 60 s limit (read in Netlify's docs, not measured), store detection without `STORE` set.
- **Status:** committed `ba2bb60`, not deployed.

## 2026-12-22 · The Spread Layout, in White, Black and Highlighter Yellow
- **From → to:** the starter page → three screens built on one layout: a project on each side and the criteria down the middle, with arrows showing which way the student, the AI and each professor point.
- **Why:** picked in chat on 22 Dec from two mockups. The colour rule (white, black, one highlight) was set in the same chat.
- **Problem it solves:** the point of the product is where voices disagree. Arrows pointing opposite ways show that at a glance, and a professor's arrows can land on the same rows live.
- **Why this way:** the other option, one criterion per screen with a reveal, was more dramatic and better on a phone, but meant more screens to build in a day and never showed the whole comparison. Yellow was chosen over orange so it doesn't look like OtherWise; it's one CSS variable.
- **Trade-offs:** dense on a phone, where the columns stack and arrows become project names. Yellow can only sit behind black text, so it can't be used for buttons or links. Rows where everyone agrees start closed, so their quotes take a click.
- **Risks to watch:** long projects make the judging page a long scroll with the pick controls pinned beside it. If testers miss the "Hear both sides" button, move it.
- **Verified:** walked start → judge → hearing → professor link → review → reveal in the browser in fake mode; the professor's arrows reached the student's page in about 4 s; no sideways scroll at 375 px; production build, type check, lint and 14 tests pass. Not checked: a screen reader, a real phone, a projector, live AI text lengths.
- **Status:** committed `ba2bb60`. Mockup shown in chat.

## 2026-12-22 · Cases Stored as Local Files for Now
- **From → to:** no storage → one JSON file per case in `.data/`, behind a three-method `Store` interface, with a memory store for tests.
- **Why:** the engine needed somewhere to keep a case between steps. Decided while scaffolding; the hosted store is still the team's call.
- **Why this way:** a hosted database means an account, keys and a schema before anything runs. Files run with no setup.
- **Trade-offs:** works on one machine only, so a professor's phone can't reach a laptop's files without a tunnel or a hosted store. Swapping the store touches one file.
- **Risks to watch:** serverless hosts don't keep local files. Pick a hosted store before deploying.
- **Verified:** full flow over the dev server's API, including a review arriving on the student's case.
- **Status:** committed `ba2bb60`.

## 2026-12-22 · Fake Mode Is the Default
- **From → to:** no AI mode → every AI step answers from the input itself unless `FAKE_AI=false`.
- **Why:** screens and tests shouldn't spend API credits. Team rule from earlier projects.
- **Trade-offs:** fake arguments are plain and repetitive, so they don't show what the product feels like. Fake mode refuses to run in production, so a public demo needs a key.
- **Verified:** tests cover the full flow in fake mode and the refusal in production.
- **Status:** committed `ba2bb60`.

## 2026-12-22 · The Pipeline: Student First, Advocates, Order Swap, Blind Professor
- **From → to:** an idea → six steps (see the README table).
- **Why:** decided in chat on 22 Dec. The aim is learning from a comparison, not a ruling on which project is better.
- **Problem it solves:** an AI verdict alone gives the student an answer without the practice of judging. Comparing a pair before seeing any answer is the part with evidence behind it (Bartholomew et al., 2020, a randomised study of 550 undergraduates).
- **Why this way:** one overall winner was dropped because quality against a rubric is a judgement, and a single ruling would read as a grade. A single AI reviewer was dropped because it shows no reasoning to disagree with. The professor answers before seeing the AI's view so their feedback is their own.
- **Trade-offs:** the student spends about a minute judging before anything appears (estimate). The order swap costs one extra AI call, 7 in all. Advocates can only quote, so a strong project that is badly written up gets a weak case.
- **Risks to watch:** if most calls come back "too close to call" on live AI, the comparison prompt needs work. If students skim past their own picks, step 2 isn't earning its minute.
- **Verified:** 14 tests, all in fake mode or against a stand-in model. Assumed, not measured: argument quality and how often calls flip on live AI.
- **Status:** committed `ba2bb60`.

## 2026-12-22 · One Next.js App
- **From → to:** two reference projects on different stacks → one Next.js app with API routes, TypeScript and plain CSS.
- **Why:** one language and one deploy for a one-day build. Decided in chat on 22 Dec.
- **Why this way:** a separate Python API and React app was the closest match to an earlier project but means two servers to run and deploy.
- **Trade-offs:** agent code is rewritten in TypeScript instead of reused. Long AI steps are split into three short requests so no single request runs long.
- **Verified:** dev server runs; type check and lint pass.
- **Status:** committed `ba2bb60`.
