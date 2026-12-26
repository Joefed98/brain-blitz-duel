# Puzzles B: six games, new rules (26 Dec 2026)

From the roster review's "Change" list. Older rounds replay and score exactly as before (`puzzles-b-legacy-check`: 96 deals and 1,072 grades recorded before the first change). Every new number is a trial until Joe has played it. The dated record is in `docs/history/puzzles.md`.

## Blueprint

- **Stamp:** `blueprintRev` 2 → 3
- **Round length:** Easy 90 → 75 s, Normal 120 → 90, Hard 120 → 105, Expert 120 → 110
- **What was wrong:** A match only counted if you pressed Check, so an edit could lose it. The fullest stack was also about par, so using fewer cubes was never a real choice.
- **What changed:** A match is kept the moment it stands and nothing can take it away. The speed points stop there; the other 20 are for the fewest cubes in any match. New shadows leave a real hunt (Normal's fullest stack is about 19 cubes against a par of 14). Check is now Done, a flick down takes a cube off, and a match on par ends the round.
- **Against the Call:** Further than the Call, which only asked for the last match to be recorded: on the old shadows that alone would have left nothing to do after matching.

![Blueprint, before and after, 390 × 844](blueprint-before-after.jpg)

## Heave

- **Stamp:** `pushRev` 5 → 6
- **Round length:** Easy 120 → 75 s, Normal 120 → 90, Hard 120 → 100, Expert 120 → 110
- **What was wrong:** Good crate puzzles behind a swipe for every step, and each Undo took back only one step.
- **What changed:** Tap an empty square to walk there by the shortest way; swipe to push. Undo takes back the last push with the walking after it. Same boards.
- **Against the Call:** As the Call. A swipe with no crate beside you still walks one square.

![Heave, before and after, 390 × 844](heave-before-after.jpg)

## Pipeline

- **Stamp:** `pipesRev` 6 → 7
- **Round length:** Easy and Normal 120 → 75 s, Hard 120 → 90, Expert 120 → 110
- **What was wrong:** The water waited for you, so you could join everything dry and only then open the valve.
- **What changed:** The water opens by itself at 35 s at every level; players still work outwards from the valve and can open it sooner. After 35 s it also comes back 2 s after a spill has drained, and a spill counts as 4 turns, so a spill buys no dry time. The valve glows for the last 5 s. Smaller new boards. Never touching the valve still finishes, at 170 or more, but never 200.
- **Against the Call:** As the Call and Joe's decision. The return after a spill, its 4 turns and the smaller boards are additions. The practice challenge "Mains pressure" moves from 72 s to 56 s with the new full-speed mark.

![Pipeline, before and after, 390 × 844](pipeline-before-after.jpg)

## Turntable

- **Stamp:** `ringsRev` 6 → 7
- **Round length:** 60 s, unchanged
- **What was wrong:** You had to picture a turn's effect on up to four rings, and every round of a level used the same gears.
- **What changed:** Hold a turn arrow to see where every jewel it moves would land; let go to turn, slide off to cancel. A quick tap turns at once. Easy now has three gear trains and the other levels four, at the same par.
- **Against the Call:** As the Call, plus the extra gear trains: the preview alone would have made one fixed layout easier, not fresher.

![Turntable, before and after, 390 × 844](turntable-before-after.jpg)

## Codebreaker

- **Stamp:** `codebreakerRev` 2 → 3
- **Round length:** Easy 90 → 60 s, Normal 120 → 75, Hard 120 → 90, Expert 120 → 110
- **What was wrong:** One free row left too much guessing, and a lucky early hit paid well.
- **What changed:** Two free rows are marked for everyone. The second is chosen to split what the first leaves evenly, never by looking at the code. Tries are 5 / 6 / 7 / 8 (were 7 / 8 / 9 / 9) and the target 3 / 3 / 4 / 5 (was 4 / 5 / 7 / 8); the target can always be met from the marks alone.
- **Against the Call:** As the Call. Tries and target are tighter, or two free rows would hand out the bonus. A lucky first try is still 1 in 28 on Normal. The practice challenge "Elementary" (5 tries or fewer) means less now that Normal has 6.

![Codebreaker, before and after, 390 × 844](codebreaker-before-after.jpg)

## Trail

- **Stamp:** `trailRev` 1 → 2
- **Round length:** Easy 120 → 60 s, Normal 120 → 75, Hard 120 → 90, Expert 120 → 110
- **What was wrong:** The crossing counts were often settled early, every square taken back cost points, and the round was long.
- **What changed:** Smaller grids: 5 × 5 on Easy and Normal, 6 × 6 on Hard and Expert. Turning back costs 4 once, however many squares you take back (it was 2 a square). New boards must have places in the first half where only the counts choose the way.
- **Against the Call:** As the Call, plus the rule on where the counts matter. That gain is modest: about 3 such places in the first 12 steps on Normal, against 2.6 in 18 before.

![Trail, before and after, 390 × 844](trail-before-after.jpg)

## Changed check lines

Old lines start with `-`, new ones with `+`. No assertion was removed and no limit loosened. Files that are new are not listed.

`scripts/blueprint-checked-check.ts`

```diff
+import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
+// This check pins the stamp before Puzzles B (blueprint-kept-check proves blueprintRev 3).
+pinPrePuzzlesB(true);
```

`scripts/codebreaker-agreed-check.ts`

```diff
+import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
+pinPrePuzzlesB(true); // these rules are codebreakerRev 2's; the two free rows (3) are codebreaker-probes-check's
+
```

`scripts/deal-identity-check.ts`

```diff
-    ok(DEAL_LAYERS.map((l) => l.name).join(" ") === "standard pipesPlaced puzzleNotes parMoves operatorGaps partialCredit wordNov7 notesFree gameReviewNov15 logicOverhaul1 logic2 numberOverhaul patternNov15 wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed tenfallAgreed whackAgreed clayAgreed d3Maze wordStar attentionRedesign patternDec14 numberRedesign wordRedesign regionsGiven towerScatter floodWide killerSudoku ringsGears patternDec22 logicDeadline logicDec22", "the layers in their order"); // Changed under Joe's rule of 24 Dec 2026 (the layers added since; the older ones in their order) // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+    ok(DEAL_LAYERS.map((l) => l.name).join(" ") === "standard pipesPlaced puzzleNotes parMoves operatorGaps partialCredit wordNov7 notesFree gameReviewNov15 logicOverhaul1 logic2 numberOverhaul patternNov15 wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed tenfallAgreed whackAgreed clayAgreed d3Maze wordStar attentionRedesign patternDec14 numberRedesign wordRedesign regionsGiven towerScatter floodWide killerSudoku ringsGears patternDec22 logicDeadline logicDec22 puzzlesB", "the layers in their order"); // Changed under Joe's rule of 24 Dec 2026 (the layers added since; the older ones in their order) // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
-    ok(names.size === 219, `219 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft)
+    ok(names.size === 220, `220 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before prePuzzlesB)
```

`scripts/deal-identity-lib.ts`: `POST_RECORDING_PINS` gains `"prePuzzlesB"` at its end.

`scripts/logic-agreed-b-legacy-check.ts`

```diff
-    const now = (legacyDeal(type, d.level, d.seed, []) as unknown as Record<string, number>)[STAMP[type]];
+    const now = (legacyDeal(type, d.level, d.seed, type === "codebreaker" ? ["prePuzzlesB"] : []) as unknown as Record<string, number>)[STAMP[type]];
```

`scripts/logic-dec22/trail.ts`

```diff
+import { pinPrePuzzlesB } from "../../src/lib/duel/puzzlesB";
+pinPrePuzzlesB(true); // these boards are trailRev 1's; the smaller grids (2) are trail-excursion-check's
+
```

`scripts/logic-review-fixes-check.ts`

```diff
-  const { EX_GIVENS, EX_PATH } = await import("../src/puzzles/trail");
+  const { EX_GIVENS, EX_PATH, EX_RULES } = await import("../src/puzzles/trail");
+  const { TRAIL_TURNS_BANK, trailTurnsPuzzle } = await import("../src/lib/duel/puzzlesB/trail.server");
-  ok(EX_GIVENS.filter((g) => g !== null).length === 10 && trCountSolutions(EX_GIVENS, 2) === 1, "trail: the intro example has ten fixed numbers and exactly one path");
-  ok(EX_PATH.length === 36 && new Set(EX_PATH).size === 36 && EX_PATH.every((c, i) => i === 0 || trAdjacent(EX_PATH[i - 1]!, c)) && EX_GIVENS.every((g, cell) => g === null || EX_PATH[g - 1] === cell), "trail: the intro path is a king-move path through the fixed numbers");
+  ok(!TRAIL_TURNS_BANK.normal.some((e) => [0, 1, 2, 3, 4, 5, 6, 7].some((turn) => { const p = trailTurnsPuzzle("normal", e, turn); return key(p.givens) === key(EX_GIVENS) || p.solution!.join() === EX_PATH.join(); })), "trail: nor one trailRev 2 deals");
+  ok(EX_GIVENS.filter((g) => g !== null).length === 6 && trCountSolutions(EX_GIVENS, 2, 5, undefined, undefined, EX_RULES) === 1, "trail: the intro example has six fixed numbers and exactly one path");
+  ok(EX_PATH.length === 25 && new Set(EX_PATH).size === 25 && EX_PATH.every((c, i) => i === 0 || trAdjacent(EX_PATH[i - 1]!, c, 5)) && EX_GIVENS.every((g, cell) => g === null || EX_PATH[g - 1] === cell), "trail: the intro path is a king-move path through the fixed numbers");
```

`scripts/logic2-demos-check.ts`

```diff
+import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
+pinPrePuzzlesB(true); // 26 Dec 2026: rooms deal trailRev 2, whose intro is the staged demo (staged-demos-check); this bundled demo stays on trailRev 1.
+
-    const dealt = type === "fillomino" || type === "fences" ? stampSignature(generatePuzzle(type as PuzzleType)) : dealtSignature(type);
+    const dealt = type === "fillomino" || type === "fences" || type === "trail" ? stampSignature(generatePuzzle(type as PuzzleType)) : dealtSignature(type);
```

`scripts/pattern-demos-check.ts`

```diff
+// 26 Dec 2026: rooms deal pipesRev 7, whose intro is the staged demo (staged-demos-check); the bundled demos stay on pipesRev 6.
+(await import("../src/lib/duel/puzzlesB")).pinPrePuzzlesB(true);
```

`scripts/pattern-logic-pictures-check.tsx`

```diff
-      const s = (game === "flood"
+      // So do Pipeline's boards from pipesRev 7 and Trail's from trailRev 2 (26 Dec 2026).
+      const s = (game === "pipes"
+        ? withSeededRandom(0x5eed, () => generatePuzzle("pipes", { level, bankSeed: 0x9e3779b1 } as Any))
+        : game === "trail"
+        ? DEALT.trail!(withSeededRandom(0x5eed, () => generatePuzzle("trail", { level, bankSeed: 0x9e3779b1 } as Any)))
+        : game === "flood"
```

`scripts/pattern-overhaul-demos-check.ts`

```diff
+import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
+pinPrePuzzlesB(true); // 26 Dec 2026: Pipeline and Heave deal later stamps now (puzzlesB.ts); this check stays on its own.
```

`scripts/pipeline-valve-check.ts`

```diff
+import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
+pinPrePuzzlesB(true); // 26 Dec 2026: rooms deal pipesRev 7 (pipeline-auto-check proves it); this check stays on pipesRev 6.
```

`scripts/practice-goals-check.ts`

```diff
-import { PIPES_VALVE_LEVELS } from "../src/lib/levels/pattern/pipes.levels";
+import { PIPES_AUTO_LEVELS } from "../src/lib/levels/pattern/pipes.levels";
-  pipes: { speed: PIPES_VALVE_STD.speed, fullByS: PIPES_VALVE_LEVELS.normal.fullByS, bonus: PIPES_VALVE_STD.turns },
+  pipes: { speed: PIPES_VALVE_STD.speed, fullByS: PIPES_AUTO_LEVELS.normal.fullByS, bonus: PIPES_VALVE_STD.turns }, // pipesRev 7 (26 Dec 2026)
-    const fullBy = (c.type === "pipes" && c.level !== "classic" ? PIPES_VALVE_LEVELS[c.level].fullByS : c.level !== "classic" && PL_LEVEL_SPEED_GAMES.includes(c.type) ? settingsFullByS(gameLevelSettings(c.type, c.level)) : null) ?? rule?.fullByS;
+    const fullBy = (c.type === "pipes" && c.level !== "classic" ? PIPES_AUTO_LEVELS[c.level].fullByS : c.level !== "classic" && PL_LEVEL_SPEED_GAMES.includes(c.type) ? settingsFullByS(gameLevelSettings(c.type, c.level)) : null) ?? rule?.fullByS;
```

`scripts/push-plate-check.ts`

```diff
+import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
+pinPrePuzzlesB(true); // 26 Dec 2026: rooms deal pushRev 6 (push-walk-check proves it); this check stays on pushRev 5.
```

`scripts/turntable-turns-check.ts`

```diff
+import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
+// This check pins the stamp before Puzzles B (turntable-trains-check proves ringsRev 7).
+pinPrePuzzlesB(true);
+
```
## Checks (all run locally, none by Actions)

**New, 10 of 10 runs each:** blueprint-kept, turntable-trains, pipeline-auto, push-walk, codebreaker-probes, trail-excursion.

**Pass:** tsc, puzzles-b-legacy (all six), blueprint, blueprint-checked, turntable-gears, turntable-turns, rings5, pipeline-valve, pipes, pipes-undo, speed-pipes-nov7, pattern-overhaul-pipes, pattern-overhaul-pipes-levels, push-plate, pattern-overhaul-push, pattern-redesign-push, codebreaker, codebreaker-agreed, trail, logic-agreed-b-legacy, logic-review-fixes, logic-current, logic-overhaul-2, logic-dec22 (Trail only; the whole check ran past 100 s), staged-demos, intro-demo, pattern-demos, logic-demos, logic2-demos, demo-intro (in parts), intro-score-text, intro-category-line, game-guide, game-catalogue, level-clocks, clock-display, difficulty, category-pool, round-max, puzzle-bands-depth, practice-goals, practice-challenge-fit, practice-bests, score-row, puzzle-notes, partial-credit, comebacks2-legacy, depth4, expansion-e9, attention-redesign, pattern-attention-speed-review-fixes, phone-notes, app-moments, play-control-clearance, puzzle-surface, haptics, sound-moments, design-lint, ci-shards, no-side-effect-imports, server-input, public-ids, server-task, offline-phone-grade, first-paint, reveal-score, theme and no-wrap (the screens of these games).

**Fail, with the same failures on the base branch:** practice-challenges, scoring-bands, standard-pattern, standard-logic, standard-live (its own player has no answer for Blueprint, Turntable or Codebreaker), deal-identity (the "16 whole rooms" line), pattern-logic-pictures (Safe), pattern-overhaul-demos, pattern-overhaul-push-levels, puzzle-frame, puzzle-input-tuning, desktop-buttons, stage-state-reload, depth-topup, scoring-rev3, standard-number, logic-levels, moments-intro, goal-line (Lamplighter), small-text (Matchmaker), hud-contrast.

**Built production server:** 20 room seeds of each game on Normal deal exactly as the source does. Perfect play scores 200 on Blueprint, Heave, Pipeline, Turntable and Codebreaker; Trail scores 180 there because that run sends no recorded drafts, and 200 with them in trail-excursion-check.
