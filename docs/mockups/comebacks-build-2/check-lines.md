# Comebacks build 2: every changed check line (old and new), for Joe's yes

Round 2 (after Joe's review of #767): Joe said yes to every line below except the strategy-demos skip. That section now
holds its replacement (the new lines for Joe's yes). The one other new line is three-tilt-check's view list (at the end).
The 16 px-gap lines in arcade-play-check and arcade-device-bottom-check are unchanged (Joe: one rule for every edge-to-edge
game comes later), so they fail for Top Bins and Home Run now that both fill the slot (portraitFill).

Each existing check this branch changed, as `git diff -U0 origin/main` (`-` the line on main, `+` the line here). New checks (balltrack-logic-check, comebacks2-legacy-check, freekick-v8-check, homerun-v7-check, three-sports-check, turntable-gears-check) are whole new files and not listed. No assertion was deleted or loosened: lines that pin a count move by this branch's four games only; the other changes pin an older era (`setDealPin`) or point a line at the returning game's new stamp.

## `scripts/arcade-help-bands-check.ts`

```diff
@@ -31,0 +32,4 @@ import type { PuzzleType } from "../src/lib/duel/types";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check's
+// Ball Tracker lines are about the arcade marble run, dealt as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/arcade-phone-notes-check.ts`

```diff
@@ -64,0 +65,4 @@ import { pinPreTiltThree } from "../src/lib/duel/d6Normal";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check's
+// Ball Tracker lines are about the arcade marble run, dealt as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/arcade-self-replay-check.ts`

```diff
@@ -28,0 +29,2 @@ import { freekickDealSeedV7 } from "../src/lib/duel/freekickDealV7.server";
+import { freekickDealSeedV8 } from "../src/lib/duel/freekickDealV8.server";
+import { homerunDealSeedV7 } from "../src/lib/duel/homerunDealV7.server";
@@ -1447,0 +1450,6 @@ const GAMES: Game[] = [
+  // Comebacks build 2 (18 Dec 2026): Top Bins freekickRev 8 at Normal and Expert on its proved deal, appended last.
+  { key: "freekick/v8", interval: FREEKICK_CHECKPOINT_INTERVAL, game: freekickGameFor(8, "normal"), checkpoint: freekickCheckpoint, mode: "events", rate: 20, encode: encodeFreekickRun, replay: (seed: number, raw: string) => replayFreekickRun(seed, raw, 8, "normal"), seedFor: (n: number) => freekickDealSeedV8(n, "normal") },
+  { key: "freekick/v8-expert", interval: FREEKICK_CHECKPOINT_INTERVAL, game: freekickGameFor(8, "expert"), checkpoint: freekickCheckpoint, mode: "events", rate: 20, encode: encodeFreekickRun, replay: (seed: number, raw: string) => replayFreekickRun(seed, raw, 8, "expert"), seedFor: (n: number) => freekickDealSeedV8(n, "expert") },
+  // Comebacks build 2 (18 Dec 2026): Home Run homerunRev 7 at Normal and Expert on its proved deal, appended last.
+  { key: "homerun/v7", interval: HOMERUN_CHECKPOINT_INTERVAL, game: homerunGameFor(7, "normal"), checkpoint: homerunCheckpoint, mode: "events", rate: 20, encode: encodeHomerunRun, replay: (seed: number, raw: string) => replayHomerunRun(seed, raw, 7, "normal"), seedFor: (n: number) => homerunDealSeedV7(n, "normal") },
+  { key: "homerun/v7-expert", interval: HOMERUN_CHECKPOINT_INTERVAL, game: homerunGameFor(7, "expert"), checkpoint: homerunCheckpoint, mode: "events", rate: 20, encode: encodeHomerunRun, replay: (seed: number, raw: string) => replayHomerunRun(seed, raw, 7, "expert"), seedFor: (n: number) => homerunDealSeedV7(n, "expert") },
```

## `scripts/arcade-standard-check.ts`

```diff
@@ -123,2 +123,4 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "homerun", field: "homerunRev", rev: 5, batch: "Sports" },
-  { type: "freekick", field: "freekickRev", rev: 6, batch: "Sports" },
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Home Run returns on homerunRev 7 (five parts summing to 200).
+  { type: "homerun", field: "homerunRev", rev: 7, batch: "Sports" },
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins returns on freekickRev 8 (five parts summing to 200).
+  { type: "freekick", field: "freekickRev", rev: 8, batch: "Sports" },
@@ -208,0 +211,4 @@ import { currentEntry, historicalEntries } from "./release-standard";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); its arcade
+// standard entry is the marble run, dealt as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/arcade-standard/freekick.ts`

```diff
@@ -2,5 +2,8 @@
- * arcade-standard-check's entry for `freekick` (Top Bins, freekickRev 5 since 15 Nov 2026: the layered kick, rev 4's
- * drawn shot plus wind, three strike types, the keeper's lean and the jumping wall; Goals 120 full at
- * FREEKICK_V5_CORE_FULL, Targets 40, Skill shots 30, Five in a row 10; see ./entry.ts and docs/arcade-standard/freekick.md).
- * Perfect runs are the oracle's (scripts/freekick-oracle.ts oracleRunV5) on proved freekickRev 5 Normal deal seeds,
- * replayed through the server path: 12 of the 60 at quick depth (spread through the deal), every level's with CHECKS_FULL=1.
+ * arcade-standard-check's entry for `freekick` (Top Bins, freekickRev 8 since 18 Dec 2026, comebacks build 2: the drawn
+ * path, the reading keeper and the short pass; Goals 100 full at 8, Top bins 40, Under the wall 20, Pass and strike 25,
+ * Five in a row 15; see ./entry.ts and docs/arcade-standard/freekick.md). Perfect runs are the exact oracle's
+ * (scripts/freekick-v8-oracle.ts) on proved freekickRev 8 deal seeds, replayed through the server path: 12 of the 60
+ * Normal seeds at quick depth (spread through the deal), every level's with CHECKS_FULL=1.
+ *
+ * Changed on 18 Dec 2026 (comebacks build 2, listed for Joe in the PR): the entry follows the dealt stamp, freekickRev 8.
+ * Rev 6's entry (the layered kick) is in git history; rev 1–7 rounds replay as before (comebacks2-legacy-check).
@@ -9,0 +13 @@ import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine"
+import { freekickStdParts, FREEKICK_REV_7 } from "../../src/lib/arcade/freekick";
@@ -11,20 +15,13 @@ import {
-  freekickGameFor,
-  freekickStdParts,
-  FK_LEVELS,
-  FREEKICK_INPUT_POWER,
-  FREEKICK_INPUT_RANGES_V5,
-  FREEKICK_INPUT_SHOT,
-  FREEKICK_INPUT_STRIKE,
-  FREEKICK_REV_4,
-  FREEKICK_REV_5,
-  FREEKICK_V5_CORE_FULL,
-  FREEKICK_V5_CORE_MAX,
-  FREEKICK_V5_STD_SPEC,
-  FREEKICK_V6_STD_SPEC,
-  FREEKICK_REV_6,
-  type FkLevel,
-  type FreekickState,
-} from "../../src/lib/arcade/freekick";
-import { FREEKICK_DEAL_V6 } from "../../src/lib/duel/freekickDealV6.server";
-import { oracleRunV5 } from "../freekick-oracle";
-import { storedScoreFkV5 } from "../freekick-layered-deal";
+  FK8_INPUT_SHOT,
+  FK8_LEVELS,
+  FREEKICK_INPUT_RANGES_V8,
+  FREEKICK_REV_8,
+  FREEKICK_V8_CORE_FULL,
+  FREEKICK_V8_STD_SPEC,
+  freekickGameV8,
+  type Fk8Level,
+  type Fk8State,
+} from "../../src/lib/arcade/freekickV8";
+import { FREEKICK_DEAL_V8 } from "../../src/lib/duel/freekickDealV8.server";
+import { fk8OracleRun } from "../freekick-v8-oracle";
+import { storedScoreFk8 } from "../freekick-v8-deal";
@@ -34,2 +31 @@ const FULL = process.env["CHECKS_FULL"] === "1";
-// Changed with Joe's approval, 16 Nov 2026 (Top Bins Normal eased): the entry follows the dealt stamp, freekickRev 6, on its own proved deal (rev 5's parts are the same).
-const normal = FREEKICK_DEAL_V6.normal;
+const normal = FREEKICK_DEAL_V8.normal;
@@ -37 +33,2 @@ const seeds = FULL ? [...normal] : normal.filter((_, i) => i % 5 === 0);
-const game = freekickGameFor(FREEKICK_REV_6);
+const game = freekickGameV8("normal");
+const parts = (s: Fk8State) => freekickStdParts(s as never);
@@ -39 +36 @@ const game = freekickGameFor(FREEKICK_REV_6);
-function replayed(seed: number, events: ArcadeInputEvent[], label: string, level: FkLevel = "normal"): StdRun {
+function replayed(seed: number, events: ArcadeInputEvent[], label: string, level: Fk8Level = "normal"): StdRun {
@@ -41,2 +38,2 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
-  const score = storedScoreFkV5(seed, events, level, FREEKICK_REV_6);
-  const g = freekickGameFor(FREEKICK_REV_6, level);
+  const score = storedScoreFk8(seed, events, level);
+  const g = freekickGameV8(level);
@@ -46,2 +43,2 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
-  const parts = freekickStdParts(s) ?? [];
-  return { label, score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
+  const list = parts(s) ?? [];
+  return { label, score, parts: Object.fromEntries(list.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(list.map((p) => [p.key, p.max])) };
@@ -50 +47 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
-const base = (over: Partial<FreekickState>): FreekickState => ({ ...game.init(normal[0]!), acted: 1, ...over });
+const base = (over: Partial<Fk8State>): Fk8State => ({ ...game.init(normal[0]!), acted: 1, ...over });
@@ -55,3 +52,3 @@ export const entry: StdEntry = {
-  rev: FREEKICK_REV_6,
-  before: FREEKICK_REV_5,
-  parts: FREEKICK_V6_STD_SPEC.parts,
+  rev: FREEKICK_REV_8,
+  before: FREEKICK_REV_7,
+  parts: FREEKICK_V8_STD_SPEC.parts,
@@ -61,2 +58,2 @@ export const entry: StdEntry = {
-    ...seeds.map((seed) => replayed(seed, oracleRunV5(seed, "normal", FREEKICK_REV_6), `the oracle on freekickRev 6 Normal deal seed ${seed}`)),
-    ...(FULL ? FK_LEVELS.filter((l) => l !== "normal").flatMap((l) => FREEKICK_DEAL_V6[l].map((seed) => replayed(seed, oracleRunV5(seed, l, FREEKICK_REV_6), `the oracle on freekickRev 6 ${l} seed ${seed}`, l))) : []),
+    ...seeds.map((seed) => replayed(seed, fk8OracleRun(seed, "normal").events, `the oracle on freekickRev 8 Normal deal seed ${seed}`)),
+    ...(FULL ? FK8_LEVELS.filter((l) => l !== "normal").flatMap((l) => FREEKICK_DEAL_V8[l].map((seed) => replayed(seed, fk8OracleRun(seed, l).events, `the oracle on freekickRev 8 ${l} seed ${seed}`, l))) : []),
@@ -66,4 +63,2 @@ export const entry: StdEntry = {
-    // A straight drive along the grass at the wall's middle, struck at once (the meter at its bottom): it scores nothing.
-    recordInput(events, { t: 40, k: FREEKICK_INPUT_SHOT, a: 0, b: 11, c: 0, d: 1 }, FREEKICK_INPUT_RANGES_V5);
-    recordInput(events, { t: 41, k: FREEKICK_INPUT_POWER, a: 0, b: 0, c: 0, d: 0 }, FREEKICK_INPUT_RANGES_V5);
-    recordInput(events, { t: 42, k: FREEKICK_INPUT_STRIKE, a: 0, b: 0, c: 0, d: 0 }, FREEKICK_INPUT_RANGES_V5);
+    // A line that ends on the grass at the ball's feet (no length), drawn on the first aiming tick: it scores nothing.
+    recordInput(events, { t: 41, k: FK8_INPUT_SHOT, a: 0, b: 0, c: 0, d: 0 }, FREEKICK_INPUT_RANGES_V8);
@@ -73 +68 @@ export const entry: StdEntry = {
-  core: { fullAt: FREEKICK_V5_CORE_FULL, at: (v) => base({ units: v }), parts: freekickStdParts },
+  core: { fullAt: FREEKICK_V8_CORE_FULL, at: (v) => base({ goals: v, units: v }), parts: (s) => parts(s) },
@@ -75,8 +70,8 @@ export const entry: StdEntry = {
-    const p = (s: FreekickState, k: string) => freekickStdParts(s)!.find((x) => x.key === k)!.points;
-    for (let t = 0; t <= 4; t++) ok(p(base({ targets: t }), "targets") === 10 * t, `${t} targets → ${10 * t}`);
-    for (let c = 0; c <= 11; c++) ok(p(base({ skill: c }), "skill") === Math.min(30, 3 * c), `${c} skill shots → ${Math.min(30, 3 * c)}`);
-    ok(p(base({ best: 4 }), "streak") === 0 && p(base({ best: 5 }), "streak") === 10 && p(base({ best: 10 }), "streak") === 10, "five in a row: 10 once, from five");
-    // Changed with Joe's approval, 16 Nov 2026 (Top Bins Normal eased): the dealt stamp is 6, its parts rev 5's exactly.
-    ok(base({}).freekickRev === FREEKICK_REV_6 && FREEKICK_V6_STD_SPEC.parts.map((x) => `${x.key}:${x.max}`).join() === FREEKICK_V5_STD_SPEC.parts.map((x) => `${x.key}:${x.max}`).join() && FREEKICK_V6_STD_SPEC.parts.map((x) => `${x.key}:${x.max}`).join() === "core:120,targets:40,skill:30,streak:10", "freekickRev 6's parts are rev 5's (120 + 40 + 30 + 10)");
-    ok(p(base({ goals: 10, units: 1300 }), "core") === FREEKICK_V5_CORE_MAX && p(base({ goals: 9, units: FREEKICK_V5_CORE_FULL }), "core") === FREEKICK_V5_CORE_MAX, `the core is full at ${FREEKICK_V5_CORE_FULL} units`);
-    ok(p(base({ goals: 6, units: 700, skill: 6, targets: 3, best: 6 }), "core") === p(base({ goals: 6, units: 700 }), "core"), "the features never cost core");
+    const p = (s: Fk8State, k: string) => parts(s)!.find((x) => x.key === k)!.points;
+    for (let t = 0; t <= 6; t++) ok(p(base({ targets: t }), "targets") === Math.min(40, 10 * t), `${t} top bins → ${Math.min(40, 10 * t)}`);
+    for (let c = 0; c <= 6; c++) ok(p(base({ curled: c }), "under") === Math.min(20, 5 * c), `${c} goals under the wall → ${Math.min(20, 5 * c)}`);
+    for (let g = 0; g <= 7; g++) ok(p(base({ passGoals: g }), "pass") === Math.min(25, 5 * g), `${g} pass goals → ${Math.min(25, 5 * g)}`);
+    ok(p(base({ best: 4 }), "streak") === 0 && p(base({ best: 5 }), "streak") === 15 && p(base({ best: 10 }), "streak") === 15, "five in a row: 15 once, from five");
+    ok(base({}).freekickRev === FREEKICK_REV_8 && FREEKICK_V8_STD_SPEC.parts.map((x) => `${x.key}:${x.max}`).join() === "core:100,targets:40,under:20,pass:25,streak:15", "freekickRev 8's parts (100 + 40 + 20 + 25 + 15)");
+    ok(p(base({ goals: 10, units: 10 }), "core") === 100 && p(base({ goals: 8, units: 8 }), "core") === 100 && p(base({ goals: 7, units: 7 }), "core") === 87, "the core is full at 8 goals");
+    ok(p(base({ goals: 6, units: 6, curled: 3, targets: 3, passGoals: 4, best: 6 }), "core") === p(base({ goals: 6, units: 6 }), "core"), "the features never cost core");
```

## `scripts/arcade-standard/homerun.ts`

```diff
@@ -2,5 +2,10 @@
- * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 5 since 15 Nov 2026, the innings; rev 4 dealt 3 Nov
- * 2026, rev 1 the stamp it was born on; see ./entry.ts and docs/arcade-standard/homerun.md). Perfect runs are the
- * flawless batter's (scripts/homerun-oracle.ts oracleRunV5: Power, every pitch in the zone met on its arrival tick and
- * hit straightaway over the fence, every ball left alone) on rev 5's proved Normal deal, replayed through the server
- * path; at quick depth 24 of the 120 (spread through the deal), at full depth all of them and every level's.
+ * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 7 since 18 Dec 2026, comebacks build 2: the grown
+ * ball, a shift per batter with lit gaps, five parts; rev 5 the innings of 15 Nov 2026; see ./entry.ts and
+ * docs/arcade-standard/homerun.md). Perfect runs are the flawless batter's (scripts/homerun-v7-oracle.ts oracleRunV7:
+ * every ball left alone, every pitch in the zone met on its arrival tick, aimed for home runs and lit gaps) on rev 7's
+ * proved Normal deal, replayed through the server path; at quick depth 24 of the 120 (spread through the deal), at full
+ * depth all of them and every level's.
+ *
+ * Changed on 18 Dec 2026 (comebacks build 2, listed for Joe in the PR): the entry follows the dealt stamp, homerunRev 7.
+ * Rev 5's entry (the innings) is in git history; rev 1–6 rounds replay as before (comebacks2-legacy-check,
+ * homerun-innings-check).
@@ -10,5 +15,5 @@ import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine"
-import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V5, HOMERUN_REV_5, HOMERUN_STD_SPEC_V5, type HomerunState } from "../../src/lib/arcade/homerun";
-import { hr5InitInn, HR_LEVELS, HR5_INPUT_MODE, HR5_INPUT_SWING, HR5_RUNS_FULL, type Hr5Hit } from "../../src/lib/arcade/homerunInnings";
-import { HOMERUN_DEAL_V5 } from "../../src/lib/duel/homerunDealV5.server";
-import { oracleRunV5, playLogV5 } from "../homerun-oracle";
-import { storedScoreV5 } from "../homerun-innings-deal";
+import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V5, HOMERUN_REV_7, HOMERUN_STD_SPEC_V7, type HomerunState } from "../../src/lib/arcade/homerun";
+import { hr5InitInn, HR_LEVELS, HR5_INPUT_MODE, HR5_INPUT_SWING, HR7_RUNS_FULL, type Hr5Hit } from "../../src/lib/arcade/homerunInnings";
+import { HOMERUN_DEAL_V7 } from "../../src/lib/duel/homerunDealV7.server";
+import { oracleRunV7, playLogV7 } from "../homerun-v7-oracle";
+import { storedScoreV7 } from "../homerun-v7-deal";
@@ -18,3 +23,3 @@ const FULL = process.env["CHECKS_FULL"] === "1";
-const REV = HOMERUN_REV_5;
-const game = homerunGameFor(REV);
-const normal = HOMERUN_DEAL_V5.normal;
+const REV = HOMERUN_REV_7;
+const game = homerunGameFor(REV, "normal");
+const normal = HOMERUN_DEAL_V7.normal;
@@ -25,2 +30,2 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
-  const score = storedScoreV5(seed, events, level);
-  const parts = homerunStdParts(playLogV5(seed, events, level)) ?? [];
+  const score = storedScoreV7(seed, events, level);
+  const parts = homerunStdParts(playLogV7(seed, events, level)) ?? [];
@@ -29,0 +35,6 @@ function replayed(seed: number, events: ArcadeInputEvent[], label: string, level
+const oracle = (seed: number, level: (typeof HR_LEVELS)[number]) => {
+  const log = oracleRunV7(seed, level);
+  if (!log) throw new Error(`the flawless batter found no 200 on rev-7 ${level} seed ${seed}`);
+  return log;
+};
+
@@ -35 +46 @@ const base = (over: Partial<ReturnType<typeof hr5InitInn>>): HomerunState => {
-const homer = (n: number): Hr5Hit[] => Array.from({ length: n }, (_, i) => ({ i, out: 9, st: 1, aim: 0, m: 1, dt: 0, q: 1000, feet: 450, spray: 0, at: 1, rel: 1, c: -1, runs: 1, bases: 0, perfect: true }));
+const homer = (n: number): Hr5Hit[] => Array.from({ length: n }, (_, i) => ({ i, out: 9, st: 1, aim: 0, m: 1, dt: 0, q: 1000, feet: 450, spray: 0, at: 1, rel: 1, c: -1, runs: 1, bases: 0, perfect: true, fb: i, gap: false }));
@@ -41,2 +52,2 @@ export const entry: StdEntry = {
-  before: 4,
-  parts: HOMERUN_STD_SPEC_V5.parts,
+  before: 6,
+  parts: HOMERUN_STD_SPEC_V7.parts,
@@ -46,2 +57,2 @@ export const entry: StdEntry = {
-    ...seeds.map((seed) => replayed(seed, oracleRunV5(seed, "normal"), `the flawless batter on rev-5 Normal deal seed ${seed}`)),
-    ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN_DEAL_V5[l].map((seed) => replayed(seed, oracleRunV5(seed, l), `the flawless batter on rev-5 ${l} seed ${seed}`, l))) : []),
+    ...seeds.map((seed) => replayed(seed, oracle(seed, "normal"), `the flawless batter on rev-7 Normal deal seed ${seed}`)),
+    ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN_DEAL_V7[l].map((seed) => replayed(seed, oracle(seed, l), `the flawless batter on rev-7 ${l} seed ${seed}`, l))) : []),
@@ -60 +71 @@ export const entry: StdEntry = {
-  core: { fullAt: HR5_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
+  core: { fullAt: HR7_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
@@ -63,8 +74,10 @@ export const entry: StdEntry = {
-    for (let h = 0; h <= 12; h++) ok(p(base({ hits: homer(h) }), "homers") === Math.min(40, 4 * h), `${h} home runs → ${Math.min(40, 4 * h)}`);
-    for (let n = 0; n <= 12; n++) ok(p(base({ best: n }), "streak") === Math.min(40, 4 * n), `a best perfect run of ${n} → ${Math.min(40, 4 * n)}`);
-    for (let n = 0; n <= 7; n++) ok(p(base({ eye: n }), "eye") === Math.min(20, 4 * n), `${n} balls left alone → ${Math.min(20, 4 * n)}`);
-    ok(p(base({ eye: 6, chased: 3 }), "eye") === 12, "6 balls left alone less 3 chased → 12");
-    ok(p(base({ eye: 1, chased: 4 }), "eye") === 0, "more chased than left alone → 0, never below");
-    ok(game.score(base({ runs: HR5_RUNS_FULL, hits: homer(10), best: 10, eye: 5 })) === 200, `${HR5_RUNS_FULL} runs, 10 home runs, 10 perfect in a row and 5 balls left alone → 200`);
-    ok(game.score(base({ runs: HR5_RUNS_FULL - 1, hits: homer(10), best: 10, eye: 5 })) < 200, "a run short of the full core is short of 200");
-    ok(base({}).rev === REV, "the dealt game's state carries homerunRev 5");
+    ok(HOMERUN_STD_SPEC_V7.parts.map((x) => `${x.key}:${x.max}`).join() === "core:100,homers:30,gaps:30,eye:20,perfect:20", "homerunRev 7's parts (100 + 30 + 30 + 20 + 20)");
+    for (let h = 0; h <= 5; h++) ok(p(base({ hits: homer(h) }), "homers") === Math.min(30, 10 * h), `${h} home runs → ${Math.min(30, 10 * h)}`);
+    for (let n = 0; n <= 7; n++) ok(p(base({ gaps: n }), "gaps") === Math.min(30, 6 * n), `${n} gap hits → ${Math.min(30, 6 * n)}`);
+    for (let n = 0; n <= 7; n++) ok(p(base({ eye: n }), "eye") === Math.min(20, 4 * n), `${n} balls taken → ${Math.min(20, 4 * n)}`);
+    for (let n = 0; n <= 6; n++) ok(p(base({ phits: n }), "perfect") === Math.min(20, 5 * n), `${n} perfect hits → ${Math.min(20, 5 * n)}`);
+    ok(p(base({ runs: 10 }), "core") === 100 && p(base({ runs: 9 }), "core") === 90, "the core is full at 10 runs");
+    ok(p(base({ runs: 6, hits: homer(3), gaps: 5, eye: 5, phits: 4 }), "core") === p(base({ runs: 6 }), "core"), "the features never cost core");
+    ok(game.score(base({ runs: HR7_RUNS_FULL, hits: homer(3), gaps: 5, eye: 5, phits: 4 })) === 200, `${HR7_RUNS_FULL} runs, 3 home runs, 5 gap hits, 5 balls taken and 4 perfect hits → 200`);
+    ok(game.score(base({ runs: HR7_RUNS_FULL - 1, hits: homer(3), gaps: 5, eye: 5, phits: 4 })) < 200, "a run short of the full core is short of 200");
+    ok(base({}).rev === REV && base({}).inn!.level === "normal7", "the dealt game's state carries homerunRev 7 on its own Normal");
```

## `scripts/balltrack-levels-check.ts`

```diff
@@ -47,0 +48,4 @@ import { pinPreBalltrackD6 } from "../src/lib/duel/d6Normal";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check is
+// about the arcade marble run, so it deals it as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/category-pool-check.ts`

```diff
@@ -78 +78 @@ expect("bomb", "attention", false);
-const POOL: Record<string, number> = { word: 8, number: 6, speed: 6, attention: 4, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
+const POOL: Record<string, number> = { word: 8, number: 6, speed: 6, attention: 4, pattern: 9, logic: 15, arcade: ACTIVE_ARCADE_GAMES.length };
@@ -83 +83,7 @@ expect("alleyroll", "arcade", true);
-for (const type of ["homerun", "freekick", "balltrack", "pyramid"] as const) expect(type, "arcade", true);
+for (const type of ["pyramid"] as const) expect(type, "arcade", true);
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins is back in Arcade (freekickRev 8).
+expect("freekick", "arcade", false);
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Home Run is back in Arcade (homerunRev 7).
+expect("homerun", "arcade", false);
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker is back as a Logic puzzle (btRev 11).
+expect("balltrack", "logic", false);
@@ -101,2 +107,4 @@ if (ACTIVE_PUZZLE_TYPES.length !== WANT_ACTIVE) fail(`${ACTIVE_PUZZLE_TYPES.leng
-if (ACTIVE_ARCADE_GAMES.length !== 28) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 28`);
-if (ACTIVE_PUZZLE_TYPES.length !== 74) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 74`);
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins back in Arcade (28 → 29), Home Run back in Arcade (29 → 30).
+if (ACTIVE_ARCADE_GAMES.length !== 30) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 30`);
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker back as a Logic puzzle (74 → 75), Turntable back in Pattern (75 → 76), Top Bins back in Arcade (76 → 77), Home Run back in Arcade (77 → 78).
+if (ACTIVE_PUZZLE_TYPES.length !== 78) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 78`);
```

## `scripts/d6-sports-levels-check.ts`

```diff
@@ -30,0 +31,6 @@ import { pinPreD6Levels } from "../src/lib/duel/d6Normal";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Top Bins on freekickRev 8 (freekick-v8-check); this check's
+// Top Bins lines are about the earlier stamps, dealt as rooms did before.
+setDealPin("freekickPreV8", true);
+// The same for Home Run on homerunRev 7 (homerun-v7-check).
+setDealPin("homerunPreV7", true);
```

## `scripts/d6-strategy-levels-check.ts`

```diff
@@ -64,0 +65,4 @@ import { replayedBtD6 } from "./balltrack-d6-deal";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check is
+// about the arcade marble run, so it deals it as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/e6-check.ts`

```diff
@@ -112,0 +113,4 @@ import { decodeInputEvents } from "../src/lib/arcade/engine";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check's
+// Ball Tracker lines are about the arcade marble run, dealt as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/freekick-check.ts`

```diff
@@ -167,0 +168,4 @@ import { playRev1, type FkLegacyRun } from "./freekick-legacy-record";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Top Bins on freekickRev 8 (freekick-v8-check); this check's
+// Top Bins lines are about the earlier stamps, dealt as rooms did before.
+setDealPin("freekickPreV8", true);
```

## `scripts/freekick-layered-check.ts`

```diff
@@ -72,0 +73,4 @@ import { botV5, randomBotV5 } from "./arcade-skill-bands/bots/freekick";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Top Bins on freekickRev 8 (freekick-v8-check); this check's
+// Top Bins lines are about the earlier stamps, dealt as rooms did before.
+setDealPin("freekickPreV8", true);
```

## `scripts/haptics-check.tsx`

```diff
@@ -578,0 +579,2 @@ const CALL_SITES: Record<string, Record<string, number>> = {
+ * Changed 18 Dec 2026 (comebacks build 2, listed for Joe's yes): Top Bins' freekickRev 8 goal feels success as the older
+ * rounds' goal does (its own sound path, gameSounds' fk8Sound): success 16 → 17.
@@ -580 +582 @@ const CALL_SITES: Record<string, Record<string, number>> = {
-const FEEL = { success: 16, error: 3, impact: 24, tick: 5, go: 1, celebrate: 2 };
+const FEEL = { success: 17, error: 3, impact: 24, tick: 5, go: 1, celebrate: 2 };
```

## `scripts/home-run-top-bins-demos-check.ts`

```diff
@@ -23,0 +24,6 @@ import { DEMO_GAMES, DEMOS_FIXTURE, demoMoments, exampleDeal, serverReplay, type
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Top Bins on freekickRev 8; the stored demos are rev 6's,
+// so this check reads them in the era they were recorded in (the rev-8 intro plays no stored demo).
+setDealPin("freekickPreV8", true);
+// The same for Home Run on homerunRev 7 (homerun-v7-check).
+setDealPin("homerunPreV7", true);
```

## `scripts/homerun-check.ts`

```diff
@@ -107,0 +108,4 @@ import { oracleRun, playLog } from "./homerun-oracle";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Home Run on homerunRev 7 (homerun-v7-check); this check's
+// deal lines are about the earlier stamps, dealt as rooms did before.
+setDealPin("homerunPreV7", true);
```

## `scripts/homerun-innings-check.ts`

```diff
@@ -53,0 +54,4 @@ import { botV5, randomBotV5 } from "./arcade-skill-bands/bots/homerun";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Home Run on homerunRev 7 (homerun-v7-check); this check's
+// deal lines are about the earlier stamps, dealt as rooms did before.
+setDealPin("homerunPreV7", true);
```

## `scripts/intro-demo-check.ts`

```diff
@@ -65,0 +66,4 @@ import { clashVariantOf, colourClashGameFor } from "@/lib/arcade/colourClash";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check's
+// Ball Tracker lines are about the arcade marble run, dealt as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/overcharge-o3-check.ts`

```diff
@@ -47,0 +48,4 @@ import { Human } from "./arcade-skill-bands/human";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check's
+// Ball Tracker lines are about the arcade marble run, dealt as rooms did before.
+setDealPin("balltrackPreLogic", true);
@@ -212 +216,3 @@ for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type)))
-  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): practice deals Ball Tracker's Logic puzzle (btRev 11) now.
+  const practiceRev = c.type === "balltrack" ? 11 : c.rev;
+  ok(new RegExp(`${c.field}=${practiceRev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
```

## `scripts/partial-credit-check.ts`

```diff
@@ -46,0 +47 @@ import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -52,0 +54,2 @@ const priorNumber = pinPreNumberRedesign(true);
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): this check proves ringsRev 4's deals, so it deals as before the gear train.
+setDealPin("ringsPreGears", true);
```

## `scripts/practice-goals-check.ts`

```diff
@@ -80,0 +81,2 @@ import type { PuzzleType } from "../src/lib/duel/types";
+import { BTL_FULL_BY_MS, BTL_STD } from "../src/lib/duel/ballTrackLogic";
+import { GEAR_FULL_BY_MS, GEAR_STD } from "../src/lib/duel/ringsGear";
@@ -167 +169 @@ const SPEED_RULES: Partial<Record<PuzzleType, { speed: number; fullByS: number;
-  rings: { speed: PATTERN_STD.rings.speed, fullByS: PATTERN_STD.rings.fullByS, bonus: PATTERN_STD.rings.par ?? -1 },
+  rings: { speed: GEAR_STD.speed, fullByS: GEAR_FULL_BY_MS / 1000, bonus: GEAR_STD.par }, // ringsRev 5, the gear train (comebacks build 2, 18 Dec 2026)
@@ -185,0 +188,2 @@ const SPEED_RULES: Partial<Record<PuzzleType, { speed: number; fullByS: number;
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker btRev 11 (speed 15 by 30 s; par 25 + first Go 10).
+  balltrack: { speed: BTL_STD.speed, fullByS: BTL_FULL_BY_MS / 1000, bonus: BTL_STD.par + BTL_STD.firstGo },
```

## `scripts/practice-switch-check.ts`

```diff
@@ -77 +77,2 @@ check(NEW_IDS.every((t) => ARCADE_GROUPS.some((g) => g.games.includes(t))), "the
-for (const retired of ["homerun", "freekick", "pyramid", "balltrack"])
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins is live again (freekickRev 8), so it leaves this list.
+for (const retired of ["pyramid"])
@@ -78,0 +80,2 @@ for (const retired of ["homerun", "freekick", "pyramid", "balltrack"])
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker is back as a Logic puzzle, live and in no arcade group.
+check(!grouped.some((t) => t === "balltrack") && (ACTIVE_PUZZLE_TYPES as readonly string[]).includes("balltrack"), "balltrack is live as a Logic puzzle, in no arcade shelf");
@@ -85 +88,2 @@ const BRIEF: Record<string, string[]> = {
-  sports: ["Crazy Golf", "Cue Ball", "Curl Champ", "Apex"],
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins back in Sports.
+  sports: ["Crazy Golf", "Cue Ball", "Curl Champ", "Home Run", "Top Bins", "Apex"],
```

## `scripts/replay-check.ts`

```diff
@@ -162 +162,3 @@ for (const type of REPLAY_TYPES) {
-  const live = stamps(generatePuzzle(type as PuzzleType));
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11, no engine run);
+  // its engine replays the arcade run, last dealt with `balltrackPreLogic`.
+  const live = stamps(generatePuzzle(type as PuzzleType, {}, type === "balltrack" ? { pins: ["balltrackPreLogic"] } : undefined));
```

## `scripts/retirement-check.ts`

```diff
@@ -2 +2 @@
- * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 30 in RETIRED_TYPES
+ * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 26 in RETIRED_TYPES
@@ -6 +6 @@
- *  1. The switch: 30 retired games (including both groups of nine); isPlayable says no to each and yes to the 74
+ *  1. The switch: 26 retired games (including both groups of nine); isPlayable says no to each and yes to the 78
@@ -11 +11 @@
- *  3. Counting: the star total is every live game × 3 (222), a retired game's star never counts, and every gem
+ *  3. Counting: the star total is every live game × 3 (234), a retired game's star never counts, and every gem
@@ -18 +18 @@
- *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 30 and 222; the star total and the badge
+ *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 26 and 234; the star total and the badge
@@ -57 +57,2 @@ function check(cond: unknown, label: string): void {
-const NINE = ["stroop", "tiles", "rings", "lightsout", "stopwatch", "slice", "alleyroll", "bintoss", "bullseye"];
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Turntable back as the gear train (ringsRev 5), so it leaves the nine.
+const NINE = ["stroop", "tiles", "lightsout", "stopwatch", "slice", "alleyroll", "bintoss", "bullseye"];
@@ -59 +60,2 @@ const EARLIER = ["rooftop", "swerve", "dual", "steady", "hotfloor", "dig", "junc
-const REDESIGN = ["symscan", "countup", "equation", "measure", "codeword", "homerun", "freekick", "balltrack", "pyramid"];
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker back as a Logic puzzle, so it leaves the redesign's list.
+const REDESIGN = ["symscan", "countup", "equation", "measure", "codeword", "pyramid"]; // Top Bins and Home Run came back (comebacks build 2, 18 Dec 2026)
@@ -63 +65 @@ const retired = [...RETIRED_TYPES] as string[];
-check(retired.length === 30 && [...NINE, ...EARLIER, ...REDESIGN].every((t) => RETIRED_TYPES.has(t as never)), `30 retired games, including both groups of nine (${retired.length})`);
+check(retired.length === 26 && [...NINE, ...EARLIER, ...REDESIGN].every((t) => RETIRED_TYPES.has(t as never)), `26 retired games, including both groups of nine (${retired.length})`);
@@ -65 +67 @@ check(retired.every((t) => !isPlayable(t)) && ACTIVE_PUZZLE_TYPES.every((t) => i
-check(ACTIVE_PUZZLE_TYPES.length === 74 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `74 live games (${ACTIVE_PUZZLE_TYPES.length})`);
+check(ACTIVE_PUZZLE_TYPES.length === 78 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `78 live games (${ACTIVE_PUZZLE_TYPES.length})`);
@@ -69 +71,2 @@ check(arcadeRetired.length === 0, `no retired game among the active arcade games
-check(["slice", "alleyroll", "bintoss", "bullseye", "balltrack", "homerun", "freekick", "pyramid"].every((t) => (RETIRED_ARCADE_GAMES as readonly string[]).includes(t as never)), "both groups of four retired arcade games are in RETIRED_ARCADE_GAMES");
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins is a live arcade world again, so it leaves this list.
+check(["slice", "alleyroll", "bintoss", "bullseye", "balltrack", "pyramid"].every((t) => (RETIRED_ARCADE_GAMES as readonly string[]).includes(t as never)), "both groups of four retired arcade games (less Top Bins and Home Run) are in RETIRED_ARCADE_GAMES");
@@ -103 +106 @@ check(retiredClosed({ kind: "challenge", puzzles_public: [{ type: "stopwatch" }]
-check(retiredClosed({ kind: "daily_archive", puzzles_public: [{ type: "rings" }] as any }) && !retiredClosed({ kind: "daily_puzzle", puzzles_public: [{ type: "rings" }] as any }), "an archive replay holding one is closed; the day's own Daily is not touched");
+check(retiredClosed({ kind: "daily_archive", puzzles_public: [{ type: "tiles" }] as any }) && !retiredClosed({ kind: "daily_puzzle", puzzles_public: [{ type: "tiles" }] as any }), "an archive replay holding one is closed; the day's own Daily is not touched");
@@ -116 +119 @@ check(looks.games.every((g) => isPlayable(g.game)), "Customise offers no retired
-check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 222, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
+check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 234, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
@@ -123 +126 @@ check(mirror.starTotal === STAR_TOTAL_MAX && mirror.retired.join() === [...retir
-const migration = readFileSync("supabase/migrations/20261216090000_consolidated_retirements.sql", "utf8");
+const migration = readFileSync("supabase/migrations/20261218090000_comebacks_build_2.sql", "utf8");
@@ -185 +188 @@ if (!postgresBin()) {
-    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "30:222", "the mirror holds 30 games and 222 stars");
+    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "26:234", "the mirror holds 26 games and 234 stars");
@@ -189 +192 @@ if (!postgresBin()) {
-    // 221 live stars and one on a retired game (Gradient), and a completed challenge on each.
+    // 233 live stars and one on a retired game (Gradient), and a completed challenge on each.
@@ -196 +199 @@ if (!postgresBin()) {
-    check(q(`SELECT public.practice_star_total('${U}');`) === "221", "the star total leaves the retired game's star out (221 of 222)");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "233", "the star total leaves the retired game's star out (233 of 234)");
@@ -198 +201 @@ if (!postgresBin()) {
-    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "221 live stars unlock Obsidian, not Diamond");
+    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "233 live stars unlock Obsidian, not Diamond");
@@ -201 +204 @@ if (!postgresBin()) {
-    check(q(`SELECT public.practice_star_total('${U}');`) === "222" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "234" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
@@ -203 +206 @@ if (!postgresBin()) {
-    check(/"stars": 222/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
+    check(/"stars": 234/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
@@ -205,3 +208,3 @@ if (!postgresBin()) {
-    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 225);`) === "t", "the server's sync changes the mirror");
-    check(q(`SELECT public.practice_star_total('${U}');`) === "223", "bring-back: the restored game's star counts again");
-    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 225);`) === "f", "the sync writes only when the list changed");
+    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 237);`) === "t", "the server's sync changes the mirror");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "235", "bring-back: the restored game's star counts again");
+    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 237);`) === "f", "the sync writes only when the list changed");
```

## `scripts/reveal-score-check.tsx`

```diff
@@ -33,0 +34,2 @@ import { REMOVED_PUZZLE_TYPES, scoreStoredRound } from "@/lib/duel/removedGames"
+import { setDealPin } from "@/lib/duel/dealEra";
+import { BT_REV_LOGIC } from "@/lib/duel/ballTrackLogic";
@@ -133 +135,10 @@ for (const type of [...ACTIVE_PUZZLE_TYPES, ...RETIRED_PUZZLE_TYPES]) {
-      puzzle = generatePuzzle(type);
+      // Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11, on the
+      // puzzle scoring standard, no arcade breakdown); every other Ball Tracker sample is the arcade marble run as
+      // rooms dealt it before, so its arcade breakdown stays checked.
+      const preLogic = type === "balltrack" && i % 2 === 1;
+      if (preLogic) setDealPin("balltrackPreLogic", true);
+      try {
+        puzzle = generatePuzzle(type);
+      } finally {
+        if (preLogic) setDealPin("balltrackPreLogic", false);
+      }
@@ -167 +178,2 @@ for (const type of [...ACTIVE_PUZZLE_TYPES, ...RETIRED_PUZZLE_TYPES]) {
-      if (ARCADE_REVEAL_TYPES.includes(type)) {
+      const logicBallTrack = type === "balltrack" && ((puzzle as { btRev?: number }).btRev ?? 0) >= BT_REV_LOGIC;
+      if (ARCADE_REVEAL_TYPES.includes(type) && !logicBallTrack) {
```

## `scripts/scoring-targets-check.ts`

```diff
@@ -133 +133,2 @@ for (const [type, live] of Object.entries(LIVE_BANDS) as [LiveBandGame, (typeof
-  const dealt = (generatePuzzle(type as PuzzleType) as unknown as Record<string, unknown>)[live.field];
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker's live band is the arcade run's, dealt with `balltrackPreLogic`.
+  const dealt = (generatePuzzle(type as PuzzleType, {}, type === "balltrack" ? { pins: ["balltrackPreLogic"] } : undefined) as unknown as Record<string, unknown>)[live.field];
```

## `scripts/six-game-scoring-check.ts`

```diff
@@ -23,0 +24,4 @@ import { BALL_TRACK_BANK } from "../src/lib/duel/ballTrackBank.server";
+import { setDealPin } from "../src/lib/duel/dealEra";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check is
+// about the arcade marble run, so it deals it as rooms did before.
+setDealPin("balltrackPreLogic", true);
```

## `scripts/sound-review-fixes-check.ts`

```diff
@@ -30,0 +31 @@ import type { PuzzleType } from "../src/lib/duel/types";
+import { RETIRED_ARCADE_GAMES } from "../src/lib/arcade/arcadeFxGames.renderer";
@@ -45 +46,3 @@ const live = (g: string) => games.has(g) && !RETIRED_TYPES.has(g as PuzzleType);
-const isArcade = (slot: string) => puzzleInfo(prefixOf(slot) as PuzzleType).category === "arcade";
+// Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker is a Logic puzzle now, but its arcade engine (btRev 7–10,
+// still replayed) keeps its arcade slots: a game in RETIRED_ARCADE_GAMES counts as arcade here.
+const isArcade = (slot: string) => puzzleInfo(prefixOf(slot) as PuzzleType).category === "arcade" || (RETIRED_ARCADE_GAMES as readonly string[]).includes(prefixOf(slot));
```

## `scripts/standard-pattern-check.ts`

```diff
@@ -19,0 +20 @@
+import { ringsGearHelp, ringsGearIntro } from "../src/lib/duel/standard/ringsGearText";
@@ -259,2 +260,3 @@ for (const type of PATTERN_STD_TYPES) {
-  ok(PUZZLE_INSTRUCTIONS[type].score === patternStdHelp(type), `${type}: the "?" help is the standard's`);
-  ok(INTRO_SCORE[type] === patternStdIntro(type) && PATTERN_STD_INTRO[type].length <= 90 && PATTERN_STD_INTRO[type].includes("{max}") && INTRO_SCORE[type].includes("200"), `${type}: the intro line`);
+  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Turntable's live help and intro are the gear train's (ringsRev 5).
+  ok(PUZZLE_INSTRUCTIONS[type].score === (type === "rings" ? ringsGearHelp() : patternStdHelp(type)), `${type}: the "?" help is the standard's`);
+  ok((type === "rings" ? INTRO_SCORE[type] === ringsGearIntro() : INTRO_SCORE[type] === patternStdIntro(type)) && PATTERN_STD_INTRO[type].length <= 90 && PATTERN_STD_INTRO[type].includes("{max}") && INTRO_SCORE[type].includes("200"), `${type}: the intro line`);
```

## `scripts/strategy-demos-check.ts`

Round 2 (Joe's review of #767): the skip is gone. Ball Tracker's stored demo is replayed and checked in full under the
`balltrackPreLogic` pin (the arcade deal it was recorded on) with the arcade era's stamps, and one new line proves it
never plays on btRev 11.

```diff
@@ -53,0 +54,4 @@ const rules = readFileSync("src/lib/duel/introDemo.functions.ts", "utf8");
+// Comebacks build 2 (18 Dec 2026): Ball Tracker is a Logic puzzle (btRev 11). Its stored arcade demo is still checked in
+// full on the arcade deal it was recorded on (the `balltrackPreLogic` pin, as before), and this proves it never plays on
+// btRev 11: rooms deal btRev 11 and the intro never shows an arcade demo for Ball Tracker.
+ok(Number((exampleDeal("balltrack").pub as Record<string, unknown>)["btRev"]) === 11 && /&& type !== "balltrack"/.test(readFileSync("src/components/duel/IntroDemo.tsx", "utf8")), "balltrack: rooms deal btRev 11 (a Logic puzzle) and the intro never plays its arcade demo");
@@ -56 +60,4 @@ for (const demo of demos) {
-  const { full, pub } = pin ? withDealOptions({ pins: [pin] }, () => exampleDeal(demo.type)) : exampleDeal(demo.type);
+  // Ball Tracker's demo is the arcade run's (comebacks build 2): its deal lines run with `balltrackPreLogic` too.
+  const pins: DealPin[] = [...(pin ? [pin] : []), ...(demo.type === "balltrack" ? (["balltrackPreLogic"] as DealPin[]) : [])];
+  withDealOptions({ pins }, () => {
+  const { full, pub } = exampleDeal(demo.type);
@@ -60 +67,2 @@ for (const demo of demos) {
-  const sig = dealtSignature(demo.type);
+  // Ball Tracker: the arcade era's stamps, as main's practice stamps had them before btRev 11 (comebacks build 2).
+  const sig = demo.type === "balltrack" ? "btRev=10 puzzleScoreRev=3 speedPar=1" : dealtSignature(demo.type);
@@ -71,0 +80 @@ for (const demo of demos) {
+  });
```

## `scripts/strategy-overhaul-check.ts`

```diff
@@ -267 +267,3 @@ section("Intro stills: real frames, light, hashed");
-    ok(new RegExp(`<FrameStill type="${type}"`).test(readFileSync(`src/puzzles/${file}`, "utf8")), `${type}: the intro shows the real-frame still`);
+    // Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker's intro shows its Logic board (btRev 11), not the arcade still.
+    if (type === "balltrack") ok(/EXAMPLE_LAYOUT/.test(readFileSync(`src/puzzles/${file}`, "utf8")) && !/<FrameStill/.test(readFileSync(`src/puzzles/${file}`, "utf8")), `${type}: the intro shows the Logic board, not the arcade still`);
+    else ok(new RegExp(`<FrameStill type="${type}"`).test(readFileSync(`src/puzzles/${file}`, "utf8")), `${type}: the intro shows the real-frame still`);
```

## `scripts/three-tilt-check.ts`

Round 2: Top Bins' and Home Run's 3D views join the registered list (the line pins the list in order).

```diff
@@ -384 +384 @@ function fakeHost(): ThreeHost {
-  if (views.join(" ") === "tilt bomb gravity clayshoot") pass("switch: four registered views, in order");
+  if (views.join(" ") === "tilt bomb gravity clayshoot freekick homerun") pass("switch: six registered views, in order");
```
