# Point of You: Rules for Coding Agents

Read `README.md` first for what the product does and how the pipeline runs.

## The Thesis

> **You learn to judge by judging.** So your view goes first, and every other view is placed beside it, never over it.

This is what the name Point of You means: the point of view that matters here is yours. The AI is there to test your view, with quotes you can check. A professor is an extra: the student asks for one only if they want a real person's view, and the comparison is complete without it. Neither replaces the student's view, and nothing waits on a professor's approval.

Ask three questions of any new screen, prompt, label or feature. Each needs a yes.

1. **First.** Does the student still commit to a view before any other voice speaks?
2. **Beside.** Is every other view shown next to the student's, with its author and its evidence, so the student can compare them?
3. **Never over.** Does the student still make the final call, with no grade, rank, total or winner settling it for them?

The seven product rules below are how the thesis is kept today. When a rule doesn't cover a case, go back to the thesis. A change that breaks the thesis needs a decision-log entry that says so, not a quiet exception.

## The Product Rules

Check every screen, prompt and label against these before calling it done.

1. **The student judges first.** No AI output is shown, or generated, before the student has picked a side on every criterion. `runStep` enforces this; don't work around it.
2. **Every claim shows its quote.** An advocate's point appears with the words it quotes from the project. Never show a claim without one.
3. **No grades, no overall winner.** The upper hand is per criterion. Never add a score, a percentage, a total or a "winner" banner.
4. **"Too close to call" is a real answer.** Show it as plainly as a win. Don't hide it or nudge it to a side.
5. **The professor answers blind.** The review page shows only the brief, the criteria and both projects until the professor has submitted. `reviewerView` enforces this.
6. **Say who wrote it.** AI text is labelled as AI. Text with `source: "fake"` or `"fallback"` is labelled as such. A professor's words are shown under their name.
7. **Kind and specific.** Feedback names something the student did and one thing to do next. Never rank students.

## Paid AI Calls

- UI work, previews, screenshots and tests run in fake mode (`FAKE_AI` unset or `true`). Never set `FAKE_AI=false` to build a screen.
- Fake mode refuses to run in production. The one exception is a demo site that sets `SAMPLE_SITE=true` on purpose: it answers with samples, labelled as samples, and never calls a model. Don't add another way in.
- Only `lib/llm.ts` may call a model. Tests stub `fetch`; they never use a real key.
- Never commit `.env.local` or any key.

## Design Rules

- One ink, one accent and soft greys, set once as CSS variables in `app/globals.css`: `--ink`, `--soft`, `--line`, `--wash`, `--stage`, `--accent`, `--accent-wash`. No second accent and no gradients. Shadows come only from real light in a 3D scene, and from the solid edge a button sinks into when pressed.
- The accent means "you": your tokens, your project's dot, the step you're on, the answer you pressed. Its pale wash sits behind words quoted from a project. Black is the AI and the other project. An outlined token is a professor.
- One typeface, the system stack that starts with Avenir Next. No web fonts, so the page looks right with no network.
- One job per screen, in four steps: Files, Your call, Both sides, Next steps. The stepper in `Shell` shows where you are. Before step 1 the start page shows the logo as a menu.
- A professor is never a step. "Ask a professor" is a button the student may press from step 3 on, and no step waits for an answer. Don't number it, and don't put it on the only way forward.
- Agreement is shown by position: tokens on the board sit together or apart. Don't add a sentence that says who agreed with whom.
- Rounded cards (16 px), rounded buttons (12 px), round tokens and drop circles.
- Motion answers an action: a chip drops when a voice answers and hops when you change your pick, a stack gives when a chip lands on it, a disc leans in when its advocate speaks, a line's key words fly under that disc when you press Next, the phone swings in when you ask a professor. Two things move unasked: the logo opens into the menu once a visit, and a 3D scene drifts slightly with the pointer so it reads as an object. `prefers-reduced-motion` turns it all off and swaps each 3D scene for its flat version.
- 3D scenes are drawn with three.js. `components/three/studio.ts` is the one studio (light, reflections, shadows) every scene is shot in, and `use3D` picks between a scene and its flat version (wide window, WebGL, motion allowed). A scene draws objects only: every word and every button stays page text pinned over the canvas, so it's sharp, works by keyboard and is read by a screen reader. Every scene has a flat version that shows the same thing. In a scene lilac is still you, black is the AI and the other project, and a white chip with a black ring is a professor. Chips that agree stack. `components/Board3D.tsx` is the board; `components/Orbs3D.tsx` is step 1's three circles as orbs, built and not yet used. Their styles, and the motion that goes with them, are in `app/studio.css`: the one stylesheet besides `globals.css`.
- The logo is two discs and a ring (`components/Logo.tsx`, `app/icon.svg`): lilac is your project, black is the other one, the ring is the brief. The start page draws the same shapes at full size, where each is a button, so change the two together.
- Icons come from one outline set (Lucide). Never use emoji as icons.
- Christmas pixel art lives in `components/Festive.tsx` and is the one place other colours are allowed. It's decoration only (`aria-hidden`, no meaning), each step gets one detail of its own (don't repeat a sprite across a screen), each sprite sits on the thing it decorates, and it's never rotated or scaled by a fraction. A sprite never animates, though it travels with the card it sits on. Set `FESTIVE` to `false` to remove all of it.
- The AI's waits use one loader, `Thinking` in `components/Thinking.tsx`: the logo, taken apart. Your project (lilac), the other one (ink) and the brief (the ring) spin as three dots, then close into the mark and open again. It sits beside one line that names the round the AI is on, and the line goes when the last round is back; don't list the rounds. It isn't a sprite: it shows state, takes no festive colour, and `FESTIVE` doesn't change it.
- Let the layout explain itself. Don't add helper text that repeats what a control already shows.
- Sentence case for labels and buttons. Buttons say what happens: "Compare projects", not "Submit".
- Works by keyboard, shows focus, and fits 375 px wide. The professor's page is built for a phone first.

## Code Rules

- `lib/` holds all logic and must run under plain `node` (the tests do). Use relative imports with the `.ts` extension, `import type` for types, and no enums.
- Routes in `app/api/` stay thin: read the body, call one function in `lib/cases.ts`, return it.
- Student text is untrusted. It goes to the model as data inside JSON, never pasted into instructions.
- Add a test in `lib/*.test.ts` for any rule you add to the pipeline. A test should be able to fail.
- Log every decision that changes behaviour in `docs/decision-log.md`, newest first.
- Don't write commit messages with AI attribution lines.

## Storage Rules

- Three stores behind one interface in `lib/store.ts`: files (local), memory (tests), Netlify Blobs (`lib/store-blobs.ts`, deployed). `lib/store.test.ts` runs the same checks on all three; a new store must pass them.
- Blobs has no locking: the last write wins. Never read a record, change it and write it back where two people could do so at once. That's why each review is its own record. Don't add counters or shared lists on a blob key.
- Restart the dev server after changing the `Store` interface. It keeps the old store object across reloads.

## Where the Screens Live

- `components/Shell.tsx`: the window, the wordmark, the four-step stepper, and the slot beside the window for the phone.
- `components/Rounds.tsx`: the hearing played out. The logo's two discs are the two advocates: one speaks at a time, each line shows its quote and who wrote it, and nobody wins. A line waits for Next. Its key words (`keys`, marked only if they're in the line word for word) then collect under the advocate who said them: lilac wash for a project's own words, grey for the advocate's. A line with no keys keeps its whole quote. No counts on the piles. It ends with the AI's chip beside the student's on one criterion, then the board takes over.
- `components/Board.tsx`: `Board` (one row per criterion, one column per answer, a token per voice) and `Detail` (both advocates' quotes and the AI's call for one criterion). The student's and the professor's pages both use them.
- `app/page.tsx`: the logo menu, then step 1. The menu's two discs and ring are the same three buttons as step 1's drop circles; the `.zone` class (`intro`, `menu`, `files`) moves them. `app/case/[id]/CaseView.tsx`: steps 2 to 4, the second look (keep or change, on each row where the AI differed, asked once before step 4; `saveSecondLook` keeps the first picks untouched), and the "Ask a professor" button. `app/review/[key]/ReviewView.tsx`: the professor's page.
- `components/DemoFill.tsx`: the dashed F in the bar, a demo helper. It fills the screen it's on (step 1, step 2, the professor's page), only what's empty, and shows in fake mode only. A new screen with boxes to fill passes it an `onFill`.
- When the student asks a professor, the professor's real page runs in a phone frame beside the window (an `iframe` of `/review/:key`), so one screen shows both people.
- All styling is in `app/globals.css`. There are no CSS modules and no Tailwind.

## Good Next Tasks

1. Run one live case (`FAKE_AI=false`) and read every argument by hand. Ask a teammate before spending.
2. Deploy to Netlify with `STORE=blobs` and open the professor's link on a phone. The store is written and tested locally, never yet on Netlify.
3. Read `.pdf` and `.docx` uploads into text on the server.
4. Remove names and student IDs from uploads before any AI step.
5. More demo cases. The sample one is hand-written in `lib/sample-hearing.ts`; every quote in it must be word for word from `lib/sample.ts` (a test checks).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
