# Every line changed in an existing check or check tool

Written from `git diff` against the batch branch this work started from, so it is exact: `-` is the old text, `+` the new. Each line
follows from one of the five new stamps. No limit is loosened and no assertion is removed: where a check of an older stamp read
what rooms deal today, it now asks for that older stamp by its deal pin and proves the same things about it.

## Checks

### `scripts/arcade-fx-check.ts`

```diff
-      (s) => ({ ...s, thrown: 1, pts: [20] }), // curlRev 6 (22 Dec 2026): a stone on the button is 20 (15 before)
+      (s) => ({ ...s, thrown: 1, pts: [30] }), // curlRev 8 (26 Dec 2026): a stone on the button is 30 (20 on curlRev 6 and 7, 15 before)
```

### `scripts/arcade-self-replay-check.ts`

```diff
+import { homerun10DealSeed } from "../src/lib/duel/homerunDealV10.server";
-import { INK_REV_FLEX } from "@/lib/arcade/inkBridge";
+import { INK_REV_ANCHORS, INK_REV_FLEX } from "@/lib/arcade/inkBridge";
+import { INK_ANCHOR_DEALS } from "@/lib/arcade/inkAnchors";
+import { MAHJONG_TWO_DEALS } from "../src/lib/duel/mahjongTwoDeals.server";
+  // Curl Champ curlRev 8 (26 Dec 2026, four stones on 70 s) at Normal and Expert, appended last.
+  ...(["normal", "expert"] as const).map((level) => ({ key: `curling/four-${level}`, game: curlingGameFor(8, level), checkpoint: curlingCheckpoint, mode: "events" as const, rate: 30, encode: encodeCurlingRun, replay: (seed: number, raw: string) => replayCurlingRun(seed, raw, 8, level) })),
+  // Mahjong Solitaire mahjongRev 7 (26 Dec 2026: 24 pairs round two bridges in 75 s), each level, appended last.
+  ...(["easy", "normal", "hard", "expert"] as const).map((level) => ({ key: `mahjong/two-${level}`, game: mahjongBridgeGame(level, 7), checkpoint: mahjongCheckpoint, mode: "events" as const, rate: 120, encode: encodeMahjongRun, replay: (seed: number, raw: string) => replayMahjongRun(seed, raw, 7, level), seedFor: (n: number) => MAHJONG_TWO_DEALS[level][n % MAHJONG_TWO_DEALS[level].length]! })),
+  // Downhill downhillRev 4 (26 Dec 2026, the clean run on its 75 s clock) at Normal and Expert, appended last.
+  ...(["normal", "expert"] as const).map((level) => ({ key: `downhill/clean-${level}`, game: downhillGameFor(level, 4), checkpoint: downhillCheckpoint, mode: "events" as const, rate: 60, encode: encodeDownhillRun, replay: (seed: number, raw: string) => replayDownhillRun(seed, raw, level, 4) })),
+  // Home Run homerunRev 10 (26 Dec 2026, three innings of 25 s): Normal and Expert on their dealt seeds, appended last.
+  { key: "homerun/v10", interval: HOMERUN_CHECKPOINT_INTERVAL, game: homerunGameFor(10, "normal"), checkpoint: homerunCheckpoint, mode: "events", rate: 20, encode: encodeHomerunRun, replay: (seed: number, raw: string) => replayHomerunRun(seed, raw, 10, "normal"), seedFor: (n: number) => homerun10DealSeed("normal", n) },
+  { key: "homerun/v10-expert", interval: HOMERUN_CHECKPOINT_INTERVAL, game: homerunGameFor(10, "expert"), checkpoint: homerunCheckpoint, mode: "events", rate: 20, encode: encodeHomerunRun, replay: (seed: number, raw: string) => replayHomerunRun(seed, raw, 10, "expert"), seedFor: (n: number) => homerun10DealSeed("expert", n) },
+  // Rainbow Bridge inkRev 20 (six anchor puzzles, 26 Dec 2026) at every level on its dealt seeds, appended last so every earlier entry keeps its stream.
+  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `inkbridge/anchors-${lv}`, game: inkBridgeGameFor(INK_REV_ANCHORS, lv), checkpoint: inkCheckpoint, mode: "events" as const, rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, INK_REV_ANCHORS, lv), seedFor: (n: number) => (n % INK_ANCHOR_DEALS) + 1 })),
```

### `scripts/arcade-standard-check.ts`

```diff
-  { type: "inkbridge", field: "inkRev", rev: 19, batch: "C" }, // Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
+  { type: "inkbridge", field: "inkRev", rev: 20, batch: "C" }, // Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20. Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
-  { type: "mahjong", field: "mahjongRev", rev: 6, batch: "Cards & Board" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
+  { type: "mahjong", field: "mahjongRev", rev: 7, batch: "Cards & Board" }, // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): 6 → 7. Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
-  { type: "homerun", field: "homerunRev", rev: 9, batch: "Sports" },
+  // 26 Dec 2026 (the outside review): homerunRev 10, runs 110, hits and walks 45, outs left 45.
+  { type: "homerun", field: "homerunRev", rev: 10, batch: "Sports" },
-  { type: "curling", field: "curlRev", rev: 7, batch: "Sports" },
+  { type: "curling", field: "curlRev", rev: 8, batch: "Sports" },
-  { type: "downhill", field: "downhillRev", rev: 3, batch: "Sports" },
+  { type: "downhill", field: "downhillRev", rev: 4, batch: "Sports" },
```

### `scripts/card-table-foot-check.ts`

```diff
-import { mahjongGameAt, mahjongLayoutFor, MAHJONG_REV_BRIDGES } from "../src/lib/arcade/mahjong";
+import { mahjongGameAt, mahjongLayoutFor, MAHJONG_REV_BRIDGES, MAHJONG_TWO_STACKS } from "../src/lib/arcade/mahjong";
+    // mahjongRev 7 (26 Dec 2026): each of its three stacks.
+    MAHJONG_TWO_STACKS.forEach(({ layout }, n) => {
+      const at = mahjongSignedTable(table.h, table.u, layout);
+      layout.slots.forEach((_, i) => clear(`Mahjong stack ${n + 1}, tile ${i}`, mahjongSignedRect(i, layout, at)));
+    });
```

### `scripts/cards-board-check.ts`

```diff
+import { withDealOptions } from "../src/lib/duel/dealEra";
-  ok(puzzleTimeLimitMs(generatePuzzle("minesweeper")) === 93_000 && puzzleTimeLimitMs(generatePuzzle("mahjong")) === 123_000, "Minesweeper's 90 s and Mahjong's 120 s runs on 93 s and 123 s clocks");
+  ok(puzzleTimeLimitMs(generatePuzzle("minesweeper")) === 93_000 && puzzleTimeLimitMs(withDealOptions({ pins: ["arcadePreB"] }, () => generatePuzzle("mahjong"))) === 123_000, "Minesweeper's 90 s and Mahjong's 120 s runs on 93 s and 123 s clocks");
+  ok(puzzleTimeLimitMs(generatePuzzle("mahjong")) === 78_000, "Mahjong's mahjongRev 7 runs 75 s on a 78 s clock");
```

### `scripts/cards-levels-check.ts`

```diff
-    const mj = MJ.MAHJONG_BRIDGE_RULES[l];
+    const mj = MJ.MAHJONG_TWO_RULES[l]; // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): MAHJONG_BRIDGE_RULES before
-    check(ms.tiles === mj.layout.tiles && ms.layers === mj.layout.layers && ms.quads === mj.quads && ms.bridges === mj.bridges.length && ms.seconds === mj.seconds && ms.speedFullS === mj.speedFullS && ms.shuffleCost === undefined, `mahjong ${l}: registry tiles, layers, faces dealt four times, bridges, clock and speed match the sim; no shuffle`);
+    check(ms.tiles === MJ.MAHJONG_TWO_TILES && JSON.stringify(ms.dig) === JSON.stringify(mj.dig.map((d) => d[0])) && ms.quads === mj.quads && ms.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && ms.seconds === MJ.MAHJONG_TWO_SECONDS && ms.speedFullS === mj.speedFullS && ms.shuffleCost === undefined, `mahjong ${l}: registry tiles, keystone depths, faces dealt four times, bridges, clock and speed match the sim; no shuffle`);
```

### `scripts/curling-check.ts`

```diff
-  ok(curlingStdParts({ ...s0, rev: 8 }) === null, "a revision past 7 has no parts"); // Changed under Joe's rule of 24 Dec 2026 (curlRev 7 is dealt; was 7, past 6)
+  ok(curlingStdParts({ ...s0, rev: 9 }) === null, "a revision past 8 has no parts"); // curlRev 8 is dealt (26 Dec 2026, Arcade B; was 8, past 7)
```

### `scripts/curling-levels-check.ts`

```diff
-  CURL_REDS_V6,
+  CURL_REDS_V8,
-  const reds = CURL_REDS_V6[lv];
+  const reds = CURL_REDS_V8[lv];
-  ok(note.startsWith(lv[0]!.toUpperCase() + lv.slice(1) + ":") && note.includes(["", "", "", "three", "", "five", "six"][CURL_REDS_V6[lv].placed + CURL_REDS_V6[lv].after.length]!), `${lv}: its level line names the level and its curlRev 6 reds`);
+  ok(note.startsWith(lv[0]!.toUpperCase() + lv.slice(1) + ":") && note.includes(["", "", "", "three", "", "five", "six"][CURL_REDS_V8[lv].placed + CURL_REDS_V8[lv].after.length]!), `${lv}: its level line names the level and its curlRev 8 reds`);
```

### `scripts/d6-cards-levels-check.ts`

```diff
-    const now = MJ.MAHJONG_BRIDGE_RULES[l];
-    check(reg2.tiles === now.layout.tiles && reg2.quads === now.quads && reg2.bridges === now.bridges.length && reg2.speedFullS === now.speedFullS && reg2.seconds === now.seconds, `mahjong ${l}: the registry mirrors the sim`);
+    const now = MJ.MAHJONG_TWO_RULES[l]; // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): MAHJONG_BRIDGE_RULES before
+    check(reg2.tiles === MJ.MAHJONG_TWO_TILES && reg2.quads === now.quads && reg2.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && reg2.speedFullS === now.speedFullS && reg2.seconds === MJ.MAHJONG_TWO_SECONDS, `mahjong ${l}: the registry mirrors the sim`);
```

### `scripts/d6-strategy-levels-check.ts`

```diff
-import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";
+import { INK_ANCHOR_LEVELS } from "../src/lib/arcade/inkAnchors";
-import { inkBridgeGameFor, INK_BUCKET_W, INK_D6_FIGURES, INK_LEVEL_SETS, INK_REV_D6, INK_REV_FLEX, INK_REV_HILLS, INK_RUN_TICKS } from "../src/lib/arcade/inkBridge";
+import { inkBridgeGameFor, INK_BUCKET_W, INK_D6_FIGURES, INK_LEVEL_SETS, INK_REV_D6, INK_REV_ANCHORS, INK_REV_HILLS, INK_RUN_TICKS } from "../src/lib/arcade/inkBridge";
+  // Changed 26 Dec 2026 (routine consequence of inkRev 20): the live stamp each line reads is inkRev 20 (19 before).
-    check(INK_LEVEL_SETS[l].potW === pots[l] && reg.inkbridge!.levels[l]!.settings["potW"] === INK_FLEX_LEVELS[l].potW, `inkbridge ${l}: the pot ${pots[l]} px (Normal's ${INK_BUCKET_W}), the registry inkRev 19's (${INK_FLEX_LEVELS[l].potW})`); // Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
+    check(INK_LEVEL_SETS[l].potW === pots[l] && reg.inkbridge!.levels[l]!.settings["potW"] === INK_ANCHOR_LEVELS[l].potW, `inkbridge ${l}: the pot ${pots[l]} px (Normal's ${INK_BUCKET_W}), the registry inkRev 20's (${INK_ANCHOR_LEVELS[l].potW})`); // Changed 26 Dec 2026 (routine consequence of inkRev 20); Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
-      check(p.inkRev === INK_REV_D6 && p.level === l && live.inkRev === INK_REV_FLEX && live.level === l, `inkbridge ${l} ${n}: inkRev 16 in its era, inkRev 19 in rooms, level ${l}`);
+      check(p.inkRev === INK_REV_D6 && p.level === l && live.inkRev === INK_REV_ANCHORS && live.level === l, `inkbridge ${l} ${n}: inkRev 16 in its era, inkRev 20 in rooms, level ${l}`);
-    check(p.inkRev === INK_REV_D6 && !("level" in p) && live.inkRev === INK_REV_FLEX && !("level" in live), `inkbridge normal ${n}: inkRev 16 in its era, inkRev 19 in rooms, no level`);
+    check(p.inkRev === INK_REV_D6 && !("level" in p) && live.inkRev === INK_REV_ANCHORS && !("level" in live), `inkbridge normal ${n}: inkRev 16 in its era, inkRev 20 in rooms, no level`);
```

### `scripts/deal-identity-check.ts`

```diff
-    ok(names.size === 220, `220 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before #970's roomPreJoulzFinal)
+    ok(names.size === 221, `221 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before #970's roomPreJoulzFinal; 220 before arcadePreB, 26 Dec 2026)
```

### `scripts/downhill-check.ts`

```diff
-  DH_FENCE_R, DH_FLAT_VX, DH_GATES, DH_GOLD, DH_GOLD_R, DH_INPUT_ACT, DH_INPUT_LEAN, DH_INPUT_RANGES, DH_PUSH, DH_PUSH_FULL, DH_PUSH_HALF, DH_STAND, DH_TUCK, DH_LEAN_MAX, DH_MIN_VY, DH_PANEL_W, DH_POLE_R, DH_RUN_TICKS, DH_SKIER_R, DOWNHILL_LEVELS, DOWNHILL_LEVELS_V3, DOWNHILL_STD_SPEC, DOWNHILL_STD_SPEC_V1, type DownhillState,
+  DH_FENCE_R, DH_FLAT_VX, DH_GATES, DH_GOLD, DH_GOLD_R, DH_INPUT_ACT, DH_INPUT_LEAN, DH_INPUT_RANGES, DH_PUSH, DH_PUSH_FULL, DH_PUSH_HALF, DH_STAND, DH_TUCK, DH_LEAN_MAX, DH_MIN_VY, DH_PANEL_W, DH_POLE_R, DH_RUN_TICKS, DH_SKIER_R, DOWNHILL_LEVELS, DOWNHILL_LEVELS_V4, DOWNHILL_STD_SPEC, DOWNHILL_STD_SPEC_V1, type DownhillState,
-    downhillDealOf(n) === n && downhillDealOf(h) === h && downhillDealOf({ ...n, type: "storm" }) === null && downhillDealOf({ ...n, downhillRev: 4 }) === null && downhillDealOf({ ...n, level: "silly" }) === null && downhillDealOf(null) === null,
+    downhillDealOf(n) === n && downhillDealOf(h) === h && downhillDealOf({ ...n, type: "storm" }) === null && downhillDealOf({ ...n, downhillRev: 5 }) === null && downhillDealOf({ ...n, level: "silly" }) === null && downhillDealOf(null) === null,
-  for (const l of ["easy", "hard", "expert"] as const) ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(DOWNHILL_LEVELS_V3[l]), `levels: gameLevels.ts's ${l} mirrors DOWNHILL_LEVELS_V3`);
+  for (const l of ["easy", "hard", "expert"] as const) ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(DOWNHILL_LEVELS_V4[l]), `levels: gameLevels.ts's ${l} mirrors DOWNHILL_LEVELS_V4`);
```

### `scripts/downhill-looks-check.ts`

```diff
- * downhill-looks-check (looks build, 24 Dec 2026; no browser): Downhill's signed look on downhillRev 3
+ * downhill-looks-check (looks build, 24 Dec 2026; no browser): Downhill's signed look on downhillRev 3 and 4
+import { DOWNHILL4_DEAL } from "../src/lib/duel/downhillDealV4.server";
-for (const level of LEVELS) {
-  const seed = DOWNHILL3_DEAL[level]?.[0];
+for (const [rev, deal] of [[3, DOWNHILL3_DEAL], [4, DOWNHILL4_DEAL]] as const) for (const level of LEVELS) {
+  const seed = deal[level]?.[0];
-  const s = downhillGameFor(level, 3).init(seed) as DownhillState, scene = new Scene(), F = dh3dS(s.plan.finish), hill = mtnHill(dvHill(s.plan), F), wide = dh3dWidths(3);
+  const s = downhillGameFor(level, rev).init(seed) as DownhillState, scene = new Scene(), F = dh3dS(s.plan.finish), hill = mtnHill(dvHill(s.plan), F), wide = dh3dWidths(rev);
-ok(/s\.rev >= DOWNHILL_REV\) return drawDownhillDay/.test(read("lib/arcade/downhill.renderer.ts")) && /state\.rev >= DOWNHILL_REV \? new DownhillMtnView/.test(read("lib/three/games/downhill3d.ts")), "only downhillRev 3 takes the new look; the first two stamps keep theirs");
+ok(/s\.rev >= DOWNHILL_REV_V3\) return drawDownhillDay/.test(read("lib/arcade/downhill.renderer.ts")) && /state\.rev >= DOWNHILL_REV_V3 \? new DownhillMtnView/.test(read("lib/three/games/downhill3d.ts")), "only downhillRev 3 on takes the new look; the first two stamps keep theirs");
```

### `scripts/homerun-v9-check.ts`

```diff
- *  6. rooms deal homerunRev 9 with its words; the pin `homerunPreSwipe` deals homerunRev 8 with its own; no intro demo
+ *  6. with the pin `arcadePreB` (rooms deal homerunRev 10 since 26 Dec 2026), homerunRev 9 is dealt with its words; the pin `homerunPreSwipe` deals homerunRev 8 with its own; no intro demo
+  // Rooms deal homerunRev 10 since 26 Dec 2026 (arcade-b-check); this check keeps proving homerunRev 9 under its era pin.
+  const preB = setDealPin("arcadePreB", true);
+  setDealPin("arcadePreB", preB);
```

### `scripts/ink-flex-check.ts`

```diff
+import { INK_ANCHOR_LEVELS } from "../src/lib/arcade/inkAnchors";
-    const now = withSeededRandom(1900 + n, deal);
-    const again = withSeededRandom(1900 + n, deal);
+    // Changed 26 Dec 2026 (routine consequence of inkRev 20): arcadePreB deals inkRev 19, as rooms did.
+    const now = withSeededRandom(1900 + n, () => withDealOptions({ pins: ["arcadePreB"] }, deal));
+    const again = withSeededRandom(1900 + n, () => withDealOptions({ pins: ["arcadePreB"] }, deal));
-  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(F.INK_FLEX_LEVELS[level]), `${level}: gameLevels.ts copies INK_FLEX_LEVELS`);
+  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(INK_ANCHOR_LEVELS[level]), `${level}: gameLevels.ts copies INK_ANCHOR_LEVELS`); // Changed 26 Dec 2026 (routine consequence of inkRev 20): the registry mirrors the dealt stamp's levels
-  ok(LIVE_BANDS.inkbridge?.rev === 19, "LIVE_BANDS lists inkRev 19");
-  ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("19"), "practice deals inkRev 19");
+  ok(LIVE_BANDS.inkbridge?.rev === 20, "LIVE_BANDS lists inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
+  ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("20"), "practice deals inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
```

### `scripts/ink-levels-check.ts`

```diff
-import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";
+import { INK_ANCHOR_LEVELS } from "../src/lib/arcade/inkAnchors";
-  for (const d of DIFFS) ok(JSON.stringify(GAME_LEVELS.inkbridge?.levels[d]?.settings) === JSON.stringify(INK_FLEX_LEVELS[d]), `${d}: gameLevels.ts settings mirror INK_FLEX_LEVELS.${d}`); // Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
+  for (const d of DIFFS) ok(JSON.stringify(GAME_LEVELS.inkbridge?.levels[d]?.settings) === JSON.stringify(INK_ANCHOR_LEVELS[d]), `${d}: gameLevels.ts settings mirror INK_ANCHOR_LEVELS.${d}`); // Changed 26 Dec 2026 (routine consequence of inkRev 20); Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
```

### `scripts/ink-v11-check.ts`

```diff
-  INK_REV_FLEX,
+  INK_REV_ANCHORS,
-  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ /* Changed 24 Dec 2026 (Joe's standing rule): LIVE_BANDS lists inkRev 19 (the flexible ink); before: INK_REV_D6, inkRev 16. */ live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 19, measured against inkRev 8");
+  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ /* Changed 24 Dec 2026 (Joe's standing rule): LIVE_BANDS lists inkRev 19 (the flexible ink); before: INK_REV_D6, inkRev 16. */ /* Changed 26 Dec 2026 (routine consequence of inkRev 20): INK_REV_FLEX, inkRev 19 before. */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 20, measured against inkRev 8");
```

### `scripts/ink-v13-check.ts`

```diff
-  INK_REV_FLEX,
+  INK_REV_ANCHORS,
-  INK_V13_BAND_CURVE,
+import { INK_ANCHOR_LEVELS, INK_V20_STD } from "../src/lib/arcade/inkAnchors";
+import { bandCurve } from "../src/lib/arcade/scoreBands";
-  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures) (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
+  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 20 on its core's straight line (20 a level), still against inkRev 8");
-  ok(/* Changed 22 Dec 2026 (routine consequence of inkRev 19): its three parts */ ["12 for each level’s coin in the pot", "Coins potted", "Ink efficiency", "Completion speed", "ink target", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ "40 s", "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Coins potted", 120) && hasScorePart(help.score, "Ink efficiency", 50) && hasScorePart(help.score, "Completion speed", 30), `the help's SCORE states every part and its maximum (${help.score})`);
+  ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): 20 a coin, ink 48, speed 32, full with 28 s left */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): its three parts */ ["20 for each level’s coin in the pot", "Coins potted", "Ink efficiency", "Completion speed", "ink target", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ `${INK_ANCHOR_LEVELS.normal.speedFullLeftS} s`, "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Coins potted", 120) && hasScorePart(help.score, "Ink efficiency", 48) && hasScorePart(help.score, "Completion speed", 32), `the help's SCORE states every part and its maximum (${help.score})`);
```

### `scripts/ink-v14-check.ts`

```diff
-  INK_REV_FLEX,
+  INK_REV_ANCHORS,
-  INK_V13_BAND_CURVE,
+import { INK_V20_STD } from "../src/lib/arcade/inkAnchors";
+import { bandCurve } from "../src/lib/arcade/scoreBands";
-  ok(generateInkBridge().inkRev === INK_REV_FLEX, "with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
-  ok(live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(generateInkBridge().inkRev === INK_REV_ANCHORS, "with inkRev 15's pin off, rooms deal inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 20 on its core's straight line (20 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

### `scripts/ink-x200-check.ts`

```diff
-  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19 */ live.rev === 19 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 19, measured against inkRev 8");
+  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19 */ /* Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20 */ live.rev === 20 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 20, measured against inkRev 8");
```

### `scripts/mahjong-bridges-check.ts`

```diff
-import { withDealOptions } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
+// Since 26 Dec 2026 rooms deal mahjongRev 7 (scripts/mahjong-two-check.ts): this check reads mahjongRev 6's deal and help.
+setDealPin("arcadePreB", true);
+
```

### `scripts/overcharge-o4-check.ts`

```diff
-const LIVE_REV: Partial<Record<string, number>> = { mahjong: 6, tripeaks: 8, clayshoot: 15, whack: 8 };
+const LIVE_REV: Partial<Record<string, number>> = { mahjong: 7, tripeaks: 8, clayshoot: 15, whack: 8 };
```

### `scripts/sports-controls-check.ts`

```diff
-    const puzzle = generatePuzzle(type as PuzzleType, { level }) as any;
+    const puzzle = generatePuzzle(type as PuzzleType, { level }, p.laterPin ? { pins: [p.laterPin] } : undefined) as any;
-  ok(band?.field === p.field && band.rev === p.rev && band.std === p.spec, "the live band reads the new stamp and spec");
-  ok((ARCADE_STANDARD as any)[type]?.spec === p.spec, "the arcade standard's registry holds the new spec");
+  ok(band?.field === p.field && (p.laterPin ? band.rev > p.rev : band.rev === p.rev && band.std === p.spec), "the live band reads the new stamp and spec");
+  ok(p.laterPin ? (ARCADE_STANDARD as any)[type]?.spec.rev > p.rev : (ARCADE_STANDARD as any)[type]?.spec === p.spec, "the arcade standard's registry holds the new spec");
-  if (p.levels) {
+  if (p.levels && !p.laterPin) {
```

### `scripts/sports-demos-check.ts`

```diff
-setDealPin("sportsPreControls", true); // Changed under Joe's rule of 24 Dec 2026 (the example deal the demos were recorded on; rooms deal curlRev 7)
+// Changed 26 Dec 2026 (routine consequence of curlRev 8): Curl Champ's demo is recorded on the stamp rooms deal, so the example deal is read unpinned; before: setDealPin("sportsPreControls", true).
```

### `scripts/strategy-demos-check.ts`

```diff
-ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_FLEX/.test(rules), "Rainbow Bridge: only an inkRev 19 demo plays"); // Changed 22 Dec 2026 (routine consequence of inkRev 19)
+ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_ANCHORS/.test(rules), "Rainbow Bridge: only an inkRev 20 demo plays"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed 22 Dec 2026 (routine consequence of inkRev 19)
```

### `scripts/three-downhill-check.ts`

```diff
- *  5. downhillRev 3's camera (the signed drawing, sports direction-fix/downhill, 23 Dec 2026), at every metre of 12
+ *  5. downhillRev 3 and 4's camera (the signed drawing, sports direction-fix/downhill, 23 Dec 2026), at every metre of 12
-import { downhillGameFor, downhillPlan, downhillPlanV3, downhillPoles, DOWNHILL_LEVELS_V3, DOWNHILL_REV, DH_CHECKPOINT_INTERVAL, DH_START_X, DOWNHILL_LEVELS, type DownhillState } from "../src/lib/arcade/downhill";
+import { downhillGameFor, downhillPlan, downhillPlanV3, downhillPlanV4, downhillPoles, DOWNHILL_LEVELS_V3, DOWNHILL_LEVELS_V4, DOWNHILL_REV, DOWNHILL_REV_V3, DH_CHECKPOINT_INTERVAL, DH_START_X, DOWNHILL_LEVELS, type DownhillState } from "../src/lib/arcade/downhill";
+import { DOWNHILL4_DEAL } from "../src/lib/duel/downhillDealV4.server";
-// ------------------------------------------------------------------------------------------------- 5. downhillRev 3's camera
-{
+// ------------------------------------------------------------------------------------------------- 5. downhillRev 3 and 4's camera
+for (const { rev, deal, plan: planOf, levels, metres } of [
+  { rev: DOWNHILL_REV_V3, deal: DOWNHILL3_DEAL, plan: downhillPlanV3, levels: DOWNHILL_LEVELS_V3, metres: 1700 },
+  { rev: DOWNHILL_REV, deal: DOWNHILL4_DEAL, plan: downhillPlanV4, levels: DOWNHILL_LEVELS_V4, metres: 1050 },
+]) {
-    for (const level of LEVELS) for (const seed of DOWNHILL3_DEAL[level].slice(0, 12)) {
-      const hill = dvHill(downhillPlanV3(seed, level));
+    for (const level of LEVELS) for (const seed of deal[level].slice(0, 12)) {
+      const hill = dvHill(planOf(seed, level));
-      for (let z = 0; z <= 1700; z++) {
+      for (let z = 0; z <= metres; z++) {
-    if (line[0]! >= DV_HUD_H && line[1]! <= DV3_HORIZON_MAX && boots[0]! >= DV_H * 0.55 && boots[1]! <= DV_H * 0.85 && between && turn <= 0.4) pass(`rev 3 camera, ${say}`);
-    else fail(`rev 3 camera, ${say}${between ? "" : "; the next 60 m of snow are not between them"}`);
+    if (line[0]! >= DV_HUD_H && line[1]! <= DV3_HORIZON_MAX && boots[0]! >= DV_H * 0.55 && boots[1]! <= DV_H * 0.85 && between && turn <= 0.4) pass(`rev ${rev} camera, ${say}`);
+    else fail(`rev ${rev} camera, ${say}${between ? "" : "; the next 60 m of snow are not between them"}`);
-    const plan = downhillPlanV3(DOWNHILL3_DEAL[level][0]!, level);
-    const lv = DOWNHILL_LEVELS_V3[level];
+    const plan = planOf(deal[level][0]!, level);
+    const lv = levels[level];
-    const world = buildMountain(scene, { gates: plan.gates, gold: plan.gold, finish: plan.finish, lv, hill, rev: DOWNHILL_REV }, null);
+    const world = buildMountain(scene, { gates: plan.gates, gold: plan.gold, finish: plan.finish, lv, hill, rev }, null);
-  if (n > 200 && worst <= TOL) pass(`rev 3 bounds: ${n} gate sides through its camera, each within ${worst.toFixed(2)} px of its bound (allowed ${TOL})`);
-  else fail(`rev 3 bounds: ${n} gate sides measured, worst ${worst.toFixed(2)} px (allowed ${TOL})`);
+  if (n > 200 && worst <= TOL) pass(`rev ${rev} bounds: ${n} gate sides through its camera, each within ${worst.toFixed(2)} px of its bound (allowed ${TOL})`);
+  else fail(`rev ${rev} bounds: ${n} gate sides measured, worst ${worst.toFixed(2)} px (allowed ${TOL})`);
```

## Files the checks import, and tools

### `scripts/arcade-skill-bands/bots/mahjong.ts`

```diff
-  MAHJONG_REV_BRIDGES,
+  mahjongBridged,
-          queue = s.rev === MAHJONG_REV_BRIDGES ? Array.from({ length: 2 + 2 * ++stuck + human.int(0, 3) }, () => ({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_UNDO })) : [{ k: MAHJONG_INPUT_SHUFFLE, a: 0 }];
+          queue = mahjongBridged(s.rev) ? Array.from({ length: 2 + 2 * ++stuck + human.int(0, 3) }, () => ({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_UNDO })) : [{ k: MAHJONG_INPUT_SHUFFLE, a: 0 }];
```

### `scripts/arcade-skill-bands/games.ts`

```diff
-import { mahjongCheckpoint, mahjongGameAt, mahjongGameFor, MAHJONG_REV_BRIDGES } from "../../src/lib/arcade/mahjong";
-import { MAHJONG_BRIDGE_DEALS } from "../../src/lib/duel/mahjongBridgeDeals.server";
+import { mahjongCheckpoint, mahjongGameAt, mahjongGameFor, MAHJONG_REV_TWO } from "../../src/lib/arcade/mahjong";
+import { MAHJONG_TWO_DEALS } from "../../src/lib/duel/mahjongTwoDeals.server";
-  { ...simple("mahjong", MAHJONG_REV_BRIDGES, MAHJONG_REV_BRIDGES, mahjongGameFor, mahjongCheckpoint, encodeMahjongRun, replayMahjongRun), seedFor: (n) => MAHJONG_BRIDGE_DEALS.normal[roomSeed(n) % MAHJONG_BRIDGE_DEALS.normal.length]!, gameForPuzzle: (p) => mahjongGameAt(p.mahjongRev, levelOfPuzzle(p)) },
+  { ...simple("mahjong", MAHJONG_REV_TWO, MAHJONG_REV_TWO, mahjongGameFor, mahjongCheckpoint, encodeMahjongRun, replayMahjongRun), seedFor: (n) => MAHJONG_TWO_DEALS.normal[roomSeed(n) % MAHJONG_TWO_DEALS.normal.length]!, gameForPuzzle: (p) => mahjongGameAt(p.mahjongRev, levelOfPuzzle(p)) },
```

### `scripts/arcade-standard/curling.ts`

```diff
- * arcade-standard-check's entry for `curling` (see ./entry.ts): curlRev 7 (23 Dec 2026, one flowing delivery) is the dealt stamp
- * (scripts/sports-controls/curling.ts), curlRev 6 (scripts/sports-gameplay/curling.ts) is still proved on its own; everything below about curlRev 5 is still asserted on it. What it said: Curl Champ curlRev 5 (the signed Sports redesign, Dec 2026;
+ * arcade-standard-check's entry for `curling` (see ./entry.ts): curlRev 8 (26 Dec 2026, four stones) is the dealt stamp
+ * (scripts/arcade-b/curling.ts); curlRev 7 (23 Dec 2026, one flowing delivery) is
+ * still proved on its own (scripts/sports-controls/curling.ts), as is curlRev 6 (scripts/sports-gameplay/curling.ts); everything below about curlRev 5 is still asserted on it. What it said: Curl Champ curlRev 5 (the signed Sports redesign, Dec 2026;
-import { proof } from "../sports-controls/curling";
+import { proof as delivery } from "../sports-controls/curling";
+import { proof } from "../arcade-b/curling";
-export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(bar, before));
+export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(delivery, gameplayEntry(bar, before)));
```

### `scripts/arcade-standard/downhill.ts`

```diff
- * follows downhillRev 3 the same way (scripts/sports-controls/downhill.ts), and downhillRev 2's own assertions still hold.
+ * follows downhillRev 3 the same way (scripts/sports-controls/downhill.ts), and downhillRev 2's own assertions still hold;
+ * since 26 Dec 2026 downhillRev 4 (scripts/arcade-b/downhill.ts), on top of downhillRev 3's.
-import { proof } from "../sports-controls/downhill";
+import { proof as mountain } from "../sports-controls/downhill";
+import { proof } from "../arcade-b/downhill";
-export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(race, before));
+export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(mountain, gameplayEntry(race, before)));
```

### `scripts/arcade-standard/homerun.ts`

```diff
- * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 9 since 23 Dec 2026, the swipe is the swing:
- * runs 150 and hits or walks 50; see ./entry.ts and docs/arcade-standard/homerun.md). Perfect runs are the flawless
- * batter's (scripts/homerun-v9-oracle.ts, full swipes alone and smooth swipes alone) on rev 8's proved Normal deal, replayed through
- * the server path; at quick depth 24 of the 120 (spread through the deal), at full depth all of them and every level's.
+ * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 10 since 26 Dec 2026, three innings of 25 s: runs 110,
+ * hits and walks 45, outs left 45; see ./entry.ts and docs/arcade-standard/homerun.md). Perfect runs are the flawless
+ * batter's (scripts/homerun-v10-oracle.ts, full swipes alone and smooth swipes alone) on its proved Normal deal, replayed
+ * through the server path; at quick depth 24 of the deal (spread through it), at full depth all of them and every level's.
+ *
+ * Changed on 26 Dec 2026 (the outside review, listed for Joe in the PR): the entry follows the dealt stamp, homerunRev 10.
+ * Everything asserted about rev 9 still runs, as `earlier` (scripts/homerun-v9-entry.ts); homerun-v9-check proves its deal too.
-import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V9, HOMERUN_REV_9, HOMERUN_STD_SPEC_V9, type HomerunState } from "../../src/lib/arcade/homerun";
-import { hr5InitInn, HR_LEVELS, HR9_INPUT_START, HR9_INPUT_SWING, HR8_ON_BASE_FULL, HR8_RUNS_FULL } from "../../src/lib/arcade/homerunInnings";
-import { HOMERUN_DEAL_V8 } from "../../src/lib/duel/homerunDealV8.server";
+import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V9, HOMERUN_REV_10, HOMERUN_STD_SPEC_V10, type HomerunState } from "../../src/lib/arcade/homerun";
+import { hr5InitInn, HR_LEVELS, HR9_INPUT_START, HR9_INPUT_SWING, HR10_ON_BASE_FULL, HR10_RUNS_FULL } from "../../src/lib/arcade/homerunInnings";
+import { HOMERUN10_DEAL } from "../../src/lib/duel/homerunDealV10.server";
-import { oracleRunV9, playLogV9, storedScoreV9 } from "../homerun-v9-oracle";
+import { oracleRunV10, playLogV10, storedScoreV10 } from "../homerun-v10-oracle";
+import { homerunV9Entry } from "../homerun-v9-entry";
+/** The stamp before, homerunRev 9: its own entry, still proved. */
+export const earlier: StdEntry = homerunV9Entry;
+
-const REV = HOMERUN_REV_9;
+const REV = HOMERUN_REV_10;
-const normal = HOMERUN_DEAL_V8.normal;
+const normal = HOMERUN10_DEAL.normal;
-  const score = storedScoreV9(seed, events, level);
-  const parts = homerunStdParts(playLogV9(seed, events, level)) ?? [];
+  const score = storedScoreV10(seed, events, level);
+  const parts = homerunStdParts(playLogV10(seed, events, level)) ?? [];
-const oracle = (seed: number, level: (typeof HR_LEVELS)[number], style: HrStyle) => oracleRunV9(seed, level, style).events;
+const oracle = (seed: number, level: (typeof HR_LEVELS)[number], style: HrStyle) => oracleRunV10(seed, level, style).events;
-  before: 8,
-  parts: HOMERUN_STD_SPEC_V9.parts,
+  before: 9,
+  parts: HOMERUN_STD_SPEC_V10.parts,
-      ...seeds.map((seed) => replayed(seed, oracle(seed, "normal", style), `the flawless ${style} batter on rev-9 Normal deal seed ${seed}`)),
-      ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN_DEAL_V8[l].map((seed) => replayed(seed, oracle(seed, l, style), `the flawless ${style} batter on rev-9 ${l} seed ${seed}`, l))) : []),
+      ...seeds.map((seed) => replayed(seed, oracle(seed, "normal", style), `the flawless ${style} batter on rev-10 Normal deal seed ${seed}`)),
+      ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN10_DEAL[l].map((seed) => replayed(seed, oracle(seed, l, style), `the flawless ${style} batter on rev-10 ${l} seed ${seed}`, l))) : []),
-  core: { fullAt: HR8_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
+  core: { fullAt: HR10_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
-    ok(HOMERUN_STD_SPEC_V9.parts.map((x) => `${x.key}:${x.max}`).join() === "core:150,onbase:50", "homerunRev 9's parts (150 + 50)");
-    for (let n = 0; n <= 12; n++) ok(p(base({ onBase: n }), "onbase") === Math.min(50, 5 * n), `${n} hits or walks → ${Math.min(50, 5 * n)}`);
-    for (let n = 0; n <= 12; n++) ok(p(base({ runs: n }), "core") === Math.min(150, 15 * n), `${n} runs → ${Math.min(150, 15 * n)}`);
-    ok(game.score(base({ runs: 4, onBase: 1 })) === 65, "a grand slam alone is 65");
-    ok(p(base({ runs: 6, onBase: 10 }), "core") === p(base({ runs: 6 }), "core"), "the hits and walks never cost runs");
+    ok(HOMERUN_STD_SPEC_V10.parts.map((x) => `${x.key}:${x.max}`).join() === "core:110,onbase:45,outs:45", "homerunRev 10's parts (110 + 45 + 45)");
+    for (let n = 0; n <= 18; n++) ok(p(base({ onBase: n }), "onbase") === Math.min(45, 3 * n), `${n} hits or walks → ${Math.min(45, 3 * n)}`);
+    for (let n = 0; n <= 13; n++) ok(p(base({ runs: n }), "core") === Math.min(110, 10 * n), `${n} runs → ${Math.min(110, 10 * n)}`);
+    for (let n = 0; n <= 9; n++) ok(p(base({ kept: [Math.min(3, n), Math.min(3, Math.max(0, n - 3)), Math.max(0, n - 6)] }), "outs") === 5 * n, `${n} outs left at the bells → ${5 * n}`);
+    ok(p(base({ kept: [3], outs: 0 }), "outs") === 15, "outs are paid at each bell, not before it");
+    ok(game.score(base({ runs: 4, onBase: 1 })) === 43, "a grand slam alone is 43");
+    ok(p(base({ runs: 6, onBase: 15, kept: [0, 0, 0] }), "core") === p(base({ runs: 6 }), "core"), "the other parts never cost runs");
-    ok(game.score(base({ runs: HR8_RUNS_FULL, onBase: HR8_ON_BASE_FULL })) === 200, `${HR8_RUNS_FULL} runs and ${HR8_ON_BASE_FULL} hits or walks → 200`);
-    ok(game.score(base({ runs: HR8_RUNS_FULL - 1, onBase: HR8_ON_BASE_FULL })) < 200, "a run short of the full core is short of 200");
-    ok(base({}).rev === REV && base({}).inn!.level === "normal9", "the dealt game's state carries homerunRev 9 on its own Normal");
+    ok(game.score(base({ runs: HR10_RUNS_FULL, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 3] })) === 200, `${HR10_RUNS_FULL} runs, ${HR10_ON_BASE_FULL} hits or walks and nine outs left → 200`);
+    ok(game.score(base({ runs: HR10_RUNS_FULL - 1, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 3] })) < 200, "a run short of the full core is short of 200");
+    ok(game.score(base({ runs: HR10_RUNS_FULL, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 2] })) === 195, "one out made is five short of 200");
+    ok(base({}).rev === REV && base({}).inn!.level === "normal10", "the dealt game's state carries homerunRev 10 on its own Normal");
```

### `scripts/arcade-standard/mahjong.ts`

```diff
+ * Mahjong Solitaire's mahjongRev 7 (26 Dec 2026, "Game changes, Arcade B"; docs/arcade-standard/mahjong.md): Pairs 144
+ * (6 for each of the 24) and Speed 56 (a clear only: full by 48 s at Normal, 0 at the 75 s buzzer). `entry` is that
+ * stamp's; `earlier` below keeps every proof of the stamps before.
+ *
-import { MAHJONG_BRIDGE_SPEC, MAHJONG_TURTLE_SPEC, mahjongGame, mahjongGameFor, mahjongParts, mahjongStdParts, MAHJONG_CLEAN_MAX, MAHJONG_INPUT_SHUFFLE, MAHJONG_PAIRS, MAHJONG_OC_STD_SPEC, MAHJONG_REV_DEALT, MAHJONG_REV_LEVELS, MAHJONG_REV_OC, MAHJONG_REV_STD, MAHJONG_SHUFFLE_COST, MAHJONG_SPEED_FULL_TICKS, MAHJONG_SPEED_MAX, MAHJONG_STD_SPEC, type MahjongState } from "../../src/lib/arcade/mahjong"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): MAHJONG_OC_STD_SPEC, MAHJONG_REV_LEVELS and MAHJONG_REV_OC
+import { MAHJONG_BRIDGE_SPEC, mahjongBridgeGame, MAHJONG_REV_TWO, MAHJONG_TWO_PAIRS, MAHJONG_TWO_RULES, MAHJONG_TWO_SECONDS, MAHJONG_TWO_SPEC, MAHJONG_TURTLE_SPEC, mahjongGame, mahjongGameFor, mahjongParts, mahjongStdParts, MAHJONG_CLEAN_MAX, MAHJONG_INPUT_SHUFFLE, MAHJONG_PAIRS, MAHJONG_OC_STD_SPEC, MAHJONG_REV_DEALT, MAHJONG_REV_LEVELS, MAHJONG_REV_OC, MAHJONG_REV_STD, MAHJONG_SHUFFLE_COST, MAHJONG_SPEED_FULL_TICKS, MAHJONG_SPEED_MAX, MAHJONG_STD_SPEC, type MahjongState } from "../../src/lib/arcade/mahjong"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): MAHJONG_OC_STD_SPEC, MAHJONG_REV_LEVELS and MAHJONG_REV_OC
+import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
+import { MAHJONG_TWO_DEALS } from "../../src/lib/duel/mahjongTwoDeals.server";
+import { proof } from "../arcade-b/mahjong";
+import { phoneAnswer, proofRun } from "../sports-gameplay/proof";
+const TWO_SEED = MAHJONG_TWO_DEALS.normal[3]!;
+const twoGame = mahjongBridgeGame("normal", MAHJONG_REV_TWO);
+const twoBase = twoGame.init(TWO_SEED);
+const twoScore = (taps: number) => {
+  const puzzle = proof.puzzle("normal", TWO_SEED);
+  return gradeAnswer(puzzle, phoneAnswer(proof, "normal", puzzle, proof.oracle("normal", TWO_SEED)!.slice(0, taps)).raw, 0).score;
+};
+
+  type: "mahjong",
+  field: "mahjongRev",
+  rev: MAHJONG_REV_TWO,
+  before: 6,
+  parts: MAHJONG_TWO_SPEC.parts,
+  spec: MAHJONG_TWO_SPEC,
+  liveSpec: true,
+  perfect: (): StdRun[] =>
+    MAHJONG_TWO_DEALS.normal.slice(0, 40).map((seed) => {
+      const r = proofRun(proof, "normal", seed);
+      return { label: `the clearing order on dealt seed ${seed}, through the server's grade`, score: r.flagged || !r.legal ? -1 : r.score, parts: record(r.state), partMaxes: maxes(r.state) };
+    }),
+  played: (): StdRun[] => [
+    { label: "one tile selected and nothing taken away", score: twoScore(1), want: 1 },
+    { label: "one pair taken away", score: twoScore(2), want: 6 },
+  ],
+  idle: (): StdRun[] => [{ label: `no input for the whole 75 s (dealt seed ${TWO_SEED})`, score: twoScore(0) }],
+  core: { fullAt: MAHJONG_TWO_PAIRS, at: (v: number): MahjongState => ({ ...twoBase, acted: 1, pairs: v }), parts: mahjongStdParts },
+  extra(ok) {
+    const speed = (tick: number) => mahjongParts({ ...twoBase, acted: 1, pairs: MAHJONG_TWO_PAIRS, clearedTick: tick }).speed;
+    ok(speed(MAHJONG_TWO_RULES.normal.speedFullS * 60) === 56 && speed(MAHJONG_TWO_SECONDS * 60) === 0, "mahjong rev 7: speed full by 48 s, 0 at the 75 s buzzer");
+    ok(mahjongParts({ ...twoBase, acted: 1, pairs: MAHJONG_TWO_PAIRS - 1 }).speed === 0, "mahjong rev 7: no speed without a clear");
+    const help = PUZZLE_INSTRUCTIONS.mahjong.score;
+    ok(help.includes("Total 200.") && MAHJONG_TWO_SPEC.parts.every((p) => help.includes(p.label) && help.includes(String(p.max))) && help.includes("48 s") && !help.includes("shuffles"), `mahjong rev 7: the help states every part and "Total 200.": ${help}`);
+  },
+};
+
+export const earlier: StdEntry = {
-    const help6 = PUZZLE_INSTRUCTIONS.mahjong.score;
+    const help6 = withDealOptions({ pins: ["arcadePreB"] }, () => PUZZLE_INSTRUCTIONS.mahjong.score);
-    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_BRIDGE_SPEC && JSON.stringify(MAHJONG_TURTLE_SPEC.parts) === JSON.stringify(MAHJONG_OC_STD_SPEC.parts) && JSON.stringify(MAHJONG_OC_STD_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries rev 6's spec (Turtle keeps rev 4 and rev 2 parts)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_TWO_SPEC && JSON.stringify(MAHJONG_TURTLE_SPEC.parts) === JSON.stringify(MAHJONG_OC_STD_SPEC.parts) && JSON.stringify(MAHJONG_OC_STD_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries rev 7's spec (Turtle keeps rev 4 and rev 2 parts)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

### `scripts/audit/playthrough/runs.ts`

```diff
-  homerun: async (_p, l, s) => ({ events: full((await import("../../homerun-v9-oracle")).oracleRunV9(s, l).events) }),
+  homerun: async (_p, l, s) => ({ events: full((await import("../../homerun-v10-oracle")).oracleRunV10(s, l).events) }),
-    const { inkFlexDeal } = await import("../../../src/lib/arcade/inkFlex");
-    const { play, readFlexWitnesses, witnessLevels } = await import("../../ink-flex-courses");
-    const deal = inkFlexDeal(s);
-    const own = (readFlexWitnesses() as any)[l][deal >> 1]!;
-    return { events: full(decodeInputEvents((play as any)(l, witnessLevels(own, (deal & 1) as never), own.go[deal & 1])!.log)) };
+    const { inkAnchorDeal } = await import("../../../src/lib/arcade/inkAnchors");
+    const { anchorWitnessEvents } = await import("../../ink-anchor-courses");
+    return { events: full(anchorWitnessEvents(l, inkAnchorDeal(s))) };
```

### `scripts/cards-level-text.ts`

```diff
-import { MAHJONG_BRIDGE_RULES, mahjongBridgeSpec } from "../src/lib/arcade/mahjong";
+import { mahjongBridgeSpec, MAHJONG_REV_TWO, MAHJONG_TWO_RULES, MAHJONG_TWO_SECONDS, MAHJONG_TWO_TILES } from "../src/lib/arcade/mahjong";
-  // mahjongRev 6 (22 Dec 2026): keystones and bridges; no Shuffle, and hints on Easy alone.
-  const mj = MAHJONG_BRIDGE_RULES[l];
+  // mahjongRev 7 (26 Dec 2026): two bridges and 48 tiles at every level; how deep the gold-capped tiles lie, and hints on Easy alone.
+  const mj = MAHJONG_TWO_RULES[l];
-    goal: `Clear all ${mj.layout.tiles} tiles in pairs${mj.seconds !== 120 ? ` in ${mj.seconds} seconds` : ""}.`,
+    goal: `Lift both bridges and clear all ${MAHJONG_TWO_TILES} tiles in ${MAHJONG_TWO_SECONDS} seconds.`,
-      l === "easy" ? "One short bridge, with its gold-capped tiles free from the start." : l === "hard" ? "Three bridges: the last one’s gold-capped tiles lie under the other two." : "Four bridges, each hiding a gold-capped tile of the next.",
+      l === "easy" ? "All four gold-capped tiles are free from the start: lift the bridge whose tiles you can match." : l === "hard" ? "All four gold-capped tiles have something in their way, so choose which bridge to dig for first." : "The gold-capped tiles are buried deepest, and lifting the wrong bridge first can leave you stuck.",
-    intro: `Release the bridges and clear all ${mj.layout.tiles} tiles, with a bonus for speed. Up to 200.`,
-    score: stdHelp(mahjongBridgeSpec(l)),
+    intro: `Lift both bridges and clear all ${MAHJONG_TWO_TILES} tiles, with a big bonus for speed. Up to 200.`,
+    score: stdHelp(mahjongBridgeSpec(l, MAHJONG_REV_TWO)),
```

### `scripts/deal-identity-lib.ts`

```diff
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign", "orbitPreChase", "tiltPreLean", "bastionPreBig", "alleyRollPreComeback", "binTossPreComeback", "bullseyePreComeback", "swervePreComeback", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall", "curlingPreRedesign", "preAttentionPlay", "preNumberDec22", "preWordPlay", "speedPreAgreed", "prePatternDec22", "queensPreAgreed", "roundtripPreAgreed", "codebreakerPreAgreed", "towerPreAgreed", "fillominoPreAgreed", "fencesPreAgreed", "tubesPreAgreed", "floodPreAgreed", "balltrackPreAgreed", "rummyPrePar", "fivehandsPreDraft", "freecellPreCosts", "tripeaksPrePark", "mahjongPreBridges", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing", "goldrushPreDepot", "touchdownPreOneTank", "blockfallPreCascade", "breakerPreCharge", "hoverPreRace", "sportsPreGameplay", "puckrushPreAgreed", "racingPreAgreed", "slipstreamPreAgreed", "swervePreLance", "vertigoPreRace", "shiftPreHeist", "skylinePrePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCalls", "beatPreSong", "crossPreCargo", "homerunPreV8", "minigolfPreAgreed", "poolPreAgreed", "joulzPreDec22", "snakePreLoops", "rallyPreAttack", "wavPreFleet", "pinballPreTall", "goldrushPreDeep", "vertigoPreDrag", "pinballPrePlunger", "puckrushPreStick", "homerunPreSwipe", "minigolfPreClub", "poolPreCue", "sportsPreControls", "swingPreHero", "ricoPreHero", "clayPreBody", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller", "orbitPreCraft", "roomPreJoulzFinal"]; // Changed 22 Dec 2026 (routine consequence of matchupRev 16) (matchupPreRefill, appended); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build is newer than the recording); Changed 22 Dec 2026 (listed for Joe in the PR; the agreed gameplay decisions, puckRev 2) (puckrushPreAgreed, appended); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign", "orbitPreChase", "tiltPreLean", "bastionPreBig", "alleyRollPreComeback", "binTossPreComeback", "bullseyePreComeback", "swervePreComeback", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall", "curlingPreRedesign", "preAttentionPlay", "preNumberDec22", "preWordPlay", "speedPreAgreed", "prePatternDec22", "queensPreAgreed", "roundtripPreAgreed", "codebreakerPreAgreed", "towerPreAgreed", "fillominoPreAgreed", "fencesPreAgreed", "tubesPreAgreed", "floodPreAgreed", "balltrackPreAgreed", "rummyPrePar", "fivehandsPreDraft", "freecellPreCosts", "tripeaksPrePark", "mahjongPreBridges", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing", "goldrushPreDepot", "touchdownPreOneTank", "blockfallPreCascade", "breakerPreCharge", "hoverPreRace", "sportsPreGameplay", "puckrushPreAgreed", "racingPreAgreed", "slipstreamPreAgreed", "swervePreLance", "vertigoPreRace", "shiftPreHeist", "skylinePrePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCalls", "beatPreSong", "crossPreCargo", "homerunPreV8", "minigolfPreAgreed", "poolPreAgreed", "joulzPreDec22", "snakePreLoops", "rallyPreAttack", "wavPreFleet", "pinballPreTall", "goldrushPreDeep", "vertigoPreDrag", "pinballPrePlunger", "puckrushPreStick", "homerunPreSwipe", "minigolfPreClub", "poolPreCue", "sportsPreControls", "swingPreHero", "ricoPreHero", "clayPreBody", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller", "orbitPreCraft", "roomPreJoulzFinal", "arcadePreB"]; // Changed 22 Dec 2026 (routine consequence of matchupRev 16) (matchupPreRefill, appended); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build is newer than the recording); Changed 22 Dec 2026 (listed for Joe in the PR; the agreed gameplay decisions, puckRev 2) (puckrushPreAgreed, appended); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
```

### `scripts/downhill-bots.ts`

```diff
-import { downhillBeat, downhillGameFor, DH_BEAT, DH_INPUT_ACT, DH_INPUT_LEAN, DH_LEAN_MAX, DH_PUSH, DH_TUCK, DOWNHILL_REV, type DownhillState } from "../src/lib/arcade/downhill";
+import { downhillBeat, downhillGameFor, DH_BEAT, DH_INPUT_ACT, DH_INPUT_LEAN, DH_LEAN_MAX, DH_PUSH, DH_TUCK, DOWNHILL_REV_V3, type DownhillState } from "../src/lib/arcade/downhill";
-  const long = rev >= DOWNHILL_REV;
+  const long = rev >= DOWNHILL_REV_V3;
```

### `scripts/downhill-oracle.ts`

```diff
-  DH_PUSH, DH_SKIER_R, DH_TUCK, DOWNHILL_LEVELS, DOWNHILL_REV, type DownhillState,
+  DH_PUSH, DH_SKIER_R, DH_TUCK, DOWNHILL_LEVELS, DOWNHILL_REV_V3, type DownhillState,
-export function downhillOracleEvents(seed: number, level?: Level | null, every = 2, moves: OracleMoves = ORACLE_MOVES[0]!, rev = 1, skip: (gate: number) => boolean = () => false): { events: ArcadeInputEvent[]; state: DownhillState } {
+export function downhillOracleEvents(seed: number, level?: Level | null, every = 2, moves: OracleMoves = ORACLE_MOVES[0]!, rev = 1, skip: (gate: number) => boolean = () => false): { events: ArcadeInputEvent[]; state: DownhillState; at: (next: number) => DownhillState } {
-  const line: LineOpts = rev >= DOWNHILL_REV && skipping ? { ...ORACLE_LINE, free: skip } : ORACLE_LINE;
+  const line: LineOpts = rev >= DOWNHILL_REV_V3 && skipping ? { ...ORACLE_LINE, free: skip } : ORACLE_LINE;
+  /** The run as each gate came next (`at(n)`: the moment n gates were behind him). */
+  const behind: DownhillState[] = [];
+    behind[s.next] ??= s;
-  return { events, state: s };
+  return { events, state: s, at: (next) => behind[next] ?? s };
+}
+
+/** The `count` gates that stand furthest off the line between their neighbours for the hill between them: the ones a shortcut would cut. */
+export function downhillSharpestGates(state: DownhillState, count: number): number[] {
+  const g = state.plan.gates;
+  const off = (i: number) => {
+    const a = g[i - 1]!, b = g[i]!, c = g[i + 1]!;
+    return Math.abs(b.x - (a.x + ((c.x - a.x) * (b.y - a.y)) / (c.y - a.y))) / (c.y - a.y);
+  };
+  return Array.from({ length: g.length - 4 }, (_, i) => i + 3).sort((a, b) => off(b) - off(a)).slice(0, count);
```

### `scripts/gameplay-demos-lib.ts`

```diff
-  curling: { field: "curlRev", rev: 6, run: (seed, puzzle) => sportsProof("curling", seed, puzzle) },
+  // curlRev 8 (four stones, 26 Dec 2026): its own proof player's run.
+  curling: {
+    field: "curlRev",
+    rev: 8,
+    run: async (seed, puzzle) => {
+      const [{ proof }, { phoneAnswer }] = await Promise.all([import("./arcade-b/curling"), import("./sports-gameplay/proof")]);
+      const events = proof.oracle("normal", seed);
+      return events ? phoneAnswer(proof, "normal", puzzle, events).raw : null;
+    },
+  },
```

### `scripts/ink-flex-courses.ts`

```diff
-export interface Stroke { from: P; to: P; at?: number }
+/** `via`: the points a phone sent for it, where they are not a dead straight, even drag's (ink-anchor-courses.ts's redraws). */
+export interface Stroke { from: P; to: P; at?: number; via?: readonly number[] }
-export const points = (s: Stroke) => ink.inkPhoneLine([s.from.x, s.from.y, s.to.x, s.to.y]);
+export const points = (s: Stroke) => (s.via ? [...s.via] : ink.inkPhoneLine([s.from.x, s.from.y, s.to.x, s.to.y]));
-function wobbled(s: Stroke, k: number, px: number): Stroke {
+export function wobbled(s: Stroke, k: number, px: number): Stroke {
```

### `scripts/joulz-replay-entry.ts`

```diff
-import { DOWNHILL3_DEAL } from "../src/lib/duel/downhillDealV3.server";
+import { DOWNHILL4_DEAL } from "../src/lib/duel/downhillDealV4.server";
-    const seed = DOWNHILL3_DEAL.normal[7]!;
+    const seed = DOWNHILL4_DEAL.normal[7]!;
-      const r = downhillEncodeAndReplay(seed, downhillOracleEvents(seed, "normal", 4, moves, 3).events, "normal", 3);
+      const r = downhillEncodeAndReplay(seed, downhillOracleEvents(seed, "normal", 4, moves, 4).events, "normal", 4);
```

### `scripts/practice-challenge-numbers.ts`

```diff
-import { MAHJONG_BRIDGE_RULES, MAHJONG_STD_SPEC } from "../src/lib/arcade/mahjong";
+import { curlStonesFor, CURLING_REV, CURLING_REV_V7 } from "../src/lib/arcade/curling";
+import { MAHJONG_STD_SPEC, MAHJONG_TWO_SECONDS } from "../src/lib/arcade/mahjong";
-import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";
+import { INK_ANCHOR_LEVELS, INK_ANCHOR_LEVELS_N } from "../src/lib/arcade/inkAnchors";
+    // curlRev 8 (26 Dec 2026) throws four stones; the goal's older rule reads the eight of the stamps before.
+    "curling.red-ring-circus": { say: [[4, curlStonesFor(CURLING_REV)]], th: [[4, curlStonesFor(CURLING_REV)], [8, curlStonesFor(CURLING_REV_V7)]] },
-    "mahjong.tile-rush": { say: [[75, MAHJONG_BRIDGE_RULES.hard.speedFullS]] },
+    // Since 26 Dec 2026 (mahjongRev 7): the whole clock, MAHJONG_TWO_SECONDS.
+    "mahjong.tile-rush": { say: [[75, MAHJONG_TWO_SECONDS]] },
-    "inkbridge.pot-of-gold": { say: [[10, 10]] },
-    "inkbridge.quick-draw": { say: [[10, 10], [35, INK_FLEX_LEVELS.hard.speedFullLeftS]] },
+    // Changed 26 Dec 2026 (routine consequence of inkRev 20): six levels, and Hard's own seconds left.
+    "inkbridge.pot-of-gold": { say: [[6, INK_ANCHOR_LEVELS_N]] },
+    "inkbridge.quick-draw": { say: [[6, INK_ANCHOR_LEVELS_N], [25, INK_ANCHOR_LEVELS.hard.speedFullLeftS]] },
```

### `scripts/release-standard.ts`

```diff
+import { inkAnchorEntry } from "./ink-anchor-entry";
-    historicalEntries.push(ribbon);
-    return inkFlexEntry;
+    // Changed 26 Dec 2026 (routine consequence of inkRev 20): the live entry is inkRev 20's (ink-anchor-entry.ts); inkRev 19's
+    // proofs all still run, archived, but for the help and the live band, which are inkRev 20's now.
+    const { help: _was, liveSpec: _band, ...flex } = inkFlexEntry;
+    historicalEntries.push(ribbon, flex);
+    return inkAnchorEntry;
```

### `scripts/score-row-build.ts`

```diff
+  "homerun:Hits and walks": { short: "Hits" },
```

### `scripts/shots/drivers/cardsBoard.ts`

```diff
-import { MAHJONG_BRIDGE_RULES, mahjongBridgeBuild, mahjongBridgeLevel } from "../../../src/lib/arcade/mahjong";
+import { mahjongBridgeDeal, mahjongBridgeLevel, mahjongLayoutFor } from "../../../src/lib/arcade/mahjong";
-/** The deal's own clearing order (mahjongRev 6), tapped on the signed table: `pairs` of it, the last one held first when `hold`. */
+/** The deal's own clearing order (mahjongRev 6 and 7), tapped on the signed table: `pairs` of it, the last one held first when `hold`. */
-  const deal = mahjongBridgeBuild(puzzle.seed, level);
-  const lay = MAHJONG_BRIDGE_RULES[level].layout;
+  const deal = mahjongBridgeDeal(puzzle.mahjongRev, puzzle.seed, level);
+  const lay = mahjongLayoutFor({ rev: Number(puzzle.mahjongRev), ...deal });
-    const r = mahjongSignedRect(slot, lay, mahjongSignedTable(h, u));
+    const r = mahjongSignedRect(slot, lay, mahjongSignedTable(h, u, lay));
-  // A third of the stack taken, then a matching pair held, so the frame shows what it frees.
-  partial: (ctx) => clearPairs(ctx, 12, 200, true),
+  // A few pairs taken, then a matching pair held, so the frame shows what it frees.
+  partial: (ctx) => clearPairs(ctx, 5, 200, true),
```

### `scripts/shots/players/curling.ts`

```diff
-import { proof } from "../../sports-controls/curling";
+import { proof } from "../../arcade-b/curling";
```

### `scripts/shots/players/downhill.ts`

```diff
-import { DOWNHILL3_DEAL } from "../../../src/lib/duel/downhillDealV3.server";
+import { DOWNHILL4_DEAL } from "../../../src/lib/duel/downhillDealV4.server";
-  puzzle: (level) => ({ type: "downhill", seed: DOWNHILL3_DEAL[level as "normal"][0], downhillRev: 3, timeLimitMs: 123_000, ...(level === "normal" ? {} : { level }) }),
+  puzzle: (level) => ({ type: "downhill", seed: DOWNHILL4_DEAL[level as "normal"][0], downhillRev: 4, timeLimitMs: 78_000, ...(level === "normal" ? {} : { level }) }),
```

### `scripts/shots/players/homerun.ts`

```diff
-import { HOMERUN_DEAL_V8 } from "../../../src/lib/duel/homerunDealV8.server";
+import { HOMERUN10_DEAL } from "../../../src/lib/duel/homerunDealV10.server";
-  puzzle: (level) => ({ type: "homerun", seed: HOMERUN_DEAL_V8[level as HrLevel][0]!, homerunRev: 9, timeLimitMs: 120_000, ...(level === "normal" ? {} : { level }) }),
+  puzzle: (level) => ({ type: "homerun", seed: HOMERUN10_DEAL[level as HrLevel][0]!, homerunRev: 10, timeLimitMs: 83_000, ...(level === "normal" ? {} : { level }) }),
```

### `scripts/shots/round-ends/curling.ts`

```diff
- * Curl Champ's round ends by real play: the dealt end's proved plan (scripts/fixtures/curling-witness-v6.json) as the input
- * log. The win throws it, its last stone a draw to the button; outdrawn sends the last stones wide and heavy; the clock
- * loss leaves the last three unthrown. The mid-play pictures throw two from the keyboard and
+ * Curl Champ's round ends by real play: the dealt end's proved plan (scripts/fixtures/curling-witness-v8.json) as the input
+ * log. The win throws it, its last stone a draw to the button; outdrawn sends the last three wide and heavy; the clock
+ * loss leaves the last one unthrown. The mid-play pictures throw two from the keyboard and
+import { CURLING_REV } from "../../../src/lib/arcade/curling";
-const plans = JSON.parse(readFileSync(new URL("../../fixtures/curling-witness-v6.json", import.meta.url), "utf8")) as Plans;
+const plans = JSON.parse(readFileSync(new URL("../../fixtures/curling-witness-v8.json", import.meta.url), "utf8")) as Plans;
-  const events: ArcadeInputEvent[] = curl7Play(p.seed, p.level ?? "normal", throws, undefined, wait).events;
+  const events: ArcadeInputEvent[] = curl7Play(p.seed, p.level ?? "normal", throws, CURLING_REV, wait).events;
-  [130, 40, 306, 1, 80, 4],
-  "loss-outdrawn": { audit: (p) => log(p, [...throwsFor(p).slice(0, 3), ...WIDE, [70, 120, 292, 1, 60, 10]]) },
+  "loss-outdrawn": { audit: (p) => log(p, [...throwsFor(p).slice(0, 1), ...WIDE]) },
```

### `scripts/shots/round-ends/downhill.ts`

```diff
- * Downhill's round ends by real play on downhillRev 3, as the input log. The win is the oracle's own run; the losses are
+ * Downhill's round ends by real play on the live stamp, as the input log. The win is the oracle's own run; the losses are
-import { DH_INPUT_LEAN, DH_LEAN_MAX, downhillGameFor, downhillStep, type DownhillState } from "../../../src/lib/arcade/downhill";
+import { DH_INPUT_LEAN, DH_LEAN_MAX, downhillGameFor, downhillStep, DOWNHILL_REV, type DownhillState } from "../../../src/lib/arcade/downhill";
-  const g = downhillGameFor(level, 3), start = g.init(seed) as DownhillState, objs = downhillObjectives(start).filter((o) => o.kind === "gate"), line = { ...ORACLE_LINE, gold: false };
-  const quick = new Map((from ? downhillOracleEvents(seed, level, 2, undefined, 3).events : []).map((e) => [e.t, e])), events: ArcadeInputEvent[] = [];
+  const g = downhillGameFor(level, DOWNHILL_REV), start = g.init(seed) as DownhillState, objs = downhillObjectives(start).filter((o) => o.kind === "gate"), line = { ...ORACLE_LINE, gold: false };
+  const quick = new Map((from ? downhillOracleEvents(seed, level, 2, undefined, DOWNHILL_REV).events : []).map((e) => [e.t, e])), events: ArcadeInputEvent[] = [];
-  const g = downhillGameFor(level, 3), events: ArcadeInputEvent[] = [{ t: 2, k: DH_INPUT_LEAN, a: DH_LEAN_MAX, b: 0, c: 0, d: 0 }];
+  const g = downhillGameFor(level, DOWNHILL_REV), events: ArcadeInputEvent[] = [{ t: 2, k: DH_INPUT_LEAN, a: DH_LEAN_MAX, b: 0, c: 0, d: 0 }];
-  win: { audit: (p) => ({ events: downhillOracleEvents(deal(p).seed, deal(p).level, 2, undefined, 3).events }) },
+  win: { audit: (p) => ({ events: downhillOracleEvents(deal(p).seed, deal(p).level, 2, undefined, DOWNHILL_REV).events }) },
```

### `scripts/shots/round-ends/homerun.ts`

```diff
- * Home Run's round ends by real play: an innings built pitch by pitch, each swing (or a pitch left alone) picked by playing
- * it on the game's own sim until it comes to what the picture needs. The win is runs and hits up to a last one over the
- * wall; the losses score a while, then end on a catch, on strike three, or with outs in hand as the clock runs out.
+ * Home Run's round ends by real play (homerunRev 10): three innings built pitch by pitch, each swing (or a pitch left alone)
+ * picked by playing it on the game's own sim until it comes to what the picture needs. Every run ends at the last bell: the
+ * win on runs and hits, the loss with three runs and a lot of fouls.
-import { homerunGameFor, HOMERUN_REV_9, HOMERUN_SWING_TICKS, type HomerunState } from "../../../src/lib/arcade/homerun";
-import { homerunInningsPlan, HR5_BALL, HR5_FOUL, HR5_HOMER, HR5_OUT_CAUGHT, HR5_SINGLE, HR5_STRIKE_CALLED, HR9_INPUT_START, HR9_INPUT_SWING, HR9_TRIAL, type Hr5Hit, type HrLevel } from "../../../src/lib/arcade/homerunInnings";
+import { homerunGameFor, HOMERUN_REV_10, HOMERUN_SWING_TICKS, type HomerunState } from "../../../src/lib/arcade/homerun";
+import { homerunInningsPlan, HR5_BALL, HR5_FOUL, HR5_HOMER, HR5_SINGLE, HR9_INPUT_START, HR9_INPUT_SWING, HR9_TRIAL, type Hr5Hit, type HrLevel } from "../../../src/lib/arcade/homerunInnings";
-  const game = homerunGameFor(HOMERUN_REV_9, level);
-  const plan = homerunInningsPlan(seed, `${level}9`);
+  const game = homerunGameFor(HOMERUN_REV_10, level);
+  const plan = homerunInningsPlan(seed, `${level}10`);
-    const p = plan.pitches[s.inn!.i]!;
+    const p = plan.pitches[s.inn!.i];
+    // The last pitch has been thrown: on to the bell.
+    if (!p || s.inn!.i >= 27) {
+      s = game.step(s, null);
+      continue;
+    }
-/** Hits (short ones first, so the bases fill) until the win is one swing away, then one over the wall. */
-const winning: Want = (h, s) => {
-  const near = runs(s) >= 6;
-  return hit(h) ? (near ? (h.out === HR5_HOMER ? 100 + h.runs : 0) : h.out === HR5_SINGLE ? 60 : 0) : h.st < 0 && h.out === HR5_BALL ? 40 : 0;
-};
-/** Two or three runs, then only what ends it: `last` until there are three out. */
-const losing = (score: number, last: (h: Hr5Hit) => boolean): Want => (h, s) => (runs(s) < score && s.inn!.outs === 0 ? (hit(h) ? 90 - Math.abs(h.out - HR5_SINGLE) * 10 : 0) : last(h) ? 80 : 0);
+/** Every hit it can find, the longest first, and every ball left alone. */
+const winning: Want = (h) => (hit(h) ? 50 + h.out : h.st < 0 && h.out === HR5_BALL ? 40 : 0);
+/** Two or three runs, then fouled off again and again: the last bell comes round. */
+const losing = (score: number): Want => (h, s) => (runs(s) < score && s.inn!.outs === 0 ? (hit(h) ? 90 - Math.abs(h.out - HR5_SINGLE) * 10 : 0) : h.out === HR5_FOUL ? 80 : 0);
-  "loss-catch": losing(3, (h) => h.out === HR5_OUT_CAUGHT && h.feet > 230),
-  "loss-strikeout": losing(3, (h) => h.st < 0 && h.out === HR5_STRIKE_CALLED),
-  // Fouled off again and again: never out, and the clock comes round.
-  "loss-clock": losing(3, (h) => h.out === HR5_FOUL),
+  "loss-clock": losing(3),
```

### `scripts/shots/round-ends/inkbridge.ts`

```diff
-import { decodeInputEvents } from "../../../src/lib/arcade/engine";
-import { inkFlexDeal } from "../../../src/lib/arcade/inkFlex";
-import { play, readFlexWitnesses, witnessLevels } from "../../ink-flex-courses";
+import { inkAnchorDeal } from "../../../src/lib/arcade/inkAnchors";
+import { anchorWitnessEvents } from "../../ink-anchor-courses";
-  const deal = inkFlexDeal(Number(puzzle.seed));
-  const own = readFlexWitnesses().normal[deal >> 1]!;
-  const all = decodeInputEvents(play("normal", witnessLevels(own, deal & 1), own.go[deal & 1])!.log);
+  const all = anchorWitnessEvents("normal", inkAnchorDeal(Number(puzzle.seed)));
```

### `scripts/shots/round-ends/mahjong.ts`

```diff
-/** Mahjong Solitaire's ends by real play: the deal's own clearing order for the win, 29 pairs of it for the time-out. */
-import { MAHJONG_INPUT_TAP, mahjongBridgeBuild, mahjongBridgeLevel } from "../../../src/lib/arcade/mahjong";
+/** Mahjong Solitaire's ends by real play: the deal's own clearing order for the win, 19 pairs of it for the time-out. */
+import { MAHJONG_INPUT_TAP, mahjongBridgeDeal, mahjongBridgeLevel } from "../../../src/lib/arcade/mahjong";
-    const { order } = mahjongBridgeBuild(seed, mahjongBridgeLevel(level));
+    const { order } = mahjongBridgeDeal(puzzle.mahjongRev, seed, mahjongBridgeLevel(level));
-  "loss-clock": { audit: pairs(29) },
+  "loss-clock": { audit: pairs(19) },
```

### `scripts/shots/stills/downhill.ts`

```diff
-import { DOWNHILL3_DEAL } from "../../../src/lib/duel/downhillDealV3.server";
+import { DOWNHILL4_DEAL } from "../../../src/lib/duel/downhillDealV4.server";
-const seedOf = (id: string) => DOWNHILL3_DEAL[parse(id).level][parse(id).n]!;
-export const puzzle = (id: string) => ({ type: "downhill", seed: seedOf(id), downhillRev: 3, timeLimitMs: 123_000, ...(parse(id).level === "normal" ? {} : { level: parse(id).level }) });
+const seedOf = (id: string) => DOWNHILL4_DEAL[parse(id).level][parse(id).n]!;
+export const puzzle = (id: string) => ({ type: "downhill", seed: seedOf(id), downhillRev: 4, timeLimitMs: 78_000, ...(parse(id).level === "normal" ? {} : { level: parse(id).level }) });
-  const events = downhillOracleEvents(seed, level, 2, undefined, 3, skip).events.filter((e) => e.t <= cut);
-  const g = downhillGameFor(level, 3), log = new Map(events.map((e) => [e.t, e]));
+  const events = downhillOracleEvents(seed, level, 2, undefined, 4, skip).events.filter((e) => e.t <= cut);
+  const g = downhillGameFor(level, 4), log = new Map(events.map((e) => [e.t, e]));
-  return encodeDownhillRun({ seed: seedOf(id), claimedScore: downhillGameFor(parse(id).level, 3).score(end), events, endTick: end.tick, checkpoints: all.filter((s) => s.tick && s.tick % DH_CHECKPOINT_INTERVAL === 0).map(downhillCheckpoint) });
+  return encodeDownhillRun({ seed: seedOf(id), claimedScore: downhillGameFor(parse(id).level, 4).score(end), events, endTick: end.tick, checkpoints: all.filter((s) => s.tick && s.tick % DH_CHECKPOINT_INTERVAL === 0).map(downhillCheckpoint) });
```

### `scripts/sports-controls/curling.ts`

```diff
-  CURL_SLIDE, CURL_START_MAX, CURL_TRAVEL, CURLING_REV, CURLING_REV_V6, CURLING_RUN_TICKS, CURLING_STD_SPEC_V6, CURLING_STD_SPEC_V7, CURLING_STONES, curlDrawZone, curlHeldAt, curlPushWeight, curlRelease, curlRestAt,
+  CURL_SLIDE, CURL_START_MAX, CURL_TRAVEL, CURLING_REV_V7 as CURLING_REV, CURLING_REV_V6, CURLING_RUN_TICKS, CURLING_STD_SPEC_V6, CURLING_STD_SPEC_V7, CURLING_STONES, curlDrawZone, curlHeldAt, curlPushWeight, curlRelease, curlRestAt,
+  laterPin: "arcadePreB",
```

### `scripts/sports-controls/downhill.ts`

```diff
-  DOWNHILL_REV, DOWNHILL_STD_SPEC, downhillCheckpoint, downhillGameFor, downhillGatePassed, downhillInit, downhillPlanV3, downhillPoles, downhillScore, downhillSlopeAt, downhillSplitGates, downhillStdParts, downhillStep,
+  DOWNHILL_REV_V3, DOWNHILL_STD_SPEC_V3, downhillCheckpoint, downhillGameFor, downhillGatePassed, downhillInit, downhillPlanV3, downhillPoles, downhillScore, downhillSlopeAt, downhillSplitGates, downhillStdParts, downhillStep,
-  rev: DOWNHILL_REV,
-  spec: DOWNHILL_STD_SPEC,
-  game: (level) => downhillGameFor(level, DOWNHILL_REV),
+  rev: DOWNHILL_REV_V3,
+  laterPin: "arcadePreB",
+  spec: DOWNHILL_STD_SPEC_V3,
+  game: (level) => downhillGameFor(level, DOWNHILL_REV_V3),
-  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: DOWNHILL_REV, ...(level === "normal" ? {} : { level }), timeLimitMs: DOWNHILL3_TIME_MS }) as PuzzleData,
+  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: DOWNHILL_REV_V3, ...(level === "normal" ? {} : { level }), timeLimitMs: DOWNHILL3_TIME_MS }) as PuzzleData,
-      const run = downhillOracleEvents(seed, level, 4, moves, DOWNHILL_REV);
+      const run = downhillOracleEvents(seed, level, 4, moves, DOWNHILL_REV_V3);
-    const w = downhillWorld(DOWNHILL_REV);
+    const w = downhillWorld(DOWNHILL_REV_V3);
-    const start = downhillInit(seed, "normal", DOWNHILL_REV);
+    const start = downhillInit(seed, "normal", DOWNHILL_REV_V3);
-    const run = downhillOracleEvents(seed, "normal", 4, ORACLE_MOVES[0]!, DOWNHILL_REV);
+    const run = downhillOracleEvents(seed, "normal", 4, ORACLE_MOVES[0]!, DOWNHILL_REV_V3);
```

### `scripts/sports-demos-record.ts`

```diff
-writeFileSync("scripts/fixtures/sports-demos.json", JSON.stringify({ recorded: "15 Nov 2026, the Sports overhaul (stage 3's start); all three re-recorded 22 Dec 2026 on the December gameplay stamps (poolRev 8, curlRev 6, racingRev 6)", demos: rows }, null, 1) + "\n");
+writeFileSync("scripts/fixtures/sports-demos.json", JSON.stringify({ recorded: "15 Nov 2026, the Sports overhaul (stage 3's start); all three re-recorded 22 Dec 2026 on the December gameplay stamps (poolRev 8, curlRev 6, racingRev 6); Curl Champ again 26 Dec 2026 on curlRev 8", demos: rows }, null, 1) + "\n");
```

### `scripts/sports-gameplay-curling-plans.ts`

```diff
- *   bun scripts/sports-gameplay-curling-plans.ts [--candidates=60]     every level side by side; a kept plan is not searched again
+ *   bun scripts/sports-gameplay-curling-plans.ts [--rev=6|8] [--candidates=60]     every level side by side; a kept plan is not searched again
+ *
+ * --rev=8 searches curlRev 8's four stones (26 Dec 2026) and keeps them in curling-witness-v8.json.
-import { perfectPlanV6 } from "./sports-gameplay/curling-oracle";
+import { perfectPlanV6, perfectPlanV8 } from "./sports-gameplay/curling-oracle";
-const FILE = new URL("./fixtures/curling-witness-v6.json", import.meta.url);
+const rev = arg("rev") === "8" ? 8 : 6;
+const perfectPlan = rev === 8 ? perfectPlanV8 : perfectPlanV6;
+const FILE = new URL(`./fixtures/curling-witness-v${rev}.json`, import.meta.url);
-    const plan = known !== undefined ? known : (perfectPlanV6(seed, level)?.map((t) => [t.bx, t.weight, t.turn] as [number, number, number]) ?? null);
+    const plan = known !== undefined ? known : (perfectPlan(seed, level)?.map((t) => [t.bx, t.weight, t.turn] as [number, number, number]) ?? null);
-      const run = Bun.spawn(["bun", import.meta.path, `--level=${l}`, `--candidates=${n}`], { stdout: "pipe", stderr: "inherit" });
+      const run = Bun.spawn(["bun", import.meta.path, `--level=${l}`, `--rev=${rev}`, `--candidates=${n}`], { stdout: "pipe", stderr: "inherit" });
```

### `scripts/sports-gameplay-deal.ts`

```diff
- *   bun scripts/sports-gameplay-deal.ts <type> [--check] [--set=controls]
+ *   bun scripts/sports-gameplay-deal.ts <type> [--check] [--set=controls|arcade-b]
- * --set=controls builds a natural-controls stamp's deal (23 Dec 2026) from its proof in scripts/sports-controls/.
+ * --set=controls builds a natural-controls stamp's deal (23 Dec 2026) from its proof in scripts/sports-controls/, and
+ * --set=arcade-b a "Game changes, Arcade B" stamp's (26 Dec 2026) from its proof in scripts/arcade-b/.
+import { arcadeBProofFor } from "./arcade-b/proof";
-const controls = arg("set") === "controls";
-const p = controls ? await controlsProofFor(type) : await proofFor(type);
+const set = arg("set");
+const p = await (set === "controls" ? controlsProofFor : set === "arcade-b" ? arcadeBProofFor : proofFor)(type);
+const day = set === "controls" ? "23" : set === "arcade-b" ? "26" : "22";
-      const run = Bun.spawn(["bun", import.meta.path, type, `--level=${j.level}`, `--k=${j.k}`, ...(controls ? ["--set=controls"] : [])], { stdout: "pipe", stderr: "inherit" });
+      const run = Bun.spawn(["bun", import.meta.path, type, `--level=${j.level}`, `--k=${j.k}`, ...(set ? [`--set=${set}`] : [])], { stdout: "pipe", stderr: "inherit" });
- * ${type}'s proved deal on ${p.field} ${p.rev} (${controls ? "23" : "22"} Dec 2026; built by \`bun scripts/sports-gameplay-deal.ts ${type}${controls ? " --set=controls" : ""}\`, do not edit):
+ * ${type}'s proved deal on ${p.field} ${p.rev} (${day} Dec 2026; built by \`bun scripts/sports-gameplay-deal.ts ${type}${set ? ` --set=${set}` : ""}\`, do not edit):
```

### `scripts/sports-gameplay-replay-run.ts`

```diff
- *   bun scripts/sports-gameplay-replay-run.ts <type> [--set=controls]
+ *   bun scripts/sports-gameplay-replay-run.ts <type> [--set=controls|arcade-b]
- * `--set=controls` takes the natural-controls stamps (23 Dec 2026, scripts/sports-controls/).
+ * `--set=controls` takes the natural-controls stamps (23 Dec 2026, scripts/sports-controls/), `--set=arcade-b` those of
+ * "Game changes, Arcade B" (26 Dec 2026, scripts/arcade-b/).
+import { arcadeBProofFor } from "./arcade-b/proof";
-const p = await (controls ? controlsProofFor : proofFor)(type);
+const arcadeB = process.argv.includes("--set=arcade-b");
+const p = await (controls ? controlsProofFor : arcadeB ? arcadeBProofFor : proofFor)(type);
-const run = JSON.stringify({ type, label: `flawless run, today's revision (added ${controls ? "2026-12-23" : "2026-12-22"})`, puzzle, answer: raw, score });
+const run = JSON.stringify({ type, label: `flawless run, today's revision (added ${controls ? "2026-12-23" : arcadeB ? "2026-12-26" : "2026-12-22"})`, puzzle, answer: raw, score });
```

### `scripts/sports-gameplay/curling-oracle.ts`

```diff
+ * perfectPlanV8 is the same search on curlRev 8: four throws, every one on the button.
+ *
+  CURL8_STONES,
-  CURL6_STONE_PTS,
+  curlStoneMax,
+/** The end a plan is searched on: its revision, the throws there are, how many must stop on the button, and when the house counts most. */
+interface Rules {
+  rev: number;
+  stones: number;
+  best: number;
+  settle: number;
+}
+const V6: Rules = { rev: 6, stones: CURLING_STONES, best: CURL6_BEST, settle: 6 };
+const V8: Rules = { rev: 8, stones: CURL8_STONES, best: CURL8_STONES, settle: 3 };
+
-function worth(sheet: Sheet, theirs: number, thrown: number): number {
+function worth(sheet: Sheet, theirs: number, thrown: number, settle: number): number {
-  return Math.min(CURL6_HOUSE_BEST, counting) * 60 + Math.min(red, 160) * (thrown >= 6 ? 1.2 : 0.8) - near * 0.25;
+  return Math.min(CURL6_HOUSE_BEST, counting) * 60 + Math.min(red, 160) * (thrown >= settle ? 1.2 : 0.8) - near * 0.25;
-function step(node: Node, start: CurlingState, keep: number): Node[] {
+function step(node: Node, start: CurlingState, keep: number, rules: Rules): Node[] {
+  const full = curlStoneMax(rules.rev);
-    const pts = after.live[i] ? curlStonePointsFor(6, after.x[i]!, after.y[i]!) : 0;
+    const pts = after.live[i] ? curlStonePointsFor(rules.rev, after.x[i]!, after.y[i]!) : 0;
-  const rank = (c: C) => (c.pts === CURL6_STONE_PTS ? 60 : 30 - Math.min(150, c.d) * 0.6) + worth(c.after, theirs, k + 1);
+  const rank = (c: C) => (c.pts === full ? 60 : 30 - Math.min(150, c.d) * 0.6) + worth(c.after, theirs, k + 1, rules.settle);
-        const spare = node.spare + (f.pts === CURL6_STONE_PTS ? 0 : 1);
-        if (spare > CURLING_STONES - CURL6_BEST) continue;
+        const spare = node.spare + (f.pts === full ? 0 : 1);
+        if (spare > rules.stones - rules.best) continue;
-    const spare = node.spare + (c.pts === CURL6_STONE_PTS ? 0 : 1);
-    out.push({ sheet, throws: [...node.throws, { bx: c.bx, by: 0, weight: c.weight, turn: c.turn }], spare, value: worth(sheet, theirs, k + 1) - 40 * spare });
+    const spare = node.spare + (c.pts === full ? 0 : 1);
+    out.push({ sheet, throws: [...node.throws, { bx: c.bx, by: 0, weight: c.weight, turn: c.turn }], spare, value: worth(sheet, theirs, k + 1, rules.settle) - 40 * spare });
-  const start = curlingGameFor(6, level).init(seed);
+  return perfectPlan(seed, level, beam, V6);
+}
+/** Four throws for exactly 200 on curlRev 8, or null (a wider beam: every stone has to stop on the button). */
+export function perfectPlanV8(seed: number, level: string, beam = 6): Throw[] | null {
+  return perfectPlan(seed, level, beam, V8);
+}
+function perfectPlan(seed: number, level: string, beam: number, rules: Rules): Throw[] | null {
+  const start = curlingGameFor(rules.rev, level).init(seed);
-  for (let k = 0; k < CURLING_STONES; k++) {
-    const next = nodes.flatMap((n) => step(n, start, 12));
-    const done = next.find((n) => k + 1 >= CURL6_BEST && k + 1 - n.spare >= CURL6_BEST && curlHouseStones({ ...n.sheet, theirs: start.theirs }).length >= CURL6_HOUSE_BEST);
+  for (let k = 0; k < rules.stones; k++) {
+    const next = nodes.flatMap((n) => step(n, start, 12, rules));
+    const done = next.find((n) => k + 1 >= rules.best && k + 1 - n.spare >= rules.best && curlHouseStones({ ...n.sheet, theirs: start.theirs }).length >= CURL6_HOUSE_BEST);
```
