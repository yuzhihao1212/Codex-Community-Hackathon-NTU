# Counterpart: Rules for Coding Agents

Read `README.md` first for what the product does and how the pipeline runs.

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
- Only `lib/llm.ts` may call a model. Tests stub `fetch`; they never use a real key.
- Never commit `.env.local` or any key.

## Design Rules

- Three colours only: white, black and one highlight colour, set once as CSS variables in `app/globals.css`. No greys, no second accent, no gradients or shadows. Show hierarchy with size, weight and 1 px black lines.
- The highlight colour has one meaning: words quoted from a project. Never use it on buttons, headings or decoration.
- Serif is for a student's own words (the project text and quotes from it). Everything else is sans.
- Buttons are pills; fields and notes are square.
- Arrows mean left project and right project, so on narrow screens, where the projects stack, show the project's name instead (`PickMark` does this).
- Icons come from one outline set (Lucide). Never use emoji as icons.
- Let the layout explain itself. Don't add helper text that repeats what a control already shows.
- Sentence case for labels and buttons. Buttons say what happens: "Compare projects", not "Submit".
- Works by keyboard, shows focus, and fits 375 px wide.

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

- `components/Spread.tsx`: `Judge` (both projects in full, picks down the spine) and `Board` (quotes, arrows, next steps). Both the student's and the professor's pages use them.
- `app/page.tsx`: the start form. `app/case/[id]/CaseView.tsx`: the student's page. `app/review/[key]/ReviewView.tsx`: the professor's page.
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
