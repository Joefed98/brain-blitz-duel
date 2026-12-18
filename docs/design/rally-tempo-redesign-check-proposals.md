# Rally and Tempo redesign: check-line changes (approved by Joe and applied, 18 Dec 2026)

**Applied.** Joe approved every change below in his review of #761 (18 Dec 2026); the patch was applied exactly as written, and each `Proposed, 18 Dec 2026 … for Joe's yes` now reads `Changed with Joe's approval, 18 Dec 2026`. The text below is the proposal as it was approved.

rallyRev 16 and beatRev 15 move rooms, LIVE_BANDS, the help, practice stamps and the intro demos on, so thirteen check files that pin today's stamps fail on this branch. None of these changes is applied: the branch keeps every check file as main has it. Each change below was applied to a scratch tree and run (18 Dec 2026); with all of them applied each check passes, or fails on exactly main's own pre-existing lines and no other. No assertion is loosened or deleted: each pinned stamp moves to the new one, and every proof of the older stamps stays (the arcade-standard entries keep theirs on the older games).

The whole change is one patch, `docs/design/rally-tempo-redesign-check-proposals.patch` (`git apply` it once Joe says yes). Every proposed line carries `Proposed, 18 Dec 2026 … for Joe's yes`; on a yes that wording becomes `Changed with Joe's approval, <date>`.

Lines this branch adds without a proposal (new, not changed): the two self-replay entries appended at the end of `scripts/arcade-self-replay-check.ts` (rally/place, beat/streak25), and the new checks `scripts/rally-tempo-redesign-check.ts` and `scripts/three-rally-check.ts`.

## Each file: why, the result, and the exact lines (old `-`, new `+`)

### `scripts/arcade-review-fixes-check.ts`

Rally's accepted intro-demo stamps: rallyRev 16 accepts only its own demos (the bigger ball), so Rally gets its own list `[16]` and rallyRev 15 is the stopped one; Tempo keeps `[13, 14, 15]`. Result with it: back to main's 5 pre-existing failures (Hover HUD, wavefront, cross, skyline, blockfall).

```diff
@@ -229,9 +229,9 @@ check(!/W\/S the power/.test(read("src/puzzles/minigolf.tsx")), "Crazy Golf: the
     // Normal play (14 is dealt only at the levels), so its list is 13 and 15, and 12 and 14 stay stopped; Rally's rallyRev 15
     // and Tempo's beatRev 14 keep the play of the two stamps before (each played the one before it exactly at Normal), so
     // theirs are the dealt stamp and the two before.
-    const want = game === "blockfall" ? [2, rev] : game === "cross" ? [13, rev] : game === "rally" || game === "beat" ? [(rev ?? 0) - 2, (rev ?? 0) - 1, rev] : [(rev ?? 0) - 1, rev];
+    const want = game === "blockfall" ? [2, rev] : game === "cross" ? [13, rev] : game === "rally" ? [rev] : game === "beat" ? [(rev ?? 0) - 2, (rev ?? 0) - 1, rev] : [(rev ?? 0) - 1, rev]; // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes: Rally's rallyRev 16 (a bigger ball, every return placed) accepts only its own demos
     check(pair.length === want.length && want.every((r, i) => pair[i] === r), `${game}: the accepted stamps are exactly ${want.join(" and ")} (${pair})`);
-    check(!demoRevAccepted(game, game === "blockfall" ? 3 : game === "cross" ? 14 : game === "rally" || game === "beat" ? (rev ?? 0) - 3 : (rev ?? 0) - 2) && !demoRevAccepted(game, game === "blockfall" ? 1 : game === "cross" ? 12 : undefined) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+    check(!demoRevAccepted(game, game === "blockfall" ? 3 : game === "cross" ? 14 : game === "rally" ? (rev ?? 0) - 1 : game === "beat" ? (rev ?? 0) - 3 : (rev ?? 0) - 2) && !demoRevAccepted(game, game === "blockfall" ? 1 : game === "cross" ? 12 : undefined) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   }
   const src = read("src/lib/duel/introDemo.functions.ts");
   for (const [game, field] of [["wavefront", "wavRev"], ["burst", "burstRev"], ["cross", "crossRev"], ["skyline", "skylineRev"], ["rally", "rallyRev"], ["beat", "beatRev"], ["blockfall", "blockfallRev"]] as const)
```

### `scripts/arcade-standard-check.ts`

STANDARD_ROSTER: Rally rallyRev 15 → 16, Tempo beatRev 14 → 15. Result with it (and the two entries below): PASS, 7,248 checks.

```diff
@@ -77,11 +77,11 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
   { type: "pinball", field: "pinRev", rev: 10, batch: "B" }, // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rallyRev 13, two lives and spin
   // shots.
-  { type: "rally", field: "rallyRev", rev: 15, batch: "B" }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  { type: "rally", field: "rallyRev", rev: 16, batch: "B" }, // Proposed, 18 Dec 2026 (the Rally redesign's rallyRev 16), for Joe's yes (was rev: 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   { type: "bubble", field: "bubbleRev", rev: 15, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): beatRev 12, beatRev 11 with a
   // missed note scoring 0.
-  { type: "beat", field: "beatRev", rev: 14, batch: "B" }, // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  { type: "beat", field: "beatRev", rev: 15, batch: "B" }, // Proposed, 18 Dec 2026 (the Tempo redesign's beatRev 15), for Joe's yes (was rev: 14); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   // crossRev 11 (3 Nov 2026): no coins, the no-stop streak, a hit costs 15 (cross-rev11-check).
   // crossRev 12 (Nov 2026, the scoring audit): crossRev 11's play and parts; the hit that ends the run is free.
   // crossRev 13 (16 Nov 2026, the Retro overhaul stage 3): crossRev 12's rules on lighter traffic. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
```

### `scripts/arcade-standard/beat.ts`

The entry moves to beatRev 15 (Accuracy 120, Perfect streak 25); every beatRev 11 / 12 proof stays, on beatRev 12's game; three beatRev 15 proofs added (streak's share of 25 at the level's full line, the core's 120, fever unchanged). No assertion removed.

```diff
@@ -16,11 +16,30 @@ import {
   BEAT_REV_FLOOR,
   BEAT_REV_STD,
   BEAT_V11_ACC_FULL,
+  BEAT_REV_STREAK25, // Proposed, 18 Dec 2026 (the Tempo redesign's beatRev 15), for Joe's yes
+  beatFullLines, // Proposed, 18 Dec 2026 (the Tempo redesign's beatRev 15), for Joe's yes
+  BEAT_V15_MAX, // Proposed, 18 Dec 2026 (the Tempo redesign's beatRev 15), for Joe's yes
   type BeatState,
 } from "../../src/lib/arcade/beat";
 
 const SEED = 4242;
 const game = beatGameFor(BEAT_REV_FLOOR);
+// Proposed, 18 Dec 2026 (the Tempo redesign's beatRev 15), for Joe's yes: the entry moves to the dealt stamp (core 120,
+// Perfect streak 25); beatRev 11's and 12's proofs below stay, on beatRev 12's game (`game`).
+const game15 = beatGameFor(BEAT_REV_STREAK25);
+function base15(): BeatState {
+  const s = game15.init(SEED) as BeatState;
+  return { ...s, tick: game15.runTicks, acted: 1 } as BeatState;
+}
+/** `plain` on beatRev 15: 250 plain notes, so per mille = quarters exactly. */
+function plain15(quarters: number): BeatState {
+  return { ...plain(quarters), ...pick(base15()) } as BeatState;
+}
+/** beatRev 15's own fields (its level's flags), laid over a beatRev 12 state built the same way. */
+function pick(s: BeatState): Partial<BeatState> {
+  const { chart: _c, judged: _j, perfect: _p, ok: _o, good: _g, misses: _m, tick: _t, acted: _a, ...rest } = s as BeatState & Record<string, unknown>;
+  return rest as Partial<BeatState>;
+}
 
 /** beatRev 11's init with the run over and input recorded. */
 function base(): BeatState {
@@ -42,26 +61,36 @@ function parts(s: BeatState): Record<string, number> {
 }
 
 export const stdCase: StdCase = {
-  game,
+  game: game15, // Proposed, 18 Dec 2026 (beatRev 15), for Joe's yes (was: game)
   fullAt: BEAT_V11_ACC_FULL,
   perfect() {
-    const s = base();
+    const s = base15(); // Proposed, 18 Dec 2026 (beatRev 15), for Joe's yes (was: base())
     const n = s.chart.ticks.length;
     const { golds, doubles } = beatFeatureCounts(s);
     return { ...s, perfect: n, good: 0, ok: 0, misses: 0, fevers: 4, goldsHit: golds, doublesDone: doubles, maxStreak: n };
   },
   idle() {
     // Played (a stray tap) and never hit a note: every note missed, no feature.
-    const s = base();
+    const s = base15(); // Proposed, 18 Dec 2026 (beatRev 15), for Joe's yes (was: base())
     return { ...s, misses: s.chart.ticks.length, strays: 1 };
   },
   core(value) {
-    return plain(value);
+    return plain15(value); // Proposed, 18 Dec 2026 (beatRev 15), for Joe's yes (was: plain(value))
   },
   older() {
     return beatGameFor(BEAT_REV_EASE).init(SEED);
   },
   extra(ok) {
+    // Proposed, 18 Dec 2026 (beatRev 15), for Joe's yes: the Perfect streak pays its share of 25 on beatRev 15, the core 120.
+    {
+      const s = base15();
+      const n = s.chart.ticks.length;
+      const at = beatFullLines(s).streak;
+      ok(at > 0 && at <= n && parts({ ...s, maxStreak: at }).streak === BEAT_V15_MAX.streak && parts({ ...s, maxStreak: at - 1 }).streak === Math.floor((BEAT_V15_MAX.streak * (at - 1)) / at), `beat 15: the Perfect streak pays its share of 25, full at ${at} of the song's ${n} notes`);
+      ok(parts({ ...s, perfect: n, misses: 0 }).core === BEAT_V15_MAX.core, "beat 15: every note Perfect pays the core's 120");
+      const f = [0, 1, 2, 3, 4, 5].map((k) => parts({ ...s, fevers: k }).fever);
+      ok(JSON.stringify(f) === JSON.stringify([0, 6, 12, 18, 25, 25]), `beat 15: fever keeps 0/6/12/18/25 (got ${f})`);
+    }
     const s = base();
     const n = s.chart.ticks.length;
     const { golds, doubles } = beatFeatureCounts(s);
```

### `scripts/arcade-standard/rally.ts`

The entry moves to rallyRev 16 (Points as the core, full at Normal's 110; Best streak full at 16); every rallyRev 14 proof stays, on rallyRev 14's game; four rallyRev 16 proofs added (the streak's straight line, a lost ball keeps what was earned, the streak never changes the points, two parts only). No assertion removed.

```diff
@@ -25,10 +25,22 @@ import {
   RALLY_V12_PAD_PTS,
   RALLY_V12_PADS_MAX,
   RALLY_V12_TARGET_PTS,
+  RALLY_REV_PLACE, // Proposed, 18 Dec 2026 (the Rally redesign's rallyRev 16), for Joe's yes
+  RALLY_V16_LINES, // Proposed, 18 Dec 2026 (the Rally redesign's rallyRev 16), for Joe's yes
+  RALLY_V16_TARGET_PTS, // Proposed, 18 Dec 2026 (the Rally redesign's rallyRev 16), for Joe's yes
   type RallyState,
 } from "../../src/lib/arcade/rally";
 
 const game = rallyGameFor(RALLY_REV_LADDER); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+// Proposed, 18 Dec 2026 (the Rally redesign's rallyRev 16), for Joe's yes: the entry moves to the dealt stamp; rallyRev 14's
+// proofs below stay, on rallyRev 14's game (`game`).
+const game16 = rallyGameFor(RALLY_REV_PLACE);
+const L16 = RALLY_V16_LINES.normal;
+/** A final rallyRev 16 state built by hand from its init: acted, with the given placement points and best streak. */
+function made16(pts: number, best: number, extra: Partial<RallyState> = {}): RallyState {
+  const s = game16.init(SEED);
+  return { ...s, acted: 1, placePts: pts, bestStreak: best, tick: RALLY_RUN_TICKS, endedTick: RALLY_RUN_TICKS, ...extra } as RallyState;
+}
 const SEED = 4242;
 
 /** A final state built by hand from rallyRev 12's init: acted, with the given counts. */
@@ -40,14 +52,21 @@ function made(gold: number, pads: number, targets: number, extra: Partial<RallyS
 const points = (s: RallyState, key: string) => rallyStdParts(s)!.find((p) => p.key === key)!.points;
 
 export const stdCase: StdCase = {
-  game,
-  perfect: () => made(RALLY_V12_FULL_AT + 4, RALLY_V12_PADS_MAX / RALLY_V12_PAD_PTS, RALLY_V10_BONUS_COUNT, {}, RALLY_V13_SPIN_MAX / RALLY_V13_SPIN_PTS),
-  idle: () => made(0, 0, 0, { dead: true, tick: 90, endedTick: 90 }),
-  core: (v) => made(v, 0, 0),
-  fullAt: RALLY_V14_LINES.fullAt, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+  game: game16, // Proposed, 18 Dec 2026 (rallyRev 16), for Joe's yes (was: game)
+  perfect: () => made16(L16.pointsFull + 4, L16.streakFull + 2), // Proposed, 18 Dec 2026 (rallyRev 16), for Joe's yes
+  idle: () => made16(0, 0, { dead: true, tick: 90, endedTick: 90 }), // Proposed, 18 Dec 2026 (rallyRev 16), for Joe's yes
+  core: (v) => made16(v, 0), // Proposed, 18 Dec 2026 (rallyRev 16), for Joe's yes
+  fullAt: L16.pointsFull, // Proposed, 18 Dec 2026 (rallyRev 16), for Joe's yes (was: RALLY_V14_LINES.fullAt)
   older: () => rallyGameFor(RALLY_REV_CURVE).init(SEED),
   // rallyRev 12 (the standard's first stamp) keeps its three parts: its own spec is proved by rally-standard-check.
   extra(ok) {
+    // Proposed, 18 Dec 2026 (rallyRev 16), for Joe's yes: rallyRev 14's own proofs (below) read rallyRev 14's parts.
+    // rallyRev 16: Points and Best streak on straight lines; a lost ball keeps what was earned; streaks never cost points.
+    const p16 = (st: RallyState, key: string) => rallyStdParts(st)!.find((p) => p.key === key)!.points;
+    for (let n = 0; n <= 24; n++) ok(p16(made16(0, n), "streak") === stdLine(50, n, L16.streakFull), `rally 16: a best streak of ${n} pays ${stdLine(50, n, L16.streakFull)}`);
+    ok(game16.score({ ...made16(40, 6), dead: true, tick: 1500, endedTick: 1500 }) === game16.score(made16(40, 6)), "rally 16: lasting the minute scores nothing; a lost ball keeps what was earned");
+    ok(p16(made16(40, 0), "core") === p16(made16(40, 20), "core"), "rally 16: the best streak never changes the points");
+    ok(RALLY_V16_TARGET_PTS === 5 && JSON.stringify(rallyStdParts(made16(0, 0))!.map((p) => p.key)) === JSON.stringify(["core", "streak"]), "rally 16: two parts, Points (core) and Best streak; no separate gold, pad or spin part");
     // Pink pads: a straight line, full at 5 (more pads earn nothing more). Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
     for (let n = 0; n <= 14; n++) ok(points(made(0, n, 0), "pads") === stdLine(RALLY_V12_PADS_MAX, n, RALLY_V14_LINES.padsFull), `rally: ${n} pads pay ${stdLine(RALLY_V12_PADS_MAX, n, 5)}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
     // Gold targets: a straight line, full at 3 of the six. Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
```

### `scripts/beat-ladder-check.ts`

LIVE_BANDS / the standard name beatRev 15's spec (beatRev 14's parts are still checked as beatRev 13's); practice stamps read beatRev=15. Result with it: PASS.

```diff
@@ -147,11 +147,11 @@ section("2. The stamp and the pin");
   }
   ok("beatPreLanes" in DEAL_PINS, "DEAL_PINS lists beatPreLanes");
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): beatRev 14 is beatRev 13's play and parts with Overcharge.
-  ok(LIVE_BANDS.beat.rev === 14 && LIVE_BANDS.beat.std === beat.BEAT_STD_SPEC_V14 && ARCADE_STANDARD.beat.spec === beat.BEAT_STD_SPEC_V14 && JSON.stringify(beat.BEAT_STD_SPEC_V14.parts) === JSON.stringify(beat.BEAT_STD_SPEC_V13.parts), "LIVE_BANDS and the standard name beatRev 14's spec, beatRev 13's parts");
+  ok(LIVE_BANDS.beat.rev === 15 && LIVE_BANDS.beat.std === beat.BEAT_STD_SPEC_V15 && ARCADE_STANDARD.beat.spec === beat.BEAT_STD_SPEC_V15 && JSON.stringify(beat.BEAT_STD_SPEC_V14.parts) === JSON.stringify(beat.BEAT_STD_SPEC_V13.parts), "LIVE_BANDS and the standard name beatRev 15's spec; beatRev 14's are beatRev 13's parts"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes
   ok(beat.BEAT_STD_SPEC_V13.parts.reduce((a, p) => a + p.max, 0) === 200, "beatRev 13's parts sum to 200");
   const help = liveStdHelp("beat");
   ok(/5 in every 9/.test(help) && /70 %/.test(help), `the help says the new lines ("5 in every 9", "70 %"): ${help}`);
-  ok(PRACTICE_STAMPS.beat.includes("beatRev=14"), `practice stamps read beatRev=14 (${PRACTICE_STAMPS.beat})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(PRACTICE_STAMPS.beat.includes("beatRev=15"), `practice stamps read beatRev=15 (${PRACTICE_STAMPS.beat})`); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
 }
 
 section("3. Normal is beatRev 12's play, on the lower lines");
```

### `scripts/beat-standard-check.ts`

Rooms deal beatRev 15 (LANES + 1 → LANES + 2). Result with it: PASS.

```diff
@@ -63,7 +63,7 @@ for (const run of legacy.runs) {
 /* 2. Wiring. */
 // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal beatRev 12, beatRev 11's play
 // with a missed note scoring 0 (retro-overhaul-check).
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 14 (beatRev 13's play with Overcharge; 13 is beatRev 12's play at Normal, D5's ladder)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 15 (the redesign, one above beatRev 14, beatRev 13's play with Overcharge; 13 is beatRev 12's play at Normal, D5's ladder)"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes; Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
 const v10 = beatGameFor(BEAT_REV_EASE);
 const v11 = beatGameFor(BEAT_REV_STD);
 ok(v11.runTicks === BEAT_V9_RUN_TICKS && v11.inputRanges === v10.inputRanges, "beatRev 11 keeps beatRev 10's 75 s song and inputs");
```

### `scripts/deal-identity-lib.ts`

POST_RECORDING_PINS: `rallyPreRedesign`, `beatPreRedesign` appended (as every era pin since the recording). Result with it: the only difference from main's run is main's own failing line `106 era switches (135)`, which now counts 137.

```diff
@@ -150,7 +150,7 @@ export function digest(value: unknown): string {
 // tripeaksPreEase and racingPreFive, so the recorded Normal deals are compared on freecellRev 5, tripeaksRev 3 and
 // racingRev 4 exactly as before, and d6PreLevels, so a recorded room at a level deals the levels before D6
 // (d6-cards-levels-check and d6-sports-levels-check prove D6's).
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign"]; // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
 
 /** Runs `fn` with every POST_RECORDING_PINS era pinned, restoring each after. */
 export function withPostRecordingPins<T>(fn: () => T, pins: readonly DealPin[] = POST_RECORDING_PINS): T {
```

### `scripts/overcharge-o2-check.ts`

O2's stage proofs keep proving rallyRev 15 / beatRev 14 under the later stamp's era pin (`later`), LIVE_BANDS and practice stamps name the later stamp, and Rally's older demos are expected to stop while rallyRev 16's plays. Result with it: back to main's 8 pre-existing Spacewalk failures.

```diff
@@ -73,6 +73,8 @@ interface Case {
   replay: (seed: number, events: unknown[], score: number, endTick: number, checkpoints: unknown[], rev: number, level?: Level) => { score: number; flagged: boolean };
   /** Older stamps whose states must carry no window. */
   older: number[];
+  /** Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes: a later stamp rooms deal now (its era pin, the stamp, and whether a demo on this stage's stamps still plays). */
+  later?: { pin: DealPin; rev: number; demos: boolean };
 }
 const quiet = <T>(f: () => T): T => {
   const err = console.error;
@@ -128,6 +130,7 @@ const CASES: Case[] = [
     replay: (seed, events, score, endTick, cps, rev, level) =>
       replayRallyRun(seed, encodeRallyRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
     older: [12, 13, 14],
+    later: { pin: "rallyPreRedesign", rev: 16, demos: false }, // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes
   },
   {
     type: "beat",
@@ -148,6 +151,7 @@ const CASES: Case[] = [
     replay: (seed, events, score, endTick, cps, rev, level) =>
       replayBeatRun(seed, encodeBeatRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
     older: [11, 12, 13],
+    later: { pin: "beatPreRedesign", rev: 15, demos: true }, // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes
   },
   {
     type: "cross",
@@ -185,15 +189,15 @@ for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type)))
     dealt[level] = [];
     for (let n = 0; n < 8; n++) {
       const opts = level === "normal" ? undefined : { level };
-      const now = withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never)) as unknown as Record<string, unknown>;
+      const now = withSeededRandom(9600 + n, () => withDealOptions({ pins: c.later ? [c.later.pin] : [] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>; // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (the stage's stamp under the later stamp's era pin)
       const before = withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
       if (now[c.field] === c.rev && before[c.field] === c.before(level) && now.seed === before.seed && now.level === before.level) same++;
       dealt[level]!.push(now.seed as number);
     }
     ok(same === 8, `${T} ${level}: 8 of 8 deals are ${c.field} ${c.rev} on ${c.field} ${c.before(level)}'s seed; ${c.pin} deals ${c.field} ${c.before(level)} (${same})`);
   }
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
-  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.later?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${c.later?.rev ?? c.rev}`); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (c.rev → c.later?.rev ?? c.rev)
+  ok(new RegExp(`${c.field}=${c.later?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (c.rev → c.later?.rev ?? c.rev)
 
   /* 2. The window */
   {
@@ -284,8 +288,10 @@ for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type)))
 
   /* 5. The intro demo keeps playing */
   const demo = (rev: number): IntroDemoRow => ({ game_type: c.type, seed: 1, puzzle: { type: c.type, seed: 1, [c.field]: rev } as never, input_log: { run: "1|0||0|" }, start_tick: 0, length_ticks: 600 });
-  ok(acceptIntroDemo(c.type, demo(c.before("normal"))) !== null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} still plays`);
-  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+  const demosPlay = c.later?.demos ?? true; // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes: Rally's rallyRev 16 stops its older demos (the bigger ball)
+  ok((acceptIntroDemo(c.type, demo(c.before("normal"))) !== null) === demosPlay, `${T}: a demo recorded on ${c.field} ${c.before("normal")} ${demosPlay ? "still plays" : `stops (${c.field} ${c.later?.rev} accepts only its own)`}`);
+  ok((acceptIntroDemo(c.type, demo(c.rev)) !== null) === demosPlay, `${T}: a demo recorded on ${c.field} ${c.rev} ${demosPlay ? "plays" : "stops"}`);
+  if (c.later) ok(acceptIntroDemo(c.type, demo(c.later.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.later.rev} plays`); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes
 
   /* 6. The words */
   const help = PUZZLE_INSTRUCTIONS[c.type]!;
```

### `scripts/rally-ladder-check.ts`

LIVE_BANDS lists rallyRev 16 (LADDER + 1 → LADDER + 2). Result with it: PASS.

```diff
@@ -59,7 +59,7 @@ const started = performance.now();
 legacySection(RALLY_LADDER_LEGACY);
 await legacyBotSection(RALLY_LADDER_LEGACY);
 stampSection("rally", "rallyRev", RALLY_REV_LADDER, RALLY_REV_LIVES, "rallyPreLadder");
-ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 1, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER + 1}, rallyRev ${RALLY_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.rally.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 2, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER + 2}, the redesign one above rallyRev ${RALLY_REV_LADDER + 1}, rallyRev ${RALLY_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.rally.rev})`); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
 registrySection("rally", RALLY_LEVELS_V14);
 dealSection(RALLY_DEAL_PLAN);
 await ladderSection("rally");
```

### `scripts/rally-standard-check.ts`

The help states rallyRev 16's parts (`RALLY_STD_SPEC_V14` → `RALLY_STD_SPEC_V16`, imported). Result with it: PASS.

```diff
@@ -34,6 +34,7 @@ import {
   type RallyState,
   RALLY_STD_SPEC_V13,
   RALLY_STD_SPEC_V14, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+  RALLY_STD_SPEC_V16, // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes
 } from "../src/lib/arcade/rally";
 import { replayRallyRun, encodeRallyRun } from "../src/lib/duel/rally";
 import { stdScore, stdHelp, stdHelpLines } from "../src/lib/arcade/arcadeStandard";
@@ -143,7 +144,7 @@ const help = PUZZLE_INSTRUCTIONS.rally;
 const score = help.score;
 // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the help reads the dealt stamp,
 // rallyRev 13 (four parts with spin shots).
-ok(score.includes(stdHelpLines(RALLY_STD_SPEC_V14)), `the help states the standard's parts: ${score}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+ok(score.includes(stdHelpLines(RALLY_STD_SPEC_V16)), `the help states the standard's parts: ${score}`); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (was RALLY_STD_SPEC_V14); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
 ok(help.how.some((h) => /curves back round the other way/.test(h.detail)), "the help says a swipe goes its way, then curves back");
 ok(!help.how.some((h) => /swerves the way it moved/.test(h.detail)), "the help no longer says the ball swerves the way the paddle moved");
 const best = std.runs.find((r) => r.level === "near")!;
```

### `scripts/retro-overhaul-check.ts`

Rooms deal beatRev 15 / rallyRev 16 (+1 → +2); the help and reveal read the new specs. Tempo's parts compare by key (beatRev 15 moves 10 points from Accuracy to Perfect streak, same five parts); Rally's checks that a rallyRev 15 round keeps its own spec. Result with it: back to main's 6 pre-existing failures.

```diff
@@ -116,12 +116,12 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
 /* ============================ Tempo beatRev 12 ============================ */
 {
   // 1. Wiring.
-  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 14, beatRev 13's play with Overcharge"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 15, the redesign one above beatRev 14, beatRev 13's play with Overcharge"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes; Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   pinPreRetro(true);
   ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_STD, "beat: preRetro deals beatRev 11");
   pinPreRetro(false);
-  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1, "beat: unpinned again, rooms deal beatRev 14"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
-  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 1 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 1 && ARCADE_STANDARD.beat.spec === LIVE_BANDS.beat.std && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_STD_SPEC_V13.parts), "beat: the help and the reveal read beatRev 14's spec, beatRev 13's parts"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2, "beat: unpinned again, rooms deal beatRev 15"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes; Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 2 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 2 && ARCADE_STANDARD.beat.spec === LIVE_BANDS.beat.std && JSON.stringify(LIVE_BANDS.beat.std?.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)), "beat: the help and the reveal read beatRev 15's spec, beatRev 13's part names"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   ok(/missed note scores nothing/.test(BEAT_STD_SPEC_V12.parts[0]!.how), "beat: the help says a missed note scores nothing");
   ok(playRevOf("beat", BEAT_REV_FLOOR) === playRevOf("beat", BEAT_REV_STD), "beat: playRevOf maps beatRev 12 to beatRev 11's play");
   const g11 = beatGameFor(BEAT_REV_STD);
@@ -198,11 +198,11 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
 {
   const g12 = rallyGameFor(RALLY_REV_STD);
   const g13 = rallyGameFor(RALLY_REV_LIVES);
-  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER + 1 && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 15, rallyRev 14's play with Overcharge"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER + 2 && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 16, the redesign one above rallyRev 15, rallyRev 14's play with Overcharge"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes; Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   pinPreRetro(true);
   ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_STD, "rally: preRetro deals rallyRev 12");
   pinPreRetro(false);
-  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 1 && LIVE_BANDS.rally.std?.rev === RALLY_REV_LADDER + 1 && ARCADE_STANDARD.rally.spec === LIVE_BANDS.rally.std && JSON.stringify(LIVE_BANDS.rally.std?.parts) === JSON.stringify(RALLY_STD_SPEC_V14.parts), "rally: the help and the reveal read rallyRev 15's spec, rallyRev 14's parts"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 2 && LIVE_BANDS.rally.std?.rev === RALLY_REV_LADDER + 2 && ARCADE_STANDARD.rally.spec === LIVE_BANDS.rally.std && ARCADE_STANDARD.rally.specFor?.(RALLY_REV_LADDER + 1)?.rev === RALLY_REV_LADDER + 1, "rally: the help and the reveal read rallyRev 16's spec; a rallyRev 15 round keeps its own"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes; Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   ok(ARCADE_STANDARD.rally.specFor?.(RALLY_REV_STD)?.parts.length === 3 && ARCADE_STANDARD.rally.specFor?.(RALLY_REV_LIVES)?.parts.length === 4, "rally: a rallyRev 12 round keeps its three part names");
   ok(g13.runTicks <= 120 * TICKS_PER_SECOND, "rally: the run is at most 120 s");
   ok(RALLY_V13_LIVES >= 2, "rally: Normal has a life to spare");
```

### `scripts/tempo-ease-check.ts`

Rooms deal beatRev 15 (+1 → +2) and LIVE_BANDS names beatRev 15 with beatRev 13's part keys. Result with it: PASS.

```diff
@@ -73,8 +73,8 @@ const spec = GAME_BY_TYPE.get("beat" as never)!;
 // The arcade scoring standard (29 Oct 2026) moved rooms on to beatRev 11, beatRev 10's play on the standard
 // (beat-standard-check); beatRev 10 stays proved here.
 // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): rooms deal beatRev 14, beatRev 13's play with Overcharge.
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
-ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 1 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 1 && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_STD_SPEC_V13.parts) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (LANES + 1 → LANES + 2); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 2 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 2 && JSON.stringify(LIVE_BANDS.beat.std?.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes (LANES + 1 → LANES + 2; parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
 ok(ROUND_MAX.beat === 200, "Tempo's round maximum stays 200");
 // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): beatRev 12 plays beatRev 11 exactly, so the guard reads the accepted pair
 // (demoRevAccepted, its stamps pinned exactly by arcade-review-fixes-check).
```

### `scripts/three-tilt-check.ts`

THREE_VIEWS lists six views: `tilt bomb gravity clayshoot rally beat` (was four). Result with it: PASS.

```diff
@@ -381,7 +381,7 @@ function fakeHost(): ThreeHost {
     pass("switch: the ?3d= URL flag is honoured in development builds only (THREE_URL_FLAG_GAMES is empty, so production ignores it)");
   else fail(`switch: the URL flag's production list is ${JSON.stringify(THREE_URL_FLAG_GAMES)} (must be empty), or its rule changed`);
   const views = Object.keys(THREE_VIEWS);
-  if (views.join(" ") === "tilt bomb gravity clayshoot") pass("switch: four registered views, in order");
+  if (views.join(" ") === "tilt bomb gravity clayshoot rally beat") pass("switch: six registered views, in order"); // Proposed, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15), for Joe's yes
   else fail(`switch: 3D views for ${views.join(", ")}`);
   const light = ["src/lib/three/gate.ts", "src/lib/three/view.ts", "src/lib/three/projection.ts", "src/lib/three/rig.ts", "src/lib/three/games/tilt3dLayout.ts", "src/components/puzzles/useArenaThreeView.ts", "src/components/puzzles/ArcadeCanvasStage.tsx", "src/components/duel/RoundIntro.tsx"];
   const heavy = light.filter((f) => /from\s+["']three(\/[^"']*)?["']/.test(readFileSync(f, "utf8")));
```

## Fixture addition (proposal, not applied)

`retro-summary-check` asks for a stored run on each Retro game's dealt stamp in `scripts/fixtures/replay-runs.json`
(line 39: `${type}: a stored run on the dealt stamp`). On this branch it fails for `rally (rallyRev 16)` and
`beat (beatRev 15)` (main fails the same line for hover, breaker, wavefront, burst, cross and blockfall). The proposal:
append, once and at the end of `runs`, one rallyRev 16 run (Normal's witness log from
`scripts/fixtures/rally-redesign-deal-witness.json.gz`, score 200) and one beatRev 15 run (the bot's flawless Normal log,
score 200), keeping every stored run as it is. Nothing is appended until Joe says yes.

## arcade-device-bottom-check, arcade-play-check and bottom-clearance-check (noted, no line proposed)

Rally rallyRev 16 and Tempo beatRev 15 fill their slot to the controls, edge to edge (`portraitFill`, the
`[data-arena-fill]` rule in `src/polish-layout/bottom.css` that keeps only the device's safe inset). The check still
wants every play column to end 16 px above the screen's bottom, so each fill game fails its 12 lines ("play column ends
34px / 0px above the bottom of the screen (want 16)"). Wavefront and Spacewalk, which this branch does not touch, fail
the same 12 lines on this tree today. The fix belongs to whoever brought in the fill rule (the want for a fill game is
the safe inset, not 16 px); no line is proposed here.

arcade-play-check's layout pass says the same thing in its own words for every fill game ("arena 390.0x792.0 is not
the 420:784 world aspect", "play column ends 0.0 px above the bottom (want 16)", and with a 34 px home bar "play
column padded 34 px at the bottom (want 16)"). On this tree Rally and Tempo fail those lines exactly as Wavefront,
Fission, Spacewalk and Meteor do, and Hover, Breaker, Blockzone, Flip, Swing, Moon Climb and Minefield fail its world
aspect line. Rally's and Tempo's runs in that check play cleanly.

bottom-clearance-check fails the same way: Rally 8 lines and Tempo 8 lines ("arcade play column ends 0px / 34px above
the bottom (want 16)"), exactly as Wavefront, Spacewalk and Fission fail it on this tree.
