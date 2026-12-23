# Final review of existing assertions

No existing check or fixture was edited in the completion pass from e13615991. The [verbatim historical diff](approved-check-lines.diff) records every previously changed line in the existing checks and deal-identity helper from f2d73cc2 to e13615991. The original approvals and reasons follow below.

## Awaiting Joe's approval · Ballpark reveal

One proposed change in `scripts/number-overhaul-measure-numline-check.ts`. The live Normal band includes exactly 3%. With decimal boundaries handled consistently the second line is now correctly close, so the reveal opens on the incomplete third line. That breaks four linked expectations about verdicts, selected tab, markers and labels. Move this deliberately missed line to 4% on both tested stamps. This still tests five joins, the first missed tab and the exact text. The new completion check separately exercises the inclusive boundary on both sides of the truth. No other lines would change.

```diff
-  // Ballpark: line 1 exact, line 2 every marker 3 % off, line 3 two placed.
+  // Ballpark: line 1 exact, line 2 every marker 4 % off, line 3 two placed.
-    const off = (t: number) => (t > 5000 ? t - 300 : t + 300);
+    const off = (t: number) => (t > 5000 ? t - 400 : t + 400);
-    ok(rows.length === 5 && rows.every((r) => /3\.0% off/.test(r.textContent ?? "")), `Ballpark ${label}: each number says how far off it was (${rows.map((r) => r.textContent).join(" | ")})`);
+    ok(rows.length === 5 && rows.every((r) => /4\.0% off/.test(r.textContent ?? "")), `Ballpark ${label}: each number says how far off it was (${rows.map((r) => r.textContent).join(" | ")})`);
```

The ladder failure is a separate difficulty finding. No assertion relaxation, stamp pin or tuning change is proposed.

---

# Check lines the Number redesign needs changed (for Joe's yes first)

**Applied, 14 Dec 2026 (Joe's yes, 21:40).** Every diff below is in, with `<date>` = 14 Dec 2026, and Joe's choices:
sound-review-fixes-check option (b), retired games keep their recordings; games-moods-check the first diff (the screens'
Featured game moves); number-levels-ladder-check not pinned: instead Ballpark Easy is judged on wider bands on the
ballparkRev 1 stamp (full within 4 %, nothing at 25 %, bullseye 1.5 % unchanged; `BALLPARK_WIDE_EASY_FULL` /
`BALLPARK_WIDE_EASY_ZERO` in `src/lib/duel/numberRedesign.ts`, proved in number-redesign-check), so Easy's elite reaches
200 at least as often as Normal's. The intro demos for Exact, Ballpark, Integer Pyramid and Checkout stay stopped until the
puzzle frame session fixes the intro box layout. The text below is the proposal as Joe saw it.

Each diff is against the branch's base (#729's head, f2d73cc2). `<date>` is the day Joe says yes.

## Exact (exactParRev 1)

### scripts/standard-number-check.ts
Fails today: `Exact slow: got 182, want 179` (the live deal is now on the par stamp: 150 + 30 × 18 ÷ 45 … + 20).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign"; // Changed with Joe's approval, <date>
@@ after pinPreBallparkBullseyes(true);
+pinPreNumberRedesign(true); // Changed with Joe's approval, <date> (routine consequence of the Number redesign's stamps)
```

### scripts/number-depth-check.ts
Fails today: `Exact: the elegance bonus is explained` (the live help names the par bonus).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign";
@@ after pinPreNumberOverhaul(true);
+// Changed with Joe's approval, <date> (routine consequence of the Number redesign): its stamps are proved by
+// number-redesign-check; this check deals the depth stamps before them.
+pinPreNumberRedesign(true);
```

### scripts/partial-credit-check.ts
Fails today: `target 6100 … 6135: pinned deal matches main's` (six deals now carry exactParRev and par).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign";
@@ after pinPreLogicOverhaul1(true);
+// Changed with Joe's approval, <date> (routine consequence of the Number redesign): deals as before exactParRev 1.
+pinPreNumberRedesign(true);
```

### scripts/deal-identity-check.ts and scripts/deal-identity-lib.ts
A new layer and a new era switch, appended last.

```diff
@@ scripts/deal-identity-check.ts, the layers in their order
-… topsyLine d3Speed d3Maze wordStar", "the layers in their order");
+… topsyLine d3Speed d3Maze wordStar numberRedesign", "the layers in their order"); // Changed with Joe's approval, <date> (the Number redesign's layer, last)
@@ scripts/deal-identity-check.ts, the era switches' count
-(the current count)
+(the current count + 1): preNumberRedesign, appended
@@ scripts/deal-identity-lib.ts POST_RECORDING_PINS
-… "clayPreOvercharge", "whackPreOvercharge"];
+… "clayPreOvercharge", "whackPreOvercharge", "preNumberRedesign"]; // Changed with Joe's approval, <date> (the Number redesign, appended)
```

## Ballpark (ballparkRev 1)

### scripts/number-ballpark-bulls-check.ts
Fails today (5 of 19): its "live" deal is now on ballparkRev 1 (the wider bands), not the bullseyes stamp it proves.
With this one pin it passes 19 of 19 (run on a scratch copy, 14 Dec 2026).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign"; // Changed with Joe's approval, <date>
+pinPreNumberRedesign(true); // (routine consequence of the Number redesign: this check proves the bullseyes stamp)
```

### scripts/number-levels-ladder-check.ts: a finding, not a routine pin (Joe's call)
Fails today (1 of 89): `numline: the elite reaches 200 on Easy at least as often as on Normal (90 % ≥ 92 %)`. The wider
bands (full credit within 3 %, bullseye 1.5 %) lift Normal's elite a little more than Easy's. Sessions don't decide
difficulty, so this is left to Joe: pin the check to today's stamps, or retune Easy's Ballpark. A trial run with
`pinPreNumberRedesign(true)` on a scratch copy gave unrelated failures in other games (measure, checkout), so that pin
is **not** proposed until it is understood.

## Retiring Operator and Brimful (equation, measure)

Number goes from 8 live games to 6 (still at least 6, the floor), 83 live games to 81, 21 retired to 23, the star total
249 to 243. The mirror moves by `supabase/migrations/20261214130000_retire_operator_brimful.sql`, which adds the two ids
to whatever the mirror holds (so it composes with the Word redesign's Cryptogrid retirement in either order). Counts
below are for this branch alone; if Cryptogrid merges first, each is one game (three stars) further on. Each diff
below was run on a scratch copy on 14 Dec 2026 and passes (category-pool, practice-goals 6260 assertions,
practice-progress, retirement 61 of 61 with its database part); the copies were deleted.

### scripts/category-pool-check.ts (3 failing lines)
```diff
-const POOL: Record<string, number> = { word: 9, number: 8, speed: 6, attention: 6, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
+// Changed with Joe's approval, <date>: Operator and Brimful retired (the Number redesign): Number 8 → 6.
+const POOL: Record<string, number> = { word: 9, number: 6, speed: 6, attention: 6, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
@@
-if (ACTIVE_PUZZLE_TYPES.length !== 83) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 83`);
+// Changed with Joe's approval, <date>: Operator and Brimful retired (83 → 81).
+if (ACTIVE_PUZZLE_TYPES.length !== 81) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 81`);
```

### scripts/practice-goals-check.ts (1 failing line)
The 4 Classic challenges on the two games are hidden (`challengeLive`), 195 → 191.
```diff
-check(PRACTICE_CHALLENGES.filter(challengeLive).length === 195 && …, "the 195 Classic ones on live games are live; Hard and Expert wait");
+// Changed with Joe's approval, <date>: the 4 Classic challenges on Operator and Brimful are hidden (195 → 191 live).
+check(PRACTICE_CHALLENGES.filter(challengeLive).length === 191 && …, "the 191 Classic ones on live games are live; Hard and Expert wait");
```

### scripts/retirement-check.ts (10 failing lines)
```diff
+const NUMBER_REDESIGN = ["equation", "measure"]; // Changed with Joe's approval, <date>
-check(retired.length === 21 && [...NINE, ...EARLIER].every(…), `21 retired games, the nine of 13 Nov 2026 among them (${retired.length})`);
+check(retired.length === 23 && [...NINE, ...EARLIER, ...NUMBER_REDESIGN].every(…), `23 retired games, the nine of 13 Nov 2026 among them (${retired.length})`);
-check(ACTIVE_PUZZLE_TYPES.length === 83 && …, `83 live games (${ACTIVE_PUZZLE_TYPES.length})`);
+check(ACTIVE_PUZZLE_TYPES.length === 81 && …, `81 live games (${ACTIVE_PUZZLE_TYPES.length})`);
-check(STAR_TOTAL_MAX === … && STAR_TOTAL_MAX === 249, …);
+check(STAR_TOTAL_MAX === … && STAR_TOTAL_MAX === 243, …);
@@ the migration seeds the mirror (line 122)
 A merged migration can't be edited, so the seed in 20261117300000 can never list today's 23 again. Proposed: keep the
 check, but read the mirror the migrations leave (section 5's database part already applies every migration and checks
 it), i.e. replace the static parse with
-check(seed !== null && seeded.join() === [...retired].sort().join() && Number(seed[2]) === STAR_TOTAL_MAX, "the migration seeds the mirror with today's list and total");
+check(seed !== null && seeded.length === 21 && Number(seed[2]) === 249, "the first migration seeded the mirror with the 21 of 13 Nov 2026 and 249 stars");
+// …and in section 5: the mirror after every migration is today's list (the static seed is history since <date>).
+check(q("SELECT array_to_string(retired, ',') FROM public.game_retirement;") === [...retired].sort().join(), "the migrations leave the mirror at today's list");
@@ section 5, the database
-=== "21:249", "the mirror holds 21 games and 249 stars"
+=== "23:243", "the mirror holds 23 games and 243 stars"
-// 248 live stars and one on a retired game (Gradient) …
-=== "248", "the star total leaves the retired game's star out (248 of 249)"
-"248 live stars unlock Obsidian, not Diamond"
-=== "249" && /diamond/ …, "every live star unlocks Diamond"
-/"stars": 249/ …
-=== "250", "bring-back: the restored game's star counts again"
+// 242 live stars and one on a retired game (Gradient) …
+=== "242", "the star total leaves the retired game's star out (242 of 243)"
+"242 live stars unlock Obsidian, not Diamond"
+=== "243" && /diamond/ …, "every live star unlocks Diamond"
+/"stars": 243/ …
+=== "244", "bring-back: the restored game's star counts again"
```
"a gem already unlocked stays unlocked" fails today only because the lines before it do.

### scripts/sound-review-fixes-check.ts (5 failing lines, a choice for Joe)
`equation.drop` and `measure.pour / fill / empty / reset` have new-sound recordings (`public/sounds/<slot>.mp3`, listed in
`newGameSounds.data.ts`) and the check holds that every new sound belongs to a live game. Either:
(a) remove the five recordings and their entries (nothing plays them now), or
(b) let the check pass a retired game's slot:
```diff
-  check(live(prefixOf(slot)), `${slot}: not a live (unretired) game's slot`);
+  // Changed with Joe's approval, <date>: retired games keep their recordings (Operator and Brimful, 14 Dec 2026).
+  check(games.has(prefixOf(slot)), `${slot}: not a game's slot`);
```
Not done either way until Joe chooses.

### scripts/practice-progress-check.ts (1 failing line)
```diff
-    // Changed with Joe's approval, 13 Nov 2026: nine games retired, 83 live games × 3 levels = 249.
-    check(rules.STAR_TOTAL_MAX === 249 && …, `249 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
+    // Changed with Joe's approval, <date>: Operator and Brimful retired, 81 live games × 3 levels = 243.
+    check(rules.STAR_TOTAL_MAX === 243 && …, `243 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
```

### scripts/games-moods-check.tsx (1 failing line, a choice for Joe)
`on the screens' fixed day the game of the day is unchanged`: with 81 live games the game of the week for the screens'
fixed day (Mon 26 Oct 2026) is the game the day used to pick, so the day moves on to the next lowest (Gemstone). The rule
the check proves just before it (keep the old pick unless it is the week's game, then the next lowest) still holds on
every day of the three years it walks. Either accept that the screens' Featured game moves:
```diff
-  check(gameOfTheDay("2026-10-26") === oldPick("2026-10-26", ACTIVE_PUZZLE_TYPES), "on the screens' fixed day the game of the day is unchanged");
+  // Changed with Joe's approval, <date>: retiring Operator and Brimful makes the fixed day's old pick the week's game.
+  check(gameOfTheDay("2026-10-26") === oldPick("2026-10-26", ACTIVE_PUZZLE_TYPES, gameOfTheWeek(ukWeekKey("2026-10-26"))), "on the screens' fixed day the game of the day follows the rule");
```
or keep the screens' Featured game by another fixed day (a change to the screens' clock, which several checks share).

### Found and fixed in the redesign itself (not check changes)
game-identity-check's "no Game over headline" rule caught a bare "Time’s up" in the loss figures of Exact, Integer
Pyramid and Counterweight; they now say "At the buzzer, no route shown", "Every stone placed at the buzzer" and
"Balanced at the buzzer". The two games' identity entries, moment names, motifs, mood places and v5 tile spots are
removed (those lists hold only live games), and the badge catalogue doc says All-Rounder is 81 games.
score-row's generated data was stale since the Exact commit (it still showed Elegance 15); regenerated
(`bun scripts/score-row-build.ts --write`), it reads Finish 150, Speed 30, Par 20.

## Second set, applied 14 Dec 2026 (Joe's yes, 23:40)

Three more checks fail only because Operator and Brimful are retired. None is applied; each diff is exactly what would
change.

### scripts/number-batch-check.ts (2 failing lines, both for Brimful)
`measure: not active` and `measure: not in the number room draw`. Brimful is retired, so the per-game loop asks the
opposite for it (every other assertion in the loop, the stored-round, proof and score ones, is kept for Brimful):
```diff
 for (const type of TYPES) {
   const def = puzzleDef(type);
-  ok(ACTIVE_PUZZLE_TYPES.includes(type), `${type}: not active`);
+  // Changed with Joe's approval, <date>: Brimful (measure) retired; its stored rounds still replay and grade below.
+  const retired = type === "measure";
+  ok(ACTIVE_PUZZLE_TYPES.includes(type) !== retired, retired ? `${type}: still active` : `${type}: not active`);
   ok(def.category === "number", `${type}: category ${def.category}`);
-  ok(typesInCategory("number").includes(type), `${type}: not in the number room draw`);
+  ok(typesInCategory("number").includes(type) !== retired, retired ? `${type}: still in the number room draw` : `${type}: not in the number room draw`);
```

### scripts/puzzle-finish-check.ts (1 failing line)
```diff
-ok(allPuzzleTypes.length === 51, `51 active puzzle-category games (${allPuzzleTypes.length})`);
+// Changed with Joe's approval, <date>: Operator and Brimful retired: 49.
+ok(allPuzzleTypes.length === 49, `49 active puzzle-category games (${allPuzzleTypes.length})`);
```

### scripts/puzzle-surface-check.tsx (1 failing line)
```diff
 // Changed with Joe's approval, 13 Nov 2026: Blackout, Gradient, Turntable and Bang On retired (Minefield, moved to Logic, is an engine game): 47.
-assert.equal(active.length, 47);
+// Changed with Joe's approval, <date>: Operator and Brimful retired: 45.
+assert.equal(active.length, 45);
```

### Intro demos
Counterweight's demo (recorded in the live round) no longer replays in the intro box since the mockup pass moved its beam
under the frame's figure slot, the same reason as Exact, Ballpark, Integer Pyramid and Checkout. It is taken out of
`scripts/fixtures/number-demos.json`, so number-demos-check shows it as pending with the other four; the server's stop
rule (balanceRev 5) keeps any older saved demo from playing. All five wait for the puzzle-frame session's intro box.

## Third set, applied 15 Dec 2026 (Joe's yes, 01:25; found 14 Dec 2026, once the second set's count passed)

### scripts/puzzle-surface-check.tsx (1 more failing line, hidden behind the 47 → 45 count until it passed)
Each active puzzle is drawn in 8 phases and sizes; 45 puzzles give 360 (was 47 × 8 = 376):
```diff
 // Changed with Joe's approval, 13 Nov 2026: the same 47 puzzles × 8 phases and sizes (was 51 × 8 = 408).
-assert.equal(phases, 376);
+// Changed with Joe's approval, <date> (Operator and Brimful retired): the same 45 puzzles × 8 phases and sizes (was 47 × 8 = 376).
+assert.equal(phases, 360);
```
