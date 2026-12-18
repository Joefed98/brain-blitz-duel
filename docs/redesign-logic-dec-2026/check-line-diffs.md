# Check-line changes waiting for Joe's yes (Logic redesign, Dec 2026)

None of these is made. Each check below fails on the branch until its change is approved; every new stamp has its own new
check proving it (regions-rev3, tower-scatter, flood-wide, killer-sudoku, killer-sudoku-stage).

## 1. Regions (fillominoRev 3): logic-overhaul-2-check

```diff
diff --git a/scripts/logic-overhaul-2-check.ts b/scripts/logic-overhaul-2-check.ts
index 3ded936f..fd08df4d 100644
--- a/scripts/logic-overhaul-2-check.ts
+++ b/scripts/logic-overhaul-2-check.ts
@@ -25,6 +25,7 @@ import { renderToStaticMarkup } from "react-dom/server";
 
 import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
 import { pinPreLogic2, TRAIL_REV_UNDO_EACH, FILLOMINO_REV_STROKE } from "../src/lib/duel/logicOverhaul2";
+import { pinPreRegionsGiven } from "../src/lib/duel/regionsSizes"; // Changed for the Logic redesign, 14 Dec 2026
 import { trEncode, trSlots, trCountSolutions } from "../src/lib/duel/trail";
 import { encodeFillomino } from "../src/lib/duel/fillomino";
 import { encodeTents } from "../src/lib/duel/tents";
@@ -70,7 +71,11 @@ const deal = <T extends PuzzleData>(type: PuzzleType, seed: number) => generateP
 {
   for (const seed of [11, 22, 33]) {
     ok((deal<TrailPuzzleData>("trail", seed) as { depthRev?: number }).depthRev === TRAIL_REV_UNDO_EACH, `trail seed ${seed}: depthRev 3`);
+    // Changed for the Logic redesign, 14 Dec 2026 (Joe's design, new stamp fillominoRev 3; regions-rev3-check proves it):
+    // written for fillominoRev 2, so this deal pins it.
+    pinPreRegionsGiven(true);
     ok(deal<FillominoPuzzleData>("fillomino", seed).fillominoRev === FILLOMINO_REV_STROKE, `fillomino seed ${seed}: fillominoRev 2`);
+    pinPreRegionsGiven(false);
   }
   const liveTrailHelp = PUZZLE_INSTRUCTIONS.trail.score;
   const liveRegionsHelp = PUZZLE_INSTRUCTIONS.fillomino.score;
```

## 2. Hanoi (towerRev 2): logic-1-levels-check and partial-credit-check

```diff
diff --git a/scripts/logic-1-levels-check.tsx b/scripts/logic-1-levels-check.tsx
index 63236f58..26a803d8 100644
--- a/scripts/logic-1-levels-check.tsx
+++ b/scripts/logic-1-levels-check.tsx
@@ -53,6 +53,7 @@ const { createRoot } = await import("react-dom/client");
 const { act } = React;
 const { generatePuzzle, gradeAnswer } = await import("../src/lib/duel/generate.server");
 const { withSeededRandom } = await import("../src/lib/duel/random");
+const { pinPreTowerScatter } = await import("../src/lib/duel/towerScatter");
 const { puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
 const { gameLevelSettings, levelsOf } = await import("../src/lib/levels/gameLevels");
 const { puzzleLevel } = await import("../src/lib/levels/levels");
@@ -157,6 +158,9 @@ for (const level of LEVELS) {
 }
 
 /* ------------------------------------------------------------------ 4. Hanoi */
+// Written for towerRev 1 (the levels stamp): towerRev 2's scattered start on four posts (the Logic redesign, 14 Dec
+// 2026) is proved by tower-scatter-check, so this section deals the stamps before it.
+const preTowerScatter = pinPreTowerScatter(true);
 for (const level of LEVELS) {
   const lv = settings<{ pegs: number; discs: number; minMoves: [number, number]; timeMs: number }>("tower", level);
   for (let n = 0; n < N; n++) {
@@ -194,6 +198,7 @@ for (const level of LEVELS) {
   }
   ok(posts.size === 2, "tower normal: today's 3 or 4 posts at random");
 }
+pinPreTowerScatter(preTowerScatter);
 
 /* ------------------------------------------------------------------ 5. Safe Cracker */
 for (const level of LEVELS) {
diff --git a/scripts/partial-credit-check.ts b/scripts/partial-credit-check.ts
index 03a888be..aee3206e 100644
--- a/scripts/partial-credit-check.ts
+++ b/scripts/partial-credit-check.ts
@@ -32,6 +32,7 @@ import {
 } from "../src/lib/duel/partialCredit";
 import { STANDARD_STAMPS } from "../src/lib/duel/standard/stamps";
 import { pinPrePatternNov15 } from "../src/lib/duel/patternNov15";
+import { pinPreTowerScatter } from "../src/lib/duel/towerScatter";
 import { decodeGradient, encodeGradient, gradientLocked, replayGradientAnswer } from "../src/lib/duel/jumbled";
 import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
 import { INTRO_SCORE } from "../src/lib/duel/introScore";
@@ -93,6 +94,9 @@ const stampOf = (p: PuzzleData, key: string) => (p as unknown as Record<string,
 // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Pattern overhaul): Gridlock's live deal moved on to
 // unblockRev 4 (patternNov15.ts), so this section, written for the partial-credit stamps, deals the era before it.
 const prePatternNov15 = pinPrePatternNov15(true);
+// The Logic redesign (14 Dec 2026, towerScatter.ts): Hanoi's live deal moved on to towerRev 2 (a new board, the scattered
+// start), so this section, written for the partial-credit stamps, deals the era before it too.
+const preTowerScatter = pinPreTowerScatter(true);
 for (const type of PARTIAL_CREDIT_TYPES) {
   const st = PARTIAL_CREDIT_STAMPS[type]!;
   const std = STANDARD_STAMPS[type]!;
@@ -114,6 +118,7 @@ for (const type of PARTIAL_CREDIT_TYPES) {
   }
 }
 pinPrePatternNov15(prePatternNov15);
+pinPreTowerScatter(preTowerScatter);
 
 /* ------------------------------------------------------------------ 3. the rules on the new stamps */
 
```

## 3. Colour Flood (floodWideRev 1): standard-logic, logic-demos, logic-1-levels, pattern-logic-pictures

Each written for the older boards; the same pin in each.

```diff
diff --git a/scripts/logic-1-levels-check.tsx b/scripts/logic-1-levels-check.tsx
index 63236f58..494ddd95 100644
--- a/scripts/logic-1-levels-check.tsx
+++ b/scripts/logic-1-levels-check.tsx
@@ -67,6 +67,10 @@ const { countNonoSolutions, nonoDimsOf, nonoLogicSolve } = await import("../src/
 const { FLOOD_BLOCKED, floodPlayable, replayFlood } = await import("../src/lib/duel/flood");
 const { floodLevelMinimum } = await import("../src/lib/duel/floodLevels.server");
 const { FLOOD_LEVEL_BANK } = await import("../src/lib/duel/logicLevelBanks.server");
+// Written for Colour Flood's level boards before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026; proved by
+// flood-wide-check): new deals are pinned to them.
+const { pinFloodPreWide } = await import("../src/lib/duel/floodWide");
+pinFloodPreWide(true);
 const { minesBoard, minesGeoFor, minesSolve, MINES_REV_EASY, MINES_REV_EXPERT, MINES_REV_EXPERT_D4, MINES_REV_HARD_D4, MINES_REV_LOGIC, MINES_REV_NORMAL } = await import("../src/lib/arcade/minesweeper"); // Changed with Joe's approval, 22 Nov 2026
 const { miniSudokuPuzzle } = await import("../src/puzzles/miniSudoku");
 const { sortTubesPuzzle } = await import("../src/puzzles/sortTubes");
diff --git a/scripts/logic-demos-check.ts b/scripts/logic-demos-check.ts
index 4a8e01c9..03ae79cf 100644
--- a/scripts/logic-demos-check.ts
+++ b/scripts/logic-demos-check.ts
@@ -22,6 +22,10 @@ import { DEMO_LENGTH_TICKS, DEMO_START_TICK, runSeed } from "../src/lib/arcade/i
 import { logicDemoPlays } from "../src/lib/duel/logicDemoRules";
 import { LOGIC_OVERHAUL1_PRESENTATION, puzzleInputDemoCompatible, puzzlePresentation } from "../src/components/puzzles/wordInput";
 import type { PuzzleData } from "../src/lib/duel/types";
+// Written for Colour Flood's board before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026): its demos and
+// intro example are pinned to that board. flood-wide-check proves the live rule stops the older demo.
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
+pinFloodPreWide(true);
 import { DEMO_GAMES, DEMOS_FIXTURE, demoMoments, exampleDeal, serverReplay, type DemoRow } from "./logic-demos-lib";
 
 const failures: string[] = [];
diff --git a/scripts/pattern-logic-pictures-check.tsx b/scripts/pattern-logic-pictures-check.tsx
index 88dccbac..a9e1523c 100644
--- a/scripts/pattern-logic-pictures-check.tsx
+++ b/scripts/pattern-logic-pictures-check.tsx
@@ -29,6 +29,10 @@ import { gameLevelSettings, levelsOf } from "../src/lib/levels/gameLevels";
 import type { Level } from "../src/lib/levels/levels";
 import { LEVER_NUMBERS, LEVER_PICTURES, NORMAL_NUMBERS, type LeverNumbers } from "../src/lib/levels/pictures/pattern-logic";
 import { LOGIC_GAMES, PATTERN_GAMES } from "./pattern-logic-human";
+// Written for Colour Flood's level boards before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026), which the
+// level registry's flood rows still describe: pinned to them. flood-wide-check proves the live picture draws the wide boards.
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
+pinFloodPreWide(true);
 
 let passes = 0;
 const failures: string[] = [];
diff --git a/scripts/standard-logic-check.ts b/scripts/standard-logic-check.ts
index a989e807..882806c7 100644
--- a/scripts/standard-logic-check.ts
+++ b/scripts/standard-logic-check.ts
@@ -35,10 +35,14 @@ import { TIMELINE_MARK } from "../src/lib/duel/standard/timeline";
 import { roomPuzzle } from "./puzzle-fairness/run";
 import { pinPrePartialCredit } from "../src/lib/duel/partialCredit";
 import { pinPreNotesFree } from "../src/lib/duel/notesFree";
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
 
 // Written for the standard's stamps: the partial-credit fixes of 7 Nov 2026 (partialCredit.ts) deal
 // Blackout, Hanoi and Polypotions one stamp above, so new deals here keep the standard's (partial-credit-check proves the new stamps).
 pinPrePartialCredit(true);
+// Written for Colour Flood's standard boards before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026; proved by
+// flood-wide-check): new deals are pinned to them.
+pinFloodPreWide(true);
 
 const PRINT = process.argv.includes("--print");
 const started = performance.now();
```

pattern-logic-pictures also notes that `GAME_LEVELS.flood` (gameLevels.ts) still describes the old 12- and 14-wide level
boards: older code and checks read it, so it was left; Joe may want those rows updated.

## 4. Box Six (sudokuRev 2, Killer): pin the classic board where a check was written for it

The same change in each: `pinPreKiller(true)` (from `src/lib/duel/killerSudoku`) around the check's sudoku deals, or
`{ pins: ["preKiller"] }` on the `generatePuzzle` call.

| Check | Failing line(s) | Where the pin goes |
|---|---|---|
| depth-topup-check | "sudoku (fresh seeds): near-perfect median 150–165 (148)" | around its sudoku deals |
| standard-logic-check | 3 sudoku lines, e.g. "half done with a wrong digit left: got 58, want 60" | beside section 3's flood pin |
| logic-1-levels-check | the Box Six section (it stops with a TypeError at line 370: the classic pad's keys aren't on a Killer board) | as Hanoi's in section 2 |
| logic-overhaul-1-check | 2 of 238, e.g. "completing row 1 plays sudoku.line" | around its sudoku deals |
| logic-demos-check | "sudoku: the puzzle is exactly today's intro example deal" | as Flood's pin in section 3 |
| presentation-geometry-check | line 136 expects `.sudoku-grid` | wrap the sudoku loop at ~line 128 |
| puzzle-input-tuning-check | line 123, the same cause | the same |
| logic-1-steps-check | 3 sudoku lines, e.g. "Hard (180.5) is at least 5 below Normal (177.6) for the great bot": its bots play the classic board; the Killer levels' step-up is measured by the person-style solver in killer-sudoku-check | around its sudoku bands |
| celebrations-check | "off, reveal150: the screen's markup differs from today's" | `scripts/theme-screens.ts:33`: `withSeededRandom(41, () => generatePuzzle("sudoku", {}, { pins: ["preKiller"] }))` (keeps celebrations-off.json and the theme / no-wrap screens; the alternative is re-recording them) |

## 5. deal-identity-check (all four new stamps)

Its fixture (recorded on main) holds the live deals of Regions, Hanoi, Colour Flood and Box Six, which change on purpose.

- Add `preRegionsGiven`, `preTowerScatter`, `floodPreWide` and `preKiller` to `POST_RECORDING_PINS` in
  `scripts/deal-identity-lib.ts` (and to `roomDigests`' pins where a room deals those games), **or** re-record those
  games' entries in `scripts/fixtures/deal-identity.json.gz` with `scripts/deal-identity-record.ts` on this branch.
- Line 125, the layer order: append ` regionsGiven towerScatter floodWide killerSudoku`.
- Line 184: `106 era switches` → `110 era switches` (the four new pins).

## 6. A game's own big figure or finish where the check expects the frame's default

- **phone-gap-check** (Polypotions at 430×932, Colour Flood at all four sizes, Regions; Shikaku and Tents fail the same
  way): the slot shows the stage's own `useFrameFigure`, not a mirror of the board's default figures. Proposed: in the
  probe's return add `ownFigure: Boolean(panelEl?.querySelector("[data-figure-own]"))`, and

  ```diff
  -        if (s.panel && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(...)
  +        if (s.panel && !s.ownFigure && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(...)
  ```

  puzzle-frame-check already proves no figure shows twice.
- **puzzle-frame-check run with a redesigned game named** (Loopline, Regions, Colour Flood): those games' own finish
  replaces the frame's default glow, as designed; the default list (13 games) passes. No change proposed unless Joe
  wants these games added to it with their own finish rule. **Tents** is in that list: its campsite win plays on top of
  the default, so its dusk is 0.18, not the gallery's 0.55; the full dusk needs Tents taken out of the default list.

- **answer-board-size-check (flood)**, 4 lines, e.g. "flood 375x667: the answer board is smaller than on main (board
  232.88×326.03 … main board 317.81×317.81)": main's Normal board is 14 × 14 and floodWideRev 1's is 10 × 14, so the
  board is narrower and taller; each square is larger (23.3 px against 22.7 at 375x667, 31.4 against 23.9 at 390x844).
  Proposed: the check deals Flood with `{ pins: ["floodPreWide"] }` (it compares against boards recorded on main), or it
  compares the size of a square for a game whose board shape changed on a new stamp.

## 7. Minefield

- **arcade-play-check (minesweeper)**: the world now follows the screen (the board reaches down to the Reveal / Flag
  row), so the check's fixed 380:644 aspect no longer holds. Proposed: `arenaFits` reads the world's drawn size from the
  `data-mf-world` attribute instead of the fixed aspect.
- **presentation-geometry-check**: the Reveal / Flag toggle row is pinned at 52 px; the mockup's big toggle is 60 px.
  Proposed: the minesweeper row 52 → 60 (16 in a room), with the matching bottom.css rule.

## 8. Fixtures that need re-recording (Joe's yes)

- **celebrations-off.json** (celebrations-check, "off, standings" and "off, final2"): the only difference is the Box Six
  tile's content hash in the icon's URL (`/tiles/sudoku.webp?v=…`), because the tile is now drawn as Killer Sudoku. The
  same kind of re-record was done for earlier tile re-exports. "off, reveal150" is section 4's pin.
