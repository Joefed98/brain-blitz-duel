# Checks, 26 December 2026

All of these ran in the cloud container on the merged branch (all six games together). Nothing was run on a phone. GitHub Actions is locked, and the full
suite is Joe's to run.

## Pass (116)

`flip-cave-check`, `flip-pairs-check`, `flip-ladder-check`, `flip-levels-check`, `flip-deal-check`, `roofbound-3d-check`, `swerve-auto-check`, `swerve2-check`, `flip-overhaul-check`, `swerve4-check`, `reactor2-check`, `reactor-check`, `flip-rev11-check`, `flip-x200-check`, `storm-three-check`, `reactor3-check`, `breaker-launch-check`, `breaker-overcharge-check`, `breaker-ladder-check`, `breaker-standard-check`, `cross19-check`, `cross18-check`, `storm-check`, `cross17-check`, `breaker16-check`, `cross-x200-check`, `arcade-standard-check swerve`, `arcade-standard-check flip`, `arcade-standard-check reactor`, `arcade-standard-check breaker`, `arcade-self-replay-check (12 runs each: flip/pairs-*, swerve/auto-*)`, `arcade-standard-check storm`, `arcade-self-replay-check (12 runs each: breaker/launch-*, cross/timetable-*)`, `arcade-self-replay-check (12 runs each: reactor/v3-*, storm/three-*)`, `arcade-standard-check cross`, `retro-summary-check`, `retro-demos-check`, `round-end-check`, `retro-b-check`, `action-demos-check`, `staged-demos-check flip`, `retro-levels-check`, `staged-demos-check swerve`, `staged-demos-check reactor`, `staged-demos-check storm`, `staged-demos-check breaker`, `staged-demos-check cross`, `arcade-help-bands-check`, `ghosts-check`, `score-row-check`, `game-guide-check`, `game-catalogue-check`, `game-identity-check`, `round-max-check`, `round-time-check`, `practice-challenge-fit-check`, `practice-goals-check`, `retro-overhaul-check`, `arcade-phone-notes-check`, `design-lint-check`, `intro-score-text-check`, `ci-shards-check`, `intro-demo-check`, `no-overcharge-check`, `no-side-effect-imports-check`, `server-task-check`, `replay-check`, `public-ids-check`, `no-run-check`, `haptics-check`, `sound-manifest-check`, `sound-retheme-check`, `category-pool-check`, `difficulty-check`, `clock-display-check`, `practice-switch-check`, `live-score-publisher-check`, `tie-break-check`, `tie-display-check`, `ratings-check`, `seasons-check`, `place-rule-check`, `event-feed-check`, `room-moments-check`, `live-feed-check`, `live-standings-check`, `badges-check`, `results-addup-check`, `security-fixes-check`, `room-figures-check`, `feel-pitch-check`, `beta-recording-check`, `three-tilt-check`, `expansion-e3-check`, `expansion-e9-check`, `arcade-tuning-f-check`, `sound-review-fixes-check`, `sound-moments-check`, `tuning-b-check`, `arcade-input-check`, `arcade-check`, `arcade-early-check`, `comebacks-legacy-check`, `action-gameplay-legacy-check`, `divide-check`, `orbit-expand-check`, `retirement-check`, `action-redesign-check`, `deal-identity-check --part=2/4`, `deal-identity-check --part=1/4`, `overcharge-o2-check`, `reveal-score-check`, `deal-identity-check --part=3/4`, `arcade-fx-check --part=3/3`, `arcade-fx-check --part=1/3`, `arcade-fx-check --part=2/3`.

`practice-goals-check` failed once on the merged branch (Spacewalk's "Express delivery" reads an older rule for older rounds, and its number was not
listed). The number was added and it passes.

In a browser, `arcade-play-check`, `arcade-device-bottom-check` and `bottom-clearance-check` pass for Roofbound, Swerve, The Reactor, The Storm and Breaker. **All three fail
for Spacewalk**, on layout only: its old arena shape and the 16 px bottom margin. The same lines fail on the base.

In the two bottom checks, the first game of each run timed out while the dev server started. Each of those games was run again and passed.

`tsc --noEmit` is clean.


## Fail, and also failing on the base before this work (20)

Each was run on the untouched base (`580bb7eef`) as well. The failing lines are the same; two of them quote the new stamp or the new wording in place of the old.

- `cross-ladder-check`: expects crossRev 15 as the live stamp
- `cross-rev11-check`: older Spacewalk wording and rules
- `practice-challenges-check`: `sudoku.speed` and `target.countdown`
- `arcade-tuning-g3-check`
- `arcade-tuning-c-check`
- `skyline-overhaul-check`
- `deal-identity-check --part=4/4`: 16 whole rooms differ from the old recording; this branch's rooms, with the new deals pinned off, match the base's on the three seeds compared
- `arcade-batch1-check`
- `arcade-batch3-check`
- `arcade-review-fixes-check`
- `arcade-tuning-f2-check`
- `arcade-tuning-g1-check`
- `presentation-geometry-check`
- `reveal-marker-check`
- `scoring-audit-arcade-check`: one of its lines names the live Spacewalk stamp, 18 on the base and 19 here
- `scoring-bands-check`
- `scoring-targets-check`
- `score-row-other-check`
- `offline-art-check`
- `attention-levels-check`: maze and spotdiff

## Timeouts

None, apart from the cold starts above.

## New checks

`flip-pairs-check`, `swerve-auto-check`, `reactor3-check`, `storm-three-check`, `breaker-launch-check`, `cross19-check`. Each passed ten times in a row, and each proves
its new rules, the dealt seeds reaching 200 through the server, and the older stamp's deal.

## Existing check lines changed

Every one follows from a new stamp. No limit was loosened and no assertion removed. Old lines start with `-`, new ones with `+`. Not repeated here:

- `scripts/arcade-self-replay-check.ts`: only additions, four entries a game at the end of the list, and their imports.
- `scripts/deal-identity-lib.ts`: the list of deal pins newer than the recording gains `flipPrePairs`, `swervePreAuto`, `stormPreThree`, `reactorPreBet`, `crossPreTimetable` and
  `breakerPreLaunch` at its end.
- `scripts/fixtures/replay-runs.json`: six runs appended (one a game); the 420 before them are unchanged.
- The intro demo recordings of these six games (`scripts/fixtures/staged-demos/`, and `action-demos.json` and `scripts/retro-demos.json` for Roofbound, Breaker and Spacewalk) were recorded again on the new stamps.
- `scripts/arcade-standard/<game>.ts`: the new stamp's entry is the live one and the old stamp's is kept beside it, still run by a check.

### `scripts/action-demos-check.ts`

```diff
-  flip: [15, 13, 12, 11, 10, 8, undefined],
+  flip: [16, 15, 13, 12, 11, 10, 8, undefined],

```

### `scripts/arcade-phone-notes-check.ts`

```diff
-ok(LIVE_BANDS.flip.rev === FLIP_REV_FLOW + 5 && LIVE_BANDS.flip.std?.rev === FLIP_REV_FLOW + 5, "LIVE_BANDS: Roofbound on flipRev 16's own spec (the cave)");
+ok(LIVE_BANDS.flip.rev === FLIP_REV_FLOW + 6 && LIVE_BANDS.flip.std?.rev === FLIP_REV_FLOW + 6, "LIVE_BANDS: Roofbound on flipRev 17's own spec (the paired gates)");
-  ok(/flipRev !== FLIP_REV_CAVE\) return null/.test(demos) && /tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 16, Tilt tiltRev 15)"); // Changed with Joe's approval, 23 Nov 2026
+  ok(/flipRev !== FLIP_REV_PAIRS\) return null/.test(demos) && /tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 17, Tilt tiltRev 15)"); // Changed with Joe's approval, 23 Nov 2026

```

### `scripts/arcade-standard-check.ts`

```diff
-  { type: "breaker", field: "brkRev", rev: 16, batch: "A" }, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  { type: "breaker", field: "brkRev", rev: 17, batch: "A" }, // The last launch, 26 Dec 2026 (was rev: 16); Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
-  { type: "cross", field: "crossRev", rev: 18, batch: "C" }, // The gameplay build, 22 Dec 2026 (the cargo run; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  { type: "cross", field: "crossRev", rev: 19, batch: "C" }, // The timetable, 26 Dec 2026 (was rev: 18); The gameplay build, 22 Dec 2026 (the cargo run; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
-  { type: "flip", field: "flipRev", rev: 16, batch: "C" },
+  { type: "flip", field: "flipRev", rev: 17, batch: "C" }, // The paired gates, 26 Dec 2026 (was rev: 16)
-  { type: "storm", field: "stormRev", rev: 2, batch: "Joulz" },
+  // stormRev 3 (26 Dec 2026, the next gameplay batch: three storms, survived 90, gold cells 90): was rev: 2.
+  { type: "storm", field: "stormRev", rev: 3, batch: "Joulz" },
-  { type: "swerve", field: "swerveRev", rev: 4, batch: "Action" },
+  // swerveRev 5 (26 Dec 2026, the gun fires by itself): Shards 80, Near misses 50, Lance breaks 50, Untouched 20.
+  { type: "swerve", field: "swerveRev", rev: 5, batch: "Action" },
-  { type: "reactor", field: "reactorRev", rev: 2, batch: "Action" },
+  { type: "reactor", field: "reactorRev", rev: 3, batch: "Action" }, // The gold stripe as a bet, 26 Dec 2026 (was rev: 2)

```

### `scripts/breaker-ladder-check.ts`

```diff
-import { BREAKER16_LEVELS, BREAKER_LEVELS, BREAKER_LEVELS_V12 } from "../src/lib/arcade/retroLevels";
+import { BREAKER17_LEVELS, BREAKER_LEVELS, BREAKER_LEVELS_V12 } from "../src/lib/arcade/retroLevels";
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 3 && LIVE_BANDS.breaker.std?.rev === BRK_REV_LADDER + 3, "LIVE_BANDS reads brkRev 16 and its own spec");
-  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 3, "the practice definition deals brkRev 16");
-  ok(/breakerArtGameFor\(BRK_REV_CHARGE\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 16");
-  ok(/brkRev=16\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 16 (${PRACTICE_STAMPS.breaker})`);
+  // brkRev 17 (26 Dec 2026, the last launch) is dealt now.
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 4 && LIVE_BANDS.breaker.std?.rev === BRK_REV_LADDER + 4, "LIVE_BANDS reads brkRev 17 and its own spec");
+  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 4, "the practice definition deals brkRev 17");
+  ok(/breakerArtGameFor\(BRK_REV_LAUNCH\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 17");
+  ok(/brkRev=17\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 17 (${PRACTICE_STAMPS.breaker})`);
-  // brkRev 16 (22 Dec 2026, the gameplay record): the help states the live lines.
-  ok(/hits you take out, up to 180/.test(help) && /every brick gone, up to 10/.test(help) && /by 75 s pays it all/.test(help), "the help states the live lines (180 on the hits, 10 for the clear, speed by 75 s)");
+  // brkRev 17 (26 Dec 2026, the last launch): the help states the live lines.
+  ok(/hits you take out, up to 100/.test(help) && /charged ball, [^"]*up to 60/.test(help) && /every brick gone, up to 20/.test(help) && /by 75 s pays it all/.test(help), "the help states the live lines (100 on the hits, 60 on the charged ones, 20 for the clear, speed by 75 s)");
-    ok(sorted(GAME_LEVELS.breaker?.levels?.[level]?.settings) === sorted(BREAKER16_LEVELS[level]), `${level}: the registry mirrors the sim's table`);
+    ok(sorted(GAME_LEVELS.breaker?.levels?.[level]?.settings) === sorted(BREAKER17_LEVELS[level]), `${level}: the registry mirrors the sim's table`);

```

### `scripts/breaker-overcharge-check.ts`

```diff
-// brkRev 16 (22 Dec 2026, the gameplay record) is the live stamp; Overcharge went with it.
-ok(LIVE_BANDS.breaker!.rev === 16, "LIVE_BANDS lists brkRev 16");
-ok(/brkRev=16\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
+// brkRev 17 (26 Dec 2026, the last launch) is the live stamp; Overcharge went with brkRev 16.
+ok(LIVE_BANDS.breaker!.rev === 17, "LIVE_BANDS lists brkRev 17");
+ok(/brkRev=17\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
-for (const rev of [12, 13, 14, 15, 16]) {
+for (const rev of [12, 13, 14, 15, 16, 17]) {
-  ok((acceptIntroDemo("breaker", row) !== null) === (rev === 16), `Breaker intro accepts only brkRev 16 (tested ${rev})`);
+  ok((acceptIntroDemo("breaker", row) !== null) === (rev === 17), `Breaker intro accepts only brkRev 17 (tested ${rev})`);
-  ok(/Bricks: [^.]*, up to 180\./.test(help.score), "the score list pays the bricks up to 180");
+  ok(/Bricks: [^.]*, up to 100\./.test(help.score), "the score list pays the bricks up to 100 (brkRev 17)");

```

### `scripts/breaker-standard-check.ts`

```diff
-  BRK_V13_BAND_CURVE, BRK_V16_BAND_CURVE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13)
+  BRK_V13_BAND_CURVE, BRK_V17_BAND_CURVE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13)
-  // brkRev 16 (22 Dec 2026, the gameplay record) is the live stamp.
-  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === 16, "practice's own generate deals brkRev 16 (brkRev 11 before the Retro overhaul)");
-  ok(LIVE_BANDS.breaker.rev === 16 && LIVE_BANDS.breaker.curve === BRK_V16_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 16 and its straight line");
+  // brkRev 17 (26 Dec 2026, the last launch) is the live stamp.
+  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === 17, "practice's own generate deals brkRev 17 (brkRev 11 before the Retro overhaul)");
+  ok(LIVE_BANDS.breaker.rev === 17 && LIVE_BANDS.breaker.curve === BRK_V17_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 17 and its straight line");
-  // brkRev 16 (22 Dec 2026, the gameplay record): the live parts, 180 / 10 / 10.
-  ok(hasScorePart(help, "Bricks", 180) && hasScorePart(help, "Wall cleared", 10) && hasScorePart(help, "Speed", 10) && help.endsWith("Total 200."), `the help states every part and the 200: ${help}`);
+  // brkRev 17 (26 Dec 2026, the last launch): the live parts, 100 / 60 / 20 / 20.
+  ok(hasScorePart(help, "Bricks", 100) && hasScorePart(help, "Charged hits", 60) && hasScorePart(help, "Wall cleared", 20) && hasScorePart(help, "Speed", 20) && help.endsWith("Total 200."), `the help states every part and the 200: ${help}`);

```

### `scripts/breaker16-check.ts`

```diff
- *     play inside a player's limits (0.25 s to react, 0.15 s between taps, the paddle at 600 px a second); rooms deal their
- *     level's list on brkRev 16 (four processes side by side);
+ *     play inside a player's limits (0.25 s to react, 0.15 s between taps, the paddle at 600 px a second); rooms dealt their
+ *     level's list on brkRev 16 until brkRev 17 (the pin breakerPreLaunch deals it; four processes side by side);
- *     caught, the levels' table is the registry's.
+ *     caught, the levels' table is frozen (the registry shows brkRev 17's, breaker-launch-check).
-import { BREAKER16_LEVELS } from "../src/lib/arcade/retroLevels";
+import { BREAKER16_LEVELS, type BREAKER17_LEVELS } from "../src/lib/arcade/retroLevels";
-    const d = generateBreaker(level);
-    ok(d.brkRev === 16 && list.includes(d.seed), `${level}: rooms deal one of the level's proved seeds on brkRev 16`);
+    const d = withDealOptions({ pins: ["breakerPreLaunch"] }, () => generateBreaker(level));
+    ok(d.brkRev === 16 && list.includes(d.seed), `${level}: the pin breakerPreLaunch deals one of the level's proved seeds on brkRev 16`);
-  for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["breaker"]!.levels[level]!.settings) === JSON.stringify(BREAKER16_LEVELS[level]), `${level}: the registry's settings are the sim's`);
+  for (const level of ["easy", "hard", "expert"] as const) {
+    // brkRev 17's table (the registry's now) is this one with its own charge.
+    const { settle, ridePct, ...walls } = GAME_LEVELS["breaker"]!.levels[level]!.settings as unknown as (typeof BREAKER17_LEVELS)[Level];
+    ok(JSON.stringify(walls) === JSON.stringify(BREAKER16_LEVELS[level]) && !!settle && !!ridePct, `${level}: the registry's settings are the sim's, the charge aside`);
+  }

```

### `scripts/cross-rev11-check.ts`

```diff
-  ok(/damage-free/i.test(help.score) && hasScorePart(help.score, "Deliveries", 100) && help.score.endsWith("Total 200.") && !/hit costs/.test(help.score), `the help's score: the core line, damage-free deliveries, no hit cost, 200 (${help.score})`);
+  ok(/damage-free/i.test(help.score) && hasScorePart(help.score, "Deliveries", /* crossRev 19, 26 Dec 2026 (was 100) */ 50) && help.score.endsWith("Total 200.") && !/hit costs/.test(help.score), `the help's score: the core line, damage-free deliveries, no hit cost, 200 (${help.score})`);

```

### `scripts/cross-x200-check.ts`

```diff
-  ok(generateCross().crossRev === CROSS_REV_FLOW + 7, "rooms deal crossRev 18");
+  ok(generateCross().crossRev === CROSS_REV_FLOW + 8, "rooms deal crossRev 19"); // crossRev 19, the timetable, since 26 Dec 2026 (cross19-check covers it; was + 7, 18)

```

### `scripts/cross18-check.ts`

```diff
- *  1. The deal: rooms deal crossRev 18 on its proved list with its own 90 s clock; the pins deal the older stamps.
+ *  1. The deal: rooms dealt crossRev 18 on its proved list with its own 90 s clock (the crossPreTimetable pin since
+ *     crossRev 19, 26 Dec 2026); the pins deal the older stamps.
-  const puzzle = dealAt("cross", level, 11) as CrossPuzzleData;
+  const puzzle = withDealOptions({ pins: ["crossPreTimetable"] }, () => dealAt("cross", level, 11)) as CrossPuzzleData; // crossRev 19 since 26 Dec 2026 (was: no pin)
-  const base = dealAt("cross", level, 0) as CrossPuzzleData;
+  const base = withDealOptions({ pins: ["crossPreTimetable"] }, () => dealAt("cross", level, 0)) as CrossPuzzleData; // crossRev 19 since 26 Dec 2026 (was: no pin)

```

### `scripts/deal-identity-check.ts`

```diff
-    ok(names.size === 219, `219 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft)
+    // 26 Dec 2026 (the next gameplay batch, Arcade A): flipPrePairs, swervePreAuto, stormPreThree, reactorPreBet, crossPreTimetable and breakerPreLaunch, 225.
+    ok(names.size === 225, `225 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before the next gameplay batch, 26 Dec 2026)

```

### `scripts/expansion-e3-check.ts`

```diff
-  type BrkState, BRK_REV_CHARGE } from "../src/lib/arcade/breaker";
+  type BrkState, BRK_REV_LAUNCH } from "../src/lib/arcade/breaker";
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CHARGE && LIVE_BANDS.breaker.strictRev === BRK_REV_STRICT, "the help reads the new stamp; the score-bands revision is brkRev 8");
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_LAUNCH && LIVE_BANDS.breaker.strictRev === BRK_REV_STRICT, "the help reads the new stamp; the score-bands revision is brkRev 8");

```

### `scripts/flip-cave-check.ts`

```diff
-import { generateFlip, pinFlipPreCave } from "../src/lib/duel/arcade.server";
+import { generateFlip, pinFlipPreCave, pinFlipPrePairs } from "../src/lib/duel/arcade.server";
+import { pairsShown } from "./flip-pairs-deal";
+// Rooms deal flipRev 17 (the paired gates, flip-pairs-check) since 26 Dec 2026; this check reads the deal before it.
+pinFlipPrePairs(true);
-    shown["row"] === cfg.row && shown["twoClear"] === cfg.wide && shown["changes"] === cfg.mix[GATE_STEP] + 2 * cfg.mix[GATE_TRIPLE] && shown["beds"] === cfg.mix[GATE_BED] && shown["crumbling"] === cfg.mix[GATE_CRUMBLE] && shown["gold"] === cfg.gold,
+    shown["row"] === cfg.row && shown["twoClear"] === cfg.wide && shown["changes"] === pairsShown(level).changes && shown["beds"] === pairsShown(level).beds && shown["crumbling"] === pairsShown(level).crumbling && shown["gold"] === cfg.gold,

```

### `scripts/flip-deal-check.ts`

```diff
-  ok(LIVE_BANDS.flip.rev === 16 && LIVE_BANDS.flip.std?.rev === 16, "LIVE_BANDS reads flipRev 16 (the cave) on its own spec");
+  ok(LIVE_BANDS.flip.rev === 17 && LIVE_BANDS.flip.std?.rev === 17, "LIVE_BANDS reads flipRev 17 (the paired gates) on its own spec");
-  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_CAVE\) return null/.test(demo), "the intro demo plays one recorded on flipRev 16 (the stamp rooms deal)");
+  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_PAIRS\) return null/.test(demo), "the intro demo plays one recorded on flipRev 17 (the stamp rooms deal)");

```

### `scripts/flip-ladder-check.ts`

```diff
-import { CAVE_LEVELS, GATE_BED, GATE_CRUMBLE, GATE_STEP, GATE_TRIPLE } from "../src/lib/arcade/flipCave";
+import { CAVE_LEVELS } from "../src/lib/arcade/flipCave";
+import { pairsShown } from "./flip-pairs-deal";
-    const mirror = { row: cave.row, twoClear: cave.wide, changes: cave.mix[GATE_STEP]! + 2 * cave.mix[GATE_TRIPLE]!, beds: cave.mix[GATE_BED], crumbling: cave.mix[GATE_CRUMBLE], gold: cave.gold };
+    const mirror = { ...pairsShown(level), row: cave.row, twoClear: cave.wide, gold: cave.gold };

```

### `scripts/flip-levels-check.ts`

```diff
-import { CAVE_LEVELS, GATE_BED, GATE_CRUMBLE, GATE_STEP, GATE_TRIPLE } from "../src/lib/arcade/flipCave";
+import { CAVE_LEVELS } from "../src/lib/arcade/flipCave";
+import { pairsShown } from "./flip-pairs-deal";
-    // flipRev 16's cave since 22 Dec 2026 (CAVE_LEVELS); the older tables are frozen with the sim.
+    // flipRev 16's cave since 22 Dec 2026 (CAVE_LEVELS), flipRev 17's paired gates since 26 Dec 2026; the older tables are frozen with the sim.
-    const mirror = { row: cave.row, twoClear: cave.wide, changes: cave.mix[GATE_STEP]! + 2 * cave.mix[GATE_TRIPLE]!, beds: cave.mix[GATE_BED], crumbling: cave.mix[GATE_CRUMBLE], gold: cave.gold };
+    const mirror = { ...pairsShown(level), row: cave.row, twoClear: cave.wide, gold: cave.gold };

```

### `scripts/flip-overhaul-check.ts`

```diff
-  ok(LIVE_BANDS.flip.rev === 16 && LIVE_BANDS.flip.std?.rev === 16, "LIVE_BANDS reads flipRev 16 (the cave) on its own spec");
+  ok(LIVE_BANDS.flip.rev === 17 && LIVE_BANDS.flip.std?.rev === 17, "LIVE_BANDS reads flipRev 17 (the paired gates) on its own spec");
-  // flipRev 16 (22 Dec 2026): the challenge is Gold rush, the ten gold landings that pay.
-  ok(mine.some((c) => c.id === "flip.sweet-spot" && /ten gold landings/.test(c.text)), "Gold rush asks for the ten gold landings that pay (flipRev 16)");
+  // flipRev 17 (26 Dec 2026): the challenge is Solid gold, twenty gold landings (the ones that pay).
+  ok(mine.some((c) => c.id === "flip.sweet-spot" && /twenty gold landings/.test(c.text)), "Solid gold asks for the twenty gold landings that pay (flipRev 17)");

```

### `scripts/flip-rev11-check.ts`

```diff
-ok(LIVE_BANDS.flip.rev === 16 && LIVE_BANDS.flip.std?.rev === 16, "the help reads flipRev 16's own spec (the cave)");
+ok(LIVE_BANDS.flip.rev === 17 && LIVE_BANDS.flip.std?.rev === 17, "the help reads flipRev 17's own spec (the paired gates)");
-  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_CAVE) return null;'), "the intro demo plays only when recorded on flipRev 16 (the stamp rooms deal)");
+  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_PAIRS) return null;'), "the intro demo plays only when recorded on flipRev 17 (the stamp rooms deal)");

```

### `scripts/flip-x200-check.ts`

```diff
-import { CAVE_STD_SPEC, FLIP_REV_CAVE } from "../src/lib/arcade/flipCave";
+import { FLIP_REV_PAIRS, PAIRS_STD_SPEC } from "../src/lib/arcade/flipCave";
-ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 16 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 16 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
+ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 17 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 17 (flipRev 16 before 26 Dec 2026, flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
-ok(LIVE_BANDS.flip.rev === FLIP_REV_CAVE && LIVE_BANDS.flip.std === CAVE_STD_SPEC && FLIP_V9_BAND_CURVE.units.join() === FLIP_V8_BAND_CURVE.units.join(), "LIVE_BANDS' curve is the dealt one (flipRev 16's; flipRev 13's until 22 Dec 2026, flipRev 11's until 15 Nov 2026, flipRev 10's before 3 Nov 2026); flipRev 9's is on flipRev 8's units");
+ok(LIVE_BANDS.flip.rev === FLIP_REV_PAIRS && LIVE_BANDS.flip.std === PAIRS_STD_SPEC && FLIP_V9_BAND_CURVE.units.join() === FLIP_V8_BAND_CURVE.units.join(), "LIVE_BANDS' curve is the dealt one (flipRev 17's; flipRev 16's until 26 Dec 2026, flipRev 13's until 22 Dec 2026, flipRev 11's until 15 Nov 2026, flipRev 10's before 3 Nov 2026); flipRev 9's is on flipRev 8's units");
-  ok(/ Total 200\.$/.test(help.score) && /Clean gates: 4 for every gate/.test(help.score) && /Gold landings: 4 more/.test(help.score) && !/rising scale/.test(help.score), `the live score help states flipRev 16's parts: ${help.score}`);
+  ok(/ Total 200\.$/.test(help.score) && /Clean gates: 3 for every gate/.test(help.score) && /Gold landings: 4 more/.test(help.score) && !/rising scale/.test(help.score), `the live score help states flipRev 17's parts: ${help.score}`);

```

### `scripts/overcharge-o2-check.ts`

```diff
-    later: { pin: "crossPreRedesign", rev: 18, demos: false }, // Changed under Joe's rule of 24 Dec 2026 (crossRev 18 is dealt, on its own rules; had no later stamp)
+    later: { pin: "crossPreRedesign", rev: 19, demos: false }, // crossRev 19 since 26 Dec 2026 (was rev: 18); Changed under Joe's rule of 24 Dec 2026 (crossRev 18 is dealt, on its own rules; had no later stamp)

```

### `scripts/practice-challenge-numbers.ts`

```diff
-import { CAVE_STD_SPEC, CV } from "../src/lib/arcade/flipCave";
+import { CVP, PAIRS_STD_SPEC } from "../src/lib/arcade/flipCave";
+import { SV5 } from "../src/lib/arcade/swerve2";
+import { STORM_THREE_STORMS } from "../src/lib/arcade/storm";
-  // The live spec is flipRev 16's (22 Dec 2026).
-  if (type === "flip") specs.push(CAVE_STD_SPEC);
+  // The live spec is flipRev 17's (26 Dec 2026).
+  if (type === "flip") specs.push(PAIRS_STD_SPEC);
-    // flipRev 16 (22 Dec 2026): the gold landings that pay in full; the crashes are counted themselves.
-    "flip.sweet-spot": { say: [[10, CV.hardCap]] },
+    // flipRev 17 (26 Dec 2026): the gold landings that pay in full; the crashes are counted themselves.
+    "flip.sweet-spot": { say: [[20, CVP.hardCap]] },
+    // crossRev 19 (26 Dec 2026): the open bays docked at are counted themselves; 20 is the rule crossRev 18's rounds were played under.
+    "cross.express-delivery": { say: [[4, 4]], th: [[4, 4], [20, 20]] },
-    // Swerve's comeback (swerveRev 2): its three challenges against the live spec.
-    "swerve.close-shave": { say: [[30, of("swerve", "Near misses")]] },
-    "swerve.lance-through": { say: [[24, of("swerve", "Lance breaks")]] },
+    // Swerve (swerveRev 5, 26 Dec 2026): near misses against the live spec; 20 broken is five beams that pay in full.
+    "swerve.close-shave": { say: [[50, of("swerve", "Near misses")]] },
+    "swerve.lance-through": { say: [[20, (SV5.cutPays.length - 1) * (SV5.lanceMax / SV5.cutPays[4]!)]] },
+    // stormRev 3 (26 Dec 2026): the three storms.
+    "storm.weathered": { say: [[3, STORM_THREE_STORMS]] },
+    "storm.dry-as-a-bone": { say: [[3, STORM_THREE_STORMS]] },

```

### `scripts/reactor2-check.ts`

```diff
- * reactor-check still proves reactorRev 1's deals and the layout both stamps share.
+ * reactor-check still proves reactorRev 1's deals and the layout both stamps share; reactor3-check proves the live stamp.
-  RC_CENTRE, RC_GEN, RC_HEAT, RC_INPUT_HOLD, RC_INPUT_TAP, RC_KEY_START, RC_LEVELS_V2, RC_POWER, RC_PRESS, RC_REV_DEALT, RC_REV_PEAK, RC_RUN_TICKS, RC_STD_SPEC_V2, RC_TANK, RC_TUNE_V2, RC_TURB,
+  RC_CENTRE, RC_GEN, RC_HEAT, RC_INPUT_HOLD, RC_INPUT_TAP, RC_KEY_START, RC_LEVELS_V2, RC_POWER, RC_PRESS, RC_REV_PEAK, RC_RUN_TICKS, RC_STD_SPEC_V2, RC_TANK, RC_TUNE_V2, RC_TURB,
+import { setDealPin } from "../src/lib/duel/dealEra";
-  ok(RC_REV_DEALT === RC_REV_PEAK, "deal: new rounds are dealt on reactorRev 2");
+  // The bet (26 Dec 2026) deals reactorRev 3 now: this check proves the deal before it, with its era pinned.
+  ok(setDealPin("reactorPreBet", true) === false && RC_REV_PEAK === 2, "deal: with reactorPreBet pinned, new rounds are dealt on reactorRev 2");

```

### `scripts/retro-demos-check.ts`

```diff
-  snake: [16, 18, false, true], hover: [16, 16, true, true], breaker: [16, 16, true, true], blockfall: [6, 6, true, true],
-  burst: [18, 18, true, true], wavefront: [19, 19, true, true], cross: [18, 18, true, true],
+  snake: [16, 18, false, true], hover: [16, 16, true, true], breaker: [17, 17, true, true], blockfall: [6, 6, true, true],
+  burst: [18, 18, true, true], wavefront: [19, 19, true, true], cross: [19, 19, true, true], // Spacewalk crossRev 19 since 26 Dec 2026 (was [18, 18, true, true]), Breaker brkRev 17 (was [16, 16, true, true])
-const replaced: Record<string, number[]> = { hover: [12, 14], breaker: [13, 15], blockfall: [2, 5], burst: [14, 17], wavefront: [16, 18], cross: [13, 17], rally: [16], beat: [15], pinball: [9, 10] };
+const replaced: Record<string, number[]> = { hover: [12, 14], breaker: [13, 15, 16], blockfall: [2, 5], burst: [14, 17], wavefront: [16, 18], cross: [13, 17, 18], rally: [16], beat: [15], pinball: [9, 10] };

```

### `scripts/retro-overhaul-check.ts`

```diff
-  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 4 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 16 (brkRev 12 four below it)"); // Changed under Joe's rule of 24 Dec 2026 (brkRev 16 is dealt; was + 2) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 5 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 17 (brkRev 12 five below it)"); // 26 Dec 2026 (the last launch; was + 4) // Changed under Joe's rule of 24 Dec 2026 (brkRev 16 is dealt; was + 2) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 4, "breaker: the help reads brkRev 16"); // Changed under Joe's rule of 24 Dec 2026 (was + 2) // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 5, "breaker: the help reads brkRev 17"); // 26 Dec 2026 (the last launch; was + 4) // Changed under Joe's rule of 24 Dec 2026 (was + 2) // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)

```

### `scripts/round-end-check.tsx`

```diff
-  shows("storm", "Survived 140,Gold cells 40,Untouched 20");
+  shows("storm", "Survived 90,Gold cells 90,Untouched 20");

```

### `scripts/storm-check.ts`

```diff
-  STORM_LEVELS, STORM_REV, STORM_REV_SURVIVAL, STORM_GHOST_OUT, STORM_STD_SPEC_V2, STORM_ORB, STORM_ORB_R, STORM_RING, STORM_RING_TH, STORM_RUN_TICKS, STORM_SPARK_R, STORM_STD_SPEC, STORM_STRIKE_TICKS, STORM_TOP, STORM_W, STORM_H,
+  STORM_LEVELS, STORM_REV, STORM_REV_SURVIVAL, STORM_GHOST_OUT, STORM_STD_SPEC_V2, STORM_STD_SPEC_V3, STORM_ORB, STORM_ORB_R, STORM_RING, STORM_RING_TH, STORM_RUN_TICKS, STORM_SPARK_R, STORM_STD_SPEC, STORM_STRIKE_TICKS, STORM_TOP, STORM_W, STORM_H,
-import { entry as dealtEntry, entryV1, STORM_ENTRY_SEEDS } from "./arcade-standard/storm";
+import { earlier as rev2Entry, entry as dealtEntry, entryV1, STORM_ENTRY_SEEDS } from "./arcade-standard/storm";
+import { setDealPin } from "../src/lib/duel/dealEra";
+
+// This check describes stormRev 1 and 2: rooms deal stormRev 3 since 26 Dec 2026 (storm-three-check), so its deals are pinned.
+setDealPin("stormPreThree", true);
-  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, type: "blockfall" }) === null && stormDealOf({ ...n, stormRev: 1 }) !== null && stormDealOf({ ...n, stormRev: 3 }) === null && stormDealOf({ ...n, level: "silly" }) === null && stormDealOf(null) === null, "deal: stormDealOf reads only a Storm puzzle");
+  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, type: "blockfall" }) === null && stormDealOf({ ...n, stormRev: 1 }) !== null && stormDealOf({ ...n, stormRev: 4 }) === null && stormDealOf({ ...n, level: "silly" }) === null && stormDealOf(null) === null, "deal: stormDealOf reads only a Storm puzzle");
-for (const [entry, spec] of [[entryV1, STORM_STD_SPEC], [dealtEntry, STORM_STD_SPEC_V2]] as const) {
+for (const [entry, spec] of [[entryV1, STORM_STD_SPEC], [rev2Entry, STORM_STD_SPEC_V2], [dealtEntry, STORM_STD_SPEC_V3]] as const) {

```

### `scripts/swerve2-check.ts`

```diff
-  SV_SHIP_R, SV_WALL_R, SWERVE_REV_COMEBACK, SWERVE_REV_FIELD, SWERVE_REV_LANCE, svField, SV_BIG_R, SV_IRON_R, SV_SMALL_R, svInit, svSetup, swerveGame2, type SvLevel,
+  SV_SHIP_R, SV_WALL_R, SWERVE_REV_COMEBACK, SWERVE_REV_FIELD, SWERVE_REV_AUTO, svField, SV_BIG_R, SV_IRON_R, SV_SMALL_R, svInit, svSetup, swerveGame2, type SvLevel,
-  ok(LIVE_BANDS.swerve?.rev === SWERVE_REV_LANCE && LIVE_BANDS.swerve?.std?.rev === SWERVE_REV_LANCE, "LIVE_BANDS carries the dealt stamp (swerveRev 4) and its spec");
+  ok(LIVE_BANDS.swerve?.rev === SWERVE_REV_AUTO && LIVE_BANDS.swerve?.std?.rev === SWERVE_REV_AUTO, "LIVE_BANDS carries the dealt stamp (swerveRev 5) and its spec");
-  ok(JSON.stringify(DESKTOP_KEYS.swerve) === JSON.stringify([["← → ↑ ↓", "steer"], ["Space", "fire"], ["Shift", "Lance"]]), "keys: arrows steer, Space fires, Shift fires the Lance");
+  ok(JSON.stringify(DESKTOP_KEYS.swerve) === JSON.stringify([["← → ↑ ↓", "steer"], ["Space", "Lance"], ["Shift", "Lance"]]), "keys: arrows steer, Space and Shift fire the Lance (swerveRev 5's gun fires by itself)");

```

### `scripts/swerve4-check.ts`

```diff
- * "swerveRev 4"). swerve2-check keeps rev 2 and 3.
+ * "swerveRev 4"). swerve2-check keeps rev 2 and 3; swerve-auto-check proves rev 5, which rooms deal since 26 Dec 2026.
-import { generateSwerve, pinSwervePreLance } from "../src/lib/duel/arcade.server";
+import { generateSwerve, pinSwervePreAuto, pinSwervePreLance } from "../src/lib/duel/arcade.server";
-/* 1. Rooms. */
+/* 1. Rooms (as before swerveRev 5: scripts/swerve-auto-check.ts proves what rooms deal now). */
+pinSwervePreAuto(true);
+pinSwervePreAuto(false);

```
