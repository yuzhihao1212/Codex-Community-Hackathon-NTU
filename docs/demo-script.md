# Point of You: Two-Minute Stage Script

**Problem.** Students get judged all the time and almost never practise judging. A grade tells them where they landed. It doesn't show them why one project is stronger than another.

**Product.** A student picks the stronger project on every criterion before any AI speaks. Two AI advocates then argue one project each, quoting the projects word for word. A professor can weigh in without seeing anyone else's view. Nobody gets a grade and nobody is named the winner.

*One presenter speaks, a teammate operates. The brief, both projects, the AI answers and the professor are all made up. The screen labels the AI answers and the professor as samples; say aloud that the projects are made up too. About 250 spoken words; not yet rehearsed against a clock.*

## Before You Walk On

- Start the app with `npm run stage` (fake mode, each round held for 1.5 s). No key, no network.
- Use a window at least 1100 px wide, or the professor's phone stays hidden.
- Open the start page early so the logo's opening has already played. Wait on the logo menu.
- Start a fresh sample case for every run. Picks are final, so a used case can't be replayed.
- Try the 3D board on the real projector once. If it stutters, ask for the flat board before the pitch, not during it.

## Presenting from the Deck

`docs/slides/point-of-you-pitch.html` runs the same pitch from one file, with the app recorded, so nothing on stage needs the server. Open it in Chrome, press **F** for full screen, and press **→** (or Space, or click) once per row below. The operator cues in the script are for the live app; with the deck, follow this table and keep the spoken lines as they are. Keep `npm run stage` running behind it in case a judge asks to see the app live.

| Press | Screen | Say |
|---|---|---|
| (open) | Snow gathers into the logo | Walk on. Nothing yet |
| 1 | Two discs: 22 tests, 18 students, 2 loans | "Two student teams answered the same brief…" to "Which team would you back?" |
| 2 | You just judged. | "You just made a judgement call…" |
| 3 | Point of View rolls into Point of You | "This is Point of You. Y, O, U." |
| 4 | Recording: four picks, then each advocate's quote on testing (19 s) | "QueueLess is my team…" to "…then argue back." |
| 5 | Recording: the AI's chips land, then the testing row's quotes and the AI's call (19 s) | "Black chips are the AI…" to "Fair." |
| 6 | Recording: the professor's phone, then three voices on the board (19 s) | "I can also ask a professor…" to "…three answers." |
| 7 | Recording: keep or change, then "You changed 1 of 2 picks" (14 s; it shows from about 10 s) | "Now the app asks me…" to "…I'm keeping mine." |
| 8 | No grade. No winner. | "No grade, no winner. I changed one pick of two…" |
| 9 | Point of You | "You learn to judge by judging." |

- A recording holds on its last frame. The small ring at the top right fills as it plays and turns lilac when it's done. You can press on before it ends.
- **N** shows the line for the screen you're on. **R** replays a recording. **←** goes back.
- **Q** opens three backup screens for questions (how it works, what's real today, why not a chat window). **Esc** returns to where you were.
- The recordings show the app as it was when they were made. After a change to those screens, record again: `node record/rec.mjs`, then `node build.mjs`, both in `docs/slides/point-of-you-pitch/`, with the app running in stage mode on port 3210.

## The Script

### 0:00–0:20 · Ask the Room

*Operator: press **Try the sample**, then **Compare projects**. Both projects are now side by side.*

> Two student teams answered the same brief. One has 22 passing tests. The other ran a trial with 18 students, and two loans went wrong. On testing and evidence, which team would you back?

*Pause for two beats. Let them decide.*

### 0:20–0:32 · Turn It Around

> You just made a judgement call. Students get judged all the time and almost never practise judging.
>
> This is Point of You. Y, O, U. Your view goes first.

### 0:32–0:55 · Your Call, Then Both Sides

*Operator: pick **QueueLess, ShelfShare, QueueLess, QueueLess** down the four rows, then press **Hear both sides**. Each line now waits for you: press **Space** (or **Next**) to turn the page, four times for the four lines, and once more on **See the board**. The underlined words fly under the advocate who said them. Talk over each line, then press.*

> QueueLess is my team. I pick a side on every criterion, and no AI gives a view until I do.
>
> Now two AI advocates argue one project each, starting with testing. Mine quotes my 22 tests. Theirs quotes a time zone bug, a test that failed, then a fix. Code checks every quote word for word. Today's answers are prepared samples, and the screen says so.
>
> Others have students compare. We make you commit first, then argue back.

### 0:55–1:20 · The Row Where We Differ

*Operator: scroll down once so the AI's line under the two quote cards is on screen. The testing row is already open, because it's the first one where the picks differ.*

> Black chips are the AI. We split on two rows, and testing opens first.
>
> The AI's call: none of my tests checks whether a stall owner will tap in a lunch rush. Fair.

### 1:20–1:42 · Ask a Professor

*Operator: press **Ask a professor** (bottom left). In the phone, press the dashed **F** (it fills the sample answer), then **Send feedback**. The professor's chips land within two seconds.*

> I can also ask a professor, who answers before seeing my picks or the AI's. Dr Tan is a sample reviewer today.
>
> With the AI on testing. Against both of us on design. On reflection, three voices, three answers.

### 1:42–2:00 · Close

*Operator: scroll to **After hearing both sides**. Press **Change to ShelfShare** on testing and **Keep QueueLess** on reflection, then **See next steps**. Don't scroll: end on the top of this screen, which reads "You changed 1 of 2 picks".*

> Now the app asks me: keep my pick, or change it? On testing, that time zone bug changed my mind. On reflection, I'm keeping mine.
>
> No grade, no winner. I changed one pick of two, I can see the quote that did it, and I leave with a next step for every criterion.
>
> Point of You: you learn to judge by judging.

## What the Board Shows at the End

With the picks above, every pattern is on screen at once. Check this in rehearsal.

| Criterion | You | AI (sample) | Dr Tan (sample) | Reads as |
|---|---|---|---|---|
| Problem and users | QueueLess | QueueLess | QueueLess | All three together |
| Technical design | ShelfShare | ShelfShare | QueueLess | The professor against both |
| Testing and evidence | QueueLess | ShelfShare | ShelfShare | You alone |
| Reflection | QueueLess | Too close | ShelfShare | Three different answers |

## Rehearsal Notes

- **If the room backs ShelfShare,** say "I backed my own team. Let's see if that holds up."
- **If time runs short,** cut the professor beat and go from "Fair." straight to the close. Keep the line about prepared samples.
- **If asked "is that the AI?"** No. The sample answers were written by hand so the demo needs no network. The live pipeline is built and tested against a stand-in model. It hasn't run against a real one, so we can't say yet how good its arguments are.
- **If asked about ChatGPT,** point at the order. No AI gives a view until every pick is in (it only reads the criteria out of the brief before that), drops any quote that isn't in the project word for word, and lets a professor answer blind. A chat window does none of those by default.
- **If asked about truth or fairness,** a matching quote shows what a team wrote. Someone still has to check the claim. Swapping the order catches some inconsistent calls. It can't certify fairness.
- **If asked for a grade or an overall winner,** that's left out on purpose. The student makes the final call, and a total would make it for them.
- **If asked whether judges could use it,** the same steps would work for a panel comparing two finalists. We haven't built or tested that. Today it's for students.
- **If asked for evidence that it helps,** "you learn to judge by judging" is our premise, not a result. Nobody outside the team has used it yet.

## One Quick Test at the Event

Ask a student or a lecturer to do step 2 on the sample: pick a side on each criterion and say why, before the reveal. After the reveal, ask what they'd now tell each team to do next and whether any quote changed their reasons. Note how long it took and whether they'd do it again. Someone who keeps the same pick and can explain it better is a useful result. Treat what you hear as anecdotes from a handful of people, not as proof.

## What Changed from the First Draft

The first draft pitched Counterpart, a judging copilot for close hackathon finals. Kept from it: the question to the room, the testing example, the disclosure that answers are prepared, and the honest notes on truth, fairness and validation. Changed: the user is the student, the name is Point of You, the board and the professor's phone are shown, and nothing in the pitch is about awarding a prize. The reasons are in `docs/decision-log.md`.
