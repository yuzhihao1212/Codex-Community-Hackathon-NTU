![Point of You: a lilac disc and a black disc overlap around a ring. You judge first, AI argues both sides, a professor can weigh in.](docs/screenshots/cover.svg)

# Point of You

**You judge first. AI argues both sides. A professor can weigh in.**
You learn to judge by judging, so your view goes first and every other view is placed beside it, never over it.

Built at the Codex Community Hackathon, Singapore, 22 Dec 2026.

*A hackathon prototype by [the Point of You team](#team). The brief, both projects, the AI answers and the professor in every screenshot are made up, and the screens label the answers as samples. [Status of the Numbers](#status-of-the-numbers) says what has and hasn't been run.*

| What you do | What the code holds to |
| --- | --- |
| Pick a side on **every criterion** before any advocate runs | A quote that isn't in the project, **word for word**, is removed |
| Keep or change each pick after hearing both sides | A call that flips when the projects swap places becomes **"too close to call"** |
| Ask a professor only if you want one | The professor sees **nothing but the brief and both projects** until they've answered |

Each rule on the right has a test in `lib/`; 31 tests pass, all on fake data or a stand-in model.

## A Quick Look

Select an image to view it full size. All nine screens, and how to retake them, are in [docs/screenshots](docs/screenshots/README.md).

<table width="100%">
  <tr>
    <td width="50%"><a href="docs/screenshots/03-your-call.png"><img src="docs/screenshots/03-your-call.png" alt="Step 2, Your call: both projects side by side above a board with one row per criterion, and a lilac You chip on each row."></a><br><b>1. Your call.</b> A side on every criterion, before any AI speaks.</td>
    <td width="50%"><a href="docs/screenshots/04-hearing.png"><img src="docs/screenshots/04-hearing.png" alt="Step 3, the hearing: a lilac disc for QueueLess and a black disc for ShelfShare, with one advocate's line and the words it quotes between them."></a><br><b>2. The hearing.</b> One advocate speaks at a time, and every line shows its quote.</td>
  </tr>
  <tr>
    <td><a href="docs/screenshots/05-board.png"><img src="docs/screenshots/05-board.png" alt="Step 3, the board: You and the AI differ on 2 of 4. Lilac You chips and black AI chips sit together on two rows and apart on two."></a><br><b>3. The board.</b> Chips that agree stack. Chips that don't sit apart.</td>
    <td><a href="docs/screenshots/07-professor.png"><img src="docs/screenshots/07-professor.png" alt="A professor's phone beside the board. The professor's outlined chips have landed on the board next to the student's and the AI's."></a><br><b>4. A professor, if you ask.</b> They answer on their phone, blind, and their chips land beside yours.</td>
  </tr>
  <tr>
    <td><a href="docs/screenshots/08-second-look.png"><img src="docs/screenshots/08-second-look.png" alt="After hearing both sides: a card for each row where the AI differed, with the quote against your pick and two buttons, keep or change."></a><br><b>5. A second look.</b> Keep your pick or change it, on each row where the AI differed.</td>
    <td><a href="docs/screenshots/09-next-steps.png"><img src="docs/screenshots/09-next-steps.png" alt="Step 4, What to do next: You changed 1 of 2 picks after hearing both sides, then one next step per criterion."></a><br><b>6. Next steps.</b> What you changed, and one thing to do next per criterion.</td>
  </tr>
</table>

The two-minute pitch runs from one file with the app recorded: download [`docs/slides/point-of-you-pitch.html`](docs/slides/point-of-you-pitch.html) (17 MB) and open it in Chrome. The spoken script is in [`docs/demo-script.md`](docs/demo-script.md).

## Try It Yourself in Five Minutes

No key, no account and no network after the install: the app starts in fake mode, and the sample case's answers are written by hand. You need Node 22 or newer and a window at least 1100 px wide.

```bash
git clone https://github.com/yuzhihao1212/Codex-Community-Hackathon-NTU.git
```

```bash
cd Codex-Community-Hackathon-NTU || exit 1
```

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000, then follow the sample from start to finish:

| # | Press | What you should see |
|---|---|---|
| 1 | The black disc, **Try the sample** | Step 1 with three filled circles: QueueLess (yours), the brief, ShelfShare |
| 2 | **Compare projects** | Step 2, "Which is stronger?": both projects above a board with four criteria |
| 3 | One circle on each of the four rows. Pick **QueueLess** for *Testing and evidence* | A lilac **You** chip on every row. This is your call, made before any AI speaks |
| 4 | **Hear both sides** | The hearing: two discs, one advocate speaking at a time, each line with the words it quotes |
| 5 | **Next** four times, then **See the board** (or **Skip to the board**) | "You and the AI differ on…": black **AI** chips beside yours. Together means you agree, apart means you don't |
| 6 | A criterion's row on the board | Under the board: both advocates' quotes for that row, then the AI's call and one next step |
| 7 | **Ask a professor**, bottom left. This one is optional | A phone opens beside the board with the professor's own page. It shows the brief and both projects, and no picks |
| 8 | In the phone: the dashed **F**, then **Send feedback** | The professor's outlined chips land on the board, and the phone now shows all three views |
| 9 | **Keep** or **Change to** on each card under "After hearing both sides" | A card for each row where the AI differed, with the quote against your pick |
| 10 | **See next steps**, bottom right | Step 4: what you changed, then one thing to do next on each criterion |

Things worth trying along the way:

- **Try to skip your call.** On step 2, press "Hear both sides" with a row left empty. It takes you to the row you missed and starts nothing: no advocate runs before you've judged.
- **Look for a grade.** There isn't one, on any screen. The upper hand is per criterion, and "too close" is a column of its own.
- **Bring your own text.** Press the logo, then the lilac disc, **New comparison**, and paste any brief and two projects. Fake mode builds its answers from your words, so the quotes are real but the arguments are plain. A live model needs a key; see [Fake Mode and Live AI](#fake-mode-and-live-ai).

Short on time? `npm run demo` prints the whole sample case in the terminal, and `npm test` runs the checks behind every rule above.

If something looks off: a dashed **F** in the top bar fills the screen you're on with sample answers, and pressing the logo takes you back to the menu. A case is saved in `.data/` on your machine and nowhere else.

## How It Works

![The pipeline: the AI reads the criteria from the brief, you judge first, two advocates argue and answer each other, the comparison runs twice with the projects swapped, and code decides what is kept. A professor joins only if you ask.](docs/pipeline.svg)

| Step | Who | What happens | Code |
|---|---|---|---|
| 1 | AI | Reads the criteria out of the brief | `extractCriteria` in `lib/pipeline.ts` |
| 2 | Student | Picks a side on each criterion. No advocate runs before this | `savePicks` in `lib/cases.ts` |
| 3 | AI, two advocates | Each argues for one project and must quote it word for word | `runAdvocates` |
| 4 | AI, two advocates | Each answers the other once, then names one thing its own project could learn | `runRebuttals` |
| 5 | AI, then code | The comparison runs twice with the projects in swapped places. Code keeps a call only if it held both times | `runVerdicts`, `reconcile` in `lib/checks.ts` |
| 6 | Student | Keeps or changes each pick where the AI saw it differently. The first picks are stored untouched | `saveSecondLook` |
| 7 | Professor, only if the student asks | Opens a link, sees only the brief and both projects, and answers. Then the AI's view is shown | `reviewerView`, `addReview` |

The AI argues; code decides what is kept:

- A quote that isn't in the advocate's own project is removed. A point left with no quote is dropped.
- A call that changes when the projects swap places becomes "too close to call".
- Text with links, markup or a grade is rejected. After one retry, a plain fallback is used and labelled.

## What It Won't Do

These are the product's rules, and `AGENTS.md` holds every screen and prompt to them.

- **No grade and no overall winner.** The upper hand is per criterion. There's no score, percentage or total anywhere.
- **No AI before you.** Nothing an advocate says is generated or shown until you've picked a side on every criterion.
- **No claim without its quote.** An advocate's point appears with the words it quotes from the project.
- **No hidden author.** AI text is labelled as AI, sample and fallback text is labelled as such, and a professor's words sit under their name.
- **No waiting on a professor.** They're an extra you can ask for from step 3 on. The comparison is complete without one.

## Run It

The four commands a developer needs. For a guided first run, see [Try It Yourself in Five Minutes](#try-it-yourself-in-five-minutes).

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run demo
```

`npm run demo` prints the sample case from start to finish in the terminal.

## Show It on Stage

```bash
npm run stage
```

This is the dev server in fake mode with each round held for 1.5 s, so an audience can see the three rounds happen. Press **Try the sample**, then **Compare projects**. The sample case has a hand-written hearing (`lib/sample-hearing.ts`), so it reads like a real comparison with no AI call, no key and no network. On Both sides, press **Ask a professor** at the bottom left and the professor's phone appears beside the board: press the dashed **F** in it (it fills the sample answer), then **Send feedback**, and the professor's tokens land on the board. Then press **See next steps** at the bottom right. Use a window at least 1100 px wide, or the phone is hidden.

The screen labels these as sample answers. Say so if a judge asks: the pipeline for live AI is built and tested against a stand-in model, and hasn't yet run against a real one.

## Fake Mode and Live AI

Fake mode is on by default. It builds every answer from the input itself, works for any brief and any two projects, and makes no paid call. The one exception is the untouched sample case, which gets a hearing written by hand. Use it for all UI work and tests. It refuses to run in production.

For live AI, copy `.env.example` to `.env.local`, set `FAKE_AI=false`, and fill in `LLM_API_KEY` and `LLM_MODEL`. Any OpenAI-compatible chat completions endpoint works. One comparison makes 7 calls: 1 for criteria, 2 advocates, 2 rebuttals, 2 comparisons.

## The Screens

| Page | Who | What it does |
|---|---|---|
| `/` | Student | The logo as a menu (new comparison, the sample, your last case), then step 1: fill three circles with your project, the brief and the other project |
| `/case/:id` | Student | Steps 2 to 4: judge each criterion, hear both sides, see what to do next. Asking a professor is optional, from step 3 on |
| `/review/:key` | Professor | Read both projects, pick and write feedback, then see the student's and the AI's view |

Everything sits on one board: a row per criterion and a column for each answer. You, the AI and each professor put a token where you stand, so agreement shows as tokens sitting together. Press a criterion to read what each advocate quoted.

A professor isn't a step. Press **Ask a professor** and their page opens in a phone frame beside the window, on whichever step you're on. When they send their answer, their tokens land on the board within about two seconds. A QR code and link under the board send the same page to a real phone.

The look is one ink, one accent and soft greys, set in `app/globals.css`. Change `--accent` and `--accent-wash` there to recolour the whole app.

## API

| Call | Does |
|---|---|
| `GET /api/sample` | A made-up brief and two made-up projects |
| `POST /api/cases` | Start a comparison: `{ brief, a: {title, text}, b: {title, text}, mine? }` |
| `GET /api/cases/:id` | The student's view |
| `POST /api/cases/:id/picks` | The student's picks: `{ picks: { C1: "a" \| "b" \| "even" } }` |
| `POST /api/cases/:id/steps/:step` | Run `advocates`, then `rebuttals`, then `verdicts` |
| `POST /api/cases/:id/second-look` | Keep or change a pick where the AI differed: `{ picks: { C3: "b" } }`. Asked once |
| `GET /api/review/:key` | The professor's view. Add `?review=<id>` after answering to see the AI's view |
| `POST /api/review/:key` | The professor's answer: `{ name, field, picks, feedbackA, feedbackB }` |

## Put It Online

Locally, cases are JSON files in `.data/`. A professor's phone can't reach those, so the deployed site keeps them in Netlify Blobs instead. `netlify.toml` holds the build settings; Netlify adds its own Next.js adapter.

Set these on the Netlify site (Project configuration → Environment variables), then deploy. Any later change needs a redeploy.

| Variable | Value |
|---|---|
| `STORE` | `blobs` |
| `FAKE_AI` | `false` (fake mode refuses to run on a deployed site) |
| `LLM_API_KEY`, `LLM_MODEL` | your provider's key and model |
| `LLM_BASE_URL` | only if it isn't OpenAI |

Things to know before the demo:

- A Netlify function stops at 60 s. Each AI call gets 25 s and one retry (`LLM_TIMEOUT_MS`), so pick a model that answers a full project in under 25 s, or a slow round falls back to "too close to call".
- The daily call cap counts per running copy of the function, so on Netlify it's a loose limit. Set a spend limit with your AI provider too.
- Student work is stored on Netlify in the US, readable by anyone holding the link. There's no delete button yet; remove cases from the Netlify dashboard (Blobs → `counterpart`).
- Deploy previews share the same store as the live site.

## Repository Layout

| Path | What's in it |
|---|---|
| `app/` | The three pages, the API routes (each one calls a single function in `lib/cases.ts`) and both stylesheets |
| `components/` | The board, the hearing, the shell with its stepper, the logo, the loader, and the 3D scenes under `three/` |
| `lib/` | All the logic, with its tests: the pipeline, the checks, prompts, fake mode, and the three stores. Runs under plain `node` |
| `scripts/` | `demo.ts` prints a case in the terminal; `screenshots.mjs` retakes the README's screenshots |
| `docs/` | The decision log, the stage script, the pitch deck and its recorder, the screenshots and the pipeline diagram |
| `AGENTS.md` | The thesis, the product rules and the design rules every change is checked against |

Why each thing is the way it is: [`docs/decision-log.md`](docs/decision-log.md), newest first.

## Status of the Numbers

Every test and browser check so far ran in fake mode or against a stand-in model. The Blobs store is tested against the local server that Netlify's package ships; it hasn't run on Netlify itself. No live AI call has been made, so nothing here says how good the advocates' arguments are. The screens were walked through once by hand at desktop width and at 375 px; nobody outside the team has used them.

## What's Next

- One live case, with every argument read by hand, before any claim about the advocates' quality.
- A first run on Netlify with the Blobs store, and the professor's link opened on a real phone.
- PDF and Word upload. The file picker reads `.txt` and `.md`; anything else is pasted.
- Taking names and student IDs out of uploaded work before the AI reads it.
- A session with students who aren't on the team.

## Team

Point of You was built by Yu ZhiHao, Yuhao Zhu, Casey and Joyce for the Codex Community Hackathon, Singapore, on 22 Dec 2026.

## Built With

Next.js 16, React 19 and TypeScript; three.js for the 3D board; Netlify Blobs for storage; Lucide for icons. The AI steps talk to any OpenAI-compatible chat completions endpoint. AI coding agents helped build and review it, working from the rules in `AGENTS.md`; every pull request runs lint, types, tests and a build.

## Licence

Copyright © 2026 Yu ZhiHao, Yuhao Zhu, Casey and Joyce. All rights reserved. See [LICENSE](LICENSE). Nothing in this repository, including the code, screenshots, artwork and text, may be used, copied or reused without written permission.
