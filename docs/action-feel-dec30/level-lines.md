# Level settings for Grappler, Roofbound and Moon Climb: old and new lines

Proposed on 30 Dec 2026, approved by Joe the same day and **applied**. `gameLevels.ts` holds display copies of the sims' own tables (the
level pictures and their words read them), so nothing here changes how a round plays, scores or replays. No assertion is removed and none
is loosened: each check compares the same settings with the table the dealt stamp plays by.

- **Roofbound:** Hard changes. Easy and Expert are the same on flipRev 18. Normal is held in the level picture, and changes there.
- **Grappler:** all levels change (a longer reach, more moving vines, wider narrow platforms, the new speed times). The chase does not.
- **Moon Climb:** no value and no check line changes. ricoRev 11 plays the same `MOON_RACE_LEVELS` table; only the comment's stamp moves.

## `scripts/flip-cave-check.ts`

```diff
-  caveCourse, caveInit, CAVE_LEVELS, caveScore, CAVE_STD_SPEC, caveStdParts, caveStep, caveSurface, caveTouches, CAVE_CRUMBLE, CAVE_CRYSTAL, CAVE_ROUGH, CAVE_STONE, CV, FLIP_REV_CAVE,
+  caveCourse, caveInit, CAVE_LEVELS, CAVE_STEADY_LEVELS, caveScore, CAVE_STD_SPEC, caveStdParts, caveStep, caveSurface, caveTouches, CAVE_CRUMBLE, CAVE_CRYSTAL, CAVE_ROUGH, CAVE_STONE, CV, FLIP_REV_CAVE,
-  const cfg = CAVE_LEVELS[level];
+  const cfg = CAVE_STEADY_LEVELS[level];
-    `levels: ${level}: gameLevels.ts mirrors CAVE_LEVELS`,
+    `levels: ${level}: gameLevels.ts mirrors CAVE_STEADY_LEVELS`,
```

## `scripts/flip-ladder-check.ts`

```diff
-import { CAVE_LEVELS } from "../src/lib/arcade/flipCave";
+import { CAVE_STEADY_LEVELS } from "../src/lib/arcade/flipCave";
-    const cave = CAVE_LEVELS[level];
+    const cave = CAVE_STEADY_LEVELS[level];
-    ok(JSON.stringify(Object.entries(settings).sort()) === JSON.stringify(Object.entries(mirror).sort()), `${level}: gameLevels.ts mirrors the dealt stamp's CAVE_LEVELS`);
+    ok(JSON.stringify(Object.entries(settings).sort()) === JSON.stringify(Object.entries(mirror).sort()), `${level}: gameLevels.ts mirrors the dealt stamp's CAVE_STEADY_LEVELS`);
```

## `scripts/flip-levels-check.ts`

```diff
-import { CAVE_LEVELS } from "../src/lib/arcade/flipCave";
+import { CAVE_STEADY_LEVELS } from "../src/lib/arcade/flipCave";
-    const cave = CAVE_LEVELS[level];
+    const cave = CAVE_STEADY_LEVELS[level];
-    ok(JSON.stringify(Object.entries(settings).sort()) === JSON.stringify(Object.entries(mirror).sort()), `${level}: gameLevels.ts mirrors the sim's dealt CAVE_LEVELS`);
+    ok(JSON.stringify(Object.entries(settings).sort()) === JSON.stringify(Object.entries(mirror).sort()), `${level}: gameLevels.ts mirrors the sim's dealt CAVE_STEADY_LEVELS`);
```

## `scripts/flip-pairs-deal.ts`

```diff
-import { CAVE_LEVELS, CV, CVP, FLIP_REV_PAIRS, GATE_BED, GATE_CRUMBLE, GATE_STEP, GATE_TRIPLE, type CaveState } from "../src/lib/arcade/flipCave";
+import { CAVE_STEADY_LEVELS, CV, CVP, FLIP_REV_PAIRS, GATE_BED, GATE_CRUMBLE, GATE_STEP, GATE_TRIPLE, type CaveState } from "../src/lib/arcade/flipCave";
-  const c = CAVE_LEVELS[level];
+  const c = CAVE_STEADY_LEVELS[level];
```

## `scripts/swing-race-check.ts`

```diff
-  isSwingRaceState, raceBlocked, raceCatch, raceLetGo, raceMove, raceReel, raceRingAt, raceTarget, SR, SWING_RACE_KINDS, SWING_RACE_LEVELS, SWING_RACE_OF, SWING_RACE_STD_SPEC, SWING_REV_RACE, SWING_V21_INTRO_SEED, swingRaceGames,
+  isSwingRaceState, raceBlocked, raceCatch, raceLetGo, raceMove, raceReel, raceRingAt, raceTarget, SR, SWING_FLOW_LEVELS, SWING_RACE_KINDS, SWING_RACE_LEVELS, SWING_RACE_OF, SWING_RACE_STD_SPEC, SWING_REV_RACE, SWING_V21_INTRO_SEED, swingRaceGames,
-  const cfg = SWING_RACE_LEVELS[level];
-  const shown = gameLevelSettings<Record<string, unknown>>("swing", level) ?? { ...SWING_NORMAL, reachPx: 135, movingVines: 2, narrowPx: 56, targetS: 50 };
+  const cfg = SWING_FLOW_LEVELS[level];
+  const shown = gameLevelSettings<Record<string, unknown>>("swing", level) ?? { ...SWING_NORMAL, reachPx: 155, movingVines: 3, narrowPx: 80, targetS: 55 };
-  ok(shown["reachPx"] === cfg.reach && shown["movingVines"] === cfg.kinds.moving && shown["narrowPx"] === 2 * cfg.narrow && shown["targetS"] === cfg.target / 60 && shown["chase"] === chase && shown["chasePx100"] === Math.round((cfg.chase * 100) / FP), `levels: ${level}: gameLevels.ts mirrors SWING_RACE_LEVELS`);
+  ok(shown["reachPx"] === cfg.reach && shown["movingVines"] === cfg.kinds.moving && shown["narrowPx"] === 2 * cfg.narrow && shown["targetS"] === cfg.target / 60 && shown["chase"] === chase && shown["chasePx100"] === Math.round((cfg.chase * 100) / FP), `levels: ${level}: gameLevels.ts mirrors SWING_FLOW_LEVELS`);
```

## `src/lib/levels/gameLevels.ts`

```diff
-  // Roofbound (flipRev 17, 26 Dec 2026, docs/arcade-standard/flip.md "flipRev 17"): the sim's CAVE_LEVELS, mirrored
+  // Roofbound (flipRev 18, 30 Dec 2026, docs/arcade-standard/flip.md "flipRev 18"): the sim's CAVE_STEADY_LEVELS, mirrored
-      hard: { settings: { row: 13, twoClear: 0, changes: 24, beds: 3, crumbling: 2, gold: 30 } },
+      hard: { settings: { row: 13, twoClear: 25, changes: 21, beds: 2, crumbling: 1, gold: 30 } },
-  // Grappler (swingRev 21, the race, 22 Dec 2026; docs/arcade-standard/swing.md "swingRev 21"): the sim reads the stored
-  // level (swingRace.ts SWING_RACE_LEVELS, mirrored; swing-race-check holds them equal): how far a hand reaches, the moving
+  // Grappler (swingRev 23, 30 Dec 2026; docs/arcade-standard/swing.md "swingRev 23"): the sim reads the stored
+  // level (swingRace.ts SWING_FLOW_LEVELS, mirrored; swing-race-check holds them equal): how far a hand reaches, the moving
-  // all the speed points. Normal: 135 px, 2, 56 px, the last quarter, 156, 50 s.
+  // all the speed points. Normal: 155 px, 3, 80 px, the last quarter, 156, 55 s.
-      easy: { settings: { reachPx: 165, movingVines: 0, narrowPx: 80, chase: "none", chasePx100: 0, targetS: 55 } },
-      hard: { settings: { reachPx: 125, movingVines: 4, narrowPx: 46, chase: "first vine", chasePx100: 164, targetS: 52 } },
-      expert: { settings: { reachPx: 118, movingVines: 5, narrowPx: 40, chase: "first vine", chasePx100: 195, targetS: 55 } },
+      easy: { settings: { reachPx: 185, movingVines: 0, narrowPx: 104, chase: "none", chasePx100: 0, targetS: 3700 / 60 } },
+      hard: { settings: { reachPx: 145, movingVines: 5, narrowPx: 70, chase: "first vine", chasePx100: 164, targetS: 3200 / 60 } },
+      expert: { settings: { reachPx: 138, movingVines: 6, narrowPx: 64, chase: "first vine", chasePx100: 195, targetS: 3200 / 60 } },
-  // Moon Climb (ricoRev 9, the race, 22 Dec 2026; docs/arcade-standard/ricochet.md "ricoRev 9"): the sim reads the stored
+  // Moon Climb (ricoRev 9 to 11, the race; docs/arcade-standard/ricochet.md "ricoRev 9" and "ricoRev 11"): the sim reads the stored
```

## `src/lib/levels/pictures/retro-action/flip.tsx`

```diff
- * Roofbound's lever picture (flipRev 17, the paired gates, 26 Dec 2026; docs/arcade-standard/flip.md "flipRev 17").
- * Drawn from the level's own settings (GAME_LEVELS.flip, the display copy of flipCave.ts CAVE_LEVELS); Normal is mirrored
+ * Roofbound's lever picture (flipRev 18, 30 Dec 2026; docs/arcade-standard/flip.md "flipRev 18").
+ * Drawn from the level's own settings (GAME_LEVELS.flip, the display copy of flipCave.ts CAVE_STEADY_LEVELS); Normal is mirrored
-/** Normal (flipCave.ts CAVE_LEVELS.normal). */
-export const FLIP_NORMAL: FlipLook = { row: 12, twoClear: 20, changes: 17, beds: 3, crumbling: 3, gold: 34 };
+/** Normal (flipCave.ts CAVE_STEADY_LEVELS.normal). */
+export const FLIP_NORMAL: FlipLook = { row: 12, twoClear: 60, changes: 17, beds: 0, crumbling: 0, gold: 34 };
```

## `src/lib/levels/pictures/retro-action/swing.tsx`

```diff
- * registry's display copy of the sim's table (GAME_LEVELS.swing, mirroring SWING_RACE_LEVELS in
+ * registry's display copy of the sim's table (GAME_LEVELS.swing, mirroring SWING_FLOW_LEVELS in
-/** Normal (swingRace.ts SWING_RACE_LEVELS.normal): the last quarter at 400 / 256 px a tick. */
+/** Normal (swingRace.ts SWING_FLOW_LEVELS.normal): the last quarter at 400 / 256 px a tick. */
```

# Three stamp lines missed on 30 Dec

These pass on `main` and failed on this branch until Joe approved their new lines on 30 Dec 2026: they named Grappler's old live stamp, and were left out
of `check-lines.md`. Only the stamp moves, 22 to 23. Applied.

## `scripts/arcade-batch3-check.ts`

```diff
-ok(playRevOf("wavefront", generateWavefront().wavRev) === WAV_REV_TUNEC + 6 && playRevOf("breaker", generateBreaker().brkRev) === BRK_REV_TUNEF + 5 && playRevOf("burst", generateBurst().burstRev) === BURST_REV_BAND + 7 && playRevOf("swing", generateSwing().swingRev) === SWING_REV_TUNEC + 15, "new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker's brkRev 10 after the phone notes, Tuning F's spread stars, taller worlds batch 3's taller cavern, the 200 expansion's swingRev 13 and the assault course's swingRev 14, the swinging course's swingRev 15 its dark ledge runs' swingRev 16 and its sliding hooks' swingRev 17 and the bigger hero's swingRev 18, then D5's ladder's swingRev 19 and the race's swingRev 22, for Grappler, swing-x200-check, swing-assault-check, swing-rework-check, swing-dark-check and swing-slide-check; Breaker brkRev 4 adds Tuning B's 3.5 s Fireball, brkRev 5 Tuning F's 2.5 s one, arcade-tuning-f-check)");
+ok(playRevOf("wavefront", generateWavefront().wavRev) === WAV_REV_TUNEC + 6 && playRevOf("breaker", generateBreaker().brkRev) === BRK_REV_TUNEF + 5 && playRevOf("burst", generateBurst().burstRev) === BURST_REV_BAND + 7 && playRevOf("swing", generateSwing().swingRev) === SWING_REV_TUNEC + 16, "new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker's brkRev 10 after the phone notes, Tuning F's spread stars, taller worlds batch 3's taller cavern, the 200 expansion's swingRev 13 and the assault course's swingRev 14, the swinging course's swingRev 15 its dark ledge runs' swingRev 16 and its sliding hooks' swingRev 17 and the bigger hero's swingRev 18, then D5's ladder's swingRev 19 and the race's swingRev 22 and the flowing swing's swingRev 23, for Grappler, swing-x200-check, swing-assault-check, swing-rework-check, swing-dark-check and swing-slide-check; Breaker brkRev 4 adds Tuning B's 3.5 s Fireball, brkRev 5 Tuning F's 2.5 s one, arcade-tuning-f-check)");
```

## `scripts/arcade-tuning-f2-check.ts`

```diff
-  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 12 /* bubbleRev 16, coral roots; changed 22 Dec 2026 (routine consequence of bubbleRev 16); before: + 8, bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 14 /* swingRev 22, the race with the bigger Captain (Changed 24 Dec 2026 (Joe's standing rule); action-hero-check); before: + 11, swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 16 /* matchupRev 16, planned refills; changed 22 Dec 2026 (routine consequence of matchupRev 16); before: 14, matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
+  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 12 /* bubbleRev 16, coral roots; changed 22 Dec 2026 (routine consequence of bubbleRev 16); before: + 8, bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 15 /* swingRev 23, the swing that flows (30 Dec 2026); before: + 14, swingRev 22, the race with the bigger Captain (Changed 24 Dec 2026 (Joe's standing rule); action-hero-check); before: + 11, swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 16 /* matchupRev 16, planned refills; changed 22 Dec 2026 (routine consequence of matchupRev 16); before: 14, matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
```

## `scripts/arcade-tuning-g3-check.ts`

```diff
-import { SWING_REV_HERO } from "../src/lib/arcade/swingRace";
+import { SWING_REV_FLOW } from "../src/lib/arcade/swingRace";
-    ok(generateSwing().swingRev === SWING_REV_HERO, "rooms deal swingRev 22 (the race with the bigger Captain) unpinned");
+    ok(generateSwing().swingRev === SWING_REV_FLOW, "rooms deal swingRev 23 (the swing that flows) unpinned");
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_HERO\) return null/.test(src), "Grappler's demo plays only on swingRev 22"); // Changed 24 Dec 2026 (Joe's standing rule): swingRev 22 is dealt
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_FLOW\) return null/.test(src), "Grappler's demo plays only on swingRev 23"); // Changed 24 Dec 2026 (Joe's standing rule): swingRev 22 is dealt
```
