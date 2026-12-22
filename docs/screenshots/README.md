# Screenshots

Taken from the running app on 22 Dec 2026, in fake mode: the brief, both projects, the AI answers and the professor (Dr Tan) are all made up, and no paid AI call was made. Each is 1280 × 800 at 2× scale.

| File | Screen |
|---|---|
| `cover.svg` | The README's cover: the logo, the name and the tagline. Drawn by hand, not a screenshot |
| `01-start-menu.png` | The logo as a menu: new comparison, try the sample |
| `02-files.png` | Step 1, Files: your project, the brief and the other project, filled with the sample |
| `03-your-call.png` | Step 2, Your call: a pick on every criterion |
| `04-hearing.png` | Step 3, the hearing: each advocate's line with its quote |
| `05-board.png` | Step 3, the board: your chips and the AI's |
| `06-detail.png` | One criterion: both advocates' quotes and the AI's call |
| `07-professor.png` | A professor has answered on the phone, and their chips are on the board |
| `08-second-look.png` | Keep or change each pick where the AI differed |
| `09-next-steps.png` | Step 4, Next steps: what changed, and one thing to do next per criterion |

## Retaking Them

Retake them after any change to these screens. It needs Chrome and takes about a minute.

```bash
npm run stage -- --port 3210
```

```bash
node scripts/screenshots.mjs
```

The script stops if the app isn't in fake mode, and it starts a fresh sample case, so it never touches a case someone is using. The demo helper (the dashed F) is hidden in every shot.
