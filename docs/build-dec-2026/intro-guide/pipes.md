# Pipeline (`pipes`)

Pattern · 120 s clock · Easy, Normal, Hard, Expert · written for `pipesRev` 6 and the signed December look

The rules page has a version to test (the valve) and a fallback (no moving water). `pipesRev` 6 deals the valve at every level. The fallback is not dealt.

## 1. How to play

**Goal:** Join every pipe to the red valve and fill them all.

**Intro line:** Turn the pipes. Tap the red valve for water.

**Controls**
- Tap the right half of a pipe to turn it clockwise, the left half to turn it back.
- Tap the red valve to let the water in. It runs through the joined pipes a step at a time.
- Wet pipes lock. Keep turning the dry ones ahead of the water.

**Score well**
- Open the valve once you have a good stretch joined. Then finish the rest while the water runs.
- The next pipes to fill sit on lighter squares. Fix those first.
- Water at an open end spills. The valve shuts and the board drains, which costs you time.
- Turn each pipe the short way. Turning it back counts as a turn too.

**Scoring:** Finish 150. Speed up to 30, all of it when the last pipe fills by 52 s on Normal. Turns up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for pipes joined to the valve with no open ends. Water alone earns nothing.

**Levels**
- Easy: 5 × 5. The water waits 2 s at each step, and a spill drains in 1 s.
- Normal: 7 × 7. The water waits 1 s at each step, and a spill drains in 3 s.
- Hard: 8 × 8, with branches of different lengths.
- Expert: 8 × 11, with one long line and short branches off it.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Intro line: holding no longer turns a pipe back.
   - Old: "Tap to turn. Hold to reverse."
   - New: "Turn the pipes. Tap the red valve for water."
2. Out of date: Help line "Red caps": no caps or rings are drawn in play. Lighter squares show what fills next.
   - Old: "Red caps are open ends on the pipes joined to the source; the ringed pipes fill next."
   - New: "Lighter squares mark the pipes that fill next. Check that every end there meets another pipe."
3. Out of date: Help line "Undo and Reset": Reset now asks for a second tap.
   - Old: "Undo and Reset turn dry pipes back, and every turn back counts. Reset drains the water first."
   - New: "Undo and Reset turn dry pipes back, and every turn back counts. Reset drains the water first; tap it twice."
4. How line 2: the source is drawn as a red valve.
   - Old: "Tap the source to let the water in. It fills one more layer of joined pipes at a time."
   - New: "Tap the red valve to let the water in. It runs through the joined pipes a step at a time."
5. Goal: says that the pipes must also fill.
   - Old: "Connect every pipe to the source."
   - New: "Join every pipe to the red valve and fill them all."

**Checked against:** `src/lib/duel/pipes.ts` and the `pipesRev` 6 deals and scorer; the look branch's `src/puzzles/pipes.tsx`, `PipelineBoard.tsx`. No game keys exist.

## 2. Intro demo

Normal deal, about 20 s, then loops. The board has no turn buttons, so show a thumb mark on the half of the pipe that is tapped.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Turn | A thumb taps the right half of a pipe: it turns clockwise. A tap on another's left half turns it back | Tap right or left to turn it | 4 |
| 2. Water | With a stretch joined, a thumb taps the red valve and water runs through it | Tap the red valve for water | 4 |
| 3. Ahead | The thumb turns dry pipes on the lighter squares just before the water arrives | Stay ahead of the water | 4 |
| 4. Spill | Water reaches an open end and spills. The valve shuts and the board drains | An open end spills it all | 4 |
| 5. Full | Cut to the end: the last turn is made, the valve is open again and the last pipes fill | Fill every pipe to finish | 4 |

**Needs:** a new recording on `pipesRev` 6, played in clips, because the Normal example needs 59 turns. Today's bundled demo has the right stamp and the old screen, and lasts 48 s.

## 3. Rules page lines (`docs/gameplay/games/pipes.md`)

1. Add: the signed look draws no caps and no countdown.
   - Old: "**Agreed** · Show the next water front, capped leaks, drain countdown and rival wet-pipe count. Opening with six safe pipes buys working time while the water travels. A late opening is safer but delays the finish."
   - New: "**Agreed** · Show the pipes that fill next on lighter squares, and the rival wet-pipe count. Mark leaks only on the answer after the round. Draw no countdown. Opening with six safe pipes buys working time while the water travels. A late opening is safer but delays the finish."

## For Joe

- Turning a pipe back: your build note says a long press or a swipe, but the code uses a tap on the pipe's left half. Recommend keeping the left half, as the rules page asks for two equally quick ways to turn.
