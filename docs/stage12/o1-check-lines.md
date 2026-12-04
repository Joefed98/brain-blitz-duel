# O1 proposal: every changed check line, before and after

Each changed line below carries the marker "Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)". The base is the O1 branch `claude/stage12-o1-overcharge`; `-` is the line today, `+` the proposed line. The fixture change (`scripts/fixtures/replay-runs.json`, five runs appended, every earlier run byte-identical) is described in the PR, not diffed here (one long line).

## `scripts/arcade-review-fixes-check.ts`

```diff
@@ -225 +225,4 @@ check(!/W\/S the power/.test(read("src/puzzles/minigolf.tsx")), "Crazy Golf: the
-    const want = game === "burst" || game === "blockfall" || game === "cross" || game === "wavefront" ? [rev] : [(rev ?? 0) - 1, rev];
+    // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): Fission's burstRev 15 and Wavefront's wavRev 17 keep the play of the stamp before, so theirs are the dealt
+    // stamp and the one before; Blockzone's blockfallRev 4 keeps blockfallRev 2's Normal play (3 is dealt only at the
+    // levels), so its list is 2 and 4, and 1 and 3 stay stopped.
+    const want = game === "blockfall" ? [2, rev] : game === "cross" ? [rev] : [(rev ?? 0) - 1, rev];
@@ -227 +230 @@ check(!/W\/S the power/.test(read("src/puzzles/minigolf.tsx")), "Crazy Golf: the
-    check(!demoRevAccepted(game, (rev ?? 0) - 2) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`);
+    check(!demoRevAccepted(game, game === "blockfall" ? 3 : (rev ?? 0) - 2) && !demoRevAccepted(game, game === "blockfall" ? 1 : undefined) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/arcade-self-replay-check.ts`

```diff
@@ -1431,0 +1432,6 @@ const GAMES: Game[] = [
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the five new stamps, appended last.
+  { key: "snake/overcharge", game: snakeGameFor(17), checkpoint: snakeCheckpoint, mode: "events", rate: 60, encode: encodeSnakeRun, replay: (seed: number, raw: string) => replaySnakeRun(seed, raw, 17) },
+  { key: "blockfall/overcharge", game: blockfallGameFor(4), checkpoint: bfCheckpoint, mode: "events", rate: 120, encode: encodeBlockfallRun, replay: (seed: number, raw: string) => replayBlockfallRun(seed, raw, 4), seedFor: (n: number) => BLOCKFALL_DEAL_V2[n % BLOCKFALL_DEAL_V2.length]! },
+  { key: "hover/overcharge", game: hoverGameFor(13), checkpoint: hoverCheckpoint, mode: "taps", rate: 60, encode: encodeHoverRun, replay: (seed: number, raw: string) => replayHoverRun(seed, raw, 13), seedFor: (n: number) => hoverLevelDealSeed("normal", n) },
+  { key: "burst/overcharge", game: burstGameFor(15), checkpoint: burstCheckpoint, mode: "events", rate: 120, encode: encodeBurstRun, replay: (seed: number, raw: string) => replayBurstRun(seed, raw, 15) },
+  { key: "wavefront/overcharge", game: wavefrontGameFor(17), checkpoint: wavCheckpoint, mode: "events", rate: 300, encode: encodeWavefrontRun, replay: (seed: number, raw: string) => replayWavefrontRun(seed, raw, 17) },
```

## `scripts/arcade-standard-check.ts`

```diff
@@ -55 +55 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "burst", field: "burstRev", rev: 14, batch: "A" },
+  { type: "burst", field: "burstRev", rev: 15, batch: "A" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -64 +64 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "snake", field: "snakeRev", rev: 16, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+  { type: "snake", field: "snakeRev", rev: 17, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -66 +66 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "hover", field: "hoverRev", rev: 12, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  { type: "hover", field: "hoverRev", rev: 13, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -93 +93 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "wavefront", field: "wavRev", rev: 16, batch: "C" },
+  { type: "wavefront", field: "wavRev", rev: 17, batch: "C" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -164 +164 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "blockfall", field: "blockfallRev", rev: 2, batch: "Retro" },
+  { type: "blockfall", field: "blockfallRev", rev: 4, batch: "Retro" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/arcade-standard/blockfall.ts`

```diff
@@ -31,2 +31,2 @@ export const entry: StdEntry = {
-  rev: 2,
-  before: 1,
+  rev: 4, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): Normal's play is blockfallRev 2's, the levels' 3's
+  before: 3, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -38 +38 @@ export const entry: StdEntry = {
-      const r = blockfallOracleRun(seed, 2).result;
+      const r = blockfallOracleRun(seed, 4).result; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/arcade-standard/burst.ts`

```diff
@@ -23 +23 @@ import {
-  BURST_REV_SMALL, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14)
+  BURST_REV_OVERCHARGE, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -37 +37 @@ const FP = 256;
-const game = burstGameFor(BURST_REV_SMALL); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14)
+const game = burstGameFor(BURST_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -147 +147 @@ export const entry: StdEntry = {
-  rev: BURST_REV_SMALL, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14)
+  rev: BURST_REV_OVERCHARGE, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -164 +164 @@ export const entry: StdEntry = {
-    const replay = replayBurstRun(PERFECT_SEED, raw, BURST_REV_SMALL); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14)
+    const replay = replayBurstRun(PERFECT_SEED, raw, BURST_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/arcade-standard/hover.ts`

```diff
@@ -12 +12 @@ import {
-  HOVER_REV_FIT, HOVER_REV_STANDARD, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  HOVER_REV_OVERCHARGE, HOVER_REV_STANDARD, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -30 +30 @@ export function replayStandard(seed: number, taps: number[]) {
-  const game = hoverGameFor(HOVER_REV_FIT); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  const game = hoverGameFor(HOVER_REV_OVERCHARGE); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -39 +39 @@ export function replayStandard(seed: number, taps: number[]) {
-  return replayHoverRun(seed, raw, HOVER_REV_FIT); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  return replayHoverRun(seed, raw, HOVER_REV_OVERCHARGE); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -47 +47 @@ export const entry: StdEntry = {
-  rev: HOVER_REV_FIT, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  rev: HOVER_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/arcade-standard/snake.ts`

```diff
@@ -19 +19 @@ import {
-  SNAKE_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+  SNAKE_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -33 +33 @@ export const entry: StdEntry = {
-  rev: SNAKE_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+  rev: SNAKE_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -42 +42 @@ export const entry: StdEntry = {
-    const game = snakeGameFor(SNAKE_REV_LADDER); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+    const game = snakeGameFor(SNAKE_REV_OVERCHARGE); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/arcade-standard/wavefront.ts`

```diff
@@ -20 +20,2 @@ import {
-  WAVEFRONT_STD_WIDE, // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+  WAVEFRONT_STD_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  WAV_REV_OVERCHARGE, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -41 +42 @@ import type { StdEntry, StdRun } from "./entry";
-const game = wavefrontGameFor(WAV_REV_WIDE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+const game = wavefrontGameFor(WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -53 +54 @@ function serverRun(seed: number, events: ArcadeInputEvent[]): number {
-  const r = replayWavefrontRun(seed, raw, WAV_REV_WIDE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+  const r = replayWavefrontRun(seed, raw, WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -67,4 +68,5 @@ export const entry: StdEntry = {
-  rev: WAV_REV_WIDE,
-  before: WAV_REV_BIG,
-  parts: WAVEFRONT_STD_WIDE.parts,
-  spec: WAVEFRONT_STD_WIDE,
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the four lines below.
+  rev: WAV_REV_OVERCHARGE,
+  before: WAV_REV_WIDE,
+  parts: WAVEFRONT_STD_OC.parts,
+  spec: WAVEFRONT_STD_OC,
@@ -89 +91 @@ export const entry: StdEntry = {
-      const res = replayWavefrontRun(r.seed, raw, WAV_REV_WIDE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+      const res = replayWavefrontRun(r.seed, raw, WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/blockfall-check.ts`

```diff
@@ -19,0 +20 @@
+import { BLOCKFALL_REV_OVERCHARGE } from "../src/lib/arcade/blockfall"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -157 +158 @@ function ok(cond: boolean, label: string): void {
-  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === 2, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 2");
+  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === BLOCKFALL_REV_OVERCHARGE, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 4 (blockfallRev 2's play with Overcharge)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/blockfall-ladder-check.ts`

```diff
@@ -51,0 +52,5 @@ import { dealAt } from "./level-tune";
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): these proofs were written for blockfallRev 2 (Normal) and 3 (the levels), whose deals and play blockfallRev 4 keeps exactly (overcharge-o1-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name blockfallRev 4.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("blockfallPreOvercharge", true);
+}
@@ -109 +114 @@ section("2. The stamp and the pin");
-  ok(LIVE_BANDS.blockfall.rev === 2 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=2"), "Normal's stamp is still blockfallRev 2 (LIVE_BANDS, practice stamps)");
+  ok(LIVE_BANDS.blockfall.rev === 4 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=4"), "Normal's stamp is blockfallRev 4, blockfallRev 2's play with Overcharge (LIVE_BANDS, practice stamps)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/burst-ladder-check.ts`

```diff
@@ -65,0 +66,5 @@ import { BURST_DEAL_FILE, BURST_DEAL_LEVELS, burstDealSource, burstWitnessLog, c
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): these proofs were written for burstRev 14, whose deals and play burstRev 15 keeps exactly (overcharge-o1-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name burstRev 15.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("burstPreOvercharge", true);
+}
```

## `scripts/burst-small-check.ts`

```diff
@@ -29,0 +30 @@
+import { BURST_REV_OVERCHARGE } from "../src/lib/arcade/burst"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -130 +131 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-  ok(generateBurst().burstRev === BURST_REV_SMALL && (generatePuzzle("burst") as any).burstRev === BURST_REV_SMALL, "rooms deal burstRev 14");
+  ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -133 +134 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-    ok(p.burstRev === BURST_REV_SMALL && p.level === level, `${level}: the level deal is burstRev 14 (${p.burstRev}, ${p.level})`);
+    ok(p.burstRev === BURST_REV_OVERCHARGE && p.level === level, `${level}: the level deal is burstRev 15 (${p.burstRev}, ${p.level})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -146 +147 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-      ok(a === BURST_REV_SMALL && b === BURST_REV_BIG && sa === burstDealSeedV14(sb, level) && list.includes(sa) && sorted(restLive) === sorted(restPinned), `${level} deal ${n}: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (${a} → ${b}, seed ${sa} / ${sb})`);
+      ok(a === BURST_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && b === BURST_REV_BIG && sa === burstDealSeedV14(sb, level) && list.includes(sa) && sorted(restLive) === sorted(restPinned), `${level} deal ${n}: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (${a} → ${b}, seed ${sa} / ${sb})`);
@@ -152 +153 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-  ok(LIVE_BANDS.burst.rev === BURST_REV_SMALL && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
+  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
@@ -156,2 +157,2 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 plays (burstRev 13's stopped)");
-  ok(/burstRev=14\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 14 (${PRACTICE_STAMPS.burst})`);
+  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL, BURST_REV_OVERCHARGE]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/burstRev=15\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 15 (${PRACTICE_STAMPS.burst})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -287 +288 @@ section("The parts sum to 200; a perfect run on a real deal scores 200 through g
-  ok(seed === PERFECT_DEAL_SEED && (puzzle as any).burstRev === BURST_REV_SMALL, `deal ${PERFECT_DEAL} is burstRev 14 on seed ${PERFECT_DEAL_SEED} (${(puzzle as any).burstRev}, ${seed})`);
+  ok(seed === PERFECT_DEAL_SEED && (puzzle as any).burstRev === BURST_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, `deal ${PERFECT_DEAL} is burstRev 15 on seed ${PERFECT_DEAL_SEED} (${(puzzle as any).burstRev}, ${seed})`);
```

## `scripts/burst-standard-check.ts`

```diff
@@ -24,0 +25 @@
+import { BURST_REV_OVERCHARGE } from "../src/lib/arcade/burst"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -116 +117 @@ section("Rooms and practice deal burstRev 10");
-ok(generateBurst().burstRev === BURST_REV_SMALL && (generatePuzzle("burst") as { burstRev?: number }).burstRev === BURST_REV_SMALL, "rooms deal burstRev 14 (burstRev 13's rules with the middle atoms; burstRev 11 before the Retro overhaul)");
+ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as { burstRev?: number }).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13's rules with the middle atoms; burstRev 11 before the Retro overhaul)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -118 +119 @@ ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === BURST_REV_SMAL
-ok(LIVE_BANDS.burst.rev === BURST_REV_SMALL && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 14; ROUND_MAX 200");
+ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 15; ROUND_MAX 200"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -332 +333 @@ section("A perfect run scores 200");
-  ok(STANDARD.id === "burst" && STANDARD.stampKey === "burstRev" && STANDARD.stamp === BURST_REV_SMALL, "the standard module names burstRev 14, the dealt stamp (burstRev 10's parts)");
+  ok(STANDARD.id === "burst" && STANDARD.stampKey === "burstRev" && STANDARD.stamp === BURST_REV_OVERCHARGE, "the standard module names burstRev 15, the dealt stamp (burstRev 10's parts)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/deal-identity-check.ts`

```diff
@@ -180 +180,2 @@ tasks.push({
-    ok(names.size === 87, `87 era switches (${names.size})`);
+    // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): snakePreOvercharge, blockfallPreOvercharge, hoverPreOvercharge, burstPreOvercharge, wavPreOvercharge, 92.
+    ok(names.size === 92, `92 era switches (${names.size})`);
```

## `scripts/deal-identity-lib.ts`

```diff
@@ -153 +153 @@ export function digest(value: unknown): string {
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge"]; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge"]; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
```

## `scripts/expansion-e2-check.ts`

```diff
@@ -20,0 +21,2 @@
+import { SNAKE_REV_OVERCHARGE } from "../src/lib/arcade/snake"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+import { BURST_REV_OVERCHARGE } from "../src/lib/arcade/burst"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -66 +68 @@ for (const [type, top] of [["snake", SNAKE_REV_STRICT], ["beat", BEAT_REV_STRICT
-ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_LADDER && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026, snakeRev 10 before the arcade scoring standard)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): snakeRev 17, snakeRev 16's play with Overcharge */ && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026, snakeRev 10 before the arcade scoring standard)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
@@ -81 +83 @@ ok(liveStrictRev("snake") === SNAKE_REV_STRICT && liveStrictRev("beat") === BEAT
-ok((generatePuzzle("burst") as any).burstRev === BURST_REV_SMALL && ROUND_MAX.burst === 200 && liveStrictRev("burst") === BURST_REV_STRICT && BURST_V6_BAND_CURVE.points.at(-1) === 140, "Fission is not E2's: burstRev 6 stays its strict revision (its strict curve, 140 at the top); rooms deal burstRev 14 (D5's middle atoms, after the Retro overhaul's 13; burstRev 11 before it, burstRev 10's play, the arcade scoring standard, after E9's burstRev 8 and the phone-test notes' 9) at 200");
+ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): burstRev 15, burstRev 14's play with Overcharge */ && ROUND_MAX.burst === 200 && liveStrictRev("burst") === BURST_REV_STRICT && BURST_V6_BAND_CURVE.points.at(-1) === 140, "Fission is not E2's: burstRev 6 stays its strict revision (its strict curve, 140 at the top); rooms deal burstRev 14 (D5's middle atoms, after the Retro overhaul's 13; burstRev 11 before it, burstRev 10's play, the arcade scoring standard, after E9's burstRev 8 and the phone-test notes' 9) at 200");
```

## `scripts/fission-carry-check.ts`

```diff
@@ -18,0 +19 @@
+import { BURST_REV_OVERCHARGE } from "../src/lib/arcade/burst"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -79,2 +80,2 @@ section("Rooms deal burstRev 10 (was 9)");
-ok(generateBurst().burstRev === BURST_REV_SMALL, "rooms deal burstRev 14 (burstRev 13 with the middle atoms; burstRev 11 before the Retro overhaul; was 9)");
-ok(LIVE_BANDS.burst.rev === BURST_REV_SMALL && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 14 (was 9); ROUND_MAX 200");
+ok(generateBurst().burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13 with the middle atoms; burstRev 11 before the Retro overhaul; was 9)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 15 (was 9); ROUND_MAX 200"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/hover-ladder-check.ts`

```diff
@@ -66,0 +67,5 @@ import { HOVER_REV12_LEGACY } from "./hover-rev12-legacy-record";
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): these proofs were written for hoverRev 12, whose deals and play hoverRev 13 keeps exactly (overcharge-o1-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name hoverRev 13.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("hoverPreOvercharge", true);
+}
@@ -113,2 +118,2 @@ section("2. The stamp and the pin");
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_FIT && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 12 and its core line");
-  ok(/hoverRev=12\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 12 (${PRACTICE_STAMPS.hover})`);
+  ok(LIVE_BANDS.hover.rev === HOVER_REV_FIT + 1 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/hoverRev=13\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 13 (${PRACTICE_STAMPS.hover})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/hover-standard-check.ts`

```diff
@@ -17,0 +18 @@
+import { HOVER_REV_OVERCHARGE } from "../src/lib/arcade/hover"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -137 +138 @@ section("wiring");
-  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === HOVER_REV_STANDARD + 2, "rooms deal hoverRev 12 (D5: hoverRev 11's play on fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, "rooms deal hoverRev 13 (hoverRev 12's play with Overcharge); hoverRev 12 (D5: hoverRev 11's play on fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
@@ -140 +141 @@ section("wiring");
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_STANDARD + 2 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 12 on its core line"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 13 on hoverRev 12's core line"); /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
@@ -145 +146 @@ section("wiring");
-  ok(/demo\.puzzle\.hoverRev !== HOVER_REV_SHIELD && demo\.puzzle\.hoverRev !== HOVER_REV_FIT\) return null/.test(readFileSync("src/lib/duel/introDemo.functions.ts", "utf8")), "the intro demo plays only when recorded on hoverRev 11 or 12 (the same play)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(/demo\.puzzle\.hoverRev !== HOVER_REV_SHIELD && demo\.puzzle\.hoverRev !== HOVER_REV_FIT && demo\.puzzle\.hoverRev !== HOVER_REV_OVERCHARGE\) return null/.test(readFileSync("src/lib/duel/introDemo.functions.ts", "utf8")), "the intro demo plays only when recorded on hoverRev 11, 12 or 13 (the same play)"); /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
@@ -151 +152 @@ section("wiring");
-  ok(STANDARD.stamp === HOVER_REV_STANDARD + 2 && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200"); // Changed with Joe's approval, 27 Nov 2026 (D5's hoverRev 12)
+  ok(STANDARD.stamp === HOVER_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200"); // Changed with Joe's approval, 27 Nov 2026 (D5's hoverRev 12)
```

## `scripts/hover-x200-check.ts`

```diff
@@ -35,0 +36 @@
+import { HOVER_REV_OVERCHARGE } from "../src/lib/arcade/hover"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -159 +160 @@ section("dealing and wiring");
-  ok(generateHover().hoverRev === HOVER_REV_STANDARD + 2 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 12 (hoverRev 9's play on the standard, starting shielded, fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): hoverRev 13, hoverRev 12's play with Overcharge */ && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 13 (hoverRev 12 with Overcharge: hoverRev 9's play on the standard, starting shielded, fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
@@ -166 +167 @@ section("dealing and wiring");
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_STANDARD + 2 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt revision's curve (hoverRev 10's core, on hoverRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt revision's curve (hoverRev 10's core, on hoverRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
```

## `scripts/moon-blockzone-check.ts`

```diff
@@ -26,0 +27 @@
+import { BLOCKFALL_REV_OVERCHARGE } from "../src/lib/arcade/blockfall"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -232 +233 @@ function bzRaw(seed: number, events: ArcadeInputEvent[]): string {
-  ok(dealt.blockfallRev === BLOCKFALL_REV_ZONE && BLOCKFALL_DEAL_V2.includes(dealt.seed), "zone deal: rooms deal blockfallRev 2 from its deal");
+  ok(dealt.blockfallRev === BLOCKFALL_REV_OVERCHARGE && BLOCKFALL_DEAL_V2.includes(dealt.seed), "zone deal: rooms deal blockfallRev 4 (blockfallRev 2's play with Overcharge) from blockfallRev 2's deal"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/retro-demos-check.ts`

```diff
@@ -42 +42 @@ const stopRules = readFileSync("src/lib/duel/introDemo.functions.ts", "utf8");
-const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { breaker: "breakerPreOvercharge" };
+const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { breaker: "breakerPreOvercharge", snake: "snakePreOvercharge", blockfall: "blockfallPreOvercharge", hover: "hoverPreOvercharge", burst: "burstPreOvercharge", wavefront: "wavPreOvercharge" }; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the five, as Breaker's
```

## `scripts/retro-overhaul-check.ts`

```diff
@@ -41,0 +42,3 @@
+import { WAV_REV_OVERCHARGE } from "../src/lib/arcade/wavefront"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+import { SNAKE_REV_OVERCHARGE } from "../src/lib/arcade/snake"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+import { BURST_REV_OVERCHARGE } from "../src/lib/arcade/burst"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -286 +289 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_SMALL && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)");
+  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)");
@@ -291 +294 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok(LIVE_BANDS.burst.rev === BURST_REV_SMALL && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play");
+  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play");
@@ -383 +386 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_LADDER && SNAKE_REV_LADDER === SNAKE_REV_GRACE + 1 && SNAKE_REV_GRACE === SNAKE_REV_SIZES + 1 && SNAKE_REV_SIZES === SNAKE_REV_WRAP + 1 && SNAKE_REV_WRAP === SNAKE_REV_12 + 1, "snake: rooms deal snakeRev 15 (snakeRev 14 and 13 below it)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+  ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && SNAKE_REV_LADDER === SNAKE_REV_GRACE + 1 && SNAKE_REV_GRACE === SNAKE_REV_SIZES + 1 && SNAKE_REV_SIZES === SNAKE_REV_WRAP + 1 && SNAKE_REV_WRAP === SNAKE_REV_12 + 1, "snake: rooms deal snakeRev 15 (snakeRev 14 and 13 below it)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
@@ -387 +390 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok(LIVE_BANDS.snake.rev === SNAKE_REV_LADDER && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE, "snake: the help reads snakeRev 15, on snakeRev 13's core line"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+  ok(LIVE_BANDS.snake.rev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE, "snake: the help reads snakeRev 15, on snakeRev 13's core line"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
@@ -635 +638 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_CHARGE + 2 && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 16 (wavRev 14 two below it)");
+  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 16 (wavRev 14 two below it)");
@@ -639 +642 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_CHARGE + 2, "wavefront: the help reads wavRev 16"); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, "wavefront: the help reads wavRev 17"); /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
```

## `scripts/scoring-audit-arcade-check.ts`

```diff
@@ -56 +56 @@ pinPreRetro(true);
-const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 2, burst: BURST_REV_SMALL, cross: CROSS_REV_KEEP + 1 };
+const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 3, burst: BURST_REV_SMALL + 1, cross: CROSS_REV_KEEP + 1 }; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15
```

## `scripts/scoring-targets-revs.ts`

```diff
@@ -124 +124 @@ export const D5_LADDER_REVS: Partial<Record<LiveBandGame, readonly [rev: number,
-export const OVERCHARGE_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [14, 13], matchup: [15, 14], skyline: [13, 12] }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14; matchupRev 15; skylineRev 13)
+export const OVERCHARGE_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [14, 13], matchup: [15, 14], skyline: [13, 12], snake: [17, 16], blockfall: [4, 2], hover: [13, 12], burst: [15, 14], wavefront: [17, 16] }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14; matchupRev 15; skylineRev 13); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's snakeRev 17, blockfallRev 4 (blockfallRev 2's Normal play), hoverRev 13, burstRev 15, wavRev 17)
```

## `scripts/snake-ladder-check.ts`

```diff
@@ -51,0 +52,5 @@ import { SNAKE_LADDER_LEGACY } from "./snake-ladder-legacy-record";
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): these proofs were written for snakeRev 16, whose deals and play snakeRev 17 keeps exactly (overcharge-o1-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name snakeRev 17.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("snakePreOvercharge", true);
+}
@@ -58 +63 @@ stampSection("snake", "snakeRev", SNAKE_REV_LADDER, SNAKE_REV_GRACE, "snakePreLa
-ok(LIVE_BANDS.snake.rev === SNAKE_REV_LADDER, `LIVE_BANDS lists snakeRev ${SNAKE_REV_LADDER} (${LIVE_BANDS.snake.rev})`);
+ok(LIVE_BANDS.snake.rev === SNAKE_REV_LADDER + 1, `LIVE_BANDS lists snakeRev ${SNAKE_REV_LADDER + 1}, snakeRev ${SNAKE_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.snake.rev})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/snake-rev10-check.ts`

```diff
@@ -23,0 +24 @@
+import { SNAKE_REV_OVERCHARGE } from "../src/lib/arcade/snake"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -63,2 +64,2 @@ const touching = (a: number, b: number) => Math.abs(r(a) - r(b)) <= 1 && Math.ab
-ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_LADDER && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026, snakeRev 10 before the arcade scoring standard)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
-ok(LIVE_BANDS.snake.rev === SNAKE_REV_LADDER && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE, "the help reads snakeRev 12 on SNAKE_V12_BAND_CURVE (snakeRev 10: SNAKE_V9_BAND_CURVE)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): snakeRev 17, snakeRev 16's play with Overcharge */ && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026, snakeRev 10 before the arcade scoring standard)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+ok(LIVE_BANDS.snake.rev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE, "the help reads snakeRev 12 on SNAKE_V12_BAND_CURVE (snakeRev 10: SNAKE_V9_BAND_CURVE)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
```

## `scripts/snake-rev12-check.ts`

```diff
@@ -25,0 +26 @@
+import { SNAKE_REV_OVERCHARGE } from "../src/lib/arcade/snake"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -87,2 +88,2 @@ const without = (s: SnakeState) => {
-ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_LADDER && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */ && SNAKE_REV_12 === SNAKE_REV_STD + 1, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
-ok(LIVE_BANDS.snake.rev === SNAKE_REV_LADDER && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE && SNAKE_V12_BAND_CURVE.points.at(-1) === SNAKE_V13_BAND_CURVE.points.at(-1), "the help reads snakeRev 12's core line"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): snakeRev 17, snakeRev 16's play with Overcharge */ && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */ && SNAKE_REV_12 === SNAKE_REV_STD + 1, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+ok(LIVE_BANDS.snake.rev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE && SNAKE_V12_BAND_CURVE.points.at(-1) === SNAKE_V13_BAND_CURVE.points.at(-1), "the help reads snakeRev 12's core line"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
@@ -107 +108 @@ ok(playRevOf("snake", SNAKE_REV_12) === 10 && playRevOf("snake", SNAKE_REV_STD)
-  ok(demo.includes('demo.puzzle.snakeRev !== SNAKE_REV_GRACE) return null;'), "the intro demo plays only when recorded on the dealt stamp (snakeRev 15)");
+  ok(demo.includes('demo.puzzle.snakeRev !== SNAKE_REV_GRACE && demo.puzzle.snakeRev !== SNAKE_REV_OVERCHARGE) return null;'), "the intro demo plays only when recorded on snakeRev 15, 16 or 17 (the same play)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -115 +116 @@ ok(playRevOf("snake", SNAKE_REV_12) === 10 && playRevOf("snake", SNAKE_REV_STD)
-  ok(entry.type === "snake" && entry.field === "snakeRev" && entry.rev === SNAKE_REV_LADDER, "the standard module names snakeRev 16, the dealt stamp (snakeRev 12 before the Retro overhaul)"); // Changed with Joe's approval, 27 Nov 2026 (D5's snakeRev 16)
+  ok(entry.type === "snake" && entry.field === "snakeRev" && entry.rev === SNAKE_REV_OVERCHARGE, "the standard module names snakeRev 17, the dealt stamp (snakeRev 12 before the Retro overhaul)"); // Changed with Joe's approval, 27 Nov 2026 (D5's snakeRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/snake-standard-check.ts`

```diff
@@ -24,0 +25 @@
+import { SNAKE_REV_OVERCHARGE } from "../src/lib/arcade/snake"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -94,2 +95,2 @@ const play = (game: typeof v11, seed: number, events: any[], each?: (s: SnakeSta
-ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_LADDER && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
-ok(LIVE_BANDS.snake.rev === SNAKE_REV_LADDER && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE, "the help reads snakeRev 12 on its core's straight line (snakeRev 11: SNAKE_V11_BAND_CURVE)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): snakeRev 17, snakeRev 16's play with Overcharge */ && SNAKE_REV_LADDER === SNAKE_REV_12 + 4 /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal snakeRev 15 (14's rocks in three sizes, the first crash forgiven) */, "rooms deal snakeRev 12 (snakeRev 11 before 1 Nov 2026)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
+ok(LIVE_BANDS.snake.rev === SNAKE_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE, "the help reads snakeRev 12 on its core's straight line (snakeRev 11: SNAKE_V11_BAND_CURVE)"); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
@@ -100 +101 @@ ok(snakeWorldWForRev(SNAKE_REV_STD) === SNAKE_V9_WORLD_W && snakeWorldHForRev(SN
-ok(STANDARD.id === "snake" && STANDARD.stampKey === "snakeRev" && STANDARD.stamp === SNAKE_REV_LADDER, "the standard module names snakeRev 16, the dealt stamp (snakeRev 12 before the Retro overhaul)"); // Changed with Joe's approval, 27 Nov 2026 (D5's snakeRev 16)
+ok(STANDARD.id === "snake" && STANDARD.stampKey === "snakeRev" && STANDARD.stamp === SNAKE_REV_OVERCHARGE, "the standard module names snakeRev 17, the dealt stamp (snakeRev 12 before the Retro overhaul)"); // Changed with Joe's approval, 27 Nov 2026 (D5's snakeRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/wavefront-ladder-check.ts`

```diff
@@ -51,0 +52,5 @@ import { randomLog } from "./room-identity/wavefront";
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): these proofs were written for wavRev 16, whose deals and play wavRev 17 keeps exactly (overcharge-o1-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name wavRev 17.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("wavPreOvercharge", true);
+}
```

## `scripts/wavefront-phone-check.ts`

```diff
@@ -27,0 +28 @@
+import { WAV_REV_OVERCHARGE } from "../src/lib/arcade/wavefront"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -111 +112 @@ ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_STD +
-ok(LIVE_BANDS.wavefront.rev === WAV_REV_STD + 4 && LIVE_BANDS.wavefront.curve === WAV_V12_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 16 on WAV_V12_BAND_CURVE, wavRev 8 its strictRev");
+ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE && LIVE_BANDS.wavefront.curve === WAV_V12_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 17 on WAV_V12_BAND_CURVE, wavRev 8 its strictRev"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## `scripts/wavefront-wide-check.ts`

```diff
@@ -23,0 +24,2 @@
+import { WAV_REV_OVERCHARGE } from "../src/lib/arcade/wavefront"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+import { withDealOptions } from "../src/lib/duel/dealEra"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -114 +116 @@ const legacy = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/wavefront-wi
-    ok(p["wavRev"] === WAV_REV_WIDE && listOf(level).includes(p["seed"] as number), `${level} deals wavRev 16 on a proved seed (wavRev ${String(p["wavRev"])})`);
+    ok(p["wavRev"] === WAV_REV_OVERCHARGE /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && listOf(level).includes(p["seed"] as number), `${level} deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev ${String(p["wavRev"])})`);
@@ -139,3 +141,3 @@ const legacy = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/wavefront-wi
-  ok(after["wavRev"] === WAV_REV_WIDE, "the pins restore: wavRev 16 again");
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_WIDE, `LIVE_BANDS names wavRev 16 (${LIVE_BANDS.wavefront.rev})`);
-  ok(/wavRev=16\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 16 (${PRACTICE_STAMPS["wavefront"]})`);
+  ok(after["wavRev"] === WAV_REV_OVERCHARGE, "the pins restore: wavRev 17 again"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, `LIVE_BANDS names wavRev 17 (${LIVE_BANDS.wavefront.rev})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/wavRev=17\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 17 (${PRACTICE_STAMPS["wavefront"]})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -381 +383 @@ const legacy = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/wavefront-wi
-      if (p["wavRev"] !== WAV_REV_WIDE) wrongRev += 1;
+      if (p["wavRev"] !== WAV_REV_OVERCHARGE) wrongRev += 1; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -385 +387 @@ const legacy = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/wavefront-wi
-  ok(wrongRev === 0, `every deal is wavRev 16 (${wrongRev} not)`);
+  ok(wrongRev === 0, `every deal is wavRev 17 (${wrongRev} not)`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -402 +404,2 @@ const legacy = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/wavefront-wi
-    const puzzle = withSeededRandom(0xc0ffee, () => generatePuzzle("wavefront", level === "normal" ? {} : { level }));
+    // The witnesses carry wavRev 16's checkpoints: the proof deals wavRev 16 (wavPreOvercharge). Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+    const puzzle = withDealOptions({ pins: ["wavPreOvercharge"] }, () => withSeededRandom(0xc0ffee, () => generatePuzzle("wavefront", level === "normal" ? {} : { level }))); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

