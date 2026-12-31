# Hanoi · fewer forced transfers

## Before editing

Logic, Practice only. The brief is right about effort being spent on transfers. The other suggestion, asking players to use gold temporarily, is already true for every Normal, Hard and Expert start that passes the opening filter. I walked the graph of all shortest continuations from those starts. Six Easy starts allow an optimal route without ever lifting a ring back off gold.

On a shortest route, a *forced* transfer here means only one legal move reduces the exact remaining distance. A player still has to recognise it. A long unbroken chain of them is a poor use of all those taps. These are the actual starts admitted by the revision 3 opening rules, expressed relative to gold. The 12-ring column uses the approved Expert bank. The forced runs follow the first downhill route in post order. A different optimal route may have a different run. The earlier generator also has a 400-draw fallback that can ignore its opening rule.

| Level | Starts in the filter | One plain post empty | No branch before largest goes home | Median longest forced run | Worst |
|---|---:|---:|---:|---:|---:|
| Easy | 90 | 30 | 21 | 7 | 13 |
| Normal | 7,428 | 702 | 1,759 | 12 | 23 |
| Hard | 3,930 | 330 | 1,050 | 12 | 26 |
| Expert | 175 | 4 | 9 | 17 | 45 |

A player has to make two taps for every transfer. A drag between legal posts on the Normal example, post 2 to gold, did nothing at 375 × 667 with emulated touch and 1280 × 800 with a mouse. Tapping the empty post also gave no response. Two taps worked. On desktop Z undid the move and keys 2 then 4 made it. The legal slots, ring weight, pitch by ring size and glint on a settled stack are worth keeping. A wrong drop should still leave the ring selected. A tap at rest offers no way to tell a screen reader whether a post is empty, gold or holding a particular size.

The board uses the full column at each level. Both sizes keep whole-post hit areas. There is no reason to take any of it for a new control. The held-ring animation can already overlap the next decision. The answer shows the player's final stacks beside the first transfers from a shortest route starting on a *different* board. A tiny strip of arrows without the route's own starting state is hard to use for learning. Keep both the sunrise finish and the points box.

### Baseline

Normal at 390 × 844 and 375 × 667 (controlled Play clock) took 3.174 s to the stage, with 0 ms of forced delay between moves. Five targets at rest including the menu, five words plus two numbers. Desktop took 3.227 s. The four post buttons are active even if a post is empty. Undo and Reset join after a move. The Normal arena is 375 × 516 and 390 × 693, then 554 × 657 at 1280 × 800 and 624 × 753 at 1440 × 900. The actual four post buttons leave some of that desktop width unused.

48 room seeds per level. Great follows par at 640 ms per transfer. Good makes the first move, reverses it, then follows par at 1,050 ms per transfer. Both send every draft. Exact uses the slower tempo with no detour. These are controlled strategies, with no estimate of human percentiles.

| Level | Mean par | Great | Good | Gap | Exact |
|---|---:|---:|---:|---:|---:|
| Easy | 19.44 | 200 | 198 | 2 | 200 |
| Normal | 31.96 | 200 | 199 | 1 | 200 |
| Hard | 39.23 | 200 | 198.58 | 1.42 | 199.94 |
| Expert | 65.35 | 200 | 196.40 | 3.60 | 198.44 |

### Plan

Keep four posts, the exact minimum, free Undo and the 150 + 30 + 20 split. Choose starts with all three plain posts occupied, competing shortest openings and shorter forced runs. Prove the opening rule and minimum before the deal is admitted, with no last draw that can defeat the rule. Keep all four clocks. Reduce the time that gives every speed point in line with the work on each level.

Allow a deliberate drag and a quick upward flick to gold alongside two taps. Keep legal moves identical. Confirm the destination before the player lets go, leave room to cancel and explain a refused drop. Make the lesson show a temporary use of gold. Let the player inspect a shortest route on the very board it starts from. Use a new stamp for the deal and scoring targets.

## Revision 4

The main change is to the supply of boards. On each level I kept the agreed test for the opening, ring count, clock and par band. I built a pool offline using exact four-post distances. The table for 12 rings covers all 16,777,216 positions. Expert candidates still come from the previous proved bank. Equivalent permutations of the three working posts count as one spread. All three must be occupied.

The shortest route in the answer must have a choice before the largest ring goes home and a choice at least once per six moves on average. The longest run on that route may take up to a third of par, rounded up, or a quarter on Expert. Other optimal routes still count. The server uses three seeded draws for post, entry and permutation. No search or last draw to relax a condition. No client deal or client grade. Keeping Easy's obvious openings leaves just six genuinely different structures. That is a trade for a clearer first game. Gold's position and the order of the other posts still vary.

| Level | Spreads | Boards | Worst forced run before → after | Mean par | Full by before → after | Great | Good | Gap before → after | Exact |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Easy | 6 | 144 | 13 → 7 | 19.15 | 45 → 16 s | 200 | 195.85 | 2 → 4.15 | 198 |
| Normal | 576 | 13,824 | 23 → 12 | 31.92 | 45 → 24 s | 200 | 193.85 | 1 → 6.15 | 195.85 |
| Hard | 383 | 9,192 | 26 → 13 | 39.25 | 43 → 29 s | 200 | 192.1 | 1.42 → 7.9 | 194.1 |
| Expert | 66 | 1,584 | 45 → 17 | 65.52 | 66 → 47 s | 200 | 189.15 | 3.60 → 10.85 | 191.1 |

The original Normal target gave a full speed score to all 48 exact but slower solves. The new target takes roughly three quarters of a second per transfer. A level's longest sampled route still allows 4.1 / 2.6 / 2.1 / 1.7 s per transfer just to finish. The fast detour scored 198, 199, 199 and 199. Moving a ring back is a transfer. Undo and Reset explicitly remove moves and use time. Neither a move over par nor a finish over the target rounds back up to 200. Older revisions keep the previous rounding, opening search and time windows.

`bun scripts/audit-dec30/tower.ts --all` sent a shortest route for every layout, its drafts and matching received time through the server grader. All **24,744** layouts differed, matched the independent distance table and scored 200 on the deadline. All scored 199 one millisecond later. None earned 200 after a two-transfer detour. In addition to the saved legacy checks, 1,152 revision 3 grades on puzzles saved locally from the parent matched byte for byte. No existing run changed.

### Playing it

Tap two posts or drag between them. A stroke starts after 9 px. The held ring moves above the post where it will land, with the legal slot filled or the blocking ring outlined. A narrow upward stroke of 48 px or more offers a fast move to gold without aiming across the whole screen. Dropping back, cancelling or leaving the board by more than 12 px returns the grip. A refused move leaves it held. The base beam carries a short explanation and a contextual tip after nine seconds without a move. Size-pitched drops, the glint and the sunrise still come from the existing art and cues. G chooses gold. 1–4, Z, Backspace and R keep working.

The answer uses only the route returned after grading. It starts on the player's board. **Par route** goes to the deal, the arrows and slider walk the solution, **Yours** returns to the player's ending. An answer with no solution has no route controls. Only the Hanoi view changed. The challenge text, compact instructions, how-to, scoring reference, example, tile and poster follow the same play. The picture keeps the signed stack of eight above the beam beside four on gold.

### Frame comparison


| Screen | First live frame (s) | Targets | DOM words | Numerals | Text area | Arena (px) | Clipped |
|---|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 3.174 → 3.228 | 5 → 6 | 5 | 2 | 1.79% | 375 × 516 | 0 |
| 390 × 844 | 3.174 → 3.228 | 5 → 6 | 5 | 2 | 1.38% | 390 × 693 | 0 |
| 1280 × 800 | 3.227 → 3.236 | 5 → 6 | 20 | 6 | 2.6% | 554 × 657 | 0 |
| 1440 × 900 | 3.227 → 3.236 | 5 → 6 | 43 | 9 | 4.07% → 3.86% | 624 × 753 | 0 |

A controlled clock from Play to the first active stage, followed by a resize within each input mode. The difference in first frame is 54 ms for touch and 9 ms for desktop. The shared start was left alone. The longest required pause between moves is **0 → 0 ms**. The 3.6 s sunrise or cooled sky comes after submission. The visible points box waits for Continue. No timed input is waiting behind it.

The extra target in the instrumented count is the single drag listener covering the four buttons. There are still four independent post targets plus the menu, then Undo and Reset. Post widths rounded to whole pixels are 94 → 94, 98 → 98, 98 → 139 and 107 → 156 across the four screens above. The beam and posts now use the desktop arena width. At both narrow sizes the signed presentation keeps its scale and framing. Visible additions during play are the hovering ring over its landing post, a highlighted slot or obstruction, and brief words on the beam. The positions vary with the deal. The answer board used to stop at 260 px tall. It can now grow to the remaining height.

### Local checks

- **Pass** · `tower-agreed-check` (3,040 assertions), `tower-agreed-check --full` (13,040), `tower-scatter-check` (1,476), `tower-openings.ts --check`, `tower-contest-bank.ts --check`, `laser-tower-maze-check`, `logic-current-check`, `standard-logic-check`, `partial-credit-check`, `logic-1-levels-check`, `logic-overhaul-1-check`, `logic-polish-check`, `logic-review-fixes-check`, `difficulty-check` and the two replay comparisons above.
- **Pass on rerun** · `logic-agreed-b-legacy-check` first expected the previous live revision on 16 deals. With only the live expectation advanced, Hanoi passed ten runs and the complete nine-game check passed. The recorded deal and grade comparisons are unchanged. `logic-demos-check` initially rejected the old example, then passed all 112 checks with the new bundled recording.
- **Pass** · `game-controls-check`, `desktop-buttons-check`, `game-catalogue-check`, `game-guide-check`, `intro-score-text-check`, `practice-bests-check`, `practice-challenge-fit-check`, `practice-goals-check`, `design-lint.ts`, `design-lint-check`, `tile-scenes-check`, `game-page-poster-check`, `reveal-palette-check`. Regenerated catalogue, guide, practice signatures, challenge catalogue, tile, poster and palette. The staged app build and the changed-file TypeScript check passed. The first type pass caught a stale variable and property access and inference errors. All 22 touched TypeScript files were clean on rerun.
- **Pass** · `staged-demos-check tower` (233 assertions), readback of all six clips from a temporary local database at both narrow widths, no missed targets or page errors. A real Practice Example finished in 30 moves and the Save request supplied the bundled file. The first recorder stopped at the new points box. The second went through Continue before looking for Save.
- **Pass** · Chromium Practice play with emulated touch and desktop mouse and keys. Both completed the 34-move Normal route, with Undo, Reset, a refused drop and a nudge tested first. Compared every intermediate board to the transfer rules. Checked the finish, points and answer, then stepped forward, back and home to the player's board. The local harness normally echoes only the public puzzle and a click timed out waiting for navigation. On rerun the harness received the complete puzzle on submission as the Practice server returns it. The score display was driven with a known server grade. The real server was checked separately. No device or speaker test.
- **Fail** · `practice-challenges-check` (3,005 passed, three differences). Exact proposal below. No check threshold, exemption or recorded grade changed.
- **Pass** · Desktop reduced-motion run, window blur during a drag, Home, End and Right Arrow in the answer. Across the four levels and four sizes the browser probe found no clipped labels or smaller posts. The only browser resource warnings in the harness log were for its missing favicon.
- **Pass on rerun** · `demo-intro-check tower` first caught the new teaching board collapsing at frame zero in the absence of a loaded recording. Gave the still a natural aspect ratio. It now appears on frame zero with and without the recording. The demo played at 1,156 ms in a 374 × 498 box at 414 × 896, with no layout shift. Replaced “4 posts” with the rule for ring sizes.

## Approved stamp lines

`scripts/logic-agreed-b-legacy-check.ts`

```diff
- *   3. A game with an agreed stamp deals it now, one above the recorded one, and nothing stays pinned.
+ *   3. A game with an agreed stamp deals it now, one above the recorded one (two for Hanoi), and nothing stays pinned.
+const LIVE_STAMP: Partial<Record<LegacyType, number>> = { tower: 4 };
-    if (now !== was + (pin ? 1 : 0)) fail(`${at}: deals ${STAMP[type]} ${String(now)}, recorded ${was}`);
+    if (now !== (LIVE_STAMP[type] ?? was + (pin ? 1 : 0))) fail(`${at}: deals ${STAMP[type]} ${String(now)}, recorded ${was}`);
-  console.log(`  ${type}: ${mine.length} deals and ${answers} grades as recorded; deals ${STAMP[type]} ${pin ? "one up" : "unchanged"}`);
+  console.log(`  ${type}: ${mine.length} deals and ${answers} grades as recorded; deals ${STAMP[type]} ${LIVE_STAMP[type] ?? (pin ? "one up" : "unchanged")}`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "tower": "depthRev=3 puzzleScoreRev=3 speedPar=1 towerRev=3",
+  "tower": "depthRev=3 puzzleScoreRev=3 speedPar=1 towerRev=4",
```

`src/lib/duel/agreed/tower.ts`

```diff
-export const TOWER_REV_AGREED = 3;
+export const TOWER_REV_AGREED_FIRST = 3;
+export const TOWER_REV_AGREED = 4;
```

`src/lib/duel/logicDemoRules.ts` keeps the scattered-board test. The new line checks the live stamp first.

```diff
+import { TOWER_REV_AGREED } from "./agreed/tower";
+import { perfectPuzzlesBLive } from "./perfectPuzzlesB";
+  if (type === "tower" && perfectPuzzlesBLive() && (puzzle.type !== "tower" || puzzle.towerRev !== TOWER_REV_AGREED)) return false;
```

`src/lib/duel/bundledDemos/logic1.ts`

```diff
-import tower from "./tower.json";
+import tower from "./tower.rev4.json";
```

The earlier bundled file stays in place. The new one is a real 30-transfer Normal solve captured in local Practice, 60 actions, with the public deal only. The staged lesson below takes precedence.


#### Staged lesson

Previous recording preserved byte for byte in `scripts/fixtures/staged-demos-history/tower.towerRev-3.json` · `depthRev=3 puzzleScoreRev=3 speedPar=1 towerRev=3` · `c6f56fc067b27a84` · 4 clips · 18.87 s.

New recording in `scripts/fixtures/staged-demos/tower.json` · `depthRev=3 puzzleScoreRev=3 speedPar=1 towerRev=4` · `63c289873bb8c052` · 6 clips · 20.87 s.

“Tap to lift, then tap to drop” · “Swipe up to send a ring to gold” · “Smaller rings go on top” · “Drag the ring off gold” · “Make room for the largest ring” · “Match par for all 20 move points”

### Waiting for review · not applied

`practice-challenges-check` pins deals before 22 December and compares their speed part against today's goal. The live target changed from 45 s to 24 s. A 26 s finish really does earn full speed on the pinned round. The live round already drops to 29 at 24.001 s. The check also reports the two existing differences on `sudoku.speed` and `target.countdown`. The proposed change below would put Hanoi on the live deal for this comparison, as the check already does for Trail. This is a change to which deal is checked, so it is left out.

`scripts/practice-challenges-check.ts`

```diff
-      const puzzle = withSeededRandom(seed, () => generatePuzzle(c.type, { bankSeed: seed } as any, c.type === "trail" ? { pins: [], puzzleScoreRev: null } : undefined)); // Trail as dealt today (trailRev 2)
+      const puzzle = withSeededRandom(seed, () => generatePuzzle(c.type, { bankSeed: seed } as any, c.type === "trail" || c.type === "tower" ? { pins: [], puzzleScoreRev: null } : undefined)); // Trail and Hanoi as dealt today
```
