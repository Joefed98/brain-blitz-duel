# Batch health, 24 December 2026

Checks that already failed on `claude/gameplay-batch-dec22` (at `9524cbd68`; its newer commit `096165ac2` is merged in here) before any looks work, found from draft PRs 860 to 881, and the five answers given on 24 December. The exact lines of every changed check are in this branch's diff.

## Done

1. **The 35 check files** carry their approved lines. `score-bug-check` L57 (Gemstone) is left to PR 881. In `sound-review-fixes-check` each waiting slot still fails once its url is set.
2. **Follow and replays.** Touchdown, Downhill, Slipstream, Gold Rush, Charge & Bank, Circuit Duel, The Divide and Landing Lights have a replay source, a drawer, their own moments and one stored run each, all at 200. The 408 stored runs before them are unchanged. Landing Lights is on the live-score list. The looks branches that redraw these games (868, 876, 878) still export everything the drawers import.
3. **Practice challenges.** 68 new ones for the 23 games that had none, listed below. Ball Tracker, Three Cups, Top Bins and Turntable are back in the pool. `scripts/challenge-kits.ts` plays all 27 games through the server's grade, and 65 real runs joined the recorded ones (309 to 374; the first 309 are unchanged). Every live goal of the 23 games is met by at least one of those runs.
4. **Flash is retired**: `RETIRED_TYPES`, the generated catalogue, the pinned counts, and a new migration for the database's list and star total (327 to 324). It is out of rooms, the Daily, Ranked, tournaments, offline packs, Practice and direct links. Stored rounds still replay and grade.
5. **Meteor's bottom-edge pass** (`arcade-device-bottom`, parts 6 to 8) waits for PR 868's final picture.

## Beyond the five answers: made, before and after

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Turntable's challenge name | Quick hands | Smooth operation | Bastion already has a "Quick hands", and names must be unique. The id is kept |
| `accounts-check`, `moderation-check`, `rated-matchmaking-check`, `games-moods-check` | play Flash as their sample game | play Ascend | a retired game can't be dealt |
| `retirement-check`, "a friend challenge…" | a Flash challenge stays open | an Ascend one does | the same |
| `retirement-check`, database seed | reads the two December migrations | reads the new one, which sets both the list and the total | the list and total now come from one file |
| `practice-challenges-check`, speed goals | the fairness kits only | Crowns, Ball Tracker, Turntable and Chroma Lines finish through `challenge-kits.ts` | three had no kit; Chroma Lines' kit never finishes today's deal, which failed on the clean batch too |
| `src/lib/duel/catalogue.ts` `DEALT_CLOCK_MS` | Flightpath shown as 45 s, Ball Tracker as 63 s; two retired games listed | both 60 s, as dealt; the two removed | `clock-display-check` failed on the clean batch |
| `src/lib/duel/revealBreakdown.ts` (display only) | Tenfall's reveal added a false row, "Adjustment: +180 points" | Speed 30 of 30, Efficiency 14 of 20, no false row | its stored lines use two short forms the reader didn't know. Stored scores are unchanged, and it is the only one of 583 recorded runs whose rows changed. `results-addup-check` failed on the clean batch |
| Flash's leftovers | a motif, an identity entry, a finish-moment name and a score row | the motif's drawing is archived, the rest removed | as for every retired game |
| `practice-progress-check` L162 | 327 stars | 324 | Flash |
| `puzzle-finish-check` L51 | 61 puzzle games | 60 | Flash |
| `puzzle-surface-check` L19 and L137 | 56 games, 448 passes | 55 and 440 | Flash |
| `scripts/screens/brain-fixture.ts` | the picture's sample player has Flash and Eagle Eye scores | Snap and Labyrinth, the same scores | both retired; `brain-profile-check` failed on the clean batch over Eagle Eye |
| `docs/badges/catalogue.md` | All-Rounder: 81 games | 108 games | `badges-check` failed on the clean batch |

## Needs a yes: proposed check lines, not made

Each was tested in a throwaway copy, where the check passes.

**`practice-challenges-check`.** Two failures are left, both on the clean batch. Practice holds Box Six's 45 s and Exact's 30 s to the server's own clock, so players are judged correctly. The check still reads the speed points, whose maximums changed on 22 December.

```diff
@@ -342,2 +342,9 @@
-      check(sp(at) >= c.goal.max, `${c.id}: finished with ${c.goal.withinS} s used, its speed part is full (${sp(at)} of ${c.goal.max})`);
-      check(sp(late) < c.goal.max, `${c.id}: 2 s later it isn't (${sp(late)})`);
+      // Box Six and Exact are judged on the server's own clock, as Practice stores it, not on the speed part alone.
+      const clocked = c.id === "sudoku.speed" || c.id === "target.countdown";
+      const met = (g: any, s: number) =>
+        clocked
+          ? evaluateChallenge(c, { ...g, classicClock: { rev: 1, correct: g.isCorrect, elapsedMs: s * 1000, exactPar: puzzle.exactParRev !== undefined } } as any).met
+          : sp(g) >= withinMax;
+      const withinMax = c.goal.max;
+      check(met(at, withinS), `${c.id}: finished with ${withinS} s used, it is met (speed ${sp(at)} of ${withinMax})`);
+      check(!met(late, withinS + 2), `${c.id}: 2 s later it isn't (${sp(late)})`);
```

**`classic-clock-check`.** The same cause.

```diff
@@ -25 +25 @@
-  ["sudoku", "sudoku.speed", 45000, 40, false],
+  ["sudoku", "sudoku.speed", 45000, 30, false],
@@ -60 +60,3 @@
-          assert.equal(extra.parts.speed, max);
+          // Exact's speed falls the moment its goal's time passes; Box Six's stays full for longer, so its goal reads the clock.
+          const late = type === "target" && !old && elapsed > deadline;
+          assert(late ? extra.parts.speed < max : extra.parts.speed === max);
```

**`challenge-check`.** An empty Three Cups run is graded with the server's receipt time in a challenge and in Practice, but the check leaves it out of the Practice side.

```diff
@@ -490 +490 @@
-      const practice = await quiet(() => gradeAnswer(puzzle, answer, ms));
+      const practice = await quiet(() => gradeAnswer(puzzle, answer, ms, undefined, ms)); // with the server's receipt time, as Practice grades it
```

**The same cause as `challenge-check`:** `daily-check` L340 takes the same change, and `room-practice-grade-check` needs the receipt time on its Practice side for Three Cups.

```diff
@@ -340 +340 @@
-    const practice = await quiet(() => gradeAnswer(puzzle, answer, ms));
+    const practice = await quiet(() => gradeAnswer(puzzle, answer, ms, undefined, ms)); // with the server's receipt time, as Practice grades it
```

**Other checks that already failed, found while running everything that reads what this branch touches.** No looks session listed them. The app is right in each; the check names an older stamp or wording.

**`expansion-e3-check`**

```diff
-  type BrkState, BRK_REV_CLEAR } from "../src/lib/arcade/breaker";
+  type BrkState, BRK_REV_CHARGE } from "../src/lib/arcade/breaker";
-  ok(playRevOf("breaker", LIVE_BANDS.breaker.rev) === BRK_REV_CLEAR && LIVE_BANDS.breaker.strictRev === BRK_REV_STRICT, "the help reads the new stamp; the score-bands revision is brkRev 8");
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_CHARGE && LIVE_BANDS.breaker.strictRev === BRK_REV_STRICT, "the help reads the new stamp; the score-bands revision is brkRev 8");
```

**`ink-v13-check`**

```diff
-  INK_REV_D6,
+  INK_REV_FLEX,
-  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures) (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
+  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures) (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
```

**`ink-v14-check`**

```diff
-  INK_REV_D6,
+  INK_REV_FLEX,
-  ok(generateInkBridge().inkRev === INK_REV_D6, "with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
-  ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(generateInkBridge().inkRev === INK_REV_FLEX, "with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

**`number-batch-check`**

```diff
-  ok(ACTIVE_PUZZLE_TYPES.includes(type), `${type}: not active`);
+  ok(ACTIVE_PUZZLE_TYPES.includes(type) === (type !== "measure"), `${type}: active only if not retired`);
-  ok(typesInCategory("number").includes(type), `${type}: not in the number room draw`);
+  ok(typesInCategory("number").includes(type) === (type !== "measure"), `${type}: in the number room draw only if not retired`);
```

**`pattern-overhaul-gravity-check`**

```diff
-    check(same({ ...old, gravityRev: 8, tiltLimits: live.tiltLimits }, live), `seed ${seed}: gravityRev 8 deals a different puzzle from gravityRev 7 beyond the limits`);
+    check(same({ ...old, gravityRev: 8, tiltLimits: live.tiltLimits, patternTimingRev: 1 }, live), `seed ${seed}: gravityRev 8 deals a different puzzle from gravityRev 7 beyond the limits`);
```

**`practice-receipt-check`**

```diff
-ok((fns.match(/__dealtAt: Date\.now\(\)/g) ?? []).length === 2, "live deals and the intro example are sealed with the deal's time");
+ok((fns.match(/__dealtAt: Date\.now\(\)/g) ?? []).length === 3, "live deals, the same deal again and the intro example are sealed with the deal's time");
-ok(/__dealtAt: at, \.\.\.priv \} = raw;/.test(seal) && …
+ok(/__dealtAt: at, __classicClockRev: clock, \.\.\.priv \} = raw;/.test(seal) && …
```

**`puzzle-score-rev-check`**

```diff
+setDealPin("preAttentionPlay", true); // after pinPreStandard(true)
```

**`removed-games-check`**

```diff
-"old" (the made-up room's id, throughout)
+"00000000-0000-4000-8000-00000000d1d1"
```

**`scoring-bands-check`**

```diff
+setDealPin("preAttentionPlay", true); // after setDealPin("ringsPreGears", true)
+setDealPin("prePatternDec22", true);
```

**`d3-speed-ladder-check`**

```diff
@@ -31,0 +32 @@
+setDealPin("speedPreRedesign", true); // Flash tapRev 9 (22 Dec 2026): these proofs are for tapRev 8
```

- `room-practice-grade-check` L238 looks for two calls to `activeAnsweredCount`. One is now written out in place (`duel.functions.ts:1123`) and still counts active players only. Proposed: one call, and that line.
- `offline-check`: everything passes but one line. The app keeps 64.5 MB offline and the limit is 64 MB; it is 64.5 MB on the batch without this branch too, and the looks art will add to it. Trim what is kept offline, or set a new limit. Nothing is proposed here.
- `sports-demos-check`: Curl Champ's recorded demo is on curlRev 6 and rooms deal 7, so its intro shows a still. It needs a new demo recorded on curlRev 7, which replaces an existing game's fixture.
- `replay-flow-check` fails now and then by chance (1 run in 10 here). It walks Heave's pusher round a closed loop (`LLUURRDDLURD`) on an unseeded board, so a walk that moves no crate ends where it began and reads as "no change". Proposed: deal its boards from fixed seeds (`withSeededRandom`).
- `score-row-other-check` L91 wants at least 11 games with more than four score parts; the agreed gameplay leaves 3. That is a limit, so it is your call.
- `attention-overhaul-check` names Double Take spotRev 4 and Matchmaker pairRev 4 (5 are dealt), and wants the challenges of Tally, which is retired.
- `scoring-bands-check` has one failure left after its two pins: Heave's help moved from pushes to moves.
- `round-engine-parity-check`: three seeds differ, all Tempo. Rooms now move it to a proved seed, and the check's frozen copy of the old code does not. The engine deals the same thing every time.
- `security-rooms-check` fails when its random room draws Hover, Gold Rush or Touchdown: its bot can't play today's Hover and has no player for the other two, so the server flags the run. Proposed: play those three with `challenge-kits.ts`. It is a check fault; a real run at today's Hover grades 200 with no flag.
- `reveal-views-check` wants two rows of switches on Double Take. The painted reveal shows both pictures together, so one row (Market, Harbour and so on) is right.
- `standard-live-check` sends Lamplighter's corner lamps as plain squares. Proposed: the game's own `encodeLamps`. Its other failures here were browser crashes on a busy machine.
- `app-shell-check` can't finish here: Gridlock's Practice page reads the live database, and this container's network refuses it. Run it on a laptop.

Box Six's Hard challenge "Box clever" says "within 44 s", and today's Hard board gives full speed until 80 s. It isn't live yet (Hard challenges are switched off), so its text can wait for the levels work.

## New challenges

Coins follow the existing scale: 100 on some Normal and Hard ones, 250 on some Expert ones. Hard and Expert stay switched off like the rest.

| Game | Challenge | Goal | Level | Coins |
| --- | --- | --- | --- | --- |
| Crowns | Heir apparent | Place every crown without a clash. | Normal | – |
| Crowns | Swift coronation | Place every crown within 40 s. | Normal | – |
| Crowns | Crowning glory | Place every crown on Hard without a clash. | Hard | 100 |
| Hundred Metres | Clean pair of heels | Clear all ten hurdles. | Normal | – |
| Hundred Metres | On your toes | Cross the line without a stumble. | Normal | – |
| Hundred Metres | Photo finish | Cross the line within 11 s. | Normal | 100 |
| Snap | Eyes peeled | Catch every match. | Normal | – |
| Snap | Look before you leap | Finish without a wrong tap. | Normal | – |
| Snap | Hair trigger | Catch every match and average under 450 ms. | Normal | 100 |
| Common Ground | Spitting image | Clear all 22 pairs without a wrong tap. | Normal | – |
| Common Ground | Snap judgement | Clear all 22 pairs within 36 s. | Normal | – |
| Trio | No odd one out | Find ten trios without a wrong claim. | Normal | – |
| Trio | Treble time | Find ten trios within 40 s. | Normal | – |
| Trio | Extra, extra | Find 16 trios. | Normal | – |
| True Colours | Colour perfect | Get all 20 cards right. | Normal | – |
| True Colours | Quick on the uptake | Finish, averaging under 700 ms a card. | Normal | – |
| True Colours | True to type | Get all 20 cards right on Hard. | Hard | 100 |
| Landing Lights | Cleared to land | Land 20 planes. | Normal | – |
| Landing Lights | Eyes on the radar | Keep every plane apart to the end, with no close calls. | Normal | – |
| Landing Lights | Running on fumes | Land every low-fuel plane. | Normal | – |
| Word Thief | Daylight robbery | Reach the goal within 55 s. | Normal | – |
| Word Thief | Clean getaway | Reach the goal without a refused word. | Normal | – |
| Word Thief | Inside job | Grow words four times. | Normal | – |
| Round Trip | No place like home | Join every town and get back to Start. | Normal | – |
| Round Trip | Travelling salesman | Close the shortest loop there is. | Normal | – |
| Round Trip | Express tour | Close the loop within 30 s. | Normal | – |
| The Storm | Weathered | Reach the end of the storm. | Normal | – |
| The Storm | Silver lining | Collect all 20 gold cells. | Normal | – |
| The Storm | Dry as a bone | Outlast the storm without a single hit. | Normal | 100 |
| Charge & Bank | Living dangerously | Bank after the third warning light three times. | Normal | – |
| Charge & Bank | Safe deposit | Bank the whole target without losing a charge to a surge. | Normal | – |
| Charge & Bank | Money in the bank | Bank the whole target on Hard. | Hard | – |
| Night Shift | In and out | Escape all three floors with the gold. | Normal | – |
| Night Shift | Clocking off | Escape all three floors within the target time. | Normal | – |
| Night Shift | Not a soul | Escape all three floors without being spotted. | Normal | 100 |
| Vertigo | Head for heights | Reach the gate without a fall. | Normal | – |
| Vertigo | Rolling start | Reach the gate by the target time. | Normal | – |
| Vertigo | Tightrope | Reach the gate on Expert without a fall. | Expert | 250 |
| The Divide | Land grab | Reach the land target without a cut trail. | Normal | – |
| The Divide | Beacon hill | Enclose all three gold beacons. | Normal | – |
| The Divide | Divide and conquer | Reach the land target on Expert. | Expert | – |
| The Reactor | Cool running | Reach the buzzer without a meltdown. | Normal | – |
| The Reactor | All quiet | Clear every alarm first try. | Normal | – |
| The Reactor | Steady state | Hold all four systems in range for 48 s each. | Normal | – |
| Circuit Duel | Fully wired | Light 120 fresh tiles. | Normal | – |
| Circuit Duel | No shorts | Reach the buzzer without a burn-out. | Normal | – |
| Circuit Duel | Current affairs | Light 60 fresh tiles in a row. | Normal | – |
| Gold Rush | One and done | Bank 200 in one trip. | Normal | – |
| Gold Rush | Finders keepers | Bank 100 without losing a gem. | Normal | – |
| Gold Rush | Deep pockets | Dig 50 rows down. | Normal | – |
| Touchdown | Small steps | Land on all five pads. | Normal | – |
| Touchdown | Feather touch | Make three perfect landings. | Normal | – |
| Touchdown | The right stuff | Make five perfect landings on Hard. | Hard | 100 |
| Downhill | Between the poles | Reach the finish without missing a gate. | Normal | – |
| Downhill | Racing line | Finish at par time or faster. | Normal | – |
| Downhill | Black run | Reach the finish on Expert. | Expert | 250 |
| Slipstream | Off the front | Finish ahead of all five rivals. | Normal | – |
| Slipstream | Catapult | Make three slingshots. | Normal | – |
| Slipstream | Gold medal | Finish ahead of every rival on Hard. | Hard | – |
| Puck Rush | Double hat-trick | Score six goals. | Normal | – |
| Puck Rush | Clinical | Reach the target and score with every shot. | Normal | – |
| Puck Rush | Power play | Reach the target within 30 s. | Normal | – |
| Rummy Rush | Down and out | Go out with all seven cards combined. | Normal | – |
| Rummy Rush | Beat the deal | Go out within the deal’s par in turns. | Normal | – |
| Rummy Rush | Melding mind | Go out within par on Hard. | Hard | – |
| Outpost | Not on my watch | Hold the outpost through every wave. | Normal | – |
| Outpost | Bring it on | Defend four waves called early. | Normal | – |
| Outpost | All heart | Hold every wave with all four hearts left. | Normal | – |

Renamed or reworded: Codebreaker's "By the book" is **Elementary**; Roofbound's "Gold rush" is **Solid gold**; Double Take's goal is "Find seven differences."; Nucleus's is "Reach the target and score 150 or more."

Totals: 341 challenges over 120 games; 283 Classic, 256 of them live; 41 Hard; 17 Expert. Coins: 18 Classic and 20 Hard at 100, 11 Expert at 250, 292 with none.

## For the looks sessions

| PR | File and line | Cause and fix |
| --- | --- | --- |
| 860 (Number) | `src/puzzles/balanceShared.tsx:180` | `first-paint`: Counterweight's play area hugs its scales. Each scale's height is taken from the play area less 26 px, but the scale adds only 20 (`h-5`), so two scales shrink 12 px a pass until they reach 118 px. 860 replaces this layout. Its head (`62be1d338`) still fails, by 4 px: the board goes from (1.1, 565.8) 404.7×247.2 to (1.1, 561.8) 404.7×251.2. |
| 865 (Retro b) | `src/lib/arcade/wavefrontRetro.renderer.ts` (`drawWavefrontArt`) | `hud-channel` L143: the wavRev 18 and 19 picture never notes its HUD figures (`noteHud`), so the desktop side panel gets nothing. 865's `wavefrontSigned.renderer.ts` has the same gap. |
| 865 (Retro b) | `src/lib/arcade/rallyCourt.renderer.ts:459` and `:466` | Not a failure: the live POINTS chip repeats the score in the header. |
| 868 (Retro a) | `src/lib/arcade/blockfall.renderer.ts:608-612` | `hud-bands` L124: the new layout returns before the speed is noted, so the side panel has no Speed. |
| 868 (Retro a) | `src/lib/gameFrame/hudBands.ts:46` | `hud-bands`: Breaker's band is stamped `brkRev` 14 and 16 is dealt. 868 already removes this band. |
| 868 (Retro a) | `src/lib/arcade/snake.renderer.ts` (`draw`) | `arcade-device-bottom` parts 6 to 8: snakeRev 18 is drawn by `drawOrbit`, full screen with no border. The pass judges the old border, its pulse and a scripted rock and shower. It needs new lines once 868's picture is final. |
| 881 (Strategy) | `src/lib/gameFrame/hudBands.ts:53` | `hud-bands`: Tilt's band is stamped `tiltRev` 13 and 15 is dealt. 881 already rewrites this line. |
| 867 and 873 (Action) | `orbitBrushes.renderer.d.ts:3`, `ironBrushes.renderer.d.ts:11`, `actionBrushes.renderer.d.ts:14` in `src/lib/arcade/` | `game-catalogue`: each needs the word `declare` before its `const`. With it the check passes. |
| 872 (Pattern b) and 877 (Logic b) | `src/puzzles/pipes.tsx:23`, `src/puzzles/safeCracker.tsx:6` | `orbit-crash`: importing `Button` from `@/design/components` pulls in the whole set, and `vaul` writes a style tag as it loads, which crashes the check's bare page. 877's Safe Cracker no longer imports it, Pipeline still does. The proposed harness lines get round it either way. |
| 874 (Word a) | `src/polish-word/slider.css:110` and `:112` | `word-overhaul`: two `drop-shadow` glows on Slider, against the no-glows rule. Still in 874's head. |
| 881 (Strategy) | `src/lib/arcade/matchup.renderer.ts:1332` | `score-bug` L57: Gemstone's score is drawn a new way. If 881 moves it to the header, 881 should settle that line instead of the one proposed here. |
| The owner of each game | `puzzle-frame-check` | With the retired game swapped the check runs to its end and reports 40 problems: win and loss effects, and board centring, on Sudoku, Tents and Trees, Kakuro, Integer Pyramid, Exact, Lookout, Strikeout, Slider, Labyrinth, Chroma Lines, Mosaic, Gridlock and Ascend. Run it again after the looks merge. |
- **`desktop-buttons-check`** (new here): `src/lib/gameFrame/desktopButtons.ts` needs a line for Blueprint, Hundred Metres, Untangle and Vertigo, whose buttons `thumbRow.ts` lists. PR 875 already adds Codebreaker's. PRs 863 (Blueprint), 866 (Hundred Metres), 867 (Vertigo) and 872 (Untangle) should each add theirs once their buttons are final.
- **`arcade-review-fixes-check`** (new here): Hover's HUD shows GOLD STARS and the count, but no longer the total. `hoverGoldHudText` in `src/lib/arcade/hover.renderer.ts` is written and unused. PR 868 owns it: put "4/10" back, or propose a new line.
- **`arena-world-check`** (new here): on a phone, Meteor, Breaker (PR 868), Wavefront, Fission and Spacewalk (PR 865) draw a picture that isn't their world's shape. Minefield (PR 877) draws a taller world on a phone than on a computer. Bonk (PR 869) and Tenfall (PR 866) report no world to the check at all.
- **`game-page-poster-check`** (new here): Swerve, Swish, Ringer and Flightpath show their tile because they have no poster picture yet. PRs 862 and 873 own them.

## Every check, before and after

"10 of 10" is `repeat-check` on this branch. `landscape` and `desktop-geometry` ran with the runner's time limit doubled (`JOULZ_TIMEOUT_SCALE=2`): one run takes 260 to 350 s on this small container and the limit is 300 s. "fail" on the clean batch means the check failed at `9524cbd68`.

### Now passing

| Check | Clean batch | Now | Cause |
| --- | --- | --- | --- |
| flip-overhaul, flip-deal, flip-ladder, flip-rev11, flip-x200 | fail | 10 of 10 | Roofbound deals flipRev 16; the checks pinned or named 13 |
| arcade-phone-notes | fail | 10 of 10 | named Roofbound 13 and Tilt 13 |
| skyline-rev12, skyline-levels, skyline-ladder, skyline-overhaul | fail | 10 of 10 | High Rise deals 15, and one pin alone lands on 14 |
| ricochet-mid | fail | 10 of 10 | Moon Climb deals 9 |
| swing-dark, swing-rev8, swing-rework, swing-slide, swing-ladder | fail | 10 of 10 | Grappler deals 21 |
| blockfall, blockfall-ladder, moon-blockzone | fail | 10 of 10 | Blockzone deals 6 |
| breaker-ladder, retro-overhaul | fail | 10 of 10 | Breaker deals 16, Wavefront 19 |
| play-control-clearance | fail | 10 of 10 | orbitRev 20 follows the same rule as 12 to 19 |
| orbit-crash | fail | 10 of 10 | Pipeline's import crashed its bare page; it also needed orbitRev 17's deal |
| wordsearch-levels, wordsmith-levels, standard-word | fail | 10 of 10 | the Word redesign's pin was missing |
| sound-review-fixes | fail | 10 of 10 | four retired games, and eight slots waiting for recordings |
| goal-line | fail | 10 of 10 | two of its games hide the goal line on purpose |
| landscape | fail | 10 of 10 | a PhoneShell line gained `&& !upright` |
| desktop-geometry | fail | 10 of 10 | opened Cryptogrid, which is retired |
| live-feed | fail | 10 of 10 | Landing Lights was missing from the live-score list |
| follow | fail | 10 of 10 | eight games had no replay source or stored run |
| practice-goals | fail (crash) | 10 of 10 | 23 games without challenges, old totals |
| clock-display | fail | 10 of 10 | Flightpath's and Ball Tracker's shown clocks |
| badges | fail | 10 of 10 | the badge page said 81 games |
| brain-profile | fail | 10 of 10 | its sample player used a retired game |
| results-addup | fail | 10 of 10 | Tenfall's false +180 row |

### Changed or re-run because of this work

| Check | Clean batch | Now | Why it ran |
| --- | --- | --- | --- |
| category-pool, retirement | pass | 10 of 10 | Flash's counts |
| practice-progress | pass | 10 of 10 | Flash: 324 stars |
| puzzle-finish, puzzle-surface | pass | 10 of 10 | Flash's counts |
| accounts, moderation, games-moods, rated-matchmaking | pass | 10 of 10 | Ascend is their sample game |
| game-motifs, game-identity | pass | 10 of 10 | Flash's motif and identity entry |
| tile-frame | pass | 10 of 10 | Flash's live tile entry |
| score-row | pass | 10 of 10 | Flash's score row |
| replay | pass | 10 of 10 | the eight new runs |
| practice-challenge-fit | pass | 10 of 10 | the new goals |
| retro-summary, ghosts, replay-flow | pass | 10 of 10, 10 of 10, 9 of 10 | the new replay sources. replay-flow's one failure is an old chance one, above |

### Still failing, each for a known reason

| Check | Clean batch | Now | Cause |
| --- | --- | --- | --- |
| score-bug | fail | 0 of 10, one line | Gemstone, L57: PR 881 |
| game-catalogue | fail | 0 of 10 | three `.d.ts` files lack `declare`: PRs 867 and 873 (10 of 10 with it) |
| practice-challenges | fail (4) | 0 of 10, 2 lines | Box Six's and Exact's speed goals: needs a yes |
| classic-clock, challenge, daily, room-practice-grade | fail | fail | need a yes, above |
| d3-speed-ladder, ink-v13, ink-v14, number-batch, pattern-overhaul-gravity, practice-receipt, puzzle-score-rev, removed-games | fail | fail | need a yes, above; each passes with its lines |
| arena-world | fail | fail | the same 12 problems in eight games, above. Mahjong Solitaire is clean |
| desktop-layout | not run | pass (3 parts, once) | reads the Mahjong band fix |
| offline | fail | fail | offline storage is 64.5 MB, limit 64 MB, with and without this branch |
| sports-demos | fail | fail | Curl Champ's demo is on the stamp before the one dealt |
| arcade-review-fixes | fail | fail | Hover's HUD no longer shows the star total: PR 868 |
| e4-expansion | fail | pass | fixed on the batch in `096165ac2`, merged here |
| scoring-bands, score-row-other, attention-overhaul, round-engine-parity, security-rooms | fail | fail | above |
| moments-intro | fail | fail | intro layout on Puck Rush, Swerve, Vertigo and Wavefront: the looks sessions |
| reveal-views | fail | fail | wants two rows of switches on Double Take; the painted reveal shows both pictures together and needs one |
| standard-live | fail | fail | its Lamplighter answer leaves out the new lamp brackets; the rest were browser crashes on a busy machine |
| word-overhaul | fail | fail | Slider's two glows: PR 874 |
| hud-bands | fail | fail | Breaker and Blockzone: PR 868; Tilt and Gemstone: PR 881 |
| hud-channel | fail | fail | Wavefront: PR 865 |
| first-paint | fail | fail | Counterweight: PR 860 |
| puzzle-frame | fail | fail | 40 looks problems: each game's owner |
| arcade-device-bottom, parts 6, 7 and 8 | fail | fail | Meteor: waits for PR 868 |
| answer-board-size | fail | fail | 30 answer boards of the wrong size (Mosaic, Matchmaker, Lookout, Swapword, Checkout and Landing Lights among them): the looks sessions |
| game-page-poster | fail | fail | Swerve, Swish, Ringer and Flightpath have no poster picture yet: PRs 862 and 873 |
| desktop-buttons | fail | fail | Blueprint, Codebreaker, Hundred Metres, Untangle and Vertigo have on-screen buttons but no key-hint line for a computer. PR 875 adds Codebreaker's |
| expansion-e3 | fail | fail | names Breaker's old stamp (12); rooms deal 16 |
| app-shell | fail | fail | this container can't reach the live database |

### Passed once

action-gameplay-legacy, apex-overhaul, app-moments, app-update, arcade-help-bands, brag, burst18, careless-play, clock-round, codebreaker, cosmetic-redraws, cosmetics-art, cosmetics-motion, cups-server, curling, d6-normal-stamps, d6-sports-levels, depth-flash, difficulty, economy, expansion-e5, flip-cave, freekick-layered, game-controls, game-guide, hills, home-run-top-bins-demos, instant-replay, intro-score-text, leaderboards, level-clocks, live-reactions, migrations, move-limits, orbit-levels, orbit-overhaul, overcharge-o2, pass, pinball-standard, player-looks, pool-v9, practice-bests, practice-switch, race-lanes, race-strip, rated-stakes, rated-week-change, rated-win-count, ratings, replay-board, results-meter, reveal-beat, reveal-fold, reveal-palette, reveal-reduced-fit, reveal-score, room-formats, room-late-run, room-rounds, round-max, round-time, score-chips-fit, scoring-batch2, seasons, security-fixes, server-input, share, six-game-scoring, skins-replay, snap, sound-manifest, sound-moments, sound-on-demand, speed-levels, speed-oct14, speed-overhaul, speed-pipes-nov7, speed-redesign, speed-redesign-ladder, standard-attention, standard-scoring, standings-reveal, strip-fit, success-effects, swish10, tap-log, tie-break, topsy-line, trio, wordthief, you-page.
