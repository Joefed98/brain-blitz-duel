# Pipeline (`pipes`)

Pattern · 75 s clock (Hard 90, Expert 110) · Easy, Normal, Hard, Expert · written for `pipesRev` 7 (26 December 2026) and the signed December look

The rules page has a version to test (the valve) and a fallback (no moving water). `pipesRev` 7 deals the valve at every level, and the water comes on by itself at 35 seconds. The fallback is not dealt. The lines under "Lines that change in the app" and section 3 were written for `pipesRev` 6.

## 1. How to play

**Goal:** Join every pipe to the red valve and fill them all.

**Intro line:** Turn the pipes. The water comes at 35 seconds.

**Controls**
- Tap the right half of a pipe to turn it clockwise, the left half to turn it back.
- Work outwards from the red valve. The water comes on by itself at 35 seconds, or sooner if you tap the valve. It runs through the joined pipes a step at a time.
- Wet pipes lock. Keep turning the dry ones ahead of the water.

**Score well**
- Open the valve yourself once you have a good stretch joined. Then finish the rest while the water runs. Waiting for 35 seconds is too late for all of the speed points.
- The next pipes to fill sit on lighter squares. Fix those first.
- Water at an open end spills. The valve shuts and the board drains, which costs you time and counts as 4 turns. After 35 seconds the water soon comes back by itself.
- Turn each pipe the short way. Turning it back counts as a turn too.

**Scoring:** Finish 150. Speed up to 30, all of it when the last pipe fills by 42 s on Normal (Easy 26, Hard 56, Expert 74). Turns up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for pipes joined to the valve with no open ends. Water alone earns nothing.

**Levels**
- Easy: 5 × 5. The water waits 2 s at each step, and a spill drains in 1 s.
- Normal: 6 × 6. The water waits 1.5 s at each step, and a spill drains in 3 s.
- Hard: 7 × 7, with branches of different lengths.
- Expert: 7 × 9, with one long line and short branches off it.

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

Normal deal (6 × 6), about 23 s, then loops. The board has no turn buttons, so show a thumb mark on the half of the pipe that is tapped.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Turn | A thumb taps the right half of a pipe: it turns clockwise. A tap on another's left half turns it back | Tap right or left to turn it | 4 |
| 2. Water | With a stretch joined, a thumb taps the red valve and water runs through it | Tap the red valve for water | 4 |
| 3. Ahead | The thumb turns dry pipes on the lighter squares just before the water arrives | Stay ahead of the water | 4 |
| 4. Spill | Water reaches an open end and spills. The valve shuts and the board drains | An open end spills it all | 4 |
| 5. By itself | Cut to the last seconds before 35: the valve glows and trembles, nobody touches it, and the water comes | It opens by itself at 35 seconds | 4 |
| 6. Full | Cut to the end: the last turn is made and the last pipes fill | Fill every pipe to finish | 5 |

**Recorded** on `pipesRev` 7 (26 December 2026), in clips (`scripts/staged-demos/games/pipes.ts`).

## 3. Rules page lines (`docs/gameplay/games/pipes.md`)

1. Add: the signed look draws no caps and no countdown.
   - Old: "**Agreed** · Show the next water front, capped leaks, drain countdown and rival wet-pipe count. Opening with six safe pipes buys working time while the water travels. A late opening is safer but delays the finish."
   - New: "**Agreed** · Show the pipes that fill next on lighter squares, and the rival wet-pipe count. Mark leaks only on the answer after the round. Draw no countdown. Opening with six safe pipes buys working time while the water travels. A late opening is safer but delays the finish."

## For Joe

- Turning a pipe back: your build note says a long press or a swipe, but the code uses a tap on the pipe's left half. Recommend keeping the left half, as the rules page asks for two equally quick ways to turn.
