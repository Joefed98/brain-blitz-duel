# Orbit's bigger craft (orbitRev 21): check lines moved to the new stamp

**Joe said yes on 24 Dec 2026 and the lines below are in.** Three more lines, at the foot, still need a yes. orbitRev 21 is the live stamp now, and these lines name the last one (20). Every line that failed, and
only those, plus the imports they need. Each keeps its assertion; only the stamp it expects moves on. The same diff was applied in a
separate worktree and every check there passed.

| Check | Fails now | With the lines below |
| --- | --- | --- |
| `orbit-race-check` | 4 of 135 | pass, 135 |
| `orbit-overhaul-check` | 3 of 95 | pass, 95 |
| `three-orbit-check` | 1 | pass |
| `orbit-chase-check` | 3 | pass |
| `orbit-expand-check` | 1 | pass |
| `orbit-fuel-check` | 1 of 45 | pass, 45 |
| `orbit-lost-check` | 2 of 41 | pass, 41 |
| `arcade-standard-check` | 3 of 12,216 | pass, 12,216 |
| `intro-demo-check` | 1 of 26 (Orbit) | pass, 26 |
| `deal-identity-check` | 89 of 218 | the `orbit` differences go; 88 of 216 still fail on `flood`, `push`, `strikeout`, `sudoku` and `target`, exactly as on the batch without this work |

**The stored demo.** `ACTION_DEMO_REVS.orbit` moved from 20 to 21 with the stop rule beside it, and the demo was recorded again with
`bun scripts/action-demos-record.ts orbit --rev=21` (perfect run 1, 200 points). Only Orbit's entry in the file changed. The live app
shows Orbit's still until the new demo is saved to it (`scripts/action-demos-save.ts`, which Joe runs).

## The exact lines

```diff
--- a/scripts/arcade-standard-check.ts
+++ b/scripts/arcade-standard-check.ts
@@ -114 +114 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "orbit", field: "orbitRev", rev: 20, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
+  { type: "orbit", field: "orbitRev", rev: 21, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
--- a/scripts/arcade-standard/orbit.ts
+++ b/scripts/arcade-standard/orbit.ts
@@ -2,2 +2,2 @@
- * arcade-standard-check's entry for `orbit` (orbitRev 20, the race to the sun, Action; docs/arcade-standard/orbit.md
- * "orbitRev 20"). Perfect runs are the planner's (orbit-race-oracle.ts) through the server's grade on dealt courses at every
+ * arcade-standard-check's entry for `orbit` (orbitRev 21, the race to the sun with the bigger craft, Action; docs/arcade-standard/orbit.md
+ * "orbitRev 20"). Perfect runs are the bank's proved ones (orbit-craft-deal.ts) through the server's grade on dealt courses at every
@@ -7,2 +7,2 @@
-import { ORBIT_REV_RACE, ORBIT_TOTAL } from "../../src/lib/arcade/orbit";
-import { OR, ORBIT_RACE_LEVELS, ORBIT_RACE_LEVELS_LIST, ORBIT_RACE_OF, ORBIT_RACE_STD_SPEC, type OrbitRaceState } from "../../src/lib/arcade/orbitRace";
+import { ORBIT_REV_CRAFT, ORBIT_TOTAL } from "../../src/lib/arcade/orbit";
+import { OR, ORBIT_RACE_LEVELS, ORBIT_RACE_LEVELS_LIST, ORBIT_RACE_OF, ORBIT_CRAFT_STD_SPEC, type OrbitRaceState } from "../../src/lib/arcade/orbitRace";
@@ -11 +11 @@ import { revealStdParts } from "../../src/lib/arcade/revealStdParts";
-import { ORBIT_RACE_BANK } from "../../src/lib/duel/orbitRaceBank.server";
+import { ORBIT_CRAFT_EXTRAS } from "../../src/lib/duel/orbitCraftBank.server";
@@ -13,2 +13,2 @@ import type { ActionLevel } from "../action-gameplay-lib";
-import { orbitRaceProof, orbitRacePuzzle } from "../orbit-race-deal";
-import { racePlan } from "../orbit-race-oracle";
+import { craftRow, orbitCraftProof, orbitCraftPuzzle, orbitCraftWitness } from "../orbit-craft-deal";
+import { tapAt } from "../orbit-race-oracle";
@@ -17 +17,2 @@ import type { StdEntry } from "./entry";
-const start = (level: ActionLevel, n = 0) => orbitStartForPuzzle(orbitRacePuzzle(ORBIT_RACE_BANK[level][n]!, level))!() as OrbitRaceState;
+const deal = (level: ActionLevel, n = 0) => orbitCraftPuzzle(craftRow(n, level, ORBIT_CRAFT_EXTRAS[level][n]!), level);
+const start = (level: ActionLevel, n = 0) => orbitStartForPuzzle(deal(level, n))!() as OrbitRaceState;
@@ -29,4 +30,4 @@ export const entry: StdEntry = {
-  rev: ORBIT_REV_RACE,
-  before: 19,
-  parts: ORBIT_RACE_STD_SPEC.parts,
-  spec: ORBIT_RACE_STD_SPEC,
+  rev: ORBIT_REV_CRAFT,
+  before: 20,
+  parts: ORBIT_CRAFT_STD_SPEC.parts,
+  spec: ORBIT_CRAFT_STD_SPEC,
@@ -36,2 +37,2 @@ export const entry: StdEntry = {
-      ORBIT_RACE_BANK[level].slice(0, 2).map((row, n) => {
-        const r = orbitRaceProof(orbitRacePuzzle(row, level), racePlan(start(level, n))!.events);
+      [0, 1].map((n) => {
+        const r = orbitCraftProof(deal(level, n), orbitCraftWitness()[level][n]!.map(tapAt));
@@ -42 +43 @@ export const entry: StdEntry = {
-  idle: () => [{ label: "a rocket nobody launched", score: orbitRaceProof(orbitRacePuzzle(ORBIT_RACE_BANK.normal[0]!, "normal"), []).score }],
+  idle: () => [{ label: "a rocket nobody launched", score: orbitCraftProof(deal("normal"), []).score }],
--- a/scripts/deal-identity-lib.ts
+++ b/scripts/deal-identity-lib.ts
@@ -157 +157 @@ export function digest(value: unknown): string {
- … ePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCal …
+ … ePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "orbitPreCraft", "swingPreRace", "preLogicDec22", "burstPreFusion …
--- a/scripts/orbit-chase-check.ts
+++ b/scripts/orbit-chase-check.ts
@@ -18 +18 @@ import { gunzipSync } from "node:zlib";
-import { ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_OC, orbitXpRev } from "../src/lib/arcade/orbit";
+import { ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_REV_OC, orbitXpRev } from "../src/lib/arcade/orbit";
@@ -133,3 +133,3 @@ setDealPin("orbitPreRace", true);
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_RACE, "5b: LIVE_BANDS lists orbitRev 20");
-  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_RACE}`), "5c: PRACTICE_STAMPS carry orbitRev 20");
-  ok(orbitXpRev(ORBIT_REV_CHASE) && orbitXpRev(ORBIT_REV_RACE) && !orbitXpRev(ORBIT_REV_RACE + 1), "5d: orbitRev 19 (and 20) keeps the expansion's view and features");
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CRAFT, "5b: LIVE_BANDS lists orbitRev 21");
+  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_CRAFT}`), "5c: PRACTICE_STAMPS carry orbitRev 21");
+  ok(orbitXpRev(ORBIT_REV_CHASE) && orbitXpRev(ORBIT_REV_RACE) && orbitXpRev(ORBIT_REV_CRAFT) && !orbitXpRev(ORBIT_REV_CRAFT + 1), "5d: orbitRev 19 (and 20 and 21) keeps the expansion's view and features");
--- a/scripts/orbit-expand-check.ts
+++ b/scripts/orbit-expand-check.ts
@@ -29 +29 @@ import { bandPoints, bandStrict } from "../src/lib/arcade/scoreBands";
-import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
@@ -346 +346 @@ ok(ORBIT_REV_STD === 13, "the arcade standard's stamp is orbitRev 13, the next a
-ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_RACE && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V20_BAND_CURVE) && ORBIT_V13_BAND_CURVE.units.length > 0, "LIVE_BANDS lists the live orbitRev (20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with the race's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_CRAFT && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V20_BAND_CURVE) && ORBIT_V13_BAND_CURVE.units.length > 0, "LIVE_BANDS lists the live orbitRev (21, the bigger craft, after 20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with the race's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
--- a/scripts/orbit-fuel-check.ts
+++ b/scripts/orbit-fuel-check.ts
@@ -34 +34 @@ import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
-import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
@@ -334 +334 @@ const step = (s: OrbitRev3State, input: ArcadeInputEvent | null = null) => orbit
-  ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_RACE && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries the live orbitRev (20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts) and ORBIT_STD_V18 orbitRev 18"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_CRAFT && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries the live orbitRev (21, the bigger craft, after 20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts) and ORBIT_STD_V18 orbitRev 18"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
--- a/scripts/orbit-lost-check.ts
+++ b/scripts/orbit-lost-check.ts
@@ -32 +32 @@ import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
-import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
@@ -356 +356 @@ function judgeFlight(start: OrbitRev3State, label: string): OrbitRev3State {
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_RACE && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS carries orbitRev 20, ORBIT_STD_V18 orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CRAFT && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS carries orbitRev 21, ORBIT_STD_V18 orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
@@ -362 +362 @@ function judgeFlight(start: OrbitRev3State, label: string): OrbitRev3State {
-  ok(/orbitRev=20\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=20 (${PRACTICE_STAMPS["orbit"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok(/orbitRev=21\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=21 (${PRACTICE_STAMPS["orbit"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
--- a/scripts/orbit-overhaul-check.ts
+++ b/scripts/orbit-overhaul-check.ts
@@ -44 +44 @@ import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
-import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on): ORBIT_REV_CHASE; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
+import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on): ORBIT_REV_CHASE; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
@@ -265,2 +265,2 @@ const course = ORBIT_FUEL_BANK[0]!;
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_RACE && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries orbitRev 20 and ORBIT_STD_V18 orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
-  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_RACE}`), "PRACTICE_STAMPS carry orbitRev 20"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CRAFT && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries orbitRev 21 and ORBIT_STD_V18 orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_CRAFT}`), "PRACTICE_STAMPS carry orbitRev 21"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
@@ -752 +752 @@ const popcount = (n: number) => { let c = 0; for (let v = n >>> 0; v; v &= v - 1
-    ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && big.orbitXpRev(ORBIT_REV_CHASE) && big.orbitXpRev(ORBIT_REV_RACE) && !big.orbitXpRev(ORBIT_REV_RACE + 1), "orbitRev 16 to 20 keep the expansion's view, features and corner"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+    ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && big.orbitXpRev(ORBIT_REV_CHASE) && big.orbitXpRev(ORBIT_REV_RACE) && big.orbitXpRev(ORBIT_REV_CRAFT) && !big.orbitXpRev(ORBIT_REV_CRAFT + 1), "orbitRev 16 to 21 keep the expansion's view, features and corner"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
--- a/scripts/orbit-race-check.ts
+++ b/scripts/orbit-race-check.ts
@@ -17,0 +18 @@
+import { orbitCraftCourseForSeed } from "../src/lib/duel/orbitCraftBank.server";
@@ -67,2 +68,2 @@ for (const level of ACTION_LEVELS) {
-  const row = orbitRaceCourseForSeed(p.seed, level);
-  ok(p.orbitRev === 20 && JSON.stringify([p.planets, p.holes, p.extras]) === JSON.stringify([row.p, row.h, row.x]), `rooms: ${level} deals orbitRev 20 on the bank's course for its seed`);
+  const row = orbitCraftCourseForSeed(p.seed, level);
+  ok(p.orbitRev === 21 && JSON.stringify([p.planets, p.holes, p.extras]) === JSON.stringify([row.p, row.h, row.x]), `rooms: ${level} deals orbitRev 21 on the bank's course for its seed`);
--- a/scripts/three-orbit-check.ts
+++ b/scripts/three-orbit-check.ts
@@ -22 +22 @@ import { PerspectiveCamera, Scene, InstancedMesh, Matrix4, Vector3, Mesh, type O
-import { FP, ORBIT_EIGHT, ORBIT_INPUT_TAP, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_TOTAL, orbitLobes } from "../src/lib/arcade/orbit";
+import { FP, ORBIT_EIGHT, ORBIT_INPUT_TAP, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_TOTAL, orbitLobes } from "../src/lib/arcade/orbit";
@@ -217 +217 @@ function sceneBounds(scene: Object3D, s: OrbitRev3State): string[] {
-  ok(/view3d=\{data\?\.orbitRev === ORBIT_REV_CHASE \|\| data\?\.orbitRev === ORBIT_REV_RACE \? "orbit" : undefined\}/.test(readFileSync("src/puzzles/orbit.tsx", "utf8")) && ORBIT_REV_CHASE === 19 && ORBIT_REV_RACE === 20, "4c: the stage asks for Orbit's view only on orbitRev 19 and 20");
+  ok(/view3d=\{data\?\.orbitRev === ORBIT_REV_CHASE \|\| race \? "orbit" : undefined\}/.test(readFileSync("src/puzzles/orbit.tsx", "utf8")) && ORBIT_REV_CHASE === 19 && ORBIT_REV_RACE === 20 && ORBIT_REV_CRAFT === 21, "4c: the stage asks for Orbit's view only on orbitRev 19, 20 and 21");
--- a/scripts/intro-demo-check.ts
+++ b/scripts/intro-demo-check.ts
-import { orbitGame, ORBIT_REV3, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE } from "@/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+import { orbitGame, ORBIT_REV3, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT } from "@/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
-      if (p.type !== "orbit" || (p.orbitRev !== ORBIT_REV3 && p.orbitRev !== ORBIT_REV_RACE && !start)) return orbitGame as unknown as AnyGame;
+      if (p.type !== "orbit" || (p.orbitRev !== ORBIT_REV3 && p.orbitRev !== ORBIT_REV_RACE && p.orbitRev !== ORBIT_REV_CRAFT && !start)) return orbitGame as unknown as AnyGame;
-      if ((p.orbitRev === ORBIT_REV_OC || p.orbitRev === ORBIT_REV_CHASE || p.orbitRev === ORBIT_REV_RACE) && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+      if ((p.orbitRev === ORBIT_REV_OC || p.orbitRev === ORBIT_REV_CHASE || p.orbitRev === ORBIT_REV_RACE || p.orbitRev === ORBIT_REV_CRAFT) && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
```

## Three more lines, not changed: they need Joe's yes

The demo rule in `introDemo.functions.ts` now reads `ORBIT_REV_CRAFT` (21). These name the old one, one line in each check. The end of
each line, its comment, stays as it is.

```diff
--- scripts/orbit-expand-check.ts:356
-  … demo\.puzzle\.orbitRev !== ORBIT_REV_RACE\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 20");
+  … demo\.puzzle\.orbitRev !== ORBIT_REV_CRAFT\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 21");
--- scripts/orbit-fuel-check.ts:342
-  … demo\.puzzle\.orbitRev !== ORBIT_REV_RACE\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 20 (the stamp rooms deal)");
+  … demo\.puzzle\.orbitRev !== ORBIT_REV_CRAFT\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 21 (the stamp rooms deal)");
--- scripts/arcade-tuning-g3-check.ts:556
-  … demo\.puzzle\.orbitRev !== ORBIT_REV_RACE\) return null/.test(src), "Orbit's demo plays only on orbitRev 20, the stamp rooms deal");
+  … demo\.puzzle\.orbitRev !== ORBIT_REV_CRAFT\) return null/.test(src), "Orbit's demo plays only on orbitRev 21, the stamp rooms deal");
```

With them, `orbit-expand-check` and `orbit-fuel-check` pass. `arcade-tuning-g3-check` still fails 13 Grappler lines, as it does on the batch without this work.
