# Check lines that need Joe's yes (30 Dec 2026)

Nothing here has been changed on the branch. Every line moves only because nine games now deal stamp 2; no limit is loosened and no
assertion is removed. All of them were tried together in a separate copy: each check named here then passes. Until they are approved,
`arcade-standard-check` (these nine games), `pastlives-check`, `sender-check`, `flail-check`, `fragile-check` and `bringdown-check` fail.
`-` is the line today, `+` the line proposed.

## `scripts/arcade-standard-check.ts`

The list of the stamp each game deals: nine games now deal 2.

```diff
@@ line 190
-  { type: "stampede", field: "stampedeRev", rev: 1, batch: "Action" },
+  { type: "stampede", field: "stampedeRev", rev: 2, batch: "Action" },
@@ line 206
-  { type: "pastlives", field: "pastRev", rev: 1, batch: "Action" },
-  { type: "sender", field: "senderRev", rev: 1, batch: "Action" },
+  { type: "pastlives", field: "pastRev", rev: 2, batch: "Action" },
+  { type: "sender", field: "senderRev", rev: 2, batch: "Action" },
@@ line 211
-  { type: "flail", field: "flailRev", rev: 1, batch: "Retro" },
+  { type: "flail", field: "flailRev", rev: 2, batch: "Retro" },
@@ line 234
-  { type: "fragile", field: "fragileRev", rev: 1, batch: "Speed" },
-  { type: "bringdown", field: "bringdownRev", rev: 1, batch: "Strategy" },
+  { type: "fragile", field: "fragileRev", rev: 2, batch: "Speed" },
+  { type: "bringdown", field: "bringdownRev", rev: 2, batch: "Strategy" },
@@ line 237
-  { type: "onematch", field: "oneMatchRev", rev: 1, batch: "Logic" },
-  { type: "tightfit", field: "tightFitRev", rev: 1, batch: "Pattern" },
+  { type: "onematch", field: "oneMatchRev", rev: 2, batch: "Logic" },
+  { type: "tightfit", field: "tightFitRev", rev: 2, batch: "Pattern" },
@@ line 248
-  { type: "hitme", field: "hitRev", rev: 1, batch: "Cards & Board" },
+  { type: "hitme", field: "hitRev", rev: 2, batch: "Cards & Board" },
```

## `scripts/arcade-standard/bringdown.ts`

The game's own entry reads the stamp rooms deal, so its perfect runs are played on 2. The parts and their marks are the same.

```diff
@@ line 8
-import { BD_BLOCKS, BD_RUN_TICKS, BRINGDOWN_LEVELS, BRINGDOWN_STD_SPEC, bringdownInit, bringdownScore, bringdownStdParts, bringdownTotal, type BringdownState } from "../../src/lib/arcade/bringdown";
+import { BD_BLOCKS, BD_RUN_TICKS, BRINGDOWN_LEVELS, BRINGDOWN2_STD_SPEC, bringdownInit, bringdownScore, bringdownStdParts, bringdownTotal, type BringdownState } from "../../src/lib/arcade/bringdown";
@@ line 25
-  rev: 1,
-  parts: BRINGDOWN_STD_SPEC.parts,
-  spec: BRINGDOWN_STD_SPEC,
+  rev: 2,
+  parts: BRINGDOWN2_STD_SPEC.parts,
+  spec: BRINGDOWN2_STD_SPEC,
@@ line 31
-        const r = bringdownOracle(seed, level)!.result;
+        const r = bringdownOracle(seed, level, 2)!.result;
```

## `scripts/arcade-standard/flail.ts`

The game's own entry reads the stamp rooms deal, so its perfect runs are played on 2. The parts and their marks are the same.

```diff
@@ line 7
-import { FLAIL_LEVELS, FLAIL_SPEED, FLAIL_STD_SPEC, flailGame, flailInit, flailStdParts, type FlailState } from "../../src/lib/arcade/flail";
+import { FLAIL_LEVELS, FLAIL_SPEED, FLAIL_STD_SPEC_V2, flailGame, flailInit, flailStdParts, type FlailState } from "../../src/lib/arcade/flail";
@@ line 15
-const base = flailInit(3, "normal");
+const base = flailInit(3, "normal", 2);
@@ line 22
-  rev: 1,
-  parts: FLAIL_STD_SPEC.parts,
-  spec: FLAIL_STD_SPEC,
+  rev: 2,
+  parts: FLAIL_STD_SPEC_V2.parts,
+  spec: FLAIL_STD_SPEC_V2,
@@ line 29
-      const r = flailThroughServer(seed, "normal", flailProof(seed)).result;
+      const r = flailThroughServer(seed, "normal", flailProof(seed, "normal", 2), 2).result;
@@ line 37
-    { label: "an untouched init(12)", score: flailGame.score(flailInit(12, "normal")) },
-    { label: "no input, out of shields", score: flailGame.score({ ...flailInit(12, "normal"), ended: 2, tick: 900, shields: 0 }) },
+    { label: "an untouched init(12)", score: flailGame.score(flailInit(12, "normal", 2)) },
+    { label: "no input, out of shields", score: flailGame.score({ ...flailInit(12, "normal", 2), ended: 2, tick: 900, shields: 0 }) },
```

## `scripts/arcade-standard/fragile.ts`

The game's own entry reads the stamp rooms deal, so its perfect runs are played on 2. The parts and their marks are the same.

```diff
@@ line 8
-import { FR_JUGGLE_OF, FR_SHIELDS, FRAGILE_LEVELS, FRAGILE_STD_SPEC, fragileInit, fragileScore, fragileStdParts, type FragileState } from "../../src/lib/arcade/fragile";
+import { FR_JUGGLE_OF, FR_SHIELDS, FRAGILE_LEVELS, FRAGILE2_STD_SPEC, fragileInit, fragileScore, fragileStdParts, type FragileState } from "../../src/lib/arcade/fragile";
@@ line 24
-  rev: 1,
-  parts: FRAGILE_STD_SPEC.parts,
-  spec: FRAGILE_STD_SPEC,
+  rev: 2,
+  parts: FRAGILE2_STD_SPEC.parts,
+  spec: FRAGILE2_STD_SPEC,
@@ line 30
-        const r = fragileOracle(seed, level)!.result;
+        const r = fragileOracle(seed, level, 2)!.result;
```

## `scripts/arcade-standard/hitme.ts`

The game's own entry reads the stamp rooms deal, so its perfect runs are played on 2. The parts and their marks are the same.

```diff
@@ line 7
-import { HITME_STD_SPEC, HM_RUN_TICKS, hitmeGameFor, hitmeInit, hitmeStdParts, type HmState } from "../../src/lib/arcade/hitme";
+import { HITME_STD_SPEC_V2, HM_RUN_TICKS, hitmeGameFor, hitmeInit, hitmeStdParts, type HmState } from "../../src/lib/arcade/hitme";
@@ line 14
-const game = hitmeGameFor("normal");
-const over = (seed: number): HmState => ({ ...hitmeInit(seed, "normal"), tick: HM_RUN_TICKS, ended: 3, endTick: HM_RUN_TICKS, acted: 1 });
-const SHIPS = hitmeInit(3, "normal").ships.length;
+const game = hitmeGameFor("normal", 2);
+const over = (seed: number): HmState => ({ ...hitmeInit(seed, "normal", 2), tick: HM_RUN_TICKS, ended: 3, endTick: HM_RUN_TICKS, acted: 1 });
+const SHIPS = hitmeInit(3, "normal", 2).ships.length;
@@ line 21
-  rev: 1,
-  parts: HITME_STD_SPEC.parts,
-  spec: HITME_STD_SPEC,
+  rev: 2,
+  parts: HITME_STD_SPEC_V2.parts,
+  spec: HITME_STD_SPEC_V2,
@@ line 27
-      const r = proveRun(seed, "normal").result;
+      const r = proveRun(seed, "normal", undefined, 2).result;
@@ line 31
-    { label: "a card dealt, then out of lives with nothing hit", score: game.score({ ...hitmeInit(4, "normal"), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3, acted: 1 }), want: 1 },
+    { label: "a card dealt, then out of lives with nothing hit", score: game.score({ ...hitmeInit(4, "normal", 2), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3, acted: 1 }), want: 1 },
@@ line 35
-    { label: "an untouched init(12)", score: game.score(hitmeInit(12, "normal")) },
-    { label: "no input, every life lost", score: game.score({ ...hitmeInit(12, "normal"), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3 }) },
+    { label: "an untouched init(12)", score: game.score(hitmeInit(12, "normal", 2)) },
+    { label: "no input, every life lost", score: game.score({ ...hitmeInit(12, "normal", 2), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3 }) },
@@ line 40
-  older: () => hitmeStdParts({ ...hitmeInit(5, "normal"), rev: 0, acted: 1 }) === null,
+  older: () => hitmeStdParts({ ...hitmeInit(5, "normal", 2), rev: 0, acted: 1 }) === null,
```

## `scripts/arcade-standard/onematch.ts`

The game's own entry reads the stamp rooms deal, so its perfect runs are played on 2. The parts and their marks are the same.

```diff
@@ line 37
-  rev: 1,
+  rev: 2,
@@ line 66
-      ok((p.level ?? "normal") === level && p.oneMatchRev === 1 && p.boards.length === OM_BOARDS, `onematch: ${level} deals oneMatchRev 1 at its level, five boards`);
+      ok((p.level ?? "normal") === level && p.oneMatchRev === 2 && p.boards.length === OM_BOARDS, `onematch: ${level} deals oneMatchRev 2 at its level, five boards`);
```

## `scripts/arcade-standard/stampede.ts`

The game's own entry reads the stamp rooms deal, so its perfect runs are played on 2. The parts and their marks are the same.

```diff
@@ line 6
-import { ST_RUN_TICKS, ST_STD_SPEC, stampedeGameFor, stInit, stRoad, stStdParts, type StState } from "../../src/lib/arcade/stampede";
+import { ST_RUN_TICKS, ST_STD_SPEC_V2, STAMPEDE_REV_DEALT, stampedeGameFor, stInit, stRoad, stStdParts, type StState } from "../../src/lib/arcade/stampede";
@@ line 23
-  rev: 1,
-  parts: ST_STD_SPEC.parts,
-  spec: ST_STD_SPEC,
+  rev: STAMPEDE_REV_DEALT,
+  parts: ST_STD_SPEC_V2.parts,
+  spec: ST_STD_SPEC_V2,
@@ line 29
-        const r = replayStampedeRun(seed, stampedeBest(seed, level).raw, level);
+        const r = replayStampedeRun(seed, stampedeBest(seed, level, STAMPEDE_REV_DEALT).raw, level, STAMPEDE_REV_DEALT);
```

## `scripts/arcade-standard/tightfit.ts`

The game's own entry reads the stamp rooms deal, so its perfect runs are played on 2. The parts and their marks are the same.

```diff
@@ line 31
-  rev: 1,
+  rev: 2,
@@ line 58
-      ok((p.level ?? "normal") === level && p.tightFitRev === 1 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 1 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
+      ok((p.level ?? "normal") === level && p.tightFitRev === 2 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 2 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
```

## `scripts/bringdown-check.ts`

The same.

```diff
@@ line 190
-  ok(bringdownDealOf({ type: "bringdown", seed: 7 }) === null && bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: 2 }) === null && bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: 1 }) !== null, "only its own stamp is read");
+  ok(bringdownDealOf({ type: "bringdown", seed: 7 }) === null && bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: 3 }) === null && [1, 2].every((rev) => bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: rev }) !== null), "only its own stamps are read");
```

## `scripts/fragile-check.ts`

2 is now a real stamp, so the unknown one tried is 3, and both 1 and 2 must be read.

```diff
@@ line 162
-  ok(fragileDealOf({ type: "fragile", seed: 7 }) === null && fragileDealOf({ type: "fragile", seed: 7, fragileRev: 2 }) === null && fragileDealOf({ type: "fragile", seed: 7, fragileRev: 1 }) !== null, "only its own stamp is read");
+  ok(fragileDealOf({ type: "fragile", seed: 7 }) === null && fragileDealOf({ type: "fragile", seed: 7, fragileRev: 3 }) === null && [1, 2].every((rev) => fragileDealOf({ type: "fragile", seed: 7, fragileRev: rev }) !== null), "only its own stamps are read");
```

## `scripts/no-overcharge-check.ts`

Passes today, but plays Flail on rev 1; this plays the stamp that is dealt.

```diff
@@ line 132
-  flail: (p) => flailGameFor(levelOfPuzzle(p)),
+  flail: (p) => flailGameFor(levelOfPuzzle(p), num(p, "flailRev")),
```

## `scripts/pastlives-check.ts`

2 is now a real stamp, so the unknown one tried is 3.

```diff
@@ line 160
-  ok(pastDealOf({ type: "pastlives", seed: 5, pastRev: 2 } as never) === null, "deal: a revision this app does not know is refused");
+  ok(pastDealOf({ type: "pastlives", seed: 5, pastRev: 3 } as never) === null, "deal: a revision this app does not know is refused");
```

## `scripts/sender-check.ts`

The same.

```diff
@@ line 179
-  ok(senderDealOf({ type: "sender", seed: 5, senderRev: 2 } as never) === null, "deal: a revision this app does not know is refused");
+  ok(senderDealOf({ type: "sender", seed: 5, senderRev: 3 } as never) === null, "deal: a revision this app does not know is refused");
```

## `scripts/space-check-lib.ts`

Shared with Swallow the Sun: the stored rev 1 run is graded as a rev 1 round (Swallow the Sun is still on 1, so nothing changes for it).

```diff
@@ line 126
-  const puzzle = { ...spec.generate(1), seed } as unknown as PuzzleData;
+  const puzzle = { ...spec.generate(1), seed, [spec.field]: 1 } as unknown as PuzzleData;
```
