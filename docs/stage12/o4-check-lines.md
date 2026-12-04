# O4: every changed check line, before and after (proposed for Joe's approval)

Each changed line below carries the marker "Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)". Nothing here is merged into O4 until Joe approves; on approval each marker becomes "Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)", as with O1–O3. The base is the O4 branch `claude/stage12-o4-overcharge` (stacked on O3's #586); `-` is the line before, `+` the line proposed. The fixture change (`scripts/fixtures/replay-runs.json`, one Mahjong run on mahjongRev 4 appended by `bun scripts/replay-fixtures.ts --add=mahjong`, for hud-bands-check: the 320 runs before compare equal and the `puzzles` section is unchanged; the file's first 2,602,879 bytes are byte-identical) is described in the PR, not diffed here (one long line).

Four kinds of change. The first three are the same as in O1–O3:

- **Proofs written for the stamp before** pin the new `…PreOvercharge` era, so they keep proving the stamp they were written for: D3's Speed ladder, D6's card levels and Normal stamps, and the cards demos. overcharge-o4-check proves each new stamp keeps that play on the same seeds.
- **Lines naming the live stamp** name the new stamp: rooms deal, LIVE_BANDS, the standard's spec and the demo stop rules. Where a spec is named, the line also proves the new spec's parts are the old spec's.
- **Shared lists** gain the five, appended: the deal-era count 101 → 106, the post-recording pins (and `mahjongPreOvercharge` in the whole rooms' own pin list, since recorded room 19 deals Mahjong), and the standard roster and entries.
- **A check's player kit** (new to O4): `kits-engine.ts` passed only whackRev 3–5 to Bonk's game and played anything else on the oldest game, so speed-levels-check's kit desynced on whackRev 6. It now passes 6 too.

## `scripts/arcade-review-fixes-check.ts`

```diff
@@ -29 +29 @@ import { mahjongGameFor, type MahjongState } from "../src/lib/arcade/mahjong";
-import { PY_INPUT_TAP, PY_INPUT_UNDO, PY_REV, PY_RUN_TICKS, pyDeadEnd, pyramidGameFor, pyStuck, type PyState } from "../src/lib/arcade/cards/pyramid";
+import { PY_INPUT_TAP, PY_INPUT_UNDO, PY_REV, PY_REV_OC, PY_RUN_TICKS, pyDeadEnd, pyramidGameFor, pyStuck, type PyState } from "../src/lib/arcade/cards/pyramid"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): PY_REV_OC
@@ -100 +100 @@ const read = (p: string) => readFileSync(p, "utf8");
-  check(PY_REV === 4 && generatePyramid().pyramidRev === 4, "Thirteen: rooms deal pyramidRev 4 (D6: pyramidRev 3's play, Speed full by 22 s)"); // Changed with Joe's approval, 27 Nov 2026
+  check(PY_REV === 4 && generatePyramid().pyramidRev === PY_REV_OC, "Thirteen: rooms deal pyramidRev 5 (O4: pyramidRev 4's play, D6's pyramidRev 3 play with Speed full by 22 s, and one Overcharge window)"); // Changed with Joe's approval, 27 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): pyramidRev 5 (PY_REV_OC), PY_REV still names the play revision 4
```

## `scripts/arcade-standard-check.ts`

```diff
@@ -117 +117 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "mahjong", field: "mahjongRev", rev: 2, batch: "Cards & Board" },
+  { type: "mahjong", field: "mahjongRev", rev: 4, batch: "Cards & Board" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
@@ -135 +135 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "tripeaks", field: "tripeaksRev", rev: 4, batch: "Cards" },
+  { type: "tripeaks", field: "tripeaksRev", rev: 5, batch: "Cards" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5
@@ -149 +149 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "pyramid", field: "pyramidRev", rev: 4, batch: "Cards" },
+  { type: "pyramid", field: "pyramidRev", rev: 5, batch: "Cards" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): pyramidRev 5
```

## `scripts/arcade-standard/mahjong.ts`

```diff
@@ -12 +12 @@
-import { mahjongGame, mahjongGameFor, mahjongParts, mahjongStdParts, MAHJONG_CLEAN_MAX, MAHJONG_INPUT_SHUFFLE, MAHJONG_PAIRS, MAHJONG_REV_DEALT, MAHJONG_REV_STD, MAHJONG_SHUFFLE_COST, MAHJONG_SPEED_FULL_TICKS, MAHJONG_SPEED_MAX, MAHJONG_STD_SPEC, type MahjongState } from "../../src/lib/arcade/mahjong";
+import { mahjongGame, mahjongGameFor, mahjongParts, mahjongStdParts, MAHJONG_CLEAN_MAX, MAHJONG_INPUT_SHUFFLE, MAHJONG_PAIRS, MAHJONG_OC_STD_SPEC, MAHJONG_REV_DEALT, MAHJONG_REV_LEVELS, MAHJONG_REV_OC, MAHJONG_REV_STD, MAHJONG_SHUFFLE_COST, MAHJONG_SPEED_FULL_TICKS, MAHJONG_SPEED_MAX, MAHJONG_STD_SPEC, type MahjongState } from "../../src/lib/arcade/mahjong"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): MAHJONG_OC_STD_SPEC, MAHJONG_REV_LEVELS and MAHJONG_REV_OC
@@ -23 +23,3 @@ const SEED = roomSeed(3);
-const base = mahjongGameFor(MAHJONG_REV_DEALT).init(SEED);
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): rooms deal mahjongRev 4, mahjongRev 2's deal, play and parts with one Overcharge window; the entry follows the dealt stamp.
+const LIVE = MAHJONG_REV_OC;
+const base = mahjongGameFor(LIVE).init(SEED); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -28,3 +30,4 @@ export const entry: StdEntry = {
-  rev: MAHJONG_REV_DEALT,
-  parts: MAHJONG_STD_SPEC.parts,
-  spec: MAHJONG_STD_SPEC,
+  rev: LIVE, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  before: MAHJONG_REV_LEVELS, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 3 is the stamp before (the levels' deal; Normal played rev 2)
+  parts: MAHJONG_OC_STD_SPEC.parts, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  spec: MAHJONG_OC_STD_SPEC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -35 +38 @@ export const entry: StdEntry = {
-      const r = replayMahjongRun(seed, encodeOracle(seed, mahjongOracle(seed), "mahjong", MAHJONG_REV_DEALT), MAHJONG_REV_DEALT);
+      const r = replayMahjongRun(seed, encodeOracle(seed, mahjongOracle(seed), "mahjong", LIVE), LIVE); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -41 +44 @@ export const entry: StdEntry = {
-    const tap = replayMahjongRun(SEED, encodeOracle(SEED, [{ ...mahjongOracle(SEED, 30)[0]! }], "mahjong", MAHJONG_REV_DEALT), MAHJONG_REV_DEALT);
+    const tap = replayMahjongRun(SEED, encodeOracle(SEED, [{ ...mahjongOracle(SEED, 30)[0]! }], "mahjong", LIVE), LIVE); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -43 +46 @@ export const entry: StdEntry = {
-    const shuffle = replayMahjongRun(SEED, encodeOracle(SEED, [{ t: 20, k: MAHJONG_INPUT_SHUFFLE, a: 0, b: 0, c: 0, d: 0 }], "mahjong", MAHJONG_REV_DEALT), MAHJONG_REV_DEALT);
+    const shuffle = replayMahjongRun(SEED, encodeOracle(SEED, [{ t: 20, k: MAHJONG_INPUT_SHUFFLE, a: 0, b: 0, c: 0, d: 0 }], "mahjong", LIVE), LIVE); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -50 +53 @@ export const entry: StdEntry = {
-    return [{ label: "no input for the whole 2 minutes (room seed 3)", score: replayMahjongRun(SEED, encodeOracle(SEED, [], "mahjong", MAHJONG_REV_DEALT), MAHJONG_REV_DEALT).score }];
+    return [{ label: "no input for the whole 2 minutes (room seed 3)", score: replayMahjongRun(SEED, encodeOracle(SEED, [], "mahjong", LIVE), LIVE).score }]; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -76 +79 @@ export const entry: StdEntry = {
-    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_STD_SPEC, "mahjong: LIVE_BANDS carries the spec");
+    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_OC_STD_SPEC && JSON.stringify(MAHJONG_OC_STD_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries the spec (mahjongRev 4's, with mahjongRev 2's parts)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## `scripts/arcade-standard/pyramid.ts`

```diff
@@ -22,0 +23,2 @@ const game4 = pyramidGameFor(4);
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): rooms deal pyramidRev 5, pyramidRev 4's deal, play and parts with one Overcharge window; the entry follows the dealt stamp.
+const game5 = pyramidGameFor(5);
@@ -32,2 +34,2 @@ export const entry: StdEntry = {
-  rev: 4, // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4)
-  before: 3,
+  rev: 5, // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): pyramidRev 5
+  before: 4, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -39,2 +41,2 @@ export const entry: StdEntry = {
-      const { raw } = pyramidFlawless(seed, 15, 4); // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4)
-      const r = replayPyramidRun(seed, raw, 4);
+      const { raw } = pyramidFlawless(seed, 15, 5); // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+      const r = replayPyramidRun(seed, raw, 5); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -43,2 +45,2 @@ export const entry: StdEntry = {
-  played: () => [{ label: "a tap on a covered card", score: game4.score({ ...game4.init(5), acted: 1 }), want: 1 }], // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4)
-  idle: () => [{ label: "an untouched init(12)", score: game4.score(game4.init(12)) }],
+  played: () => [{ label: "a tap on a covered card", score: game5.score({ ...game5.init(5), acted: 1 }), want: 1 }], // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  idle: () => [{ label: "an untouched init(12)", score: game5.score(game5.init(12)) }], // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -76 +78,3 @@ export const entry: StdEntry = {
-    ok(poorestClear >= bestMiss, `pyramid rev 2: the poorest clear (${poorestClear}) scores at least the best run that misses one (${bestMiss})`);
+    ok(poorestClear >= bestMiss, `pyramid rev 2: the poorest clear (${poorestClear}) scores at least the best run that misses one (${bestMiss})`);    // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): pyramidRev 5 starts from pyramidRev 4's deal and state, with only the Overcharge fields added.
+    const { oc: _oc, ocExtra: _x, ocHigh: _h, ...plain5 } = game5.init(7) as PyState & { oc?: unknown; ocExtra?: unknown; ocHigh?: unknown };
+    ok(JSON.stringify(plain5) === JSON.stringify(game4.init(7)), "pyramid rev 5: rev 4's deals and start"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## `scripts/arcade-standard/tripeaks.ts`

```diff
@@ -22,0 +23,2 @@ const game4 = tripeaksGameFor(4);
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): rooms deal tripeaksRev 5, tripeaksRev 4's deal, play and parts with one Overcharge window; the entry follows the dealt stamp.
+const game5 = tripeaksGameFor(5);
@@ -37,2 +39,2 @@ export const entry: StdEntry = {
-  rev: 4,
-  before: 3,
+  rev: 5, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  before: 4, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -44,2 +46,2 @@ export const entry: StdEntry = {
-      const { raw } = tripeaksFlawless(seed, 15, 4);
-      const r = replayTripeaksRun(seed, raw, 4);
+      const { raw } = tripeaksFlawless(seed, 15, 5); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+      const r = replayTripeaksRun(seed, raw, 5); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -48,2 +50,2 @@ export const entry: StdEntry = {
-  played: () => [{ label: "a tap on a covered card", score: game4.score(at4({})), want: 1 }],
-  idle: () => [{ label: "an untouched init(12)", score: game4.score(game4.init(12)) }],
+  played: () => [{ label: "a tap on a covered card", score: game5.score({ ...game5.init(5), acted: 1 }), want: 1 }], // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  idle: () => [{ label: "an untouched init(12)", score: game5.score(game5.init(12)) }], // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## `scripts/arcade-tuning-g2-check.ts`

```diff
@@ -559 +559,2 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-  ok(/data\.type === "clayshoot" && demo\?\.puzzle\.type === "clayshoot" && demo\.puzzle\.clayRev !== CLAY_REV_WIDE\) return null/.test(src) && CLAY_REV === CLAY_REV_TALL, "Pull!'s demo plays only on clayRev 10 (the Speed overhaul; clayRev 9 before it)");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): clayRev 12 plays clayRev 10 with one Overcharge window, so the rule names both.
+  ok(/data\.type === "clayshoot" && demo\?\.puzzle\.type === "clayshoot" && demo\.puzzle\.clayRev !== CLAY_REV_WIDE && demo\.puzzle\.clayRev !== CLAY_REV_OC\) return null/.test(src) && CLAY_REV === CLAY_REV_TALL, "Pull!'s demo plays only on clayRev 10 and 12 (the Speed overhaul, then Overcharge; clayRev 9 before them)");
```

## `scripts/cards-board-check.ts`

```diff
@@ -62,0 +63 @@ import {
+  MAHJONG_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -224 +225 @@ const extra = Array.from({ length: FULL ? 3000 : 1500 }, (_, n) => roomSeed(2000
-    ok(p.mahjongRev === MAHJONG_REV_DEALT && MAHJONG_REV_DEALT === MAHJONG_REV_UNDO && mahjongBuildClears(p.seed), `mahjong: a room deal (seed ${p.seed}) is mahjongRev 2 and proved`);
+    ok(p.mahjongRev === MAHJONG_REV_OC && MAHJONG_REV_DEALT === MAHJONG_REV_UNDO && mahjongBuildClears(p.seed), `mahjong: a room deal (seed ${p.seed}) is mahjongRev 4 (mahjongRev 2's deal and play with one Overcharge window) and proved`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## `scripts/cards-check.ts`

```diff
@@ -52 +52 @@ import { TP_DEALS } from "../src/lib/arcade/cards/tripeaksDeals.data";
-import { TP_REV, TP_STOCK_PILE, tpApply, tpFree, tpNext, tpPlayable, tripeaksGame } from "../src/lib/arcade/cards/tripeaks";
+import { TP_REV, TP_REV_OC, TP_STOCK_PILE, tpApply, tpFree, tpNext, tpPlayable, tripeaksGame } from "../src/lib/arcade/cards/tripeaks"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): TP_REV_OC
@@ -150 +150 @@ for (let k = 0; k < 20; k++) {
-  ok(tp.tripeaksRev === TP_REV && tp.seed >= 0 && tp.seed < TP_DEALS.length, `tripeaks: rooms deal a bank index on tripeaksRev ${TP_REV}`);
+  ok(tp.tripeaksRev === TP_REV_OC && tp.seed >= 0 && tp.seed < TP_DEALS.length, `tripeaks: rooms deal a bank index on tripeaksRev ${TP_REV_OC}`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 deals tripeaksRev 4's bank
@@ -549 +549 @@ const x14 = (total: number) => Math.min(200, Math.floor((total * 7) / 5));
-  ok(TP_REV === 4 && (generatePuzzle("tripeaks") as { tripeaksRev: number }).tripeaksRev === 4, "tripeaks: rooms deal tripeaksRev 4");
+  ok(TP_REV === 4 && (generatePuzzle("tripeaks") as { tripeaksRev: number }).tripeaksRev === 5, "tripeaks: rooms deal tripeaksRev 5 (tripeaksRev 4's play with one Overcharge window)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## `scripts/cards-demos-check.ts`

```diff
@@ -24,0 +25,6 @@ import { CARDS_DEMO_GAMES, CARDS_DEMOS_FILE, exampleDeal, type CardsDemo } from
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): Mahjong's, Summit's and Thirteen's demos stay on mahjongRev 2, tripeaksRev 4 and pyramidRev 4 until the final
+// pass re-records them (each new stamp plays the one before it exactly, with one Overcharge window), so their Overcharge eras are pinned.
+import { setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("mahjongPreOvercharge", true);
+setDealPin("tripeaksPreOvercharge", true);
+setDealPin("pyramidPreOvercharge", true);
```

## `scripts/cards-nov7-check.ts`

```diff
@@ -41,0 +42,2 @@ import { pinCardsPreShare } from "../src/lib/duel/arcade.server";
+import { TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+import { PY_OC_STD_SPEC } from "../src/lib/arcade/cards/pyramid"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -89 +91 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
-    if (fc.freecellRev !== 6 || tp.tripeaksRev !== 4 || py.pyramidRev !== 4 || // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4)
+    if (fc.freecellRev !== 6 || tp.tripeaksRev !== 5 || py.pyramidRev !== 5 || // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 and pyramidRev 5
@@ -94 +96 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
-  ok(dealt, "rooms deal freecellRev 6 (a bank index), tripeaksRev 4 (a bank index) and pyramidRev 4 (any seed)"); // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4)
+  ok(dealt, "rooms deal freecellRev 6 (a bank index), tripeaksRev 5 (a bank index) and pyramidRev 5 (any seed)"); // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 and pyramidRev 5, each its stamp before's play with one Overcharge window
@@ -101 +103,2 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
-  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC && LIVE_BANDS.tripeaks?.std === TP_STD_SPEC && LIVE_BANDS.pyramid?.std === PY_STD_SPEC && LIVE_BANDS.freecell?.rev === 6 && LIVE_BANDS.tripeaks?.rev === 4 && LIVE_BANDS.pyramid?.rev === 4, "LIVE_BANDS carries the new stamps and specs"); // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4). // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): Summit's and Thirteen's live specs are tripeaksRev 5's and pyramidRev 5's, each with its stamp before's parts.
+  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC && LIVE_BANDS.tripeaks?.std === TP_OC_STD_SPEC && LIVE_BANDS.pyramid?.std === PY_OC_STD_SPEC && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts) && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && LIVE_BANDS.freecell?.rev === 6 && LIVE_BANDS.tripeaks?.rev === 5 && LIVE_BANDS.pyramid?.rev === 5, "LIVE_BANDS carries the new stamps and specs"); // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4). // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
```

## `scripts/cards-solitaire-check.ts`

```diff
@@ -122 +122 @@ for (let i = 0, x = 0x2545f491; i < 200; i++) {
-  ok(py.type === "pyramid" && py.pyramidRev === 4 && gs.type === "golfsol" && gs.golfSolRev === 1 && gs.seed >= 0 && gs.seed < GS_DEALS.length && mg.type === "muggins" && mg.mugginsRev === 1, "rooms deal pyramidRev 4 (any seed), golfSolRev 1 (a bank index) and mugginsRev 1 (any seed)");
+  ok(py.type === "pyramid" && py.pyramidRev === 5 && gs.type === "golfsol" && gs.golfSolRev === 1 && gs.seed >= 0 && gs.seed < GS_DEALS.length && mg.type === "muggins" && mg.mugginsRev === 1, "rooms deal pyramidRev 5 (any seed), golfSolRev 1 (a bank index) and mugginsRev 1 (any seed)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): pyramidRev 5, pyramidRev 4's play with one Overcharge window
```

## `scripts/d3-speed-ladder-check.ts`

```diff
@@ -24 +24,5 @@ import { withSeededRandom } from "../src/lib/duel/random";
-import { withDealOptions } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): setDealPin
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): D3's proofs are for Bonk whackRev 5 and Pull! clayRev 11, so their Overcharge eras are pinned (whackRev 6 and
+// clayRev 12 play them exactly with one Overcharge window; overcharge-o4-check proves it).
+setDealPin("whackPreOvercharge", true);
+setDealPin("clayPreOvercharge", true);
```

## `scripts/d6-cards-levels-check.ts`

```diff
@@ -32,0 +33,6 @@ import { pinPreD6Levels } from "../src/lib/duel/d6Normal";
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): D6's level proofs are for mahjongRev 3, tripeaksRev 4 and pyramidRev 4, so their Overcharge eras are pinned (each new
+// stamp plays the one before it exactly at every level with one Overcharge window; overcharge-o4-check proves it).
+import { setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("mahjongPreOvercharge", true);
+setDealPin("tripeaksPreOvercharge", true);
+setDealPin("pyramidPreOvercharge", true);
```

## `scripts/d6-normal-stamps-check.ts`

```diff
@@ -38 +38 @@ import { FC_REV, FC_REV_PAR98, freecellGameFor, freecellStdParts } from "../src/
-import { TP_REV, TP_REV_EASE, TP_V4_PAR_SLACK, TP_V4_RUN_FULL, TP_V4_SPEED_FULL_S, tripeaksGameFor, tripeaksStdParts } from "../src/lib/arcade/cards/tripeaks";
+import { TP_OC_STD_SPEC, TP_REV, TP_REV_EASE, TP_STD_SPEC, TP_V4_PAR_SLACK, TP_V4_RUN_FULL, TP_V4_SPEED_FULL_S, tripeaksGameFor, tripeaksStdParts } from "../src/lib/arcade/cards/tripeaks"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): TP_OC_STD_SPEC and TP_STD_SPEC
@@ -40 +40 @@ import { playDealt } from "./d6-ladder-lib";
-import { PY_REV, PY_REV_D6, PY_SPEED_FULL_S, PY_STD_SPEC, PY_V4_SPEED_FULL_S, pyramidGameFor, pyramidStdParts } from "../src/lib/arcade/cards/pyramid";
+import { PY_OC_STD_SPEC, PY_REV, PY_REV_D6, PY_SPEED_FULL_S, PY_STD_SPEC, PY_V4_SPEED_FULL_S, pyramidGameFor, pyramidStdParts } from "../src/lib/arcade/cards/pyramid"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): PY_OC_STD_SPEC
@@ -49,0 +50,4 @@ const deal = (type: string, n: number) => withSeededRandom(1000 + n, () => gener
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): these proofs are for D6's tripeaksRev 4 and pyramidRev 4, so the deals pin their Overcharge eras (tripeaksRev 5 and
+// pyramidRev 5 play them exactly with one Overcharge window; overcharge-o4-check proves it).
+setDealPin("tripeaksPreOvercharge", true);
+setDealPin("pyramidPreOvercharge", true);
@@ -204 +208 @@ console.log("5. Summit tripeaksRev 4: run full at 6, stock par within par + 8, s
-  ok(LIVE_BANDS.tripeaks.rev === 4 && LIVE_BANDS.tripeaks.std?.rev === 4, "tripeaks: LIVE_BANDS lists tripeaksRev 4 with its spec");
+  ok(LIVE_BANDS.tripeaks.rev === 5 && LIVE_BANDS.tripeaks.std === TP_OC_STD_SPEC && TP_OC_STD_SPEC.rev === 5 && TP_STD_SPEC.rev === 4 && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts), "tripeaks: LIVE_BANDS lists tripeaksRev 5 with tripeaksRev 4's parts"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -225 +229 @@ console.log("6. Thirteen pyramidRev 4: Speed full by 22 s");
-  ok(LIVE_BANDS.pyramid.rev === 4 && LIVE_BANDS.pyramid.std === PY_STD_SPEC && PY_STD_SPEC.rev === 4 && /within 22 s/.test(PY_STD_SPEC.parts.find((p) => p.key === "speed")!.how), "pyramid: LIVE_BANDS lists pyramidRev 4 with its spec (speed within 22 s)");
+  ok(LIVE_BANDS.pyramid.rev === 5 && LIVE_BANDS.pyramid.std === PY_OC_STD_SPEC && PY_STD_SPEC.rev === 4 && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && /within 22 s/.test(PY_OC_STD_SPEC.parts.find((p) => p.key === "speed")!.how), "pyramid: LIVE_BANDS lists pyramidRev 5 with pyramidRev 4's parts (speed within 22 s)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## `scripts/deal-identity-check.ts`

```diff
@@ -183 +183,2 @@ tasks.push({
-    ok(names.size === 101, `101 era switches (${names.size})`);
+    // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongPreOvercharge, tripeaksPreOvercharge, pyramidPreOvercharge, clayPreOvercharge, whackPreOvercharge, 106.
+    ok(names.size === 106, `106 era switches (${names.size})`);
```

## `scripts/deal-identity-lib.ts`

```diff
@@ -153 +153 @@ export function digest(value: unknown): string {
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge"]; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
@@ -233 +233 @@ export function roomDigests(seeds: readonly number[]): Record<string, string> {
-  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive"]); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge"]); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
```

## `scripts/puzzle-fairness/kits-engine.ts`

```diff
@@ -501 +501,2 @@ function whackDrive(p: PuzzleData, pick: Pick<WhackState> | null): Driven<WhackS
-  return drive(whackGameFor(p.type === "whack" && (p.whackRev === 3 || p.whackRev === 4 || p.whackRev === 5) ? p.whackRev : undefined, p.type === "whack" ? p.bonkLevel : undefined), p.type === "whack" ? p.seed : 1, "whack", whackCheckpoint, WHACK_CHECKPOINT_INTERVAL, encodeWhackRun, pick);
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): the kit plays whackRev 6 (whackRev 5 with one Overcharge window) on its own game too.
+  return drive(whackGameFor(p.type === "whack" && (p.whackRev === 3 || p.whackRev === 4 || p.whackRev === 5 || p.whackRev === 6) ? p.whackRev : undefined, p.type === "whack" ? p.bonkLevel : undefined), p.type === "whack" ? p.seed : 1, "whack", whackCheckpoint, WHACK_CHECKPOINT_INTERVAL, encodeWhackRun, pick);
```

## `scripts/speed-demos-check.ts`

```diff
@@ -23 +23 @@ import { decodeInputEvents } from "../src/lib/arcade/engine";
-import { WHACK_REV_NOTES } from "../src/lib/arcade/whack";
+import { WHACK_REV_NOTES, WHACK_REV_OC } from "../src/lib/arcade/whack"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): WHACK_REV_OC
@@ -25 +25 @@ import { TEN_DROP_RESET_REV } from "../src/lib/arcade/tenDrop";
-import { CLAY_REV_WIDE } from "../src/lib/arcade/clayShoot";
+import { CLAY_REV_OC, CLAY_REV_WIDE } from "../src/lib/arcade/clayShoot"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): CLAY_REV_OC
@@ -98 +98,2 @@ section("5. The demo rules play only the dealt stamps");
-  ok(/data\.type === "whack" && demo\?\.puzzle\.type === "whack" && demo\.puzzle\.whackRev !== WHACK_REV_NOTES\) return null/.test(src), "Bonk's demo plays only on whackRev 4");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): whackRev 6 and clayRev 12 play whackRev 5 and clayRev 11 (whose demos are the whackRev 4 and clayRev 10 ones) with one Overcharge window, so each rule names both.
+  ok(/data\.type === "whack" && demo\?\.puzzle\.type === "whack" && demo\.puzzle\.whackRev !== WHACK_REV_NOTES && demo\.puzzle\.whackRev !== WHACK_REV_OC\) return null/.test(src) && WHACK_REV_OC === 6, "Bonk's demo plays only on whackRev 4 and 6");
@@ -100 +101 @@ section("5. The demo rules play only the dealt stamps");
-  ok(/data\.type === "clayshoot" && demo\?\.puzzle\.type === "clayshoot" && demo\.puzzle\.clayRev !== CLAY_REV_WIDE\) return null/.test(src), "Pull!'s demo plays only on clayRev 10 (older demos stop)");
+  ok(/data\.type === "clayshoot" && demo\?\.puzzle\.type === "clayshoot" && demo\.puzzle\.clayRev !== CLAY_REV_WIDE && demo\.puzzle\.clayRev !== CLAY_REV_OC\) return null/.test(src) && CLAY_REV_OC === 12, "Pull!'s demo plays only on clayRev 10 and 12 (older demos stop)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```
