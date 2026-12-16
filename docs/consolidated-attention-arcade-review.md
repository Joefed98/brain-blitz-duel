> Historical review. Use the [consolidated approval register](consolidated-approval-register.md) for current decisions.

# Integration review after Attention and Arcade

**Proposals only.** The release branch retains existing scripts and fixtures from `0e4291ce7`. A source diff in this review records the PR author’s changes, including any comments about earlier approvals. None conveys permission for this integration. Review the individual decisions independently.

## Existing review packets

- [Central retirement, Score Attack, Summit, replay and Retro review](consolidated-check-review.md). The two Summit stamp diffs are separate decisions. The last section contains all 31 Retro five proposals. The replay and two bank writer paths remain pending.
- [Strategy’s 13 checks](../screenshots/redesign-dec-2026/strategy/check-proposals.md). In particular, test the older 14/17 banks with the pre-visual pin and keep 15/18 live.
- [Action review](design/action-redesign/pending-checks.md) and [Moon Climb 8](design/action-redesign/moon-revision-8.md).
- [Retro three](../screenshots/retro-redesign-b/checks.md) and [superseding Fission 17 proposals](../screenshots/retro-redesign-b/burst17-checks.md). Historical recordings must grade with their recorded revisions.
- [New Classic compatibility proof](../scripts/card-challenge-compatibility.ts). Six Classic goals use the same identifiers, wording, rewards and progress units. An older scoring line is still read at its old stamp. The new progress adapter uses the recorded facts. The 32-second and one-eighth thresholds stay unchanged.

## Ball Tracker help

Retain the list-style help, including the point totals, when Ball Tracker leaves the live pool. The old check expects an even older band format for retirements outside the November group.

```diff
--- a/scripts/arcade-help-bands-check.ts
+++ b/scripts/arcade-help-bands-check.ts
@@ -127,5 +127,5 @@
   // Changed with Joe's approval, 13 Nov 2026: the nine games retired that day keep their list-worded help (only the
   // games retired before keep the band wording).
-  if ((ACTIVE_PUZZLE_TYPES as readonly string[]).includes(type) || RETIRED_13_NOV.includes(type)) {
+  if ((ACTIVE_PUZZLE_TYPES as readonly string[]).includes(type) || RETIRED_13_NOV.includes(type) || type === "balltrack") {
     ok(score.endsWith(`Total ${roundMaxFor(type)}.`), `${type}: the help is a list ending "Total ${roundMaxFor(type)}.": ${score}`);
     ok(!/higher score|A good run \(/.test(score), `${type}: no band wording in the help: ${score}`);
```

## Labyrinth timeout status

The approved status is announced to screen readers. The identity check bans this phrase anywhere in the source, even on a status chip. Prefer a copy decision that keeps the check intact. This change to the accepted layout’s wording needs Joe’s decision.

```diff
--- a/src/puzzles/mazeDash.tsx
+++ b/src/puzzles/mazeDash.tsx
@@ -761,5 +761,5 @@
         {gated ? (
           finish === "loss" ? (
-            <p className="maze-gate-chip maze-timeout" role="status">Time’s up</p>
+            <p className="maze-gate-chip maze-timeout" role="status">Time ran out</p>
           ) : (
             <p className="maze-gate-chip" data-maze-gate-chip="">
```

## Classic card progress

The existing checks assume that each goal is still one current score line. Summit no longer has a Peak tops line. The proposed check keeps the old line and maximum checks against the corresponding earlier spec for those six Classic goals, verifies the live spec independently and runs the new boundary and server replay proof. Keep all unrelated checks. Reconcile the retirement count and Matchmaker proposals separately.

```diff
--- a/scripts/practice-goals-check.ts
+++ b/scripts/practice-goals-check.ts
@@ -48,4 +48,6 @@

 import { stdLines, type StdPart } from "../src/lib/arcade/arcadeStandard";
+import { FC_STD_SPEC_V6 } from "../src/lib/arcade/cards/freecell";
+import { TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks";
 import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
 import { ARCADE_STANDARD } from "../src/lib/arcade/standard";
@@ -190,4 +192,5 @@
  * in the report). Was `livePart !== live?.parts[0]` for every part goal; every other part goal must still be a feature.
  */
+const classicCardSpec = (type: string) => type === "tripeaks" ? TP_OC_STD_SPEC : type === "freecell" ? FC_STD_SPEC_V6 : undefined;
 const CORE_PART_ALLOWED = new Set(["ricochet.moonwalker", "skyline.skyscraper", "rally.rally-king", "bullseye.one-hundred-and-twelve", "freecell.all-home", "minesweeper.bomb-disposal", "swing.king-of-the-swingers", "balltrack.lost-no-marbles", "minesweeper.light-feet", "mahjong.no-shuffle"]);
 // APPROVED by Joe, 11 Nov 2026, change (4): was `s.length <= 44`; now ≤ 64, provided practice-challenge-fit-check
@@ -204,8 +207,14 @@
   if (g.kind === "part") {
     const live = (LIVE_BANDS as Record<string, { std?: { parts: readonly { label: string; max: number }[] } }>)[c.type]?.std;
-    const livePart = live?.parts.find((p) => p.label === g.label);
-    check(Boolean(livePart) && livePart!.max === g.max, `${c.id}: "${g.label}" up to ${g.max} is a part of the live spec (got ${livePart?.max})`);
-    check(livePart !== live?.parts[0] || CORE_PART_ALLOWED.has(c.id), `${c.id}: a feature, not the core (or on Joe's allow-list)`);
-    const spec = ARCADE_STANDARD[c.type]?.spec;
+    const prior = c.level === "classic" ? classicCardSpec(c.type) : undefined;
+    const livePart = (prior ?? live)?.parts.find((p) => p.label === g.label);
+    if (prior) {
+      const current = ARCADE_STANDARD[c.type]?.spec;
+      check(Boolean(live && current) && JSON.stringify(live?.parts) === JSON.stringify(current?.parts), c.id + ": live bands and replay agree");
+      check(current?.rev === 7, c.id + ": table revision 7");
+    }
+    check(Boolean(livePart) && livePart!.max === g.max, `${c.id}: "${g.label}" up to ${g.max} is a part of the challenge revision (got ${livePart?.max})`);
+    check(livePart !== (prior ?? live)?.parts[0] || CORE_PART_ALLOWED.has(c.id), `${c.id}: a feature, not the core (or on Joe's allow-list)`);
+    const spec = prior ?? ARCADE_STANDARD[c.type]?.spec;
     const specPart = spec?.parts.find((p) => p.label === g.label);
     check(Boolean(specPart) && specPart!.max === g.max, `${c.id}: the reveal's parts list has "${g.label}" up to ${g.max}`);
@@ -244,6 +253,6 @@
 /* ------------------------------------------------------------------ 4. progress from recorded results */
 /** An arcade run's stored extra: its parts through the real reveal-line writer. */
-function arcadeExtra(type: string, points: Record<string, number>): Record<string, unknown> {
-  const spec = ARCADE_STANDARD[type]!.spec!;
+function arcadeExtra(type: string, points: Record<string, number>, classic = false): Record<string, unknown> {
+  const spec = (classic && classicCardSpec(type)) || ARCADE_STANDARD[type]!.spec!;
   const parts: StdPart[] = spec.parts.map((p) => ({ key: p.key, label: p.label, detail: "x", points: Math.min(p.max, points[p.key] ?? 0), max: p.max }));
   const score = Math.max(1, parts.reduce((s, p) => s + p.points, 0));
@@ -270,9 +279,11 @@
 for (const c of PRACTICE_CHALLENGES) {
   if (c.goal.kind !== "part") continue;
-  const key = ARCADE_STANDARD[c.type]!.spec!.parts.find((p) => p.label === (c.goal as { label: string }).label)!.key;
-  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, { [key]: c.goal.max })) === c.goal.max, `${c.id}: read from its stored line`);
-  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, {})) === 0, `${c.id}: 0 when the part earned nothing`);
+  const classic = c.level === "classic";
+  const key = ((classic && classicCardSpec(c.type)) || ARCADE_STANDARD[c.type]!.spec!).parts.find((p) => p.label === (c.goal as { label: string }).label)!.key;
+  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, { [key]: c.goal.max }, classic)) === c.goal.max, `${c.id}: read from its stored line`);
+  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, {}, classic)) === 0, `${c.id}: 0 when the part earned nothing`);
   check(challengeValueOf(c.goal, 100, null) === 0, `${c.id}: 0 with no stored extra`);
 }
+await import("./card-challenge-compatibility");
 // Puzzles: Gridlock at par and within 40 s.
 const par = PRACTICE_CHALLENGES.find((c) => c.id === "unblock.par")!;
```

```diff
--- a/scripts/practice-challenge-numbers.ts
+++ b/scripts/practice-challenge-numbers.ts
@@ -15,5 +15,5 @@
 /* eslint-disable @typescript-eslint/no-explicit-any */
 import { MAHJONG_LEVEL_RULES } from "../src/lib/arcade/mahjong";
-import { TP_LEVEL_RULES_V4, TP_V4_PAR_SLACK } from "../src/lib/arcade/cards/tripeaks";
+import { TP_LEVEL_RULES_V4, TP_V4_PAR_SLACK, TP_V4_RUN_FULL, TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks";
 import { RACING_SECTORS } from "../src/lib/arcade/racing";
 import { readFileSync } from "node:fs";
@@ -301,7 +301,7 @@
     "pyramid.paired-up": { say: [[10, of("pyramid", "Pyramid pairs")], [2, 2]] },
     "pyramid.unlucky-for-some": { say: [[22, withinS("pyramid", "Speed")]] }, // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4, speed full by 22 s)
-    "tripeaks.peak-bagger": { say: [[3, of("tripeaks", "Peak tops")]] },
+    "tripeaks.peak-bagger": { say: [[3, TP_OC_STD_SPEC.parts.find(p => p.key === "peaks")!.of!]] },
     // Changed with Joe's approval, 23 Nov 2026 (D6: Summit tripeaksRev 4's run full at 6 and stock par within par + 8; Hard's speed by 31 s, TP_LEVEL_RULES_V4).
-    "tripeaks.up-and-down": { say: [[6, of("tripeaks", "Longest run")]] },
+    "tripeaks.up-and-down": { say: [[6, TP_V4_RUN_FULL]] },
     "tripeaks.base-camp": { say: [[8, TP_V4_PAR_SLACK]] },
     "tripeaks.summit-sprint": { say: [[31, TP_LEVEL_RULES_V4.hard.speedFullS]] },
```

## Source changes held back

These are verbatim source comparisons for the scripts that differ from the draft. The central combined proposals supersede individual retirement counts, pools and self-replay edits. No permission to replace a fixture is requested. Keep current historical fixtures. If new recordings are required, give each a separate version and review it after all handovers.

### PR #732 · `e93f3f4f870e86279d485350659b308e8354eccd`

#### scripts/attention-demos-check.ts

```diff
diff --git a/scripts/attention-demos-check.ts b/scripts/attention-demos-check.ts
index 6ac292a9d..2b2b5177c 100644
--- a/scripts/attention-demos-check.ts
+++ b/scripts/attention-demos-check.ts
@@ -18,3 +18,3 @@ import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
 import { isPuzzleDemoLog } from "../src/lib/duel/puzzleDemo";
-import { ATTENTION_OVERHAUL_PRESENTATION, ATTENTION_REWORK_PRESENTATION, puzzleInputDemoCompatible, puzzlePresentation } from "../src/components/puzzles/wordInput";
+import { ATTENTION_OVERHAUL_PRESENTATION, ATTENTION_REDESIGN_DEMOS, ATTENTION_REDESIGN_PRESENTATION, ATTENTION_REWORK_PRESENTATION, puzzleInputDemoCompatible, puzzlePresentation } from "../src/components/puzzles/wordInput";
 import { attentionDemoPlays } from "../src/lib/duel/attentionDemoRules";
@@ -23,6 +23,4 @@ import type { PuzzleData } from "../src/lib/duel/types";
 import { DEMO_GAMES, DEMOS_FIXTURE, exampleDeal, exampleDealFull, type DemoRow } from "./attention-demos-lib";
-import { pinPreD3Maze } from "../src/lib/duel/d3Attention";

-// Changed with Joe's approval, 22 Nov 2026 (D3): the stored demos are on mazeRev 5, so this check deals it.
-pinPreD3Maze(true);
+// Changed with Joe's approval, 15 Dec 2026: the stored demos are on today's stamps (mazeRev 7), so no maze pin.

@@ -48,3 +46,5 @@ for (const game of DEMO_GAMES) {
   ok(isPuzzleDemoLog(row.input_log), `${game}: the touches are a demo log the app saves`);
-  ok(row.input_log.presentation === ATTENTION_OVERHAUL_PRESENTATION && puzzlePresentation(game) === ATTENTION_OVERHAUL_PRESENTATION, `${game}: on the overhaul's presentation`);
+  // Changed with Joe's approval, 14 Dec 2026: the four redesigned games are on the redesign's presentation.
+  const want = ATTENTION_REDESIGN_DEMOS.has(game) ? ATTENTION_REDESIGN_PRESENTATION : ATTENTION_OVERHAUL_PRESENTATION;
+  ok(row.input_log.presentation === want && puzzlePresentation(game) === want, `${game}: on its presentation`);
   ok(puzzleInputDemoCompatible(game, row.input_log), `${game}: the phone plays the touches`);
```

#### scripts/attention-demos-record.ts

```diff
diff --git a/scripts/attention-demos-record.ts b/scripts/attention-demos-record.ts
index 2a30a0a5b..4ca6aa912 100644
--- a/scripts/attention-demos-record.ts
+++ b/scripts/attention-demos-record.ts
@@ -52,2 +52,27 @@ async function play(page: Page, game: DemoGame, p: PuzzleData): Promise<void> {
     }
+  } else if (p.type === "spotdiff" && p.painted) {
+    // spotRev 5 (the Attention redesign): the painted panels take a tap at a point; each difference is tapped at the
+    // middle of its tap area, mapped through the panel's own fit (doubleTakePaintedStage.tsx panelFit).
+    const { PAINT_W, PAINT_PLAY_H, PAINT_Y0, PAINT_Y1, PAINT_CELL, PAINT_COLS } = await import("../src/lib/duel/doubleTakePainted");
+    for (const scene of [0, 1]) {
+      const diffs = (p.differences ?? []).filter((d) => (d.scene ?? 0) === scene).map((d) => d.cells);
+      if (p.bonus && (p.bonus.scene ?? 0) === scene) diffs.push(p.bonus.cells);
+      for (const cells of diffs) {
+        const xs = cells.map((c) => (c % PAINT_COLS) * PAINT_CELL + PAINT_CELL / 2);
+        const ys = cells.map((c) => Math.floor(c / PAINT_COLS) * PAINT_CELL + PAINT_CELL / 2);
+        const wx = xs.reduce((a, b) => a + b, 0) / xs.length;
+        const wy = ys.reduce((a, b) => a + b, 0) / ys.length;
+        const panel = page.locator('[data-game-stage] [data-dt-paint-panel=""]').first();
+        const box = await panel.boundingBox();
+        if (!box) throw new Error("no painted panel");
+        const sc = box.width / PAINT_W;
+        const visH = box.height / sc;
+        const y0 = Math.max(PAINT_Y0, Math.min(PAINT_Y1 - visH, PAINT_PLAY_H / 2 - visH / 2));
+        await panel.click({ position: { x: wx * sc, y: (wy - y0) * sc } });
+        await pause(700);
+      }
+      if (scene === 0) await tapRole(page, /Next picture/);
+      else await page.getByRole("button", { name: /Done/ }).first().click({ timeout: 1500 }).catch(() => undefined);
+      await pause(900);
+    }
   } else if (p.type === "spotdiff") {
@@ -79,2 +104,5 @@ async function play(page: Page, game: DemoGame, p: PuzzleData): Promise<void> {
       const name = d === -cols ? "Up" : d === cols ? "Down" : d === -1 ? "Left" : "Right";
+      // mazeRev 7: a step into a gate waits for it to open (the gates are drawn in the puzzle's order).
+      const gate = (p.gates ?? []).findIndex((g) => g.cell === route[i]);
+      if (gate >= 0) await page.locator('[data-game-stage] [data-maze-gate="open"]').and(page.locator("[data-maze-gate]").nth(gate)).waitFor({ timeout: 10_000 });
       await page.getByRole("button", { name, exact: true }).click();
@@ -94,2 +122,5 @@ async function play(page: Page, game: DemoGame, p: PuzzleData): Promise<void> {
     const cards = page.locator("[data-game-stage] [data-pair-card]");
+    // pairRev 5: the cards show face up for the preview first; taps wait for them to turn.
+    const { pairPreviewMs } = await import("../src/lib/duel/attentionRedesign");
+    await pause(pairPreviewMs(p) + 400);
     for (let i = 0; i < p.cards.length; i++) {
```

#### scripts/attention-levels-check.ts

```diff
diff --git a/scripts/attention-levels-check.ts b/scripts/attention-levels-check.ts
index 023782a0c..9adfe50a7 100644
--- a/scripts/attention-levels-check.ts
+++ b/scripts/attention-levels-check.ts
@@ -36,3 +36,3 @@ import { withSeededRandom } from "../src/lib/duel/random";
 import { GAME_LEVELS, levelsOf } from "../src/lib/levels/gameLevels";
-import { BOMB_LEVELS, MAZE_LEVELS, PAIR_LEVELS, SCAN_LEVELS, SPOT_LEVELS, TALLY_LEVELS, SCAN_MINUTE_MS } from "../src/lib/levels/attentionLevels.data";
+import { BOMB_LEVELS, MAZE_LEVELS, MAZE_LEVELS_GATES, PAIR_LEVELS, SCAN_LEVELS, SPOT_LEVELS, TALLY_LEVELS, SCAN_MINUTE_MS } from "../src/lib/levels/attentionLevels.data";
 import { MAX_ROUND_CLOCK_MS, puzzleLevel, type Level } from "../src/lib/levels/levels";
@@ -62,2 +62,6 @@ import { asPhoneSends, gradeSteps } from "./standard-lib";
 import type { BombPuzzleData, CountUpPuzzleData, MazePuzzleData, PairPuzzleData, PuzzleData, PuzzleType, SpotPuzzleData, SymbolScanPuzzleData } from "../src/lib/duel/types";
+import { pinPreAttentionRedesign } from "../src/lib/duel/attentionRedesign";
+
+// Changed with Joe's approval, 14 Dec 2026 (the Attention redesign): this check proves the deals before the redesign.
+pinPreAttentionRedesign(true);

@@ -67,3 +71,6 @@ const GAMES = ["symscan", "spotdiff", "countup", "maze", "bomb", "pairmatch"] as
 const OFF = ["easy", "hard", "expert"] as const;
+// Changed with Joe's approval, 15 Dec 2026: the pinned deal's rows (mazeRev 6's) for the clocks; the registry names
+// mazeRev 7's gated rows, compared through REGISTRY_ROWS.
 const ROWS = { symscan: SCAN_LEVELS, spotdiff: SPOT_LEVELS, countup: TALLY_LEVELS, maze: MAZE_LEVELS, bomb: BOMB_LEVELS, pairmatch: PAIR_LEVELS } as const;
+const REGISTRY_ROWS = { ...ROWS, maze: MAZE_LEVELS_GATES } as const;

@@ -85,3 +92,3 @@ for (const type of GAMES) {
     const entry = GAME_LEVELS[type]?.levels[level];
-    check(JSON.stringify(entry?.settings) === JSON.stringify(ROWS[type][level]), `${type} ${level}: the registry's settings are not the data's row`);
+    check(JSON.stringify(entry?.settings) === JSON.stringify(REGISTRY_ROWS[type][level]), `${type} ${level}: the registry's settings are not the data's row`);
     check((entry?.oneSolution as { proof?: string } | undefined)?.proof === "scripts/attention-levels-check.ts", `${type} ${level}: the proof isn't this check`);
```

#### scripts/attention-overhaul-check.ts

```diff
diff --git a/scripts/attention-overhaul-check.ts b/scripts/attention-overhaul-check.ts
index b144676f6..6afe5a44c 100644
--- a/scripts/attention-overhaul-check.ts
+++ b/scripts/attention-overhaul-check.ts
@@ -52,2 +52,4 @@ const { withSeededRandom } = await import("../src/lib/duel/random");
 const O = await import("../src/lib/duel/attentionOverhaul");
+const { SPOT_REV_PAINTED } = await import("../src/lib/duel/doubleTakePainted");
+const { PAIR_REV_PREVIEW } = await import("../src/lib/duel/attentionRedesign");
 const P = await import("../src/lib/duel/attentionPalette.data");
@@ -92,5 +94,7 @@ const L = P.lightness;
   const pair = deal("pairmatch", 1);
-  check(spot.spotRev === O.SPOT_REV_NEXT, `Double Take deals spotRev ${spot.spotRev}, not ${O.SPOT_REV_NEXT}`);
+  // Changed with Joe's approval, 14 Dec 2026 (the Attention redesign): rooms deal spotRev 5, the painted scenes.
+  check(spot.spotRev === SPOT_REV_PAINTED, `Double Take deals spotRev ${spot.spotRev}, not ${SPOT_REV_PAINTED}`);
   check(count.countRev === O.COUNT_REV_MARKS, `Tally deals countRev ${count.countRev}, not ${O.COUNT_REV_MARKS}`);
-  check(pair.pairRev === O.PAIR_REV_CLEAR, `Matchmaker deals pairRev ${pair.pairRev}, not ${O.PAIR_REV_CLEAR}`);
+  // Changed with Joe's approval, 14 Dec 2026 (the Attention redesign): rooms deal pairRev 5, the 3 s preview.
+  check(pair.pairRev === PAIR_REV_PREVIEW, `Matchmaker deals pairRev ${pair.pairRev}, not ${PAIR_REV_PREVIEW}`);
   check(deal("spotdiff", 1, true).spotRev === O.SPOT_REV_STANDARD, "pinned: Double Take not spotRev 3");
@@ -351,3 +355,6 @@ for (const type of ["symscan", "spotdiff", "countup", "maze", "bomb", "pairmatch
   };
+  const { isPlayable } = await import("../src/lib/duel/catalogue");
   for (const [type, answer] of Object.entries(perfect)) {
+    // Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): a retired game's challenges are never live, so its perfect runs are not asked to meet them.
+    if (!isPlayable(type)) continue;
     for (const seed of [11, 12, 13]) {
```

#### scripts/attention-rework-check.ts

```diff
diff --git a/scripts/attention-rework-check.ts b/scripts/attention-rework-check.ts
index 9ffcb7957..5d0334947 100644
--- a/scripts/attention-rework-check.ts
+++ b/scripts/attention-rework-check.ts
@@ -29,2 +29,3 @@ import {
   SPEED_POLISH_PRESENTATION,
+  puzzlePresentation,
 } from "../src/components/puzzles/wordInput";
@@ -384,3 +385,4 @@ for (const type of ["symscan", "spotdiff", "countup"]) {
   ok(
-    puzzleInputDemoCompatible(type, { presentation: ATTENTION_OVERHAUL_PRESENTATION }),
+    // Changed with Joe's approval, 14 Dec 2026: Double Take's demo is on the redesign's presentation.
+    puzzleInputDemoCompatible(type, { presentation: puzzlePresentation(type) }),
     `${type}: an overhaul demo is rejected`,
```

#### scripts/category-pool-check.ts

```diff
diff --git a/scripts/category-pool-check.ts b/scripts/category-pool-check.ts
index 47ab55186..748e22639 100644
--- a/scripts/category-pool-check.ts
+++ b/scripts/category-pool-check.ts
@@ -28,2 +28,4 @@ import { REMOVED_PUZZLE_TYPES } from "../src/lib/duel/removedGames";
 const MIN_ACTIVE = 6;
+// Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): Attention holds 4 until Common Ground and Three Cups land (Joe, 14 Dec 2026).
+const MIN_ACTIVE_EXCEPT: Record<string, number> = { attention: 4 };
 const failures: string[] = [];
@@ -40,4 +42,5 @@ for (const category of offered) {
   counts.push(`${category} ${active.length}`);
-  if (active.length < MIN_ACTIVE)
-    fail(`${category}: ${active.length} active games, the lobby needs at least ${MIN_ACTIVE}`);
+  const least = MIN_ACTIVE_EXCEPT[category] ?? MIN_ACTIVE;
+  if (active.length < least)
+    fail(`${category}: ${active.length} active games, the lobby needs at least ${least}`);
   for (const type of active)
@@ -75,4 +78,8 @@ expect("kakuro", "number", false);
 expect("bomb", "attention", false);
+// Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign).
+expect("symscan", "attention", true);
+expect("countup", "attention", true);
 // Changed with Joe's approval, 13 Nov 2026: nine games retired (Number, Attention and Pattern lose one, one and two) and Minefield moved to Logic.
-const POOL: Record<string, number> = { word: 9, number: 8, speed: 6, attention: 6, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
+// Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): Attention 6 → 4.
+const POOL: Record<string, number> = { word: 9, number: 8, speed: 6, attention: 4, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
 // Changed with Joe's approval, 13 Nov 2026: Minefield is a Logic game and Ringer is retired, so both leave the "arcade, active" list.
@@ -95,3 +102,3 @@ if (ACTIVE_PUZZLE_TYPES.length !== WANT_ACTIVE) fail(`${ACTIVE_PUZZLE_TYPES.leng
 if (ACTIVE_ARCADE_GAMES.length !== 32) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 32 (Full House and Muggins practice only since 1 Nov 2026, Golf Solitaire since 3 Nov 2026; Slice, Ringer, Swish and Flightpath retired and Minefield to Logic on 13 Nov 2026)`);
-if (ACTIVE_PUZZLE_TYPES.length !== 83) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 83`);
+if (ACTIVE_PUZZLE_TYPES.length !== 81) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 81`); // Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign)

```

#### scripts/d3-attention-ladder-check.ts

```diff
diff --git a/scripts/d3-attention-ladder-check.ts b/scripts/d3-attention-ladder-check.ts
index 2ef193c86..eb10c5a96 100644
--- a/scripts/d3-attention-ladder-check.ts
+++ b/scripts/d3-attention-ladder-check.ts
@@ -47,2 +47,6 @@ import { asPhoneSends, gradeSteps } from "./standard-lib";
 import type { BombPuzzleData, CountUpPuzzleData, MazePuzzleData, PairPuzzleData, PuzzleData, SpotPuzzleData } from "../src/lib/duel/types";
+import { pinPreAttentionRedesign } from "../src/lib/duel/attentionRedesign";
+
+// Changed with Joe's approval, 14 Dec 2026 (the Attention redesign): this check proves the deals before the redesign.
+pinPreAttentionRedesign(true);

```

#### scripts/d3-attention-players.ts

```diff
diff --git a/scripts/d3-attention-players.ts b/scripts/d3-attention-players.ts
index 19fa082b3..4cb0a40f1 100644
--- a/scripts/d3-attention-players.ts
+++ b/scripts/d3-attention-players.ts
@@ -20,2 +20,3 @@ import { mazeColsOf, mazeCorridorNeighbours } from "../src/lib/duel/maze";
 import { mazeBestKeyOrder, mazeKeysOf, mazePathBetween } from "../src/lib/duel/mazeKeys";
+import { gateNextOpen, joinGateTimes, mazeGatesOf } from "../src/lib/duel/mazeGates";
 import { mazeLevel, leveled, spotMirrored } from "../src/lib/duel/attentionLevels";
@@ -57,6 +58,15 @@ export function mazeKeysPlay(m: MazePuzzleData, rng: Rng, skill: Skill): Play {
   const lost = lostAt(m);
+  // mazeRev 7: a step into a gate waits for it to stand open, and its round-clock time rides in the answer (none on a
+  // maze without gates, so those plays are exactly as before).
+  const gates = new Map(mazeGatesOf(m).map((g) => [g.cell, g]));
+  const gateTimes: number[] = [];
   const push = (cell: number, ms: number) => {
     t += ms;
+    const gate = gates.get(cell);
+    if (gate && cell !== trail[trail.length - 1]) {
+      t = gateNextOpen(gate, t);
+      gateTimes.push(Math.round(t));
+    }
     trail.push(cell);
-    if (trail.length % 4 === 0) steps.push({ answer: encodeMazeTrail(trail, cols), atMs: t });
+    if (trail.length % 4 === 0) steps.push({ answer: joinGateTimes(encodeMazeTrail(trail, cols), gateTimes), atMs: t });
   };
@@ -77,3 +87,3 @@ export function mazeKeysPlay(m: MazePuzzleData, rng: Rng, skill: Skill): Play {
   }
-  steps.push({ answer: encodeMazeTrail(trail, cols), atMs: t });
+  steps.push({ answer: joinGateTimes(encodeMazeTrail(trail, cols), gateTimes), atMs: t });
   return { steps };
```

#### scripts/deal-identity-check.ts

```diff
diff --git a/scripts/deal-identity-check.ts b/scripts/deal-identity-check.ts
index b4a1bf28e..4ff3534fe 100644
--- a/scripts/deal-identity-check.ts
+++ b/scripts/deal-identity-check.ts
@@ -124,3 +124,3 @@ tasks.push({
     // Changed with Joe's approval, 22 Nov 2026 (D3, re-applied after D2 and D4): its layers d3Speed and d3Maze, last.
-    ok(DEAL_LAYERS.map((l) => l.name).join(" ") === "standard pipesPlaced puzzleNotes parMoves operatorGaps partialCredit wordNov7 notesFree gameReviewNov15 logicOverhaul1 logic2 numberOverhaul patternNov15 wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar", "the layers in their order"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+    ok(DEAL_LAYERS.map((l) => l.name).join(" ") === "standard pipesPlaced puzzleNotes parMoves operatorGaps partialCredit wordNov7 notesFree gameReviewNov15 logicOverhaul1 logic2 numberOverhaul patternNov15 wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar attentionRedesign", "the layers in their order"); // Changed with Joe's approval, 14 Dec 2026 (the Attention redesign's layer, last); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
     const names = new Set<DealPin>(DEAL_PIN_NAMES);
@@ -183,3 +183,3 @@ tasks.push({
     // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongPreOvercharge, tripeaksPreOvercharge, pyramidPreOvercharge, clayPreOvercharge, whackPreOvercharge, 106.
-    ok(names.size === 106, `106 era switches (${names.size})`);
+    ok(names.size === 107, `107 era switches (${names.size})`); // Changed with Joe's approval, 14 Dec 2026 (preAttentionRedesign)
   },
```

#### scripts/deal-identity-lib.ts

```diff
diff --git a/scripts/deal-identity-lib.ts b/scripts/deal-identity-lib.ts
index 8c566f6c3..ca6b64fea 100644
--- a/scripts/deal-identity-lib.ts
+++ b/scripts/deal-identity-lib.ts
@@ -152,3 +152,3 @@ export function digest(value: unknown): string {
 // (d6-cards-levels-check and d6-sports-levels-check prove D6's).
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "preAttentionRedesign"]; // Changed with Joe's approval, 14 Dec 2026 (routine consequence of the Attention redesign's stamps); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.

@@ -232,3 +232,3 @@ export function roomDigests(seeds: readonly number[]): Record<string, string> {
   // poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase and racingPreFive, so rooms compare on the stamps recorded.
-  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge"]); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge", "preAttentionRedesign"]); // Changed with Joe's approval, 15 Dec 2026 (preAttentionRedesign appended; the rooms digests re-recorded on this tree: the retirement of Eagle Eye and Tally changes older rooms' pools); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
 }
```

#### scripts/deal-identity-record.ts

```diff
diff --git a/scripts/deal-identity-record.ts b/scripts/deal-identity-record.ts
index a9871862e..c3060556a 100644
--- a/scripts/deal-identity-record.ts
+++ b/scripts/deal-identity-record.ts
@@ -5,3 +5,4 @@
  * Joe's approval, 13 Nov 2026: the 16 whole rooms re-recorded (--rooms) after nine games retired and Minefield and
- * Tenfall moved; every deal is still main's (dealDigest pins minesPreLogic).
+ * Tenfall moved; every deal is still main's (dealDigest pins minesPreLogic). Changed with Joe's approval, 15 Dec 2026: the
+ * rooms re-recorded again after Eagle Eye and Tally retired (rooms pin preAttentionRedesign).
  *
```

- Keep `scripts/fixtures/attention-demos.json` unchanged. Source blobs `24cb67fa30db9b544b586e7f51e878e18831ab04` → `49c17930bdc7bb4184a111d9a44ca4bc03511794`.

- Keep `scripts/fixtures/deal-identity.json.gz` unchanged. Source blobs `2d065dbbdebf78abc32f3d33b8b88f3a19159236` → `b9e721c65810a5a5d15d78695cebd185649ebf8f`.

- Keep `scripts/fixtures/room-settings-legacy.json` unchanged. Source blobs `f95e2b3c03b863d09971fda0b0d0b4ff4b7b1f60` → `d04f31411cd16ba8de7918830173e6968dab04fc`.

#### scripts/practice-challenges-check.ts

```diff
diff --git a/scripts/practice-challenges-check.ts b/scripts/practice-challenges-check.ts
index 69132a4fb..c4962abb4 100644
--- a/scripts/practice-challenges-check.ts
+++ b/scripts/practice-challenges-check.ts
@@ -308,2 +308,3 @@ await section("speed against the grader", async () => {
   const { asPhoneSends } = await import("./standard-lib");
+  const { pairPreviewMs } = await import("../src/lib/duel/attentionRedesign");
   let proved = 0;
@@ -324,5 +325,8 @@ await section("speed against the grader", async () => {
       if (!last) continue;
-      const at = gradeAnswer(puzzle, last.answer, limit - c.goal.withinS * 1000);
+      // Changed with Joe's approval, 14 Dec 2026 (option a): a stamp whose clock runs through a preview (Matchmaker's
+      // pairRev 5, 3 s) moves the speed part's full-by that much later; the goal's own number stays as the player reads it.
+      const within = c.goal.withinS + pairPreviewMs(puzzle) / 1000;
+      const at = gradeAnswer(puzzle, last.answer, limit - within * 1000);
       if (!at.isCorrect) continue;
-      const late = gradeAnswer(puzzle, last.answer, limit - (c.goal.withinS + 2) * 1000);
+      const late = gradeAnswer(puzzle, last.answer, limit - (within + 2) * 1000);
       const sp = (g: any) => Number(g.extra?.parts?.speed ?? -1);
```

#### scripts/practice-goals-check.ts

```diff
diff --git a/scripts/practice-goals-check.ts b/scripts/practice-goals-check.ts
index 702b98e7f..a4d791ef2 100644
--- a/scripts/practice-goals-check.ts
+++ b/scripts/practice-goals-check.ts
@@ -123,3 +123,4 @@ check(PRACTICE_CHALLENGES.filter((c) => c.level === "classic").length === 217, "
 // Changed with Joe's approval, 13 Nov 2026: the 22 Classic challenges on the nine retired games are hidden (217 → 195 live).
-check(PRACTICE_CHALLENGES.filter(challengeLive).length === 195 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 195 Classic ones on live games are live; Hard and Expert wait");
+// Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): the three Classic challenges on Eagle Eye and Tally are hidden (195 → 192 live; the request listed 189 in error).
+check(PRACTICE_CHALLENGES.filter(challengeLive).length === 192 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 192 Classic ones on live games are live; Hard and Expert wait");
 check(PRACTICE_CHALLENGES.filter((c) => c.level === "hard").length === 30 && PRACTICE_CHALLENGES.filter((c) => c.level === "expert").length === 14, "30 Hard and 14 Expert");
```

#### scripts/puzzle-fairness/kits-speed.ts

```diff
diff --git a/scripts/puzzle-fairness/kits-speed.ts b/scripts/puzzle-fairness/kits-speed.ts
index 79e2b7e44..0fdef6ce5 100644
--- a/scripts/puzzle-fairness/kits-speed.ts
+++ b/scripts/puzzle-fairness/kits-speed.ts
@@ -12,2 +12,3 @@ import { encodeMazePath, mazeColsOf, mazeCorridorNeighbours } from "../../src/li
 import { mazeKeyTour, mazeKeysOf } from "../../src/lib/duel/mazeKeys";
+import { PAINT_COLS, PAINT_ROWS, usesPaintedSpot } from "../../src/lib/duel/doubleTakePainted";
 import { encodeMazeTrail, usesMazeDepth } from "../../src/lib/duel/depth/labyrinth";
@@ -15,2 +16,4 @@ import { joinPairGoldTime, pairGoldTimed } from "../../src/lib/duel/depth/matchm
 import { encodePairFlips, sameCard } from "../../src/lib/duel/pairmatch";
+import { pairPreviewMs } from "../../src/lib/duel/attentionRedesign";
+import { gateNextOpen, joinGateTimes, mazeGatesOf, type MazeGate } from "../../src/lib/duel/mazeGates";
 import { leveled, mazeLevel, pairLevel, scanLevel, spotLevel, tallyLevel } from "../../src/lib/duel/attentionLevels";
@@ -430,4 +433,8 @@ function doubleTakeTwo(d: SpotPuzzleData, rng: Rng, skill: Skill): Play {
     const lv = leveled(d) ? spotLevel(d) : null;
-    const cellsScale = lv ? (lv.cols * lv.rows) / 48 : 1;
-    const base = (scene.theme === "reef" ? 3.5 : 3) * cellsScale;
+    // spotRev 5's painted scenes: one 20 × 13 tap grid; a level's search is longer as its changes get smaller (Easy
+    // leans to the larger ones, Hard and Expert to the smaller), and Expert's mirror is the ladder player's own.
+    const painted = usesPaintedSpot(d);
+    const paintScale = !lv ? 1 : lv.differences <= 4 ? 0.85 : lv.differences >= 9 ? 1.6 : 1.15;
+    const cellsScale = painted ? paintScale : lv ? (lv.cols * lv.rows) / 48 : 1;
+    const base = (scene.theme === "reef" && !painted ? 3.5 : 3) * cellsScale;
     if (si > 0) t += thinkMs(rng, 1.2, skill); // the next picture slides in
@@ -435,3 +442,4 @@ function doubleTakeTwo(d: SpotPuzzleData, rng: Rng, skill: Skill): Play {
     const cells = new Set(diffs.flatMap((x) => x.cells));
-    const others = scene.top.map((s) => s.cell).filter((c) => !cells.has(c));
+    const grid = painted ? Array.from({ length: PAINT_COLS * PAINT_ROWS }, (_, i) => i) : scene.top.map((s) => s.cell);
+    const others = grid.filter((c) => !cells.has(c));
     // spotRev 2: the hidden seventh difference, if it is in this picture, is spotted with a chance that grows with
@@ -449,3 +457,3 @@ function doubleTakeTwo(d: SpotPuzzleData, rng: Rng, skill: Skill): Play {
       // A level's harder changes take longer to spot: Hard's subtler colours, and a turned piece (Expert deals more).
-      t += thinkMs(rng, base * (lv?.subtleColours && diff.kind === "colour" ? 1.4 : 1) * (lv && diff.kind === "turn" ? 1.5 : 1), skill);
+      t += thinkMs(rng, base * (!painted && lv?.subtleColours && diff.kind === "colour" ? 1.4 : 1) * (!painted && lv && diff.kind === "turn" ? 1.5 : 1), skill);
       taps[si]!.push(rng.pick(diff.cells));
@@ -468,3 +476,3 @@ const doubleTake: PuzzleKit = {
     const d = p as SpotPuzzleData;
-    const cells = d.top.length;
+    const cells = usesPaintedSpot(d) ? PAINT_COLS * PAINT_ROWS : d.top.length;
     if (usesSpotRev1(d)) {
@@ -586,2 +594,5 @@ class MazeTrack {
   readonly trail: number[];
+  /** mazeRev 7: the round-clock ms of every step into a gate cell (the answer's gate times). */
+  readonly gateTimes: number[] = [];
+  private gates: Map<number, MazeGate>;
   constructor(private m: MazePuzzleData) {
@@ -589,14 +600,31 @@ class MazeTrack {
     this.trail = [m.start];
+    this.gates = new Map(mazeGatesOf(m).map((g) => [g.cell, g]));
   }
-  push(cell: number): void {
+  /**
+   * A step onto `cell` at round-clock `t`; returns when it was made. Into a gate (mazeRev 7) the player waits for it to
+   * stand open. Mazes without gates return `t` unchanged, so their plays draw and time exactly as before.
+   */
+  private enter(cell: number, t: number): number {
+    const gate = this.gates.get(cell);
+    if (!gate || cell === this.trail[this.trail.length - 1]) return t;
+    const at = gateNextOpen(gate, t);
+    this.gateTimes.push(Math.round(at));
+    return at;
+  }
+  push(cell: number, t = 0): number {
+    const at = this.enter(cell, t);
     this.path.push(cell);
     this.trail.push(cell);
+    return at;
   }
-  pop(): void {
-    if (this.path.length <= 1) return;
+  pop(t = 0): number {
+    if (this.path.length <= 1) return t;
     this.path.pop();
+    const at = this.enter(this.path[this.path.length - 1]!, t);
     this.trail.push(this.path[this.path.length - 1]!);
+    return at;
   }
   answer(): string {
-    return usesMazeDepth(this.m) ? encodeMazeTrail(this.trail, mazeColsOf(this.m)) : encodeMazePath(this.path);
+    const base = usesMazeDepth(this.m) ? encodeMazeTrail(this.trail, mazeColsOf(this.m)) : encodeMazePath(this.path);
+    return this.gates.size ? joinGateTimes(base, this.gateTimes) : base;
   }
@@ -704,3 +732,3 @@ const labyrinth: PuzzleKit = {
           t += thinkMs(rng, 0.25, skill);
-          track.push(cell);
+          t = track.push(cell, t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -709,3 +737,3 @@ const labyrinth: PuzzleKit = {
           t += thinkMs(rng, 0.2, skill);
-          track.pop();
+          t = track.pop(t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -723,3 +751,3 @@ const labyrinth: PuzzleKit = {
           t += thinkMs(rng, 0.25, skill);
-          track.push(cell);
+          t = track.push(cell, t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -728,3 +756,3 @@ const labyrinth: PuzzleKit = {
           t += thinkMs(rng, 0.2, skill);
-          track.pop();
+          t = track.pop(t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -733,3 +761,3 @@ const labyrinth: PuzzleKit = {
       t += thinkMs(rng, 0.4, skill);
-      track.push(route[i]!);
+      t = track.push(route[i]!, t);
       steps.push({ answer: track.answer(), atMs: t });
@@ -801,4 +829,5 @@ const matchmaker: PuzzleKit = {
     const steps: Step[] = [];
-    // BASE 0.8 s per flip: look over the board, recall, tap.
-    let t = 0;
+    // BASE 0.8 s per flip: look over the board, recall, tap. pairRev 5 (the redesign): no tap before the face-up
+    // preview ends (the round clock runs through it); what the preview shows is not counted as remembered.
+    let t = pairPreviewMs(pd);
     const see = (i: number) => {
```

#### scripts/retirement-check.ts

```diff
diff --git a/scripts/retirement-check.ts b/scripts/retirement-check.ts
index 6f7db30c2..f1d3532e9 100644
--- a/scripts/retirement-check.ts
+++ b/scripts/retirement-check.ts
@@ -1,3 +1,3 @@
 /**
- * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 21 in RETIRED_TYPES
+ * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 23 in RETIRED_TYPES
  * (src/lib/duel/catalogue.ts, the one switch) is hidden from every place a player can choose, play or earn from it, and
@@ -5,3 +5,3 @@
  *
- *  1. The switch: 21 retired games (the nine of 13 Nov 2026 among them); isPlayable says no to each and yes to the 83
+ *  1. The switch: 23 retired games (the nine of 13 Nov 2026 and, since 14 Dec 2026, Eagle Eye and Tally among them); isPlayable says no to each and yes to the 81
  *     live ones; the counts (live games, categories, groups) come from it.
@@ -10,3 +10,3 @@
  *     archive's days, friend challenges, the shop's pool and Customise's skins: no retired game anywhere.
- *  3. Counting: the star total is every live game × 3 (249), a retired game's star never counts, and every gem
+ *  3. Counting: the star total is every live game × 3 (243), a retired game's star never counts, and every gem
  *     threshold is at most the live star total and rising (Diamond is every live star), so a retirement can't make a gem
@@ -17,3 +17,3 @@
  *     replay and grade to the same score, verdict and stored extra today, two or more rounds of each game.
- *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 21 and 249; the star total and the badge
+ *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 23 and 243; the star total and the badge
  *     facts leave a retired game's stars and completions out but keep them stored; Diamond unlocks at every live star; a
@@ -56,2 +56,4 @@ function check(cond: unknown, label: string): void {
 const NINE = ["stroop", "tiles", "rings", "lightsout", "stopwatch", "slice", "alleyroll", "bintoss", "bullseye"];
+// Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign).
+const ATTENTION_TWO = ["symscan", "countup"];
 const EARLIER = ["rooftop", "swerve", "dual", "steady", "hotfloor", "dig", "junction", "wordfall", "snip", "pokersquares", "muggins", "golfsol"];
@@ -60,5 +62,6 @@ const retired = [...RETIRED_TYPES] as string[];
 /* 1. The switch */
-check(retired.length === 21 && [...NINE, ...EARLIER].every((t) => RETIRED_TYPES.has(t as never)), `21 retired games, the nine of 13 Nov 2026 among them (${retired.length})`);
+// Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign).
+check(retired.length === 23 && [...NINE, ...EARLIER, ...ATTENTION_TWO].every((t) => RETIRED_TYPES.has(t as never)), `23 retired games, the nine of 13 Nov 2026 and Eagle Eye and Tally among them (${retired.length})`);
 check(retired.every((t) => !isPlayable(t)) && ACTIVE_PUZZLE_TYPES.every((t) => isPlayable(t)), "isPlayable: no for every retired game, yes for every live one");
-check(ACTIVE_PUZZLE_TYPES.length === 83 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `83 live games (${ACTIVE_PUZZLE_TYPES.length})`);
+check(ACTIVE_PUZZLE_TYPES.length === 81 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `81 live games (${ACTIVE_PUZZLE_TYPES.length})`); // Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign)
 check(!isPlayable("not-a-game") && !isPlayable(undefined), "an unknown id is never playable");
@@ -76,3 +79,5 @@ for (const pick of new Set([...ROOM_PICKS, ...CUP_ROTATION])) {
   const n = pickTypes(pick).length;
-  check(n >= SCORE_ATTACK_ROUNDS && n >= 5, `Score Attack and the Category Cup: ${pick} holds at least 5 live games (${n})`);
+  // Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): Attention holds 4 until Common Ground and Three Cups land (Joe, 14 Dec 2026).
+  const least = pick === "attention" ? 4 : 5;
+  check((pick === "attention" || n >= SCORE_ATTACK_ROUNDS) && n >= least, `Score Attack and the Category Cup: ${pick} holds at least ${least} live games (${n})`);
 }
@@ -111,3 +116,3 @@ check(looks.games.every((g) => isPlayable(g.game)), "Customise offers no retired
 /* 3. Counting */
-check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 249, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
+check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 243, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
 check(!starCounts("slice", "classic") && starCounts("sudoku", "classic") && !starCounts("sudoku", "expert"), "a retired game's star never counts");
@@ -118,3 +123,4 @@ const mirror = retirementMirror();
 check(mirror.starTotal === STAR_TOTAL_MAX && mirror.retired.join() === [...retired].sort().join(), "the server's mirror is RETIRED_TYPES and the star total");
-const migration = readFileSync("supabase/migrations/20261117300000_retired_games.sql", "utf8");
+// Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): the newest migration seeding the mirror.
+const migration = readFileSync("supabase/migrations/20261214120000_retire_eagle_eye_tally.sql", "utf8");
 const seed = /VALUES \(true, ARRAY\[([^\]]*)\]::text\[\], (\d+)\)/.exec(migration);
@@ -180,3 +186,3 @@ if (!postgresBin()) {
     };
-    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "21:249", "the mirror holds 21 games and 249 stars");
+    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "23:243", "the mirror holds 23 games and 243 stars"); // Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign)
     const U = "00000000-0000-4000-8000-0000000000a1";
@@ -184,3 +190,3 @@ if (!postgresBin()) {
        INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES ('${U}', 'Retiree', 'retiree', 3, DATE '1990-01-01');`);
-    // 248 live stars and one on a retired game (Gradient), and a completed challenge on each.
+    // 242 live stars and one on a retired game (Gradient), and a completed challenge on each. (Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign))
     const liveGames = ACTIVE_PUZZLE_TYPES.slice();
@@ -191,13 +197,13 @@ if (!postgresBin()) {
     q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score, star_at, star_score) VALUES ${rows.join(", ")};`);
-    check(q(`SELECT public.practice_star_total('${U}');`) === "248", "the star total leaves the retired game's star out (248 of 249)");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "242", "the star total leaves the retired game's star out (242 of 243)");
     check(q(`SELECT count(*) FROM public.practice_progress WHERE user_id = '${U}' AND game_id = 'tiles';`) === "1", "the retired game's star stays stored");
-    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "248 live stars unlock Obsidian, not Diamond");
+    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "242 live stars unlock Obsidian, not Diamond");
     const lastGame = liveGames.at(-1)!;
     q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score, star_at, star_score) VALUES ('${U}', '${lastGame}', 'hard', 190, now(), 190);`);
-    check(q(`SELECT public.practice_star_total('${U}');`) === "249" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "243" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
     const facts = q(`SELECT public.badge_facts('${U}', '{}'::jsonb)::text;`);
-    check(/"stars": 249/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
+    check(/"stars": 243/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
     // Bring-back through the server's sync: Gradient counts again; a gem once unlocked stays.
     check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 252);`) === "t", "the server's sync changes the mirror");
-    check(q(`SELECT public.practice_star_total('${U}');`) === "250", "bring-back: the restored game's star counts again");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "244", "bring-back: the restored game's star counts again"); // Changed with Joe's approval, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): 243 live and Gradient's
     check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 252);`) === "f", "the sync writes only when the list changed");
```

#### scripts/three-tilt-check.ts

```diff
diff --git a/scripts/three-tilt-check.ts b/scripts/three-tilt-check.ts
index 26c25ccd6..b00b0e9db 100644
--- a/scripts/three-tilt-check.ts
+++ b/scripts/three-tilt-check.ts
@@ -383,3 +383,4 @@ function fakeHost(): ThreeHost {
   const views = Object.keys(THREE_VIEWS);
-  if (views.length === 1 && views[0] === "tilt") pass("switch: Tilt is the only game with a 3D view");
+  // Changed with Joe's approval, 14 Dec 2026: Bomb Defusal's case is the second 3D view (src/lib/three/games/bomb3d.ts).
+  if (views.length === 2 && views.includes("tilt") && views.includes("bomb")) pass("switch: Tilt and Bomb Defusal are the games with a 3D view");
   else fail(`switch: 3D views for ${views.join(", ")}`);
```

### PR #737 · `e07675efe4d4d3b364faa7290bd2dac853808906`

#### scripts/ink-x200-oracle.ts

```diff
diff --git a/scripts/ink-x200-oracle.ts b/scripts/ink-x200-oracle.ts
index 1750f2f0f..7d203e027 100644
--- a/scripts/ink-x200-oracle.ts
+++ b/scripts/ink-x200-oracle.ts
@@ -15,2 +15,3 @@
  */
+import { InkInputQueue } from "../src/lib/arcade/inkInputQueue";
 import { inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
@@ -21,2 +22,3 @@ import {
   inkPhoneLine,
+  inkLiveNow,
   INK_INPUT_LIFT,
@@ -49,4 +51,3 @@ function levelInputs(lines: readonly number[][], rel: number, live: readonly { s
   }
-  const r = put(Math.max(t, rel), { k: INK_INPUT_RELEASE, a: 1, b: 0, c: 0, d: 0 });
-  let presses = 1;
+  const r = put(Math.max(t, rel), { k: INK_INPUT_RELEASE, a: 0, b: 0, c: 0, d: 0 });
   for (const lv of live) {
@@ -55,3 +56,3 @@ function levelInputs(lines: readonly number[][], rel: number, live: readonly { s
     for (let j = 0; j < pts.length; j += 2) tt = put(tt, { k: INK_INPUT_STROKE, a: pts[j]!, b: pts[j + 1]!, c: j === 0 ? 1 : 0, d: 0 }) + 1;
-    put(tt, { k: INK_INPUT_LIFT, a: ++presses, b: 0, c: 0, d: 0 });
+    put(tt, { k: INK_INPUT_LIFT, a: 0, b: 0, c: 0, d: 0 });
   }
@@ -60,4 +61,22 @@ function levelInputs(lines: readonly number[][], rel: number, live: readonly { s

+/** Send a scheduled point or button through the same queue as the stage, one tick at a time. */
+export function proofInput(queue: InkInputQueue, s: InkState, ev: Ev, next?: Ev) {
+  const live = inkLiveNow(s) && s.dropping === 1;
+  if (ev.k === INK_INPUT_RELEASE) queue.press(ev.k);
+  if (ev.k === INK_INPUT_STROKE) {
+    const end = next?.k !== INK_INPUT_STROKE || next.c === 1;
+    queue.pointer(ev.c ? "down" : end ? "up" : "move", ev.a, ev.b, live);
+    if (ev.c && end) queue.pointer("up", ev.a, ev.b, live);
+  }
+  // LIFT is emitted by the preceding live pointer-up, sharing the RELEASE counter.
+  const payload = queue.next(live);
+  if (payload?.k !== ev.k) throw new Error(`Unsendable proof input at tick ${s.tick + 1}`);
+  return payload;
+}
+
 /** Plays one level from state `s` with the given release; returns the state when the level ends (or the run does). */
-function playLevel(game: ReturnType<typeof inkBridgeGameFor>, s0: InkState, lines: readonly number[][], rel: number, live: readonly { start: number; pts: number[] }[], log?: ArcadeInputEvent[]): InkState {
+function playLevel(game: ReturnType<typeof inkBridgeGameFor>, s0: InkState, committed: InkInputQueue, lines: readonly number[][], rel: number, live: readonly { start: number; pts: number[] }[], log?: ArcadeInputEvent[]): InkState {
+  // Trial releases branch from the same run counter. Only the selected play advances it.
+  const queue = log ? committed : new InkInputQueue();
+  queue.presses = committed.presses;
   const at = levelInputs(lines, rel, live, s0.tick + 1);
@@ -70,3 +89,6 @@ function playLevel(game: ReturnType<typeof inkBridgeGameFor>, s0: InkState, line
     const ev = at.get(t);
-    if (ev) recordInput(log ?? local, { ...ev, t }, game.inputRanges);
+    if (ev) {
+      const payload = proofInput(queue, s, ev, at.get(t + 1));
+      recordInput(log ?? local, { ...payload, d: 0, t }, game.inputRanges);
+    }
     s = game.step(s, inputAt(log ?? local, t));
@@ -93,2 +115,3 @@ export function inkOracleRun(seed: number, rev: number = INK_REV_EXPAND, level:
   const events: ArcadeInputEvent[] = [];
+  const queue = new InkInputQueue();
   while (!game.isOver(s) && s.tick < game.runTicks) {
@@ -110,7 +133,7 @@ export function inkOracleRun(seed: number, rev: number = INK_REV_EXPAND, level:
       let found = -1;
-      for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (want(playLevel(game, s, lines, r, live))) found = r;
-      if (found < 0) for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (playLevel(game, s, lines, r, live).levels > s.levels) found = r;
+      for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (want(playLevel(game, s, queue, lines, r, live))) found = r;
+      if (found < 0) for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (playLevel(game, s, queue, lines, r, live).levels > s.levels) found = r;
       if (found >= 0) rel = found;
     }
-    const next = playLevel(game, s, lines, rel, live, events);
+    const next = playLevel(game, s, queue, lines, rel, live, events);
     if (next.level === s.level && next.levels === s.levels && !game.isOver(next) && next.fails === s.fails) break;
@@ -129,3 +152,5 @@ export function inkOracleRun(seed: number, rev: number = INK_REV_EXPAND, level:
   const raw = encodeInkBridgeRun({ seed, claimedScore: score, events, inputs: [], taps: [], endTick: r.tick, checkpoints } as never);
-  const replayed = replayInkBridgeRun(seed, raw, rev, level).score;
+  const replay = replayInkBridgeRun(seed, raw, rev, level);
+  if (replay.flagged) throw new Error(`Flagged oracle replay for seed ${seed}`);
+  const replayed = replay.score;
   return { events, state: s, score, replayed, raw: inkFeatureRaw(s), levels: s.levels, endedSeconds: (s.endedTick || s.tick) / 60 };
```

#### scripts/shots/drivers/matchup.ts

```diff
diff --git a/scripts/shots/drivers/matchup.ts b/scripts/shots/drivers/matchup.ts
index 65b786ad8..f67595c34 100644
--- a/scripts/shots/drivers/matchup.ts
+++ b/scripts/shots/drivers/matchup.ts
@@ -8,3 +8,3 @@ import type { Driver, DriverCtx } from "../driver";
 import { matchupGameFor, matchupHintSwap, matchupTransform, matchupWorldH, MATCHUP_BOARD_X, MATCHUP_BOARD_Y, MATCHUP_CELL_PX, MATCHUP_INPUT_SWAP, type MatchupState } from "../../../src/lib/arcade/matchup";
-import { matchupShownPoint } from "../../../src/lib/arcade/matchup.renderer";
+import { gemLayout } from "../../../src/lib/arcade/matchup.renderer";

@@ -18,6 +18,5 @@ async function tapCell(ctx: DriverCtx, row: number, col: number, worldH: number,
   const t = matchupTransform({ width: box.width, height: box.height }, worldH);
-  // matchupRev 12 draws its board zoomed (3 Nov 2026 polish, display only): tap the gem where it is drawn.
-  const at = matchupShownPoint(six, MATCHUP_BOARD_X + (col + 0.5) * MATCHUP_CELL_PX, MATCHUP_BOARD_Y + (row + 0.5) * MATCHUP_CELL_PX);
-  const x = box.x + t.offsetX + at.x * t.scale;
-  const y = box.y + t.offsetY + at.y * t.scale;
+  const g=gemLayout(box);
+  const x=box.x+(six ? g.x+(col+.5)*g.w : t.offsetX+(MATCHUP_BOARD_X+(col+.5)*MATCHUP_CELL_PX)*t.scale);
+  const y=box.y+(six ? g.y+(row+.5)*g.h : t.offsetY+(MATCHUP_BOARD_Y+(row+.5)*MATCHUP_CELL_PX)*t.scale);
   await ctx.page.mouse.click(x, y);
```

### PR #738 · `bdd19f9c08920dfb6fa3fd3e7e38b6dbddc736f6`

#### scripts/arcade-skill-bands/bots/ricochet.ts

```diff
diff --git a/scripts/arcade-skill-bands/bots/ricochet.ts b/scripts/arcade-skill-bands/bots/ricochet.ts
index 194be46af..73f6649ef 100644
--- a/scripts/arcade-skill-bands/bots/ricochet.ts
+++ b/scripts/arcade-skill-bands/bots/ricochet.ts
@@ -11,2 +11,3 @@
  */
+import { moonControlProof } from "../../moon-control-proof";
 import {
@@ -16,2 +17,5 @@ import {
   MOON_FLOW_STEP,
+  MOON_GESTURE_REV,
+  MOON_TAP_TICKS,
+  moonInput,
   MOON_REV,
@@ -147,2 +151,5 @@ const moonBot: SkillBot = ({ game, seed, human, rev }) => {
   const lvl = (game.init(seed) as MoonState).lvl ?? null;
+  const gestures = rev === MOON_GESTURE_REV;
+  if (level === "perfect" && gestures) return { events: moonDeal(seed, rev, lvl).witness.map(moonInput) };
+  if (level === "perfect" && rev === 7) return { events: moonControlProof(seed, lvl) };
   if (level === "perfect") return { events: moonDeal(seed, rev ?? MOON_REV, lvl).witness.map((e) => ({ t: e.t, k: NINJA_INPUT_TAP, a: e.a, b: 0, c: 0, d: 0 })) };
@@ -150,3 +157,3 @@ const moonBot: SkillBot = ({ game, seed, human, rev }) => {
   // jump comes no sooner than MOVE_TICKS (0.15 s) into its leap (the reaction floor is the Human's own, raised there).
-  const limited = Boolean((human as { limits?: boolean }).limits);
+  const limited = Boolean(human.limits);
   const itemTry = ITEM_TRY[level] ?? 0.5;
@@ -179,3 +186,5 @@ const moonBot: SkillBot = ({ game, seed, human, rev }) => {
     for (let k = t; k < t + w + 26 + 12 + 4 && !game.isOver(s); k++) {
-      s = game.step(s, k === la ? { ...TAP, t: k, a } : k === da ? { ...TAP, t: k } : null) as MoonState;
+      const press = k === la || k === da;
+      const up = gestures && (k === la + MOON_TAP_TICKS || (da >= 0 && k === da + MOON_TAP_TICKS));
+      s = game.step(s, press || up ? { ...TAP, t: k, a: k === la || k === la + MOON_TAP_TICKS ? a : 0, b: gestures ? (up ? -1 : 1) : 0 } : null) as MoonState;
       if (s.hits > s0.hits) return { v: -2000 - (k - t), s, hit: true };
@@ -195,2 +204,3 @@ const moonBot: SkillBot = ({ game, seed, human, rev }) => {

+  let release = -1, direction = 0;
   const { events } = driveEvents(
@@ -198,2 +208,3 @@ const moonBot: SkillBot = ({ game, seed, human, rev }) => {
     (state: MoonState, t: number) => {
+      if (gestures && t <= release) return t === release ? { ...TAP, a: direction, b: -1 } : null;
       const resting = state.mode === MODE_CLING || state.mode === MODE_RIDE;
@@ -239,2 +250,7 @@ const moonBot: SkillBot = ({ game, seed, human, rev }) => {
       }
+      if (gestures && ((t === leapAt && resting) || (t === djAt && state.mode === MODE_FLIGHT))) {
+        release = t + MOON_TAP_TICKS;
+        direction = resting ? leapA : 0;
+        return { ...TAP, a: direction, b: 1 };
+      }
       if (t === leapAt && resting) return { ...TAP, a: leapA };
```

### PR #742 · `3b587b893852a765cc8b0d66394221b2bc3c25e8`

#### scripts/hover-proof-player.ts

```diff
diff --git a/scripts/hover-proof-player.ts b/scripts/hover-proof-player.ts
index 6bc07974e..74f31df10 100644
--- a/scripts/hover-proof-player.ts
+++ b/scripts/hover-proof-player.ts
@@ -84,3 +84,3 @@ function timeline(s: HoverState, ticks: number): number[] {
     d += hoverScrollOf(s, g);
-    while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R)) g++;
+    while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R))) g++;
     out.push(d);
@@ -101,3 +101,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
   let H = 0;
-  while (H < 219 && dist[H + 1]! + HOVER_DISC_X + HOVER_DISC_R < known) H++;
+  while (H < 219 && dist[H + 1]! + HOVER_DISC_X + (s.discR ?? HOVER_DISC_R) < known) H++;
   H = Math.max(1, H);
@@ -110,5 +110,5 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
       const left = p.x0 - d;
-      if (!(left + HOVER_PILLAR_W > HOVER_DISC_X - HOVER_DISC_R && left < HOVER_DISC_X + HOVER_DISC_R)) continue;
-      const ranges: [number, number][] = [[hoverGapTop(p, t0 + k) + HOVER_DISC_R, hoverGapTop(p, t0 + k) + p.gapH - HOVER_DISC_R]];
-      if (p.gap2Top !== undefined) ranges.push([p.gap2Top + HOVER_DISC_R, p.gap2Top + (p.gap2H ?? 0) - HOVER_DISC_R]);
+      if (!(left + HOVER_PILLAR_W > HOVER_DISC_X - (s.discR ?? HOVER_DISC_R) && left < HOVER_DISC_X + (s.discR ?? HOVER_DISC_R))) continue;
+      const ranges: [number, number][] = [[hoverGapTop(p, t0 + k) + (s.discR ?? HOVER_DISC_R), hoverGapTop(p, t0 + k) + p.gapH - (s.discR ?? HOVER_DISC_R)]];
+      if (p.gap2Top !== undefined) ranges.push([p.gap2Top + (s.discR ?? HOVER_DISC_R), p.gap2Top + (p.gap2H ?? 0) - (s.discR ?? HOVER_DISC_R)]);
       let tight: [number, number] | null = null;
@@ -116,3 +116,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
       if (p.tightTop !== undefined) {
-        tight = [p.tightTop + HOVER_DISC_R, p.tightTop + (p.tightH ?? 0) - HOVER_DISC_R];
+        tight = [p.tightTop + (s.discR ?? HOVER_DISC_R), p.tightTop + (p.tightH ?? 0) - (s.discR ?? HOVER_DISC_R)];
         if (left <= HOVER_DISC_X && HOVER_DISC_X <= left + HOVER_PILLAR_W) centre = hoverCentreY(p);
@@ -130,3 +130,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
     if (k > H && k - APEX_TICKS - 2 <= H) {
-      const end = p.x0 + HOVER_PILLAR_W + HOVER_DISC_R - HOVER_DISC_X;
+      const end = p.x0 + HOVER_PILLAR_W + (s.discR ?? HOVER_DISC_R) - HOVER_DISC_X;
       while (k < 218 && dist[k]! < end) k++;
@@ -142,3 +142,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
     if (x0 - HOVER_STAR_R >= known) return;
-    const reach = HOVER_DISC_R + HOVER_STAR_R;
+    const reach = (s.discR ?? HOVER_DISC_R) + HOVER_STAR_R;
     let from = -1;
@@ -165,3 +165,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
   let aim = bottom >> 1;
-  const nextAny = s.pillars.find((p) => p.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R) > dist[H]!);
+  const nextAny = s.pillars.find((p) => p.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R)) > dist[H]!);
   const next = nextAny && knownPillar(nextAny) ? nextAny : undefined;
@@ -189,3 +189,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
       const dy = it.y(t0 + k) - y;
-      const rr = HOVER_DISC_R + it.r - 64;
+      const rr = (s.discR ?? HOVER_DISC_R) + it.r - 64;
       return dx * dx + dy * dy <= rr * rr;
@@ -200,3 +200,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
           const y = n.y + v;
-          if (y - HOVER_DISC_R <= 512 || y + HOVER_DISC_R >= bottom - 512) continue;
+          if (y - (s.discR ?? HOVER_DISC_R) <= 512 || y + (s.discR ?? HOVER_DISC_R) >= bottom - 512) continue;
           if (b) {
@@ -258,6 +258,6 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
       let k = H;
-      const enter = next.x0 - (HOVER_DISC_X + HOVER_DISC_R);
+      const enter = next.x0 - (HOVER_DISC_X + (s.discR ?? HOVER_DISC_R));
       let d = dist[H]!;
       let g = s.gates;
-      while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R)) g++;
+      while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R))) g++;
       while (d < enter && k < H + 200) {
@@ -268,5 +268,5 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
       const gt = hoverGapTop(next, t0 + k);
-      if (next.tightTop !== undefined) nextGaps.push([next.tightTop + HOVER_DISC_R, next.tightTop + (next.tightH ?? 0) - HOVER_DISC_R]);
-      nextGaps.push([gt + HOVER_DISC_R, gt + next.gapH - HOVER_DISC_R]);
-      if (next.gap2Top !== undefined) nextGaps.push([next.gap2Top + HOVER_DISC_R, next.gap2Top + (next.gap2H ?? 0) - HOVER_DISC_R]);
+      if (next.tightTop !== undefined) nextGaps.push([next.tightTop + (s.discR ?? HOVER_DISC_R), next.tightTop + (next.tightH ?? 0) - (s.discR ?? HOVER_DISC_R)]);
+      nextGaps.push([gt + (s.discR ?? HOVER_DISC_R), gt + next.gapH - (s.discR ?? HOVER_DISC_R)]);
+      if (next.gap2Top !== undefined) nextGaps.push([next.gap2Top + (s.discR ?? HOVER_DISC_R), next.gap2Top + (next.gap2H ?? 0) - (s.discR ?? HOVER_DISC_R)]);
     }
@@ -280,3 +280,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
         d += hoverScrollOf(s, g);
-        while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R)) g++;
+        while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R))) g++;
         k++;
@@ -308,3 +308,3 @@ export function planProof(s: HoverState, lastTap: number, known: number, beamWid
         vu = tap ? HOVER_IMPULSE : clampV(vu + HOVER_GRAVITY);
-        yu = Math.max(HOVER_DISC_R, yu + vu);
+        yu = Math.max((s.discR ?? HOVER_DISC_R), yu + vu);
         su = tap ? 1 : su + 1;
@@ -360,3 +360,3 @@ export function hoverProofTaps(game: ArcadeGame<HoverState>, init: HoverState, b
     const seenTick = Math.max(0, s.tick - PROOF_LAG);
-    const known = distAt[seenTick]! + HOVER_WORLD_W * FP;
+    const known = distAt[seenTick]! + (s.discR ? 367 : HOVER_WORLD_W) * FP;
     let count = 0;
```

### PR #743 · `31144b14580c12bfc6c7f5f65a4fed78d0c11efa`

#### scripts/arcade-skill-bands/bots/burst.ts

```diff
diff --git a/scripts/arcade-skill-bands/bots/burst.ts b/scripts/arcade-skill-bands/bots/burst.ts
index 4b8b6a6f5..33cd9eb64 100644
--- a/scripts/arcade-skill-bands/bots/burst.ts
+++ b/scripts/arcade-skill-bands/bots/burst.ts
@@ -28,2 +28,3 @@
 import {
+  burstEdge,
   burstFloorY,
@@ -69,3 +70,3 @@ const FP = 256;
 const WALK = 4;
-const HALF_W = 12;
+let HALF_W = 12;
 const PLAYER_H = 36;
@@ -75,4 +76,4 @@ const SHOT_SPEED = 9;
 const BULLET_SPEED = 12;
-const MIN_X = HALF_W;
-const MAX_X = BURST_WORLD_W - HALF_W;
+let MIN_X = HALF_W;
+let MAX_X = BURST_WORLD_W - HALF_W;
 const APEX_PCT = [75, 60, 45, 30];
@@ -182,2 +183,5 @@ function touches(bx: number, by: number, r: number, px: number, margin: number):
 export const bot: SkillBot = ({ game, seed, human, fixes }) => {
+  HALF_W = (game.init(seed) as BurstState).retro ? 17 : 12;
+  MIN_X = HALF_W;
+  MAX_X = BURST_WORLD_W - HALF_W;
   /** Oct 2026 competence fixes (BotCtx.fixes): BURST mode's short shots fired as short shots. */
@@ -241,3 +245,3 @@ export const bot: SkillBot = ({ game, seed, human, fixes }) => {
     // The player's read of each noticed atom's path, from the late view to `horizon` ticks past now.
-    const reads: { tr: Tracked; pts: { x: number; y: number }[]; r: number }[] = [];
+    const reads: { tr: Tracked; pts: { x: number; y: number; c: number | undefined }[]; r: number }[] = [];
     seen.balls.forEach((b, i) => {
@@ -452,2 +456,7 @@ export const bot: SkillBot = ({ game, seed, human, fixes }) => {
     if (!ev) return null;
+    // The stage dispatches only effective direction changes on revision 17.
+    if (s.heldDir !== undefined) {
+      if (ev.k === BURST_INPUT_FIRE) return burstEdge(s, s.heldDir, true);
+      return burstEdge(s, ev.a === -1 ? 0 : ev.a === 0 ? -1 : 1, false);
+    }
     // A stop is the figure's position on the tick it goes out, as the phone sends it.
```

#### scripts/arcade-skill-bands/bots/cross.ts

```diff
diff --git a/scripts/arcade-skill-bands/bots/cross.ts b/scripts/arcade-skill-bands/bots/cross.ts
index af6d137ca..0275e4bb2 100644
--- a/scripts/arcade-skill-bands/bots/cross.ts
+++ b/scripts/arcade-skill-bands/bots/cross.ts
@@ -33,2 +33,4 @@ import {
   CROSS_COLS,
+  CROSS_KIND_BUS,
+  crossBay,
   CROSS_INPUT_MOVE,
@@ -246,2 +248,3 @@ export const bot: SkillBot = ({ game, seed, human, fixes }) => {
       if (crossClosed(course, to, c)) return false;
+      if (s.retro && to > ROWS) return crossBay(c, 0) >= 0;
       if (to === 0 || to > ROWS) return true;
@@ -345,3 +348,3 @@ export const bot: SkillBot = ({ game, seed, human, fixes }) => {
     /** crossRev 11: the longest this no-stop plan may stand on the kerb or the island. */
-    const budget = CROSS_V11_STOP_TICKS - FLOW_MARGIN[level]!;
+    const budget = (s.retro ? 90 : CROSS_V11_STOP_TICKS) - FLOW_MARGIN[level]!;
     // Impatience: the hold wanted shrinks to a third over ~5 s without a new lane (crossRev 11: at once, on the kerb or
@@ -393,2 +396,3 @@ export const bot: SkillBot = ({ game, seed, human, fixes }) => {
           const first = n.first ?? { at: t + k, m };
+          if (s.retro && to > ROWS && crossBay(n.col, 0) < 0) continue;
           if (to > ROWS) return { first, k: k + HOP, done: true };
@@ -544,2 +548,3 @@ export const bot: SkillBot = ({ game, seed, human, fixes }) => {
     const def = course.lanes[lane - 1]!;
+    if (s.retro && def.kind === CROSS_KIND_BUS) return false;
     const seenAt = Math.round(tPer + (tau - tPer) / warpFor(course, lane));
```

#### scripts/arcade-skill-bands/bots/wavefront.ts

```diff
diff --git a/scripts/arcade-skill-bands/bots/wavefront.ts b/scripts/arcade-skill-bands/bots/wavefront.ts
index 282d3c060..18582d903 100644
--- a/scripts/arcade-skill-bands/bots/wavefront.ts
+++ b/scripts/arcade-skill-bands/bots/wavefront.ts
@@ -212,3 +212,3 @@ export const bot: SkillBot = ({ game, seed, human, fixes }) => {
         }
-        const flight = (BOLT_Y0 - 84 - 48) / BOLT_SPEED;
+        const flight = (BOLT_Y0 - 84 - (seen.boss.flagship ? 114 : 48)) / BOLT_SPEED;
         const w = seen.x10 ? wavBossW(seen.boss) : WAV_BOSS_W;
```

## Cards intro recordings

**Pending approval.** The existing demo check reports four failures. It regenerates a revision 7 Free Cell deal for a revision 6 fixture and expects the older revision to be rejected. The stored run still scores 200 on revision 6. On revision 7 the same input scores 192. Keep the original fixture and all score and rejection assertions. Run [the current Normal deal checks](../scripts/card-demo-compatibility.ts) before setting any historical pins. Pin only the historical comparison to Free Cell 6 alongside its existing historical peers.

The integration now accepts Normal recordings for Free Cell 7, Summit 7 and Mahjong 5 alongside the supported historical stamps. In an isolated directory, newly recorded examples graded at 192, 179 and 173 respectively. All five original fixtures reproduced their recorded scores with their own stamps. The recorded example checks exercise the eligibility rule and server grade. They do not save demos to a live database or establish visual sign-off.

```diff
--- a/scripts/cards-demos-check.ts
+++ b/scripts/cards-demos-check.ts
@@ -5,5 +5,5 @@
  *  1. one demo for each of Free Cell, Mahjong Solitaire, Summit, Five Hands and Thirteen;
  *  2. each demo's puzzle is exactly its game's intro example deal's public half (the only deal saveIntroDemoFn takes),
- *     on the stamps rooms deal today, at Normal;
+ *     on the recorded stamps, at Normal;
  *  3. each run scores exactly what the server's grade gives it, unflagged, and fits the save's limits;
  *  4. the demo version rule (cardsDemoRules.ts, read by getIntroDemoFn) plays these and stops a demo recorded on an older
@@ -15,5 +15,6 @@
 import { DEMO_MAX_CHARS } from "../src/lib/arcade/introDemo";
 import { CARDS_DEMO_STAMPS, cardsDemoPlays } from "../src/lib/duel/cardsDemoRules";
-import { FC_REV } from "../src/lib/arcade/cards/freecell";
+import "./card-demo-compatibility";
+import { FC_REV_PAR98 } from "../src/lib/arcade/cards/freecell";
 import { MAHJONG_REV_DEALT } from "../src/lib/arcade/mahjong";
 import { TP_REV } from "../src/lib/arcade/cards/tripeaks";
@@ -26,4 +27,6 @@
 // pass re-records them (each new stamp plays the one before it exactly, with one Overcharge window), so their Overcharge eras are pinned.
 import { setDealPin } from "../src/lib/duel/dealEra";
+// Keep the stored Normal Free Cell run on its recorded revision, after checking current deals.
+setDealPin("freecellPreTable", true);
 setDealPin("mahjongPreOvercharge", true);
 setDealPin("tripeaksPreOvercharge", true);
@@ -42,6 +45,6 @@
 const demos = JSON.parse(readFileSync(CARDS_DEMOS_FILE, "utf8")) as CardsDemo[];
 check(demos.map((d) => d.type).join(",") === CARDS_DEMO_GAMES.join(","), "one demo for each of the five games, in order");
-const dealt: Record<string, number> = { freecell: FC_REV, mahjong: MAHJONG_REV_DEALT, tripeaks: TP_REV, fivehands: FH_REV, pyramid: PY_REV };
-for (const t of CARDS_DEMO_GAMES) check(CARDS_DEMO_STAMPS[t]!.rev === dealt[t], `${t}: the demo rule names the dealt stamp (${dealt[t]})`);
+const dealt: Record<string, number> = { freecell: FC_REV_PAR98, mahjong: MAHJONG_REV_DEALT, tripeaks: TP_REV, fivehands: FH_REV, pyramid: PY_REV };
+for (const t of CARDS_DEMO_GAMES) check(CARDS_DEMO_STAMPS[t]!.rev === dealt[t], `${t}: the demo rule names the recorded stamp (${dealt[t]})`);
 for (const d of demos) {
   const made = exampleDeal(d.type);
```
