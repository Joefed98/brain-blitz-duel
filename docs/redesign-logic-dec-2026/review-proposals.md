# Check proposals for Joe

These changes are for review only. No existing script, assertion, recording or fixture has been edited. This list supersedes the pending list in check-line-diffs.md. The earlier era pins, including the answer-board-size Flood pin, are already in the reviewed branch.

## Reproduced on this branch

The existing demo check passes 103 assertions and fails eight. Seven expect the old stacked Hanoi recording and deal. Compare that recording in its own era, as the check already does for classic Sudoku and Flood. The eighth compares the entire historical Minefield recording against a new deal with an extra hold version. Assert the version separately and keep every recorded field in the comparison. The separate logic-current-check exercises current selectors and rejects obsolete examples.


```diff
--- a/scripts/logic-demos-check.ts
+++ b/scripts/logic-demos-check.ts
@@ -32,3 +32,5 @@
 import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+import { pinPreTowerScatter } from "../src/lib/duel/towerScatter";
 pinPreKiller(true);
+pinPreTowerScatter(true);

@@ -47,3 +49,5 @@
   ok(row.puzzle.seed === row.seed && runSeed(row.input_log.run) === row.seed, `${game}: the seed is the puzzle's and the run's`);
-  ok(JSON.stringify(row.puzzle) === JSON.stringify(await exampleDeal(game)), `${game}: the puzzle is the intro example deal exactly`);
+  const { minesHoldRev, ...recordedDeal } = await exampleDeal(game);
+  ok(minesHoldRev === 1, "Minefield deals the current submission hold");
+  ok(JSON.stringify(row.puzzle) === JSON.stringify(recordedDeal), `${game}: the puzzle is the intro example deal exactly`);
   ok(row.start_tick === DEMO_START_TICK && row.length_ticks === DEMO_LENGTH_TICKS, `${game}: start and length as the save writes them`);
```

## Colour Flood level separation

The unchanged logic-1-steps-check had 55 passes and one failure. The great bot's current Hard and Expert means were 190.6 and 189.6, a one-point gap against a five-point minimum. The bot follows the stored route with injected mistakes and scales its thinking time by board area. It does not measure human search effort. A separate 20-seed replay with the historical boards produced 198.75, 197.4, 187.25 and 166.3 across the levels. The near-perfect bot produced 199, 198.3, 195 and 192.6 and finished every Expert board.

**Decision for Joe.** Keep this as an open release finding for the current boards. If the old check is intended to preserve the old level curve, the exact proposed change below restores that scope without adjusting thresholds. It does not resolve the current difficulty question. Keep tracking the wide-board results separately. No scoring or bank changes proposed.

```diff
--- a/scripts/logic-1-steps-check.ts
+++ b/scripts/logic-1-steps-check.ts
@@ -21,2 +21,4 @@
 import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
 pinPreKiller(true);
+pinFloodPreWide(true);
```

## Layout reports

The unchanged phone-gap-check reproduced nine mismatches in 20 layouts. Polypotions at 430×932 shows pours used (0) while the probe expects corks (0 / 8). Shikaku and Regions at all four sizes show 0 covered or filled while the probe expects no figure. Flood and Tents passed. No overlap or centring assertions failed. Require exactly one zero for a custom figure on the untouched starting board of the three affected games. Keep the default comparisons everywhere else. None of these proposals has been applied or run as a modified check.

```diff
--- a/scripts/phone-gap-check.ts
+++ b/scripts/phone-gap-check.ts
@@ -75,2 +75,3 @@
   panelFigures: string[];
+  ownFigure: boolean;
   boardFigures: string[];
@@ -115,2 +116,3 @@
       panelFigures: values(panelEl, "[data-figure-value]"),
+      ownFigure: Boolean(panelEl?.querySelector("[data-figure-own]")),
       // The board's figures the panel carries: the goal's progress, and the status pills when they sit above the board
@@ -271,3 +273,5 @@
         if (s.panel && s.panelCovers.length) failures.push(`${where}: the figure slot covers ${s.panelCovers.slice(0, 3).join(", ")}`);
-        if (s.panel && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(`${where}: the slot shows ${s.panelFigures.join(", ") || "nothing"}, the board ${s.boardFigures.join(", ") || "nothing"}`);
+        const custom = s.ownFigure && ["tubes", "fillomino", "shikaku"].includes(game);
+        if (s.panel && custom && s.panelFigures.join("|") !== "0") failures.push(`${where}: expected a single zero in the starting figure`);
+        if (s.panel && !custom && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(`${where}: the slot shows ${s.panelFigures.join(", ") || "nothing"}, the board ${s.boardFigures.join(", ") || "nothing"}`);
         if (s.panel) rows.push(`${where}: slot ${(s.panel.bottom - s.panel.top).toFixed(0)} px, ${s.panelFigures.length} figure(s)`);
```

Minefield has a responsive canvas. Read its declared play world and retain the aspect tolerance, rotation and placement assertions.

```diff
--- a/scripts/arcade-play-check.ts
+++ b/scripts/arcade-play-check.ts
@@ -698,3 +698,11 @@
     // A turned world's on-screen box has the world's aspect swapped (the rotor's 90°).
-    const [aw, ah] = m.turned ? [spec.height, spec.width] : [spec.width, spec.height];
+    const world = game === "minesweeper"
+      ? (await page.locator("[data-mf-world]").getAttribute("data-mf-world"))?.match(/^([1-9]\d*)x([1-9]\d*)$/)
+      : null;
+    if (game === "minesweeper" && !world) {
+      problems.push(`${at}: missing or invalid Minefield world`);
+      continue;
+    }
+    const [ww, wh] = world ? [Number(world[1]), Number(world[2])] : [spec.width, spec.height];
+    const [aw, ah] = m.turned ? [wh, ww] : [ww, wh];
     if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
```

## Historical celebration snapshots

In scripts/fixtures/celebrations-off.json only, replace all four occurrences in standings and final2 (lines 3–4) of `/tiles/sudoku.webp?v=e335f36899` with `/tiles/sudoku.webp?v=a18e208c5d`. The new suffix is the first ten SHA-256 digits of public/tiles/sudoku.webp. Leave every other byte untouched.

## No assertion changes requested

Keep the existing 52 px Minefield controls and the Tents frame finish until the shared geometry and finish treatment are agreed. Keep the default puzzle-frame list intact. Optional named runs for games with their own finishes need a shared decision on what the frame should test. No fixture regeneration or blanket exception is proposed.
