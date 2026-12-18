# Summit revision 7

The score keeps 120 for cards, 30 for the longest run, 25 for stock and 25 for speed. A clear at or below par earns 25 stock points. After par, the award is the integer part of `25 × turns remaining / (initial turns − par)`. An exhausted stock or an unfinished round earns zero. The starting discard never counts as a turn. The limits are 23 on Easy and Normal, 18 on Hard and 14 on Expert. Timers, difficulty settings and Overcharge are unchanged.

## Bank and replay

Run `bun scripts/summit-stock-check.ts`. The server graded a 200 on each of 96 Easy, 300 Normal, 124 Hard and 69 Expert deals. Each witness clears all 28 cards with a run of at least ten at stock par. The check also compares full initial states apart from the revision on all 295 unchanged Normal slots and all three level banks. It checks stock points at each turn count and checks for duplicate deals within each bank.

The [revision 6 study](summit-stock-study.md) identified five Normal slots that needed all 23 stock turns. The replacement seeds are the next five from 340, solved with `tpFewestTurns(tpInitFrom(seed), 10, Infinity)`. Only revision 7 Normal selects these replacements. The historical bank, its par table and the older replay lines stay intact.

| Normal index | New shuffle seed | New stock par |
|---:|---:|---:|
| 24 | 340 | 18 |
| 115 | 341 | 15 |
| 183 | 342 | 16 |
| 252 | 343 | 10 |
| 264 | 344 | 20 |

Eight [revision 6 runs](../scripts/fixtures/summit-before-stock-v7.json) were recorded on `f37abc36d3c8461737648cb61523cafd0e22e327`. The historical grader reproduces their scores. The same exhaustion taps on Hard seed 4 now earn 172 instead of 183, and Expert seed 6 earns 166 instead of 180. Both earn zero for stock.

The generated practice signature moves from 6 to 7. An isolated Chromium test using `offlineStampProbe` verified upgrades from both 5 and 6, including a reload. Stale packs were replaced, queued deals retained their old signatures and seals, and historical bests remained separate. No stored results were migrated.

## Visible-only play

Each row uses one deterministic playthrough of every deal at a fixed interval. The player sees only the discard, exposed cards, backs and cleared slots. It receives no seed, solution or future draw. Scores include incomplete games. Quantiles use the sorted score at index floor(q × (n − 1)). These are simulated outcomes, not measurements of human play.

| Level | ms/tap | Mean | Min | P10 | Median | P90 | Max | Clears | Timeouts | Run ≥10 | 200s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Easy | 400 | 167.33 | 119 | 133 | 172 | 192 | 200 | 71 | 0 | 19 | 4 |
| Easy | 700 | 166.65 | 119 | 133 | 170 | 192 | 200 | 71 | 0 | 19 | 4 |
| Easy | 1000 | 163.50 | 123 | 138 | 164 | 187 | 198 | 71 | 0 | 19 | 0 |
| Normal | 400 | 160.03 | 100 | 126 | 168 | 191 | 200 | 176 | 0 | 41 | 8 |
| Normal | 700 | 159.41 | 103 | 135 | 162 | 186 | 200 | 176 | 0 | 41 | 1 |
| Normal | 1000 | 153.86 | 110 | 135 | 152 | 177 | 193 | 176 | 0 | 41 | 0 |
| Hard | 400 | 152.35 | 102 | 126 | 144 | 188 | 200 | 44 | 0 | 24 | 4 |
| Hard | 700 | 155.31 | 123 | 135 | 147 | 188 | 200 | 44 | 0 | 24 | 4 |
| Hard | 1000 | 148.13 | 119 | 135 | 144 | 171 | 194 | 40 | 4 | 24 | 0 |
| Expert | 400 | 147.97 | 106 | 135 | 141 | 181 | 200 | 13 | 0 | 12 | 3 |
| Expert | 700 | 148.25 | 119 | 135 | 141 | 176 | 200 | 13 | 0 | 12 | 2 |
| Expert | 1000 | 138.59 | 116 | 126 | 138 | 150 | 150 | 0 | 68 | 12 | 0 |

Expert cleared 13 of 69 deals at 400 and 700 ms per tap. At 1,000 ms the player timed out on 68 deals and cleared none. The 32-second Expert timer stays in place for separate review.

## Visual comparisons

The six-column sheets pair signed references with final renderers in a fixed practice shell in system Chromium at 390×844 and 375×667. They include Easy, Expert and two moments each of a win and a loss. The shells use replayed board states and a controlled animation clock. The mockup deals and scores are illustrative. No phone testing was performed.

- [Summit](../screenshots/codex-cards-board-rev7/tripeaks-mockup-sheet.png)
- [Free Cell](../screenshots/codex-cards-board-rev7/freecell-mockup-sheet.png)
- [Mahjong](../screenshots/codex-cards-board-rev7/mahjong-mockup-sheet.png)
- [Five Hands](../screenshots/codex-cards-board-rev7/fivehands-mockup-sheet.png)

## Proposed check updates awaiting approval

This diff is for review only. The existing assertions remain unchanged.

```diff
--- a/scripts/cards-check.ts
+++ b/scripts/cards-check.ts
@@ -51,3 +51,3 @@
 import { TP_DEALS } from "../src/lib/arcade/cards/tripeaksDeals.data";
-import { TP_REV, TP_REV_OC, TP_STOCK_PILE, tpApply, tpFree, tpNext, tpPlayable, tripeaksGame } from "../src/lib/arcade/cards/tripeaks"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): TP_REV_OC
+import { TP_REV, TP_REV_STOCK, TP_STOCK_PILE, tpApply, tpFree, tpNext, tpPlayable, tripeaksGame } from "../src/lib/arcade/cards/tripeaks";
 import { FC_DEALS_V4 } from "../src/lib/arcade/cards/freecellDealsV4.data";
@@ -149,3 +149,3 @@
   ok(fc.freecellRev === FC_REV && fc.seed >= 0 && fc.seed < FC_DEALS_V4.length, `freecell: rooms deal a bank index on freecellRev ${FC_REV}`);
-  ok(tp.tripeaksRev === TP_REV_OC && tp.seed >= 0 && tp.seed < TP_DEALS.length, `tripeaks: rooms deal a bank index on tripeaksRev ${TP_REV_OC}`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 deals tripeaksRev 4's bank
+  ok(tp.tripeaksRev === TP_REV_STOCK && tp.seed >= 0 && tp.seed < TP_DEALS.length, `tripeaks: rooms deal a bank index on tripeaksRev ${TP_REV_STOCK}`);
   ok(ps.pokerSquaresRev === 2 && ps.seed > 0, "pokersquares: rooms deal a seed on pokerSquaresRev 2");
@@ -518,3 +518,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
-  ok(FC_REV === 6 && (generatePuzzle("freecell") as { freecellRev: number }).freecellRev === 6, "freecell: rooms deal freecellRev 6");
+  ok(FC_REV === 7 && (generatePuzzle("freecell") as { freecellRev: number }).freecellRev === 7, "freecell: rooms deal freecellRev 7");
   let all4 = true;
@@ -548,3 +548,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
-  ok(TP_REV === 4 && (generatePuzzle("tripeaks") as { tripeaksRev: number }).tripeaksRev === 5, "tripeaks: rooms deal tripeaksRev 5 (tripeaksRev 4's play with one Overcharge window)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  ok(TP_REV === 4 && TP_REV_STOCK === 7 && (generatePuzzle("tripeaks") as { tripeaksRev: number }).tripeaksRev === 7, "tripeaks: rooms deal tripeaksRev 7");
   ok(TP_STOCK_PARS.length === TP_DEALS.length && TP_STOCK_PARS.every((p) => Number.isInteger(p) && p >= 0 && p <= 23), `tripeaks rev 2: a stock par for each of the ${TP_DEALS.length} bank deals (0–23)`);
--- a/scripts/cards-levels-check.ts
+++ b/scripts/cards-levels-check.ts
@@ -114,3 +114,3 @@
     check(fs.cards === 4 * fc.topRank && fs.cells === fc.cells, `freecell ${l}: registry cards and cells match the sim (${fs.cards}, ${fs.cells})`);
-    const mj = MJ.MAHJONG_LEVEL_RULES_V3[l];
+    const mj = MJ.mahjongLevelRulesFor(MJ.MAHJONG_REV_TURTLE, l);
     const ms = reg.mahjong!.levels[l]!.settings;
--- a/scripts/cards-nov7-check.ts
+++ b/scripts/cards-nov7-check.ts
@@ -41,3 +41,3 @@
 import { pinCardsPreShare } from "../src/lib/duel/arcade.server";
-import { TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+import { TP_OC_STD_SPEC, TP_STOCK_SPEC, TP_REV_STOCK } from "../src/lib/arcade/cards/tripeaks";
 import { PY_OC_STD_SPEC } from "../src/lib/arcade/cards/pyramid"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -83,3 +83,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: Thirteen pyramidRev 4; d6-normal-stamps-check proves it).
-  ok(FC_REV === 6 && TP_REV === 4 && PY_REV === 4, "the dealt stamps: freecellRev 6, tripeaksRev 4, pyramidRev 4");
+  ok(FC_REV === 7 && TP_REV_STOCK === 7 && TP_REV === 4 && PY_REV === 4, "the dealt stamps: freecellRev 7, tripeaksRev 7 (base 4), pyramidRev 4");
   let dealt = true;
@@ -90,3 +90,3 @@
     // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
-    if (fc.freecellRev !== 6 || tp.tripeaksRev !== 5 || py.pyramidRev !== 5 || // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 and pyramidRev 5
+    if (fc.freecellRev !== 7 || tp.tripeaksRev !== 7 || py.pyramidRev !== 5 ||
        fc.seed < 0 || fc.seed >= FC_DEALS_V4.length || tp.seed < 0 || tp.seed >= TP_DEALS.length || !(py.seed > 0)) dealt = false;
@@ -95,3 +95,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
-  ok(dealt, "rooms deal freecellRev 6 (a bank index), tripeaksRev 5 (a bank index) and pyramidRev 5 (any seed)"); // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 and pyramidRev 5, each its stamp before's play with one Overcharge window
+  ok(dealt, "rooms deal freecellRev 7 (a bank index), tripeaksRev 7 (a bank index) and pyramidRev 5 (any seed)");
   const prev = pinCardsPreShare(true);
@@ -103,3 +103,3 @@
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): Summit's and Thirteen's live specs are tripeaksRev 5's and pyramidRev 5's, each with its stamp before's parts.
-  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC && LIVE_BANDS.tripeaks?.std === TP_OC_STD_SPEC && LIVE_BANDS.pyramid?.std === PY_OC_STD_SPEC && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts) && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && LIVE_BANDS.freecell?.rev === 6 && LIVE_BANDS.tripeaks?.rev === 5 && LIVE_BANDS.pyramid?.rev === 5, "LIVE_BANDS carries the new stamps and specs"); // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4). // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
+  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC && LIVE_BANDS.tripeaks?.std === TP_STOCK_SPEC && LIVE_BANDS.pyramid?.std === PY_OC_STD_SPEC && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts) && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && LIVE_BANDS.freecell?.rev === 7 && LIVE_BANDS.tripeaks?.rev === 7 && LIVE_BANDS.pyramid?.rev === 5, "LIVE_BANDS carries the new stamps and specs");
   // The same deal on the new and the old stamp.
--- a/scripts/arcade-standard-check.ts
+++ b/scripts/arcade-standard-check.ts
@@ -116,3 +116,3 @@
   { type: "minesweeper", field: "minesRev", rev: 3, batch: "Cards & Board" },
-  { type: "mahjong", field: "mahjongRev", rev: 4, batch: "Cards & Board" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
+  { type: "mahjong", field: "mahjongRev", rev: 5, batch: "Cards & Board" },
   // The Sports group (30 Oct 2026): new games born on the standard (rev 1).
@@ -133,4 +133,4 @@
   // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps): racingRev 5, freecellRev 6, tripeaksRev 4.
-  { type: "freecell", field: "freecellRev", rev: 6, batch: "Cards" },
-  { type: "tripeaks", field: "tripeaksRev", rev: 5, batch: "Cards" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5
+  { type: "freecell", field: "freecellRev", rev: 7, batch: "Cards" },
+  { type: "tripeaks", field: "tripeaksRev", rev: 7, batch: "Cards" },
   { type: "pokersquares", field: "pokerSquaresRev", rev: 2, batch: "Cards" },
--- a/scripts/arcade-standard/freecell.ts
+++ b/scripts/arcade-standard/freecell.ts
@@ -25,2 +25,3 @@
 const freecellGame6 = freecellGameFor(6);
+const freecellGame7 = freecellGameFor(7);
 const rec = (s: FcState) => Object.fromEntries((freecellStdParts(s) ?? []).map((p) => [p.key, p.points]));
@@ -49,4 +50,4 @@
   // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: freecellRev 6, rev 5's play with par full within an eighth over par).
-  rev: 6,
-  before: 5,
+  rev: 7,
+  before: 6,
   parts: spec.parts,
@@ -56,11 +57,11 @@
     [0, 1, 2, 150, 299].map((seed) => {
-      const { raw } = freecellFlawless(seed, 20, 6);
-      const r = replayFreecellRun(seed, raw, 6);
-      return { label: `rev-6 bank deal ${seed}'s par line through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
+      const { raw } = freecellFlawless(seed, 20, 7);
+      const r = replayFreecellRun(seed, raw, 7);
+      return { label: `rev-7 bank deal ${seed}'s par line through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
     }),
-  played: () => [{ label: "a tap that moved nothing", score: freecellGame6.score({ ...freecellGame6.init(3), acted: 1, cols: [[], [], [], [], [], [], [], []], home: [0, 0, 0, 0], cells: [-1, -1, -1, -1] }), want: 1 }],
-  idle: () => [{ label: "an untouched init(12)", score: freecellGame6.score(freecellGame6.init(12)) }],
+  played: () => [{ label: "a tap that moved nothing", score: freecellGame7.score({ ...freecellGame7.init(3), acted: 1, cols: [[], [], [], [], [], [], [], []], home: [0, 0, 0, 0], cells: [-1, -1, -1, -1] }), want: 1 }],
+  idle: () => [{ label: "an untouched init(12)", score: freecellGame7.score(freecellGame7.init(12)) }],
   help: { terms: ["par", "sorted run", "all 40 home"] },
   // Cards home pay two units each, so the core is full at FC_CORE_UNITS_V5 ÷ 2 cards home (all 40).
-  core: { fullAt: FC_CORE_UNITS_V5 / 2, at: (v) => withHome(v, {}, 6), parts: (s) => freecellStdParts(s), finishParts: [] },
+  core: { fullAt: FC_CORE_UNITS_V5 / 2, at: (v) => withHome(v, {}, 7), parts: (s) => freecellStdParts(s), finishParts: [] },
   extra(ok) {
--- a/scripts/arcade-standard/tripeaks.ts
+++ b/scripts/arcade-standard/tripeaks.ts
@@ -23,3 +23,3 @@
 // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): rooms deal tripeaksRev 5, tripeaksRev 4's deal, play and parts with one Overcharge window; the entry follows the dealt stamp.
-const game5 = tripeaksGameFor(5);
+const game7 = tripeaksGameFor(7);
 const at4 = (over: Partial<TpState>): TpState => ({ ...game4.init(5), acted: 1, ...over });
@@ -38,4 +38,4 @@
   // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: tripeaksRev 4, rev 3's play with the run full at 6, stock par within par + 8, speed by 25 s).
-  rev: 5, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
-  before: 4, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  rev: 7,
+  before: 6,
   parts: spec.parts,
@@ -45,10 +45,10 @@
     [0, 1, 2, 150, 299].map((seed) => {
-      const { raw } = tripeaksFlawless(seed, 15, 5); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
-      const r = replayTripeaksRun(seed, raw, 5); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+      const { raw } = tripeaksFlawless(seed, 15, 7);
+      const r = replayTripeaksRun(seed, raw, 7);
       return { label: `bank deal ${seed}'s stock-par line through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
     }),
-  played: () => [{ label: "a tap on a covered card", score: game5.score({ ...game5.init(5), acted: 1 }), want: 1 }], // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
-  idle: () => [{ label: "an untouched init(12)", score: game5.score(game5.init(12)) }], // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  played: () => [{ label: "a tap on a covered card", score: game7.score({ ...game7.init(5), acted: 1 }), want: 1 }],
+  idle: () => [{ label: "an untouched init(12)", score: game7.score(game7.init(12)) }],
   help: { terms: ["28", "run", "par"] },
-  core: { fullAt: 28, at: (v) => cleared4(v), parts: (s) => tripeaksStdParts(s), finishParts: [] },
+  core: { fullAt: 28, at: (v) => ({ ...cleared4(v), rev: 7 }), parts: (s) => tripeaksStdParts(s), finishParts: [] },
   extra(ok) {
--- a/scripts/arcade-standard/mahjong.ts
+++ b/scripts/arcade-standard/mahjong.ts
@@ -11,3 +11,3 @@
  */
-import { mahjongGame, mahjongGameFor, mahjongParts, mahjongStdParts, MAHJONG_CLEAN_MAX, MAHJONG_INPUT_SHUFFLE, MAHJONG_PAIRS, MAHJONG_OC_STD_SPEC, MAHJONG_REV_DEALT, MAHJONG_REV_LEVELS, MAHJONG_REV_OC, MAHJONG_REV_STD, MAHJONG_SHUFFLE_COST, MAHJONG_SPEED_FULL_TICKS, MAHJONG_SPEED_MAX, MAHJONG_STD_SPEC, type MahjongState } from "../../src/lib/arcade/mahjong"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): MAHJONG_OC_STD_SPEC, MAHJONG_REV_LEVELS and MAHJONG_REV_OC
+import { mahjongGame, mahjongGameFor, mahjongParts, mahjongStdParts, MAHJONG_CLEAN_MAX, MAHJONG_INPUT_SHUFFLE, MAHJONG_PAIRS, MAHJONG_TURTLE_SPEC, MAHJONG_REV_DEALT, MAHJONG_REV_TURTLE, MAHJONG_REV_OC, MAHJONG_REV_STD, MAHJONG_SHUFFLE_COST, MAHJONG_SPEED_FULL_TICKS, MAHJONG_SPEED_MAX, MAHJONG_STD_SPEC, type MahjongState } from "../../src/lib/arcade/mahjong";
 import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
@@ -23,3 +23,3 @@
 // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): rooms deal mahjongRev 4, mahjongRev 2's deal, play and parts with one Overcharge window; the entry follows the dealt stamp.
-const LIVE = MAHJONG_REV_OC;
+const LIVE = MAHJONG_REV_TURTLE;
 const base = mahjongGameFor(LIVE).init(SEED); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -30,5 +30,5 @@
   rev: LIVE, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
-  before: MAHJONG_REV_LEVELS, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 3 is the stamp before (the levels' deal; Normal played rev 2)
-  parts: MAHJONG_OC_STD_SPEC.parts, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
-  spec: MAHJONG_OC_STD_SPEC, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  before: MAHJONG_REV_OC,
+  parts: MAHJONG_TURTLE_SPEC.parts,
+  spec: MAHJONG_TURTLE_SPEC,
   liveSpec: true,
@@ -37,3 +37,3 @@
       const seed = roomSeed(n);
-      const r = replayMahjongRun(seed, encodeOracle(seed, mahjongOracle(seed), "mahjong", LIVE), LIVE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+      const r = replayMahjongRun(seed, encodeOracle(seed, mahjongOracle(seed, 1, 1, LIVE), "mahjong", LIVE), LIVE);
       return { label: `the build-order oracle on room seed ${n}, replayed`, score: r.score, parts: record(r.state), partMaxes: maxes(r.state) };
@@ -43,3 +43,3 @@
     // One tap on a free tile (a selection) and nothing taken away.
-    const tap = replayMahjongRun(SEED, encodeOracle(SEED, [{ ...mahjongOracle(SEED, 30)[0]! }], "mahjong", LIVE), LIVE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+    const tap = replayMahjongRun(SEED, encodeOracle(SEED, [{ ...mahjongOracle(SEED, 30, 1, LIVE)[0]! }], "mahjong", LIVE), LIVE);
     // A Shuffle and nothing else: −5 from nothing, still 1 for playing.
@@ -75,6 +75,6 @@
     }
-    ok(mahjongGame.init(SEED).face.join() === base.face.join(), "mahjong: rev 2 deals rev 1's stack");
+    ok(mahjongGame.init(SEED).face.join() === mahjongGameFor(MAHJONG_REV_DEALT).init(SEED).face.join(), "mahjong: rev 2 deals rev 1's stack");
     const help = PUZZLE_INSTRUCTIONS.mahjong.score;
     ok(help.includes("Total 200.") && MAHJONG_STD_SPEC.parts.every((p) => help.includes(p.label) && help.includes(String(p.max))) && help.includes("65 s"), `mahjong: the help states every part and "Total 200.": ${help}`);
-    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_OC_STD_SPEC && JSON.stringify(MAHJONG_OC_STD_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries the spec (mahjongRev 4's, with mahjongRev 2's parts)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_TURTLE_SPEC && JSON.stringify(MAHJONG_TURTLE_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries the spec (mahjongRev 5's, with mahjongRev 2's parts)");
   },
--- a/scripts/cards-board-oracles.ts
+++ b/scripts/cards-board-oracles.ts
@@ -23,6 +23,6 @@
 /** Mahjong Solitaire's perfect run: the build order, two taps a pair, one tap every `every` ticks. */
-export function mahjongOracle(seed: number, from = 1, every = 1): ArcadeInputEvent[] {
+export function mahjongOracle(seed: number, from = 1, every = 1, rev = 2): ArcadeInputEvent[] {
   const out: ArcadeInputEvent[] = [];
   let t = from;
-  for (const [a, b] of mahjongBuild(seed).order) {
+  for (const [a, b] of mahjongBuild(seed, null, rev).order) {
     out.push(ev(t, MAHJONG_INPUT_TAP, a));
--- a/scripts/cards-board-overhaul-check.ts
+++ b/scripts/cards-board-overhaul-check.ts
@@ -48,3 +48,3 @@
 // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: Thirteen pyramidRev 4).
-check(FC.FC_REV === 6 && TP.TP_REV === 4 && PY.PY_REV === 4 && FH.FH_REV === 4 && MJ.MAHJONG_REV_DEALT === 2, "the dealt stamps (freecellRev 6, tripeaksRev 4, pyramidRev 4, fiveHandsRev 4, mahjongRev 2)");
+check(FC.FC_REV === 7 && TP.TP_REV_STOCK === 7 && TP.TP_REV === 4 && PY.PY_REV === 4 && FH.FH_REV === 4 && MJ.MAHJONG_REV_DEALT === 2, "the dealt stamps (freecellRev 7, tripeaksRev 7 (base 4), pyramidRev 4, fiveHandsRev 4, mahjongRev 2)");
 {
--- a/scripts/cards-board-stamps-check.ts
+++ b/scripts/cards-board-stamps-check.ts
@@ -41,3 +41,3 @@

-const latest = { freecell: 7, tripeaks: 6, mahjong: 5 };
+const latest = { freecell: 7, tripeaks: 7, mahjong: 5 };
 type Key = keyof typeof latest;
@@ -55,3 +55,3 @@
     const index = level ? TP.tpV4Deals(level)[seed]! : seed;
-    return run(TP.tripeaksGameAt(rev, level), tripeaksParSolution(index).map(t => mv(TP.TP_INPUT_TAP, t)), TP.tpCheckpoint, encodeTripeaksRun);
+    return run(TP.tripeaksGameAt(rev, level), tripeaksParSolution(index, rev).map(t => mv(TP.TP_INPUT_TAP, t)), TP.tpCheckpoint, encodeTripeaksRun);
   }
@@ -91,3 +91,3 @@

-const pins = { freecell: "freecellPreTable", tripeaks: "tripeaksPreTable", mahjong: "mahjongPreTurtle" } as const;
+const pins = { freecell: "freecellPreTable", tripeaks: "tripeaksPreStock", mahjong: "mahjongPreTurtle" } as const;
 for (const key of keys) for (const level of [undefined, ...LEVELS]) {
--- a/scripts/cards-offline-stamps-check.ts
+++ b/scripts/cards-offline-stamps-check.ts
@@ -11,3 +11,3 @@
   ["freecell", "freecellPreTable", "freecellRev", 7],
-  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 6],
+  ["tripeaks", "tripeaksPreStock", "tripeaksRev", 7],
   ["mahjong", "mahjongPreTurtle", "mahjongRev", 5],
```
