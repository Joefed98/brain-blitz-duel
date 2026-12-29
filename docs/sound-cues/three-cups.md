# Sound cues: Three Cups (Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Three Cups' moments (the second half of draft #706). Each slot is in `src/lib/fx/manifest.ts` with no file yet
(`url: null`), so each is silent until Joe's recording lands: the stage (`src/puzzles/cups.tsx`) plays the slot itself,
with no library stand-in. Presentation only: none of them reads or changes an answer, a clock or a score.

| Cue | Game | Trigger | Length |
|---|---|---|---|
| `cups.lift` | Three Cups | a round starts: the cup lifts to show the charge under it | 250 ms |
| `cups.swap` | Three Cups | each move of the shuffle starts, a real swap or a fake one alike (so the sound never gives a fake away) | 120 ms |
| `cups.pick` | Three Cups | a tap (or a key) picks a cup | 100 ms |
| `cups.right` | Three Cups | a round's result: the picked cup lifts on the charge | 350 ms |
| `cups.wrong` | Three Cups | a round's result: a wrong or missed pick, the right cup lifts | 300 ms |
| `cups.win` | Three Cups | the finish on the board: every cup lights in turn | 1500 ms |
| `cups.loss` | Three Cups | the finish on the board: your cup lifts empty, then the right one | 900 ms |

## For Joe to record

- `cups.lift`: a light metal cup lifted off felt, a soft scrape and a faint electric hum from the charge. 0.25 s
- `cups.swap`: a quick felt slide of a metal cup, short and dry. 0.12 s
- `cups.pick`: a fingertip tap on a metal cup, small and bright. 0.1 s
- `cups.right`: the cup lifts and the charge crackles, a bright rising ping. 0.35 s
- `cups.wrong`: a hollow empty-cup knock, low and short. 0.3 s
- `cups.win`: a chain of crackling sparks, each cup chiming a step higher in turn. 1.5 s
- `cups.loss`: an empty cup lifted, a dull knock, then the charge's low hum. 0.9 s
