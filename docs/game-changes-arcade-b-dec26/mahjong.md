# Mahjong Solitaire: two bridges, 24 pairs, 75 seconds (`mahjongRev` 7)

Game changes, Arcade B, 26 December 2026. The rules are in `docs/arcade-standard/mahjong.md`.

![Before](mahjong-before.png) ![After](mahjong-after.png)

Both at 390 × 844, mid-play. Before: `mahjongRev` 6, a pair held. After: four pairs taken, the lower bridge lifted, a tile under
the upper bridge tapped: both its gold-capped tiles light, and the tile lying on one of them is outlined in red.

## 1. What was wrong

The bridge was one small thing in a 72-tile stack, so most of the two minutes went on pairs that decided nothing. With 160 of
the 200 points for pairs and 40 for speed, lifting the right bridge first hardly showed in the score.

## 2. What changed

- **48 tiles, two bridges, 75 s, at every level.** Three stacks, picked by the seed, each built round its two bridges. At
  least 16 of the 48 tiles can only be reached by lifting one.
- **Either bridge can go first, and one is better.** The tiles you can see under the better bridge match tiles already open;
  the other's do not. The choice can be read from the table before anything is tapped.
- **Tap a bridge, or a tile under it, to see its pair.** Both gold-capped tiles light and whatever lies on them is outlined in
  red. The old screen hid a gold cap until nothing lay on it, which is why the dependency was invisible. Holding a partner still
  shows what a pair frees.
- **Bigger tiles:** 69.6 wide against 57.5 (table units; the table is 390 wide).
- **The levels differ in how deep the gold-capped tiles lie and how forgiving the order is**, never in tile count. Free hints on
  Easy only.

| Level | Tiles on the gold-capped four | Better bridge first saves | Orders that never run out of pairs |
| --- | --- | --- | --- |
| Easy | 0 | 1.3 s | 100 % |
| Normal | 2.0 | 5.0 s | 98 % |
| Hard | 4.3 | 6.4 s | 68 % |
| Expert | 7.3 | 7.8 s | 43 % |

**A different route from the brief in one place.** The brief's example for Normal put the second bridge's pair under the first
bridge. That fixes the order, so there is nothing to choose. Both pairs therefore lie outside both bridges at every level, and
the levels bury them deeper instead.

## 3. Stamp and points

`mahjongRev` 7: **Pairs 144** (6 for each of 24) + **Speed 56** (a clear only) = 200. Nothing for bridges, no Shuffle, free
Undo and Reset with the clock running, and a pair undone and retaken counts once.

## 4. Round length

| | Before (rev 6) | After (rev 7) |
| --- | --- | --- |
| Clock | 120 s (Expert 110 s) | 75 s |
| Proved run, a tap every 0.9 s | | 43.3 s, the slowest of 800 deals |

All 200 deals at each level score exactly 200 through the server's own grading.

## 5. Numbers to tune

| Number | Now | Where |
| --- | --- | --- |
| Clock | 75 s | `MAHJONG_TWO_SECONDS`, `src/lib/arcade/mahjong.ts` (and `MAHJONG_TWO_TIME_MS`, `src/lib/duel/types.ts`) |
| Full Speed by | 45 / 48 / 50 / 50 s | `MAHJONG_TWO_RULES.speedFullS`, same file |
| Pairs and Speed | 144 + 56 | `MAHJONG_TWO_CORE`, same file |
| How deep the gold-capped tiles lie, faces dealt four times | per level | `MAHJONG_TWO_RULES`, same file; needs new deals |
| Forgiveness and the gap between the bridges | per level | `TWO_AIM`, `scripts/mahjong-two-deals.ts`; needs new deals |

**The one to watch is the clock.** In bot trials (60 runs a level) the "good" bot took 17 to 21 of the 24 pairs and almost never
cleared in time, scoring 126 / 120 / 114 / 102 from Easy to Expert. The "great" bot cleared 95 / 80 / 55 / 52 % and scored
162 / 157 / 151 / 151. If the stack feels out of reach on the phone, give it 85 or 90 s before changing anything else. Changing
the clock or the points after rooms have dealt this stamp needs a new stamp.

## 6. Check lines changed

Every line follows from the new stamp. No limit was loosened and no assertion removed. `-` is the exact old line, `+` the new.
Also: `scripts/fixtures/cards-demos.json` (Mahjong's example run only, re-recorded on rev 7, 200 points),
`scripts/fixtures/staged-demos/mahjong.json` (the intro demo, re-recorded), and `scripts/fixtures/replay-runs.json` (one run
added, 420 kept).

### `scripts/arcade-standard-check.ts`

```diff
-  { type: "mahjong", field: "mahjongRev", rev: 6, batch: "Cards & Board" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
+  { type: "mahjong", field: "mahjongRev", rev: 7, batch: "Cards & Board" }, // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): 6 → 7. Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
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

### `scripts/arcade-self-replay-check.ts`

```diff
+import { MAHJONG_TWO_DEALS } from "../src/lib/duel/mahjongTwoDeals.server";
+  // Mahjong Solitaire mahjongRev 7 (26 Dec 2026: 24 pairs round two bridges in 75 s), each level, appended last.
+  ...(["easy", "normal", "hard", "expert"] as const).map((level) => ({ key: `mahjong/two-${level}`, game: mahjongBridgeGame(level, 7), checkpoint: mahjongCheckpoint, mode: "events" as const, rate: 120, encode: encodeMahjongRun, replay: (seed: number, raw: string) => replayMahjongRun(seed, raw, 7, level), seedFor: (n: number) => MAHJONG_TWO_DEALS[level][n % MAHJONG_TWO_DEALS[level].length]! })),
```

### `scripts/mahjong-bridges-check.ts`

```diff
-import { withDealOptions } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
+// Since 26 Dec 2026 rooms deal mahjongRev 7 (scripts/mahjong-two-check.ts): this check reads mahjongRev 6's deal and help.
+setDealPin("arcadePreB", true);
+
```

### `scripts/cards-levels-check.ts`

```diff
-    const mj = MJ.MAHJONG_BRIDGE_RULES[l];
+    const mj = MJ.MAHJONG_TWO_RULES[l]; // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): MAHJONG_BRIDGE_RULES before
-    check(ms.tiles === mj.layout.tiles && ms.layers === mj.layout.layers && ms.quads === mj.quads && ms.bridges === mj.bridges.length && ms.seconds === mj.seconds && ms.speedFullS === mj.speedFullS && ms.shuffleCost === undefined, `mahjong ${l}: registry tiles, layers, faces dealt four times, bridges, clock and speed match the sim; no shuffle`);
+    check(ms.tiles === MJ.MAHJONG_TWO_TILES && JSON.stringify(ms.dig) === JSON.stringify(mj.dig.map((d) => d[0])) && ms.quads === mj.quads && ms.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && ms.seconds === MJ.MAHJONG_TWO_SECONDS && ms.speedFullS === mj.speedFullS && ms.shuffleCost === undefined, `mahjong ${l}: registry tiles, keystone depths, faces dealt four times, bridges, clock and speed match the sim; no shuffle`);
```

### `scripts/d6-cards-levels-check.ts`

```diff
-    const now = MJ.MAHJONG_BRIDGE_RULES[l];
-    check(reg2.tiles === now.layout.tiles && reg2.quads === now.quads && reg2.bridges === now.bridges.length && reg2.speedFullS === now.speedFullS && reg2.seconds === now.seconds, `mahjong ${l}: the registry mirrors the sim`);
+    const now = MJ.MAHJONG_TWO_RULES[l]; // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): MAHJONG_BRIDGE_RULES before
+    check(reg2.tiles === MJ.MAHJONG_TWO_TILES && reg2.quads === now.quads && reg2.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && reg2.speedFullS === now.speedFullS && reg2.seconds === MJ.MAHJONG_TWO_SECONDS, `mahjong ${l}: the registry mirrors the sim`);
```

### `scripts/overcharge-o4-check.ts`

```diff
-const LIVE_REV: Partial<Record<string, number>> = { mahjong: 6, tripeaks: 8, clayshoot: 14, whack: 8 };
+const LIVE_REV: Partial<Record<string, number>> = { mahjong: 7, tripeaks: 8, clayshoot: 14, whack: 8 };
```

### `scripts/cards-board-check.ts`

```diff
+import { withDealOptions } from "../src/lib/duel/dealEra";
-  ok(puzzleTimeLimitMs(generatePuzzle("minesweeper")) === 93_000 && puzzleTimeLimitMs(generatePuzzle("mahjong")) === 123_000, "Minesweeper's 90 s and Mahjong's 120 s runs on 93 s and 123 s clocks");
+  ok(puzzleTimeLimitMs(generatePuzzle("minesweeper")) === 93_000 && puzzleTimeLimitMs(withDealOptions({ pins: ["arcadePreB"] }, () => generatePuzzle("mahjong"))) === 123_000, "Minesweeper's 90 s and Mahjong's 120 s runs on 93 s and 123 s clocks");
+  ok(puzzleTimeLimitMs(generatePuzzle("mahjong")) === 78_000, "Mahjong's mahjongRev 7 runs 75 s on a 78 s clock");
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

### `scripts/practice-challenge-numbers.ts`

```diff
-import { MAHJONG_BRIDGE_RULES, MAHJONG_STD_SPEC } from "../src/lib/arcade/mahjong";
+import { MAHJONG_STD_SPEC, MAHJONG_TWO_SECONDS } from "../src/lib/arcade/mahjong";
-    "mahjong.tile-rush": { say: [[75, MAHJONG_BRIDGE_RULES.hard.speedFullS]] },
+    // Since 26 Dec 2026 (mahjongRev 7): the whole clock, MAHJONG_TWO_SECONDS.
+    "mahjong.tile-rush": { say: [[75, MAHJONG_TWO_SECONDS]] },
```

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


## 7. Checks

**Pass:** mahjong-two-check (new; also `--full` and 10 runs in a row), arcade-b-check `--type=mahjong --full` (38 of 38),
arcade-b-legacy-check `--type=mahjong` (200 of 200 older runs identical), arcade-standard-check (the whole roster), arcade-self-replay-check
(the four new entries and `mahjong/bridges-normal`), replay-check, reveal-score-check, arcade-fx-check (Mahjong's two parts),
mahjong-bridges-check, cards-levels-check, cards-demos-check, card-table-foot-check, cards-board-stamps-check,
no-overcharge-check, round-max-check, category-pool-check, d6-normal-stamps-check, moments-group4-check, practice-goals-check,
practice-bests-check, practice-challenge-fit-check, practice-challenge-numbers-check, practice-stamps-check, score-row-check, level-clocks-check, clock-display-check, hud-bands-check,
hills-check, brain-profile-check, game-catalogue-check, game-guide-check, arcade-help-bands-check, intro-score-text-check,
arcade-room-identity-check, sound-manifest-check, haptics-check, design-lint-check, staged-demos-check `mahjong`,
ci-shards-check, type-check.

**Fail, and the same at base:** cards-check (22, TriPeaks), cards-board-check (40), d6-cards-levels-check (18, FreeCell),
overcharge-o4-check (2, Pull!), cards-board-overhaul-check (1), arcade-review-fixes-check (1, Hover), presentation-geometry-check
and cards-levels-order-check (crash), cards-offline-stamps-check (stops at FreeCell's old stamp; its Mahjong case, run on its own
with revision 7, passes), room-practice-parity-check (source match), practice-challenges-check (2, Sudoku and Target),
arcade-tuning-c-check (1, the corridor intro). eslint: one `prefer-const` error in `practiceChallenges.ts`, there before.

**Still to run on the merged branch:** arcade-play-check `mahjong`, tap-mapping-check and practice-switch-check. They were tried
here and gave no verdict: the machine ran out of memory and killed the browser (practice-switch-check crashed at base too). The
real app was looked at instead, from a production build at 390 × 844 and 375 × 667, with no page errors.
