![Point of You — two overlapping discs and a ring represent the student, the other team and the brief.](docs/screenshots/cover.svg)

# Point of You

**You judge first. AI argues both sides. A professor can weigh in.**

One team passed 22 unit tests. Another ran a trial with 18 students and saw two textbook loans go wrong. **Which team has stronger evidence that its app works?**

Point of You gives students practice making that call. Compare two projects against the same brief, commit to a view on each criterion, then question two AI advocates about the evidence. You can keep your original picks or reconsider where you and the AI disagree. The result is a set of next steps for improving the work. There’s no grade or overall winner.

Built for the Codex Community Hackathon in Singapore, 22 December 2026.

[Try the sample](#quick-start) · [See the screens](#a-quick-look) · [Present the demo](#present-the-demo) · [How it works](#how-the-agents-work) · [Live setup](#live-ai-and-configuration) · [Evaluation](#evaluation) · [API](#api)

## Quick start

Use Node.js 22.18 or later in the 22.x series, or Node.js 24, with npm. The tests and scripts run TypeScript directly in Node. From a fresh checkout, run these commands in the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the URL printed by Next.js. The default demo runs without a model key. The initial package install needs network access. If PowerShell blocks `npm.ps1`, use `npm.cmd ci` and `npm.cmd run dev`.

1. **Files** — Select **Try the sample** and **Compare projects**. To use your own work, paste the brief and two projects or load `.txt` or `.md` files. The first project is yours.
2. **Your call** — Choose a project or **Too close** for every criterion. Select **Hear both sides**. The initial picks lock once the advocates have made their cases.
3. **Both sides** — Advance with **Next**, then **See the board**. Select a criterion to inspect the quotes. Try a suggested question or type your own under **Test the evidence**. **Ask a professor** opens an independent review, which is optional.
4. **Next steps** — Under **After hearing both sides**, keep or change each pick where you and the AI differed. Use the bottom **See next steps** button to save those choices. The summary preserves your first picks and gives you a concrete action for each criterion.

For the fictional sample, look at **Testing and evidence**. QueueLess tested the maths behind canteen wait estimates. Its team still needs to find out whether busy stall owners remember to tap a button. ShelfShare’s loan failures exposed a time zone bug that the team reproduced and fixed. Which detail matters most to your decision?

## A quick look

<table>
  <tr>
    <td width="50%"><a href="docs/screenshots/03-your-call.png"><img src="docs/screenshots/03-your-call.png" alt="Two student projects and one lilac pick per rubric row"></a><br><b>Make your call.</b> Choose before seeing the arguments.</td>
    <td width="50%"><a href="docs/screenshots/04-hearing.png"><img src="docs/screenshots/04-hearing.png" alt="Two animated discs take turns presenting evidence for QueueLess and ShelfShare"></a><br><b>Hear both sides.</b> Read each argument at your own pace.</td>
  </tr>
  <tr>
    <td><a href="docs/screenshots/05-board.png"><img src="docs/screenshots/05-board.png" alt="Student and AI tokens agree on two criteria and split on two"></a><br><b>Find a disagreement.</b> Select a row to inspect the evidence.</td>
    <td><a href="docs/screenshots/07-professor.png"><img src="docs/screenshots/07-professor.png" alt="A reviewer’s phone view beside the board with the professor’s outlined tokens"></a><br><b>Invite a professor.</b> They answer before seeing the other picks.</td>
  </tr>
  <tr>
    <td><a href="docs/screenshots/08-second-look.png"><img src="docs/screenshots/08-second-look.png" alt="Keep or change buttons beside evidence on disputed criteria"></a><br><b>Take a second look.</b> Keep your choice or adopt the alternative.</td>
    <td><a href="docs/screenshots/09-next-steps.png"><img src="docs/screenshots/09-next-steps.png" alt="One changed pick and an improvement for each criterion"></a><br><b>Plan the next test.</b> See what changed and what to try next.</td>
  </tr>
</table>

[All nine screenshots and capture instructions](docs/screenshots/README.md) · [Example of the quoted evidence](docs/screenshots/06-detail.png)

## Present the demo

**Recorded pitch.** Open [the self-contained HTML deck](docs/slides/point-of-you-pitch.html) from a local checkout in Chrome. Its four recordings work without a running server. Use **F** for full screen, **→** or **Space** to advance, **N** for notes, **R** to replay, **Q** for backup slides and **Esc** to return. The [two-minute script](docs/demo-script.md) has the speaker cues. The recordings predate interactive student questions.

**Interactive demo.** Start a fresh sample. On macOS or Linux run `npm run stage`. In Windows PowerShell use the following equivalent in a fresh terminal.

```powershell
$env:FAKE_AI = "true"
$env:FAKE_DELAY_MS = "1500"
npm.cmd run dev
```

- In the app, the dashed **F** button fills empty fields with demo data. On **Your call**, it selects QueueLess, ShelfShare, QueueLess and QueueLess, in that order.
- Press **Hear both sides**. The sample opens on testing. Press **Next** four times and **See the board** once. Space works when the button has focus. The 1.5-second delay simulates work in each round. The presenter controls when the lines advance.
- Ask “What did each team test with real users?” to show both advocates’ answers and the judge’s note. The app keeps follow-up history in the current view. Reloading or leaving it clears the history.
- To show a professor, use a browser window wider than 1,100 CSS pixels. Select **Ask a professor**, press **F** inside the phone preview and select **Send feedback**. For a real device, use a review link it can reach. A laptop’s `localhost` link won’t work on a phone.
- With the sample picks above, select **Change to ShelfShare** on testing and **Keep QueueLess** on reflection. Use **See next steps** at the bottom. The expected summary shows one changed pick out of two. Start a new case to repeat the exercise.

**Demo disclosure.** The brief, projects and reviewer are fictional. The sample hearing is hand-written. The team tested the live agents separately, as described under [Evaluation](#evaluation).

## How the agents work

The app uses Next.js 16, React 19 and TypeScript. Three.js renders the board on supported displays. A flat board handles narrow screens, reduced motion and browsers without WebGL. The server uses the OpenAI Agents SDK and Zod for structured model responses.

| Stage | What happens in live mode |
| --- | --- |
| [Read the brief](lib/agents/criteria.ts) | The criteria agent extracts two to six criteria **before** the student picks. The comparison waits for a complete set of student choices. |
| [Build two cases](lib/agents/advocate.ts) | Each advocate sees its own project, the brief and the criteria. Code removes unmatched quotations and discards points left without a verified quote. |
| [Exchange rebuttals](lib/agents/rebuttal.ts) | Each advocate responds to the other and identifies one thing its team could borrow. |
| [Compare in both orders](lib/agents/judge.ts) | The judge compares A against B and B against A in parallel. If the picks differ, the judge can question both advocates once on up to two disputed criteria, then repeat both comparisons for those rows. Unresolved differences become **Too close**. |
| [Answer a student question](lib/agents/followup.ts) | After the hearing, the student can question both advocates on any criterion. A judge summarises their responses. This optional exchange leaves the recorded comparison unchanged. |
| [Record a second look](lib/cases.ts) | On each disputed row the student can keep the first pick or adopt the AI’s pick. The app saves `finalPicks` once, separately from `studentPicks`. Rows with initial agreement carry over. |

**What a verified quote means.** [Quote matching](lib/checks.ts) checks for a passage in the submitted text after normalising case, spacing and some punctuation. It cannot establish that the reported trial happened or that the argument follows from the quote. Reversing the order detects some inconsistent preferences. It cannot guarantee fairness.

**When a response fails validation.** The [runner](lib/agents/runner.ts) can retry with feedback about invalid output. If a comparison is missing a usable result for a criterion, that row can fall back to [keyword matching](lib/fake.ts). A fallback can favour a project. The UI calls it **Saved answer**. Inspect the `source` field on individual responses for `ai`, `fake` or `fallback`, especially when a board mixes sources.

[Agent architecture](docs/agent-architecture.md) · [Product and design rules](AGENTS.md) · [Decision log](docs/decision-log.md)

## Live AI and configuration

**Demo mode is the default.** Only the exact value `FAKE_AI=false` enables live model calls. The [sample pair](lib/sample.ts) uses a [prepared hearing and reviewer](lib/sample-hearing.ts) in demo mode. Other demo inputs and follow-up questions use deterministic text matching. Production rejects fake mode.

For a live run, copy [`.env.example`](.env.example) to `.env.local`, set `FAKE_AI=false`, supply `LLM_API_KEY` and `LLM_MODEL`, then restart the dev server in a fresh terminal. Use a model that supports the configured Chat Completions response format. Keep keys server-side and out of Git. **Live runs can incur charges and transmit project text to the configured provider.**

<details>
<summary>Server environment variables and defaults</summary>

| Setting | Default | Purpose |
| --- | --- | --- |
| `FAKE_AI` / `FAKE_DELAY_MS` | `true` / `0` | Local simulation and optional delay in milliseconds |
| `LLM_API_KEY` / `LLM_MODEL` | Unset | Credentials and default model for live calls |
| `LLM_JUDGE_MODEL` | `LLM_MODEL` | Optional separate model for judge calls |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | Chat Completions API base URL |
| `LLM_RESPONSE_FORMAT` | `json_schema` | Set `json_object` for endpoints without strict schema support |
| `JUDGE_CROSS_EXAMINE` | `true` | Set `false` to disable automatic follow-up on order disagreements |
| `LLM_TIMEOUT_MS` | `25000` | Per-request timeout, separate from the duration of a full hearing |
| `LLM_DAILY_CALL_CAP` | `400` | Per-process counter reset by UTC day. Set a provider budget for a shared limit |
| `OPENAI_TRACING` | Off | Set `true` to enable SDK tracing. Review what data may be captured first |
| `STORE` / `DATA_DIR` | Auto / `.data/` | `file` locally, `blobs` when Netlify is detected, or `memory` for temporary cases. `DATA_DIR` applies to files |

</details>

A standard live comparison uses **seven model calls** before retries. That includes one criteria extraction, two advocates, two rebuttals and two comparisons. Automatic cross-examination can add five calls. Each student question normally adds three. Retries can increase those counts.

## Evaluation

**40 automated tests passed** on [the reviewed application revision](https://github.com/yuzhihao1212/Codex-Community-Hackathon-NTU/commit/9904aad4a48e218586b621cf6ebff03738b16b03). The suite uses fake data, stubbed model responses and a local Blobs test server. It covers the order of operations, quote checks, role routing, repairs, second looks, reviewer visibility, storage and streamed responses.

The team separately reported these live `gpt-5.4` runs in [PR #3](https://github.com/yuzhihao1212/Codex-Community-Hackathon-NTU/pull/3) and [PR #5](https://github.com/yuzhihao1212/Codex-Community-Hackathon-NTU/pull/5).

| Live exercise | Observations |
| --- | --- |
| Four project pairs, 13 criteria | 47 of 48 quotes retained. One altered quote was removed. Both disputed criteria settled after cross-examination. All 13 final calls were stable across orderings, with no verdict fallbacks. |
| One student follow-up | Four quotes matched their source text. Both advocates and the judge returned model responses in 5.7 seconds. |

The four scenarios cover the sample, a submission containing instructions to the model, unequal write-up lengths and two closely matched projects. This small evaluation measures behaviour on those examples. It does not measure learning gains, general accuracy or agreement with human reviewers.

### Run the checks

Use a fresh shell with live settings unset. The [pull request workflow](.github/workflows/checks.yml) runs lint, type checking, tests and a production build.

| Task | macOS / Linux | Windows PowerShell |
| --- | --- | --- |
| Lint | `npm run lint` | `npm.cmd run lint` |
| Check types | `npm run typecheck` | `npm.cmd run typecheck` |
| Test | `npm test` | `node --test "lib/*.test.ts"` |
| Print a sample comparison | `npm run demo` | `node scripts/demo.ts` |
| Exercise four scenarios | `npm run eval:agents` | `node scripts/eval-agents.ts` |
| Build | `npm run build` | `npm.cmd run build` |

For the PowerShell test, demo and evaluation commands, set `$env:STORE = "memory"` and `$env:FAKE_AI = "true"` first. These replace the Unix-style environment assignments in the npm scripts. The terminal scripts run directly under Node and do not load Next.js’s `.env.local` automatically. To repeat a **paid** evaluation, explicitly provide the live settings in the shell and use `STORE=memory`. Demo-mode metrics only exercise the simulator.

## API

The student page is `/case/:id`. A reviewer uses `/review/:key`. For requests with a body, send a JSON object with `Content-Type: application/json`. Use the criterion IDs returned by case creation and pick values `"a"`, `"b"` or `"even"`.

<details>
<summary>All ten routes and sample request bodies</summary>

| Method and path | Request or result |
| --- | --- |
| `GET /api/sample` | Fictional brief and both projects, suitable for case creation |
| `GET /api/demo` | Returns `{ "fill": true }` when the demo fill helper is available |
| `POST /api/cases` | Send `brief`, `a` and `b`. Each project has `title` and `text`. Optional `mine` is `"a"` or `"b"`. Returns the case, criteria, `id` and `reviewKey` |
| `GET /api/cases/:id` | Student view, including the hearing, picks and received reviews |
| `POST /api/cases/:id/picks` | Send `{ "picks": { "C1": "a", "C2": "b", "C3": "a", "C4": "a" } }` for the sample. Every criterion needs a pick |
| `POST /api/cases/:id/steps/:step` | Run `advocates`, `rebuttals`, then `verdicts` in order. A completed step returns the stored case |
| `POST /api/cases/:id/ask` | After verdicts, send `{ "criterionId": "C3", "question": "What did each team test with real users?" }` |
| `POST /api/cases/:id/second-look` | Send `{ "picks": { "C3": "b", "C4": "a" } }` for the scripted sample. Include every disputed row |
| `GET /api/review/:key` | Before submission, reviewers see the brief, criteria and projects. The sample can also offer a prepared answer. Append `?review=<review-id>` after submission to reveal the first picks and hearing |
| `POST /api/review/:key` | Send `picks` for all criteria, `feedbackA` and `feedbackB`. Optional `name` and `field` identify the reviewer. Returns the review and its `id` |

</details>

**Streaming.** The step and question endpoints return JSON by default. Send `Accept: text/event-stream` on the POST request for Server-Sent Events. Read `progress` events until a terminal `result` or `error`. Check the final event even if the HTTP status was 200. See the [server](lib/http.ts) and [client](components/api.ts) implementations.

**Input limits.** Use 40–8,000 characters for the brief, 200–24,000 per project, and 5–240 for a plain-text follow-up question. The API trims and truncates individual fields and can reject oversized request bodies. Review feedback is limited to 2,000 characters per project. See [configuration](lib/config.ts) and [case rules](lib/cases.ts).

## Storage and deployment

- **Local development.** The [file store](lib/store.ts) saves JSON under `.data/`. The memory store loses its cases when the process exits. The browser remembers the last case ID on that device.
- **Sharing.** Anyone holding a case or review link can access the corresponding view, including the submitted work. Send reviewers the dedicated professor link. Keep the student URL private. The app has no account checks, automatic anonymisation, expiry or in-app deletion. Use fictional or authorised, de-identified work.
- **Netlify.** [Build settings](netlify.toml) specify Node 22, `npm run build` and `.next`. Set `STORE=blobs`, `FAKE_AI=false`, `LLM_API_KEY` and `LLM_MODEL` in the site’s runtime environment, then redeploy. The [Blobs store](lib/store-blobs.ts) uses the name `counterpart` and writes each review separately. Check preview data isolation, retention and function timeouts before sharing a deployment.
- **Deployment check.** Use a fictional case to test a full hearing, streaming, the reviewer link from a second device and a saved second look. The automated storage tests run against a local server. Hosted behaviour needs separate verification.

## Code map

| Area | Start here |
| --- | --- |
| Screens and interaction | [Start page](app/page.tsx), [student flow](app/case/%5Bid%5D/CaseView.tsx), [reviewer flow](app/review/%5Bkey%5D/ReviewView.tsx), [board](components/Board.tsx), [questions](components/AskAdvocates.tsx) |
| Agent execution | [Pipeline](lib/pipeline.ts), [model gateway](lib/llm.ts), [prompts](lib/prompts.ts), [agent modules](lib/agents/), [evaluation script](scripts/eval-agents.ts) |
| Data and routes | [Types](lib/types.ts), [storage](lib/store.ts), [API routes](app/api/) |

## Known limitations

- The top **Next steps** tab can skip reassessment. Use the bottom button to validate and save your choices. A second look records picks only. There’s no written rationale or separate “need more evidence” option.
- The file picker accepts text and Markdown. Extract the text from PDF or Word documents before pasting.
- A useful next study would ask students to justify a pick on a fresh pair without assistance. A changed pick alone tells us little about what they learned.

## Team

Yu ZhiHao, Yuhao Zhu, Casey and Joyce built Point of You for the Codex Community Hackathon. The team used AI coding agents to help implement and review the project, guided by [AGENTS.md](AGENTS.md).

## Licence

Copyright © 2026 Yu ZhiHao, Yuhao Zhu, Casey and Joyce. All rights reserved. See [LICENSE](LICENSE) for terms and permission requests.
