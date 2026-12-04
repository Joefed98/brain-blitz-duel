# O3: every changed check line, before and after (proposed for Joe's approval, 4 Dec 2026)

Each changed line below carries the marker "Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)" (scoring-targets-revs.ts names the five stamps in its own words). The base is the O3 branch `claude/stage12-o3-overcharge` (#586, stacked on O2's #573 and O1's #569); `-` is the line today, `+` the proposed line. The fixture change (`scripts/fixtures/replay-runs.json`, five runs appended by `bun scripts/replay-fixtures.ts --add=ricochet,bastion,orbit,bubble,balltrack`, every earlier run byte-identical: the file's first 2,591,438 bytes are unchanged and the 315 runs before compare equal) is described in the PR, not diffed here (one long line).

Three kinds of change, as in O1 and O2:

- **Proofs written for the stamp before** (the ladder, level and demo checks) deal with the new `…PreOvercharge` era pinned, so they keep proving the stamp they were written for; overcharge-o3-check proves the new stamp keeps that play on the same seeds.
- **Lines naming the live stamp** (rooms deal, LIVE_BANDS, the standard's spec, PRACTICE_STAMPS, the demo stop rules) name the new stamp, and where a spec is named they also prove the new spec's parts are the old spec's.
- **Shared lists** (the deal-era count and the post-recording pins, `OVERCHARGE_REVS`, the standard roster and entries) gain the five, appended.

## `scripts/action-demos-check.ts`

```diff
@@ -51,0 +52,6 @@ if (typeof (globalThis as { Path2D?: unknown }).Path2D === "undefined") Object.d
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Moon Climb's, Iron Wall's and Orbit's demos stay on ricoRev 5,
+  // bastionRev 5 and orbitRev 17 until the final pass re-records them (each new stamp plays the one before it exactly, with one
+  // Overcharge window), so their Overcharge eras are pinned the same way as High Rise's.
+  setDealPin("ricoPreOvercharge", true);
+  setDealPin("bastionPreOvercharge", true);
+  setDealPin("orbitPreOvercharge", true);
```

## `scripts/arcade-standard-check.ts`

```diff
@@ -81 +81 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "bubble", field: "bubbleRev", rev: 12, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
+  { type: "bubble", field: "bubbleRev", rev: 13, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
@@ -108,2 +108,2 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "orbit", field: "orbitRev", rev: 17, batch: "C" },
-  { type: "balltrack", field: "btRev", rev: 9, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): btRev 9, btRev 8's play and deal on Normal's own figures
+  { type: "orbit", field: "orbitRev", rev: 18, batch: "C" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  { type: "balltrack", field: "btRev", rev: 10, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): btRev 9, btRev 8's play and deal on Normal's own figures; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): btRev 10
@@ -144 +144 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "bastion", field: "bastionRev", rev: 5, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5)
+  { type: "bastion", field: "bastionRev", rev: 6, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6
@@ -172 +172 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "ricochet", field: "ricoRev", rev: 5, batch: "Action" },
+  { type: "ricochet", field: "ricoRev", rev: 6, batch: "Action" }, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/arcade-standard/balltrack.ts`

```diff
@@ -11 +11 @@
-import { btBallsOf, btCheckpoint, btMovesOf, btNext, btLayout, btRotatable, btTraysAt, makeBallTrackGame, btD6SpecOf, BT_CHECKPOINT_INTERVAL, BT_D6_NORMAL_FULL, BT_HOPPER_COL, BT_K_ROTATE, BT_REV_D6, BT_REV_RUSH, BT_REV_STD, BT_STD, BT_V7_BALLS, BT_V7_GOLDS, type BtCourse, type BtState } from "../../src/lib/arcade/ballTrack";
+import { btBallsOf, btCheckpoint, btMovesOf, btNext, btLayout, btRotatable, btTraysAt, makeBallTrackGame, BT_CHECKPOINT_INTERVAL, BT_HOPPER_COL, BT_K_ROTATE, BT_OC_STD_SPEC, BT_REV_D6, BT_REV_OC, BT_REV_RUSH, BT_REV_STD, BT_STD, BT_V7_BALLS, BT_V7_GOLDS, type BtCourse, type BtState } from "../../src/lib/arcade/ballTrack"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): BT_OC_STD_SPEC and BT_REV_OC for btD6SpecOf and BT_D6_NORMAL_FULL
@@ -217 +217,2 @@ export function replayedBtStd(course: BtCourse, seed: number, events: ArcadeInpu
-const BT_D6_SPEC = btD6SpecOf(BT_D6_NORMAL_FULL);
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): btRev 10, btRev 9's play, deal and parts with one Overcharge window.
+const BT_D6_SPEC = BT_OC_STD_SPEC;
@@ -222,2 +223,2 @@ export const entry: StdEntry = {
-  rev: BT_REV_D6,
-  before: BT_REV_STD,
+  rev: BT_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  before: BT_REV_D6, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -232 +233 @@ export const entry: StdEntry = {
-      const r = replayedBtStd(course, i + 1, boostedOracle(course), BT_REV_D6);
+      const r = replayedBtStd(course, i + 1, boostedOracle(course), BT_REV_OC); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -237 +238 @@ export const entry: StdEntry = {
-    const game = makeBallTrackGame(BALL_TRACK_BANK_V7[0]!.course, BT_REV_D6);
+    const game = makeBallTrackGame(BALL_TRACK_BANK_V7[0]!.course, BT_REV_OC); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -247,2 +248,2 @@ export const entry: StdEntry = {
-    const one = replayedBtStd(course, 1, [{ k: BT_K_ROTATE, a: cell, b: 0, c: 0, d: 0, t: 1 }], BT_REV_D6);
-    const game = makeBallTrackGame(course, BT_REV_D6);
+    const one = replayedBtStd(course, 1, [{ k: BT_K_ROTATE, a: cell, b: 0, c: 0, d: 0, t: 1 }], BT_REV_OC); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+    const game = makeBallTrackGame(course, BT_REV_OC); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -256 +257 @@ export const entry: StdEntry = {
-    return [{ label: "no input (server replay)", score: replayedBtStd(course, 1, [], BT_REV_D6).score }];
+    return [{ label: "no input (server replay)", score: replayedBtStd(course, 1, [], BT_REV_OC).score }]; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/arcade-standard/bastion.ts`

```diff
@@ -24,0 +25,2 @@ import {
+  BASTION_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  BASTION_STD_SPEC_V6, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -38,2 +40,2 @@ import type { StdEntry, StdRun } from "./entry";
-const game = bastionTankGameFor(BASTION_REV_LADDER, "normal"); // Changed with Joe's approval, 26 Nov 2026
-const NORMAL_HP = bastionTotalHp(BASTION_REV_LADDER, "normal"); // Changed with Joe's approval, 26 Nov 2026
+const game = bastionTankGameFor(BASTION_REV_OC, "normal"); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+const NORMAL_HP = bastionTotalHp(BASTION_REV_OC, "normal"); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -42,2 +44,2 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
-  const g = bastionTankGameFor(BASTION_REV_LADDER, level); // Changed with Joe's approval, 26 Nov 2026
-  const s = bastionPlayLog(seed, events, BASTION_REV_LADDER, level); // Changed with Joe's approval, 26 Nov 2026
+  const g = bastionTankGameFor(BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  const s = bastionPlayLog(seed, events, BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -51 +53 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
-  const r = replayBastionTankRun(seed, raw, BASTION_REV_LADDER, level); // Changed with Joe's approval, 26 Nov 2026
+  const r = replayBastionTankRun(seed, raw, BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -55 +57 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
-const base = (over: Partial<BastionTankState>, level: BastionLadderLevel = "normal"): BastionTankState => ({ ...bastionTankGameFor(BASTION_REV_LADDER, level).init(4242), acted: 1, ended: 1, base: 0, ...over }); // Changed with Joe's approval, 26 Nov 2026
+const base = (over: Partial<BastionTankState>, level: BastionLadderLevel = "normal"): BastionTankState => ({ ...bastionTankGameFor(BASTION_REV_OC, level).init(4242), acted: 1, ended: 1, base: 0, ...over }); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -60 +62 @@ export const entry: StdEntry = {
-  rev: BASTION_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026
+  rev: BASTION_REV_OC, // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -62,2 +64,3 @@ export const entry: StdEntry = {
-  before: BASTION_REV_LEVELS, // Changed with Joe's approval, 26 Nov 2026
-  parts: BASTION_STD_SPEC_V5.normal.parts, // Changed with Joe's approval, 26 Nov 2026
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 is bastionRev 5's play and parts at every level with one Overcharge window; bastionRev 5 is the stamp before.
+  before: BASTION_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  parts: BASTION_STD_SPEC_V6.normal.parts, // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -66 +69 @@ export const entry: StdEntry = {
-  perfect: () => [0, 1, 2, 59, 10000, 10199, 123456789].map((seed) => replayed(seed, bastionOracleRun(seed, BASTION_REV_LADDER, "normal"), `the oracle on seed ${seed}`)), // Changed with Joe's approval, 26 Nov 2026
+  perfect: () => [0, 1, 2, 59, 10000, 10199, 123456789].map((seed) => replayed(seed, bastionOracleRun(seed, BASTION_REV_OC, "normal"), `the oracle on seed ${seed}`)), // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -87 +90 @@ export const entry: StdEntry = {
-      const hp = bastionTotalHp(BASTION_REV_LADDER, level); // Changed with Joe's approval, 26 Nov 2026
+      const hp = bastionTotalHp(BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -90 +93 @@ export const entry: StdEntry = {
-      ok(bastionTankGameFor(BASTION_REV_LADDER, level).score(b({ destroyedHp: hp, weak: 30, fast: 10, drones: 3, base: full })) === 200, `bastion ${level}: ${hp} HP, 30 weak-spot hits, 10 fast reloads, 3 drones and the base whole → 200`); // Changed with Joe's approval, 26 Nov 2026
+      ok(bastionTankGameFor(BASTION_REV_OC, level).score(b({ destroyedHp: hp, weak: 30, fast: 10, drones: 3, base: full })) === 200, `bastion ${level}: ${hp} HP, 30 weak-spot hits, 10 fast reloads, 3 drones and the base whole → 200`); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -92 +95 @@ export const entry: StdEntry = {
-      for (const seed of [0, 10000]) ok(replayed(seed, bastionOracleRun(seed, BASTION_REV_LADDER, level), `oracle ${level} ${seed}`, level).score === 200, `bastion ${level}: the oracle on seed ${seed} scores 200 through the server replay`); // Changed with Joe's approval, 26 Nov 2026
+      for (const seed of [0, 10000]) ok(replayed(seed, bastionOracleRun(seed, BASTION_REV_OC, level), `oracle ${level} ${seed}`, level).score === 200, `bastion ${level}: the oracle on seed ${seed} scores 200 through the server replay`); // Changed with Joe's approval, 26 Nov 2026; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/arcade-standard/orbit.ts`

```diff
@@ -23,2 +23,2 @@ import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
-import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_LOST } from "../../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
-import { decodeOrbitExtras, decodeOrbitHoles, decodeRev3Planets, initLostFrom, orbitRev3Game, ORBIT_REV3_WORLD_W, ORBIT_STD_V17, type OrbitRev3State } from "../../src/lib/arcade/orbitRev3"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): initLostFrom; 27 Nov 2026: ORBIT_STD_V17 for ORBIT_STD
+import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_LOST, ORBIT_REV_OC } from "../../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC for ORBIT_REV_BIG
+import { orbitRev3Game, orbitStartForPuzzle, ORBIT_STD_V18, type OrbitRev3State } from "../../src/lib/arcade/orbitRev3"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): initLostFrom; 27 Nov 2026: ORBIT_STD_V17 for ORBIT_STD; Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitStartForPuzzle and ORBIT_STD_V18
@@ -30 +30,2 @@ const ev = (t: number, k: number): ArcadeInputEvent => ({ t, k, a: 0, b: 0, c: 0
-const startOf = (e: OrbitFuelBankEntry) => initLostFrom(decodeRev3Planets(e.planets), ORBIT_REV3_WORLD_W, decodeOrbitHoles(e.holes), decodeOrbitExtras(e.extras), undefined); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18 is orbitRev 17's start with the Overcharge window from the course's seed, as the server's replay builds it.
+const startOf = (e: OrbitFuelBankEntry) => orbitStartForPuzzle({ orbitRev: ORBIT_REV_OC, planets: e.planets, holes: e.holes, extras: e.extras, seed: e.seed })!(); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
@@ -42 +43 @@ export function orbitFuelServerScore(e: OrbitFuelBankEntry, events: ArcadeInputE
-  const r = replayOrbitRun(e.seed, raw, ORBIT_REV_LOST, e.planets, e.holes, e.extras); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
+  const r = replayOrbitRun(e.seed, raw, ORBIT_REV_OC, e.planets, e.holes, e.extras); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -49,2 +50,2 @@ export const entry: StdEntry = {
-  rev: ORBIT_REV_LOST, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
-  before: ORBIT_REV_BIG, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
+  rev: ORBIT_REV_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  before: ORBIT_REV_LOST, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -52,2 +53,3 @@ export const entry: StdEntry = {
-  parts: ORBIT_STD_V17.parts,
-  spec: ORBIT_STD_V17,
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18's spec, ORBIT_STD_V17's parts with its own stamp.
+  parts: ORBIT_STD_V18.parts,
+  spec: ORBIT_STD_V18,
```

## `scripts/arcade-standard/ricochet.ts`

```diff
@@ -20,0 +21 @@ import {
+  MOON_OC_REV, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -43 +44,2 @@ const spec = ARCADE_STANDARD.ricochet!.spec!;
-const REV = MOON_MID_REV; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ricoRev 6 is ricoRev 5's play, towers and parts with one Overcharge window.
+const REV = MOON_OC_REV; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
@@ -66,2 +68,2 @@ export const entry: StdEntry = {
-  rev: 5, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
-  before: 4, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+  rev: 6, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  before: MOON_MID_REV, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/arcade-tuning-g2-check.ts`

```diff
@@ -223 +223 @@ section("New rounds: stamps, start states, checksums, worlds by revision");
-ok(generateBubble().bubbleRev === BUB_REV_TALL + 7, "rooms deal bubbleRev 12 (the Strategy overhaul, after bubbleRev 5)");
+ok(generateBubble().bubbleRev === BUB_REV_TALL + 8, "rooms deal bubbleRev 13 (bubbleRev 12's play with Overcharge; 12 the Strategy overhaul, after bubbleRev 5)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -555 +555,2 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-  ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== (BUB_REV_REEF|BUB_REV_BLAST|BUB_REV_STD|BUB_REV_FAST)\) return null/.test(src), "Coral Pop's demo plays only on bubbleRev 8 (bubbleRev 10 since the phone notes, 11 since the arcade scoring standard, 12 since the Strategy overhaul)");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13 plays bubbleRev 12 with one Overcharge window, so the rule names both.
+  ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_FAST && demo\.puzzle\.bubbleRev !== BUB_REV_OC\) return null/.test(src), "Coral Pop's demo plays only on bubbleRev 8 (bubbleRev 10 since the phone notes, 11 since the arcade scoring standard, 12 since the Strategy overhaul, 12 and 13 since Overcharge)");
```

## `scripts/arcade-tuning-g3-check.ts`

```diff
@@ -118,0 +119 @@ import {
+  BT_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -225 +226 @@ section("New rounds: stamps, start states, checksums, worlds by revision");
-    ok(bt.btRev === BT_REV_D6 && BT_REV_D6 === BT_REV_TALL + 5 && bt.course.rows === 13, "rooms deal btRev 9 (btRev 7's play, expansion E6, after btRev 4; D6's figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+    ok(bt.btRev === BT_REV_OC && BT_REV_OC === BT_REV_D6 + 1 && BT_REV_D6 === BT_REV_TALL + 5 && bt.course.rows === 13, "rooms deal btRev 10 (btRev 9's play with Overcharge; btRev 7's play, expansion E6, after btRev 4; D6's figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -554 +555,2 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST\) return null/.test(src), "Orbit's demo plays only on orbitRev 17");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18 plays orbitRev 17 with one Overcharge window, so the rule names both.
+  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(src), "Orbit's demo plays only on orbitRev 17 and 18");
```

## `scripts/bastion-ladder-check.ts`

```diff
@@ -65,0 +66 @@ import {
+  BASTION_STD_SPEC_V6, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -100,0 +102,5 @@ import { BastionPicture, bastionWords } from "../src/lib/levels/pictures/retro-a
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): these proofs were written for bastionRev 5, whose deals and play bastionRev 6 keeps exactly at every level (overcharge-o3-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name bastionRev 6.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("bastionPreOvercharge", true);
+}
@@ -304 +310,2 @@ section("5. the parts, the spec and the help");
-  ok(LIVE_BANDS.bastion.rev === 5 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V5.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V5.normal, "LIVE_BANDS and the standard follow bastionRev 5's Normal");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 is bastionRev 5's play and parts with Overcharge (BASTION_STD_SPEC_V6 is BASTION_STD_SPEC_V5 with its own stamp).
+  ok(LIVE_BANDS.bastion.rev === 6 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V6.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V6.normal && JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V5.normal.parts), "LIVE_BANDS and the standard follow bastionRev 6's Normal, bastionRev 5's parts");
@@ -458 +465 @@ section("9. practice bests start fresh");
-ok(/bastionRev=5\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=5 (${PRACTICE_STAMPS["bastion"]})`);
+ok(/bastionRev=6\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=6 (${PRACTICE_STAMPS["bastion"]})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/bubble-levels-check.ts`

```diff
@@ -37,0 +38 @@ import {
+  BUB_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -89 +90 @@ section("The registry, the deal and where levels apply");
-      ok(puzzleLevel(p) === level && p.bubbleRev === BUB_REV_FAST, `seed ${seed}: a ${level} deal carries level ${level} on bubbleRev 12`);
+      ok(puzzleLevel(p) === level && p.bubbleRev === BUB_REV_OC, `seed ${seed}: a ${level} deal carries level ${level} on bubbleRev 13 (bubbleRev 12's play with Overcharge)`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/bubble-rev4-check.ts`

```diff
@@ -43,0 +44 @@ import {
+  BUB_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -304 +305,2 @@ section("Wiring");
-  ok(generateBubble().bubbleRev === BUB_REV_FAST, `new rooms stamp bubbleRev ${generateBubble().bubbleRev}`);
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (overcharge-o3-check).
+  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `new rooms stamp bubbleRev ${generateBubble().bubbleRev}`);
```

## `scripts/bubble-standard-check.ts`

```diff
@@ -30,0 +31 @@ import {
+  BUB_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -78 +79 @@ for (const seed of [1, 7, 12345, 987654321, 2_000_000_011]) {
-ok(generateBubble().bubbleRev === BUB_REV_FAST, `rooms deal bubbleRev ${BUB_REV_FAST}`);
+ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `rooms deal bubbleRev ${BUB_REV_OC}, bubbleRev ${BUB_REV_FAST}'s play with Overcharge`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/d6-strategy-levels-check.ts`

```diff
@@ -60 +60 @@ import { TILT_DEAL_LEVELS_V13 } from "../src/lib/duel/tiltDealLevelsV13.server";
-import { btTraysAt, makeBallTrackGame, BT_COLOUR_FIVE, BT_D6_LEVELS, BT_D6_NORMAL_FULL, BT_PALETTE, BT_REV_D6, BT_REV_STD, type BtCourse } from "../src/lib/arcade/ballTrack";
+import { btTraysAt, makeBallTrackGame, BT_COLOUR_FIVE, BT_D6_LEVELS, BT_D6_NORMAL_FULL, BT_PALETTE, BT_REV_D6, BT_REV_OC, BT_REV_STD, type BtCourse } from "../src/lib/arcade/ballTrack"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): BT_REV_OC
@@ -222 +222 @@ console.log("3. Ball Tracker btRev 9: the marble colours and their cups");
-      check(p.btRev === BT_REV_D6 && p.level === l && lists[l].some((c) => JSON.stringify(c) === JSON.stringify(p.course)), `balltrack ${l} ${n}: btRev 9, a proved course, level ${l}`);
+      check(p.btRev === BT_REV_OC && p.level === l && lists[l].some((c) => JSON.stringify(c) === JSON.stringify(p.course)), `balltrack ${l} ${n}: btRev 10 (btRev 9's play with Overcharge), a proved course, level ${l}`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -229 +229 @@ console.log("3. Ball Tracker btRev 9: the marble colours and their cups");
-    check(p.btRev === BT_REV_D6 && !("level" in p) && !p.course.full && new Set(p.course.balls).size === 4, `balltrack normal ${n}: btRev 9 on a bank course of 4 colours, no level`);
+    check(p.btRev === BT_REV_OC && !("level" in p) && !p.course.full && new Set(p.course.balls).size === 4, `balltrack normal ${n}: btRev 10 (btRev 9's play with Overcharge) on a bank course of 4 colours, no level`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -242 +242 @@ console.log("3. Ball Tracker btRev 9: the marble colours and their cups");
-  pinned(pinPreD6Levels, () => check(LEVELS.every((l) => dealAt("balltrack", l, 0).btRev === BT_REV_STD) && dealAt("balltrack", "normal", 0).btRev === BT_REV_D6, "d6PreLevels: Ball Tracker's levels deal btRev 8's courses, Normal btRev 9"));
+  pinned(pinPreD6Levels, () => check(LEVELS.every((l) => dealAt("balltrack", l, 0).btRev === BT_REV_STD) && dealAt("balltrack", "normal", 0).btRev === BT_REV_OC, "d6PreLevels: Ball Tracker's levels deal btRev 8's courses, Normal btRev 10")); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/deal-identity-check.ts`

```diff
@@ -182 +182,2 @@ tasks.push({
-    ok(names.size === 96, `96 era switches (${names.size})`);
+    // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ricoPreOvercharge, bastionPreOvercharge, orbitPreOvercharge, bubblePreOvercharge, balltrackPreOvercharge, 101.
+    ok(names.size === 101, `101 era switches (${names.size})`);
```

## `scripts/deal-identity-lib.ts`

```diff
@@ -153 +153 @@ export function digest(value: unknown): string {
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge"]; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
```

## `scripts/e6-check.ts`

```diff
@@ -53,0 +54 @@ import {
+  BUB_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -92,0 +94 @@ import {
+  BT_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -151 +153 @@ const dealt = (type: PuzzleType) => generatePuzzle(type) as unknown as Record<st
-ok(dealt("bubble").bubbleRev === BUB_REV_FAST, "Coral Pop: rooms deal bubbleRev 12 (bubbleRev 11's successor, the Strategy overhaul)");
+ok(dealt("bubble").bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, "Coral Pop: rooms deal bubbleRev 13 (bubbleRev 12's play with Overcharge; 12 bubbleRev 11's successor, the Strategy overhaul)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -161 +163 @@ ok(dealt("matchup").matchupRev === MATCHUP_REV_D6 + 1 && MATCHUP_REV_ICE2 === MA
-  ok(bt.btRev === BT_REV_D6 && BT_REV_D6 === BT_REV_RUSH + 2, "Ball Tracker: rooms deal btRev 9 (btRev 7's play on the scoring standard, D6's figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(bt.btRev === BT_REV_OC && BT_REV_OC === BT_REV_D6 + 1 && BT_REV_D6 === BT_REV_RUSH + 2, "Ball Tracker: rooms deal btRev 10 (btRev 9's play with Overcharge; btRev 7's play on the scoring standard, D6's figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -167 +169,2 @@ for (const type of ["bubble", "matchup", "balltrack"]) ok(roundMaxFor(type) ===
-  ok(/bubbleRev !== BUB_REV_FAST\) return null/.test(demo), "Coral Pop's demo stays stopped until recorded on bubbleRev 12 (the Strategy overhaul's stamp)");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13 plays bubbleRev 12 with one Overcharge window, so the rule names both.
+  ok(/bubbleRev !== BUB_REV_FAST && demo\.puzzle\.bubbleRev !== BUB_REV_OC\) return null/.test(demo), "Coral Pop's demo stays stopped until recorded on bubbleRev 12 (the Strategy overhaul's stamp) or 13 (Overcharge)");
```

## `scripts/intro-demo-check.ts`

```diff
@@ -29,2 +29,2 @@ import { burstGame } from "@/lib/arcade/burst";
-import { orbitGame, ORBIT_REV3 } from "@/lib/arcade/orbit";
-import { decodeOrbitExtras, orbitRev3Game, orbitRev3StartFor, initRev3From, decodeOrbitHoles, decodeRev3Planets, buildCourse3, ORBIT_REV3_WORLD_W } from "@/lib/arcade/orbitRev3";
+import { orbitGame, ORBIT_REV3, ORBIT_REV_OC } from "@/lib/arcade/orbit"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC
+import { decodeOrbitExtras, orbitRev3Game, orbitRev3StartFor, orbitStartForPuzzle, initRev3From, decodeOrbitHoles, decodeRev3Planets, buildCourse3, ORBIT_REV3_WORLD_W } from "@/lib/arcade/orbitRev3"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitStartForPuzzle
@@ -106,0 +107,2 @@ const CASES: Case[] = [
+      // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18 adds the Overcharge window from the room seed, built by orbitStartForPuzzle as the phone and server build it.
+      if (p.orbitRev === ORBIT_REV_OC && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame;
```

## `scripts/orbit-expand-check.ts`

```diff
@@ -29 +29 @@ import { bandPoints, bandStrict } from "../src/lib/arcade/scoreBands";
-import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
+import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
@@ -345 +345 @@ ok(ORBIT_REV_STD === 13, "the arcade standard's stamp is orbitRev 13, the next a
-ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_LOST && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V13_BAND_CURVE), "LIVE_BANDS lists the live orbitRev (17, the lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with orbitRev 13's straight line and orbitRev 10 as its score-band revision");
+ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_OC && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V13_BAND_CURVE), "LIVE_BANDS lists the live orbitRev (18, Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with orbitRev 13's straight line and orbitRev 10 as its score-band revision"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -355 +355 @@ ok(ORBIT_TOTAL === 40, "the course keeps 40 planets and the sun");
-  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 17"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17)
+  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 17 or 18"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/orbit-fuel-check.ts`

```diff
@@ -34 +34 @@ import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
-import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
+import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
@@ -51,0 +52 @@ import {
+  ORBIT_STD_V18, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -332 +333,2 @@ const step = (s: OrbitRev3State, input: ArcadeInputEvent | null = null) => orbit
-  ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_LOST && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V17 carry the live orbitRev (17, the lost flight on bigger planets on grace, on orbitRev 14's parts)");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is orbitRev 18, orbitRev 17's play and parts with Overcharge.
+  ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V18 carry the live orbitRev (18, Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts)");
@@ -339 +341 @@ const step = (s: OrbitRev3State, input: ArcadeInputEvent | null = null) => orbit
-  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 17 (the stamp rooms deal)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17)
+  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 17 or 18 (18 the stamp rooms deal, 17's play with Overcharge)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/orbit-ladder-check.ts`

```diff
@@ -50,0 +51,5 @@ import { ORBIT_LOST_LEGACY, orbitFinalCheckpoint, stableExtra, type OrbitLegacyF
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): these proofs were written for orbitRev 17, whose deals and play orbitRev 18 keeps exactly at every level (overcharge-o3-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("orbitPreOvercharge", true);
+}
```

## `scripts/orbit-levels-check.ts`

```diff
@@ -49,0 +50,5 @@ import { levelBankFile, ORBIT_BANK_LEVELS } from "./orbit-fuel-bank";
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): these proofs were written for orbitRev 17, whose deals and play orbitRev 18 keeps exactly at every level (overcharge-o3-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("orbitPreOvercharge", true);
+}
```

## `scripts/orbit-lost-check.ts`

```diff
@@ -32 +32 @@ import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
-import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_TOTAL } from "../src/lib/arcade/orbit";
+import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC
@@ -42,0 +43 @@ import {
+  ORBIT_STD_V18, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -57,0 +59,5 @@ import { ORBIT_LOST_LEGACY, orbitFinalCheckpoint, stableExtra, type OrbitEv, typ
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): these proofs were written for orbitRev 17, whose deals and play orbitRev 18 keeps exactly at every level (overcharge-o3-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name orbitRev 18.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("orbitPreOvercharge", true);
+}
@@ -349 +355,2 @@ function judgeFlight(start: OrbitRev3State, label: string): OrbitRev3State {
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_LOST && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS and ORBIT_STD_V17 carry orbitRev 17 (orbitRev 16's parts and maxima on its own lines, 200)");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is orbitRev 18, orbitRev 17's play and parts with Overcharge (ORBIT_STD_V18 is ORBIT_STD_V17 with its own stamp).
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS and ORBIT_STD_V18 carry orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)");
@@ -355 +362 @@ function judgeFlight(start: OrbitRev3State, label: string): OrbitRev3State {
-  ok(/orbitRev=17\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=17 (${PRACTICE_STAMPS["orbit"]})`);
+  ok(/orbitRev=18\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=18 (${PRACTICE_STAMPS["orbit"]})`); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/orbit-overhaul-check.ts`

```diff
@@ -44 +44 @@ import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
-import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
+import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
@@ -57,0 +58 @@ import {
+  ORBIT_STD_V18, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -263,2 +264,3 @@ const course = ORBIT_FUEL_BANK[0]!;
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_LOST && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V17 carry orbitRev 17 (orbitRev 15's parts)");
-  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_LOST}`), "PRACTICE_STAMPS carry orbitRev 17");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the next two lines read orbitRev 18, orbitRev 17's play and parts with Overcharge.
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V18 carry orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)");
+  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_OC}`), "PRACTICE_STAMPS carry orbitRev 18");
@@ -739 +741 @@ const popcount = (n: number) => { let c = 0; for (let v = n >>> 0; v; v &= v - 1
-      if (p.orbitRev === ORBIT_REV_LOST && ORBIT_LADDER_BANKS.normal.some((e) => JSON.stringify(e.planets) === JSON.stringify(p.planets))) dealt++;
+      if (p.orbitRev === ORBIT_REV_OC && ORBIT_LADDER_BANKS.normal.some((e) => JSON.stringify(e.planets) === JSON.stringify(p.planets))) dealt++; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -741 +743 @@ const popcount = (n: number) => { let c = 0; for (let v = n >>> 0; v; v &= v - 1
-    ok(dealt === 40, `rooms deal orbitRev 17 on a Normal ladder-bank course (${dealt} / 40)`); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); 27 Nov 2026 (its ladder bank)
+    ok(dealt === 40, `rooms deal orbitRev 18 on a Normal ladder-bank course (${dealt} / 40)`); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); 27 Nov 2026 (its ladder bank); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -747 +749,2 @@ const popcount = (n: number) => { let c = 0; for (let v = n >>> 0; v; v &= v - 1
-    ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && !big.orbitXpRev(ORBIT_REV_LOST + 1), "orbitRev 16 and 17 keep the expansion's view, features and corner");
+    // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18 (orbitRev 17's play with Overcharge) keeps them too.
+    ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && !big.orbitXpRev(ORBIT_REV_OC + 1), "orbitRev 16, 17 and 18 keep the expansion's view, features and corner");
```

## `scripts/ricochet-ladder-check.ts`

```diff
@@ -47,0 +48,5 @@ import { playDealt, replaySample } from "./d5-ladder-lib";
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): these proofs were written for ricoRev 5, whose deals and play ricoRev 6 keeps exactly at every level (overcharge-o3-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("ricoPreOvercharge", true);
+}
```

## `scripts/ricochet-mid-check.ts`

```diff
@@ -41 +41,2 @@ import {
-  MOON_MID_STD_SPEC, MOON_REV, MOON_SCROLLS, MOON_SKY, MOON_SKY_R, MOON_STD_SPEC, MOON_V5_BAND_CURVE, NINJA_BODY, NINJA_CHECKPOINT_INTERVAL,
+  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_REV, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
+  MOON_SCROLLS, MOON_SKY, MOON_SKY_R, MOON_STD_SPEC, MOON_V5_BAND_CURVE, NINJA_BODY, NINJA_CHECKPOINT_INTERVAL,
@@ -54 +55 @@ import { withSeededRandom } from "../src/lib/duel/random";
-import { DEAL_PIN_NAMES, activeDealPins } from "../src/lib/duel/dealEra";
+import { DEAL_PIN_NAMES, activeDealPins, setDealPin } from "../src/lib/duel/dealEra"; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): setDealPin
@@ -102 +103,11 @@ function encode(rev: number, level: MoonLevel | null, seed: number, events: read
-const dealAt = (n: number, level: string | null) => withSeededRandom(roomSeed(n), () => generatePuzzle("ricochet", { bankSeed: roomSeed(n), ...(level && level !== "normal" ? { level: level as never } : {}) })) as any;
+// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): these proofs were written for ricoRev 5, whose deals and play ricoRev 6 keeps exactly at every level
+// (overcharge-o3-check proves the new stamp on the same seeds), so the sampled deals are made with the Overcharge era pinned for
+// the call only (the pins this check proves stay as they were); the live stamp's lines below name ricoRev 6.
+const dealAt = (n: number, level: string | null) => {
+  const was = setDealPin("ricoPreOvercharge", true);
+  try {
+    return withSeededRandom(roomSeed(n), () => generatePuzzle("ricochet", { bankSeed: roomSeed(n), ...(level && level !== "normal" ? { level: level as never } : {}) })) as any;
+  } finally {
+    setDealPin("ricoPreOvercharge", was);
+  }
+};
@@ -155 +166 @@ ok(activeDealPins().length === 0, "0: nothing pinned at the start (the live deal
-  ok(MOON_MID_REV === 5 && generateRicochet().ricoRev === MOON_MID_REV, "2a: rooms deal ricoRev 5");
+  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "2a: rooms deal ricoRev 6 (ricoRev 5's play with Overcharge)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -169 +180 @@ ok(activeDealPins().length === 0, "0: nothing pinned at the start (the live deal
-  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_MID_REV, "2f: the pins restored, ricoRev 5 again");
+  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_OC_REV, "2f: the pins restored, ricoRev 6 again"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -172,3 +183,4 @@ ok(activeDealPins().length === 0, "0: nothing pinned at the start (the live deal
-  ok(LIVE_BANDS.ricochet!.rev === MOON_MID_REV && LIVE_BANDS.ricochet!.std === MOON_MID_STD_SPEC && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 5's spec and curve");
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_MID_STD_SPEC, "2j: the standard's spec is ricoRev 5's");
-  ok(/"ricochet": "[^"]*ricoRev=5/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=5");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is ricoRev 6, ricoRev 5's play, curve and parts with Overcharge (MOON_OC_STD_SPEC is MOON_MID_STD_SPEC with its own stamp).
+  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 6's spec (ricoRev 5's parts) and ricoRev 5's curve");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "2j: the standard's spec is ricoRev 6's");
+  ok(/"ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=6");
```

## `scripts/ricochet-overhaul-check.ts`

```diff
@@ -47 +47 @@ import {
-  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_LEDGE_HW, MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
+  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_LEDGE_HW, /* Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC */ MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
@@ -389 +389 @@ if (process.argv.includes("--record")) {
-  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && generateRicochet().ricoRev === MOON_MID_REV, "ricoRev 4 b: rooms deal ricoRev 5 (the 30 × 60 ninja, 22 Nov 2026)");
+  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "ricoRev 4 b: rooms deal ricoRev 6 (Overcharge on ricoRev 5's 30 × 60 ninja, 22 Nov 2026)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -397,3 +397,4 @@ if (process.argv.includes("--record")) {
-  ok(LIVE_BANDS.ricochet!.rev === MOON_MID_REV && LIVE_BANDS.ricochet!.std === MOON_MID_STD_SPEC, "ricoRev 4 b: the live bands carry ricoRev 5's spec");
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_MID_STD_SPEC, "ricoRev 4 b: the standard's spec is ricoRev 5's");
-  ok(/ricochet": "[^"]*ricoRev=5/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=5");
+  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is ricoRev 6, ricoRev 5's play and parts with Overcharge.
+  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 6's spec (ricoRev 5's parts)");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "ricoRev 4 b: the standard's spec is ricoRev 6's");
+  ok(/ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=6");
```

## `scripts/scoring-targets-revs.ts`

```diff
@@ -124 +124 @@ export const D5_LADDER_REVS: Partial<Record<LiveBandGame, readonly [rev: number,
-export const OVERCHARGE_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [14, 13], matchup: [15, 14], skyline: [13, 12], snake: [17, 16], blockfall: [4, 2], hover: [13, 12], burst: [15, 14], wavefront: [17, 16], pinball: [10, 9], rally: [15, 14], beat: [14, 13], cross: [15, 13] }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14; matchupRev 15; skylineRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's snakeRev 17, blockfallRev 4 (blockfallRev 2's Normal play), hoverRev 13, burstRev 15, wavRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's pinRev 10, rallyRev 15, beatRev 14, crossRev 15 (crossRev 13's Normal play))
+export const OVERCHARGE_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [14, 13], matchup: [15, 14], skyline: [13, 12], snake: [17, 16], blockfall: [4, 2], hover: [13, 12], burst: [15, 14], wavefront: [17, 16], pinball: [10, 9], rally: [15, 14], beat: [14, 13], cross: [15, 13], ricochet: [6, 5], bastion: [6, 5], orbit: [18, 17], bubble: [13, 12], balltrack: [10, 9] }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14; matchupRev 15; skylineRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's snakeRev 17, blockfallRev 4 (blockfallRev 2's Normal play), hoverRev 13, burstRev 15, wavRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's pinRev 10, rallyRev 15, beatRev 14, crossRev 15 (crossRev 13's Normal play)); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's ricoRev 6, bastionRev 6, orbitRev 18, bubbleRev 13, btRev 10)
```

## `scripts/strategy-demos-check.ts`

```diff
@@ -26 +26 @@ import { playRevOf } from "./scoring-targets-revs";
-const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { matchup: "matchupPreOvercharge" };
+const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { matchup: "matchupPreOvercharge", bubble: "bubblePreOvercharge", balltrack: "balltrackPreOvercharge" }; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's
```

## `scripts/strategy-overhaul-check.ts`

```diff
@@ -29,0 +30 @@ import {
+  BUB_REV_OC, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
@@ -74 +75 @@ section("Coral Pop bubbleRev 12: the reef, the fast shot on the same path, repla
-  ok(generateBubble().bubbleRev === BUB_REV_FAST && BUB_REV_FAST === BUB_REV_STD + 1, "rooms deal bubbleRev 12, one above bubbleRev 11");
+  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1 && BUB_REV_FAST === BUB_REV_STD + 1, "rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (12 one above bubbleRev 11)"); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```
