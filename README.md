# Point of You

**You judge first. AI argues both sides. A professor can weigh in.**

A student uploads a project brief and two projects. They pick the stronger project on each criterion before any AI speaks. Two AI advocates then argue one project each, quoting only what the project really says. The student sees where their own call and the AI's differ, gets one next step per criterion, and can send the pair to a professor, who answers before seeing the AI's view.

It gives feedback for learning. It never gives a grade or names an overall winner.

Built at the Codex Community Hackathon, Singapore, 22 Dec 2026.

## How It Works

| Step | Who | What happens | Code |
|---|---|---|---|
| 1 | AI | Reads the criteria out of the brief | `extractCriteria` in `lib/pipeline.ts` |
| 2 | Student | Picks a side on each criterion. No agent runs before this | `savePicks` in `lib/cases.ts` |
| 3 | AI, two advocates | Each argues for one project and must quote it word for word | `runAdvocates` |
| 4 | AI, two advocates | Each answers the other once, then names one thing its own project could learn | `runRebuttals` |
| 5 | AI, then code | The comparison runs twice with the projects in swapped places. Code keeps a call only if it held both times | `runVerdicts`, `reconcile` in `lib/checks.ts` |
| 6 | Professor, only if the student asks | Opens a link, sees only the brief and both projects, and answers. Then the AI's view is shown | `reviewerView`, `addReview` |

The AI argues; code decides what is kept:

- A quote that isn't in the advocate's own project is removed. A point left with no quote is dropped.
- A call that changes when the projects swap places becomes "too close to call".
- Text with links, markup or a grade is rejected. After one retry, a plain fallback is used and labelled.

## Run It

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

## API

| Call | Does |
|---|---|
| `GET /api/sample` | A made-up brief and two made-up projects |
| `POST /api/cases` | Start a comparison: `{ brief, a: {title, text}, b: {title, text}, mine? }` |
| `GET /api/cases/:id` | The student's view |
| `POST /api/cases/:id/picks` | The student's picks: `{ picks: { C1: "a" \| "b" \| "even" } }` |
| `POST /api/cases/:id/steps/:step` | Run `advocates`, then `rebuttals`, then `verdicts` |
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

## The Screens

| Page | Who | What it does |
|---|---|---|
| `/` | Student | The logo as a menu (new comparison, the sample, your last case), then step 1: fill three circles with your project, the brief and the other project |
| `/case/:id` | Student | Steps 2 to 4: judge each criterion, hear both sides, see what to do next. Asking a professor is optional, from step 3 on |
| `/review/:key` | Professor | Read both projects, pick and write feedback, then see the student's and the AI's view |

Everything sits on one board: a row per criterion and a column for each answer. You, the AI and each professor put a token where you stand, so agreement shows as tokens sitting together. Press a criterion to read what each advocate quoted.

A professor isn't a step. Press **Ask a professor** and their page opens in a phone frame beside the window, on whichever step you're on. When they send their answer, their tokens land on the board within about two seconds. A QR code and link under the board send the same page to a real phone.

The look is one ink, one accent and soft greys, set in `app/globals.css`. Change `--accent` and `--accent-wash` there to recolour the whole app.

## What's Not Built Yet

- PDF and Word upload. The file picker reads `.txt` and `.md`; anything else is pasted.
- Taking names out of uploaded work before the AI reads it.

## Status of the Numbers

Every test and browser check so far ran in fake mode or against a stand-in model. The Blobs store is tested against the local server that Netlify's package ships; it hasn't run on Netlify itself. No live AI call has been made, so nothing here says how good the advocates' arguments are. The screens were walked through once by hand at desktop width and at 375 px; nobody outside the team has used them.
