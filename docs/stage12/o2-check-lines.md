# O2: every changed check line, before and after (approved by Joe, 4 Dec 2026)

Each changed line below carries the marker "Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)" (proposed in #575, approved by Joe with the four self-replay entries). The base is the O2 branch `claude/stage12-o2-overcharge` stacked on O1 (#573 on #569); `-` is the line before, `+` the line now. The fixture change (`scripts/fixtures/replay-runs.json`, four runs appended by `bun scripts/replay-fixtures.ts --add=pinball,rally,beat,cross`, every earlier run byte-identical) is described in the PR, not diffed here (one long line).

## `scripts/arcade-review-fixes-check.ts`

```diff
@@ -228 +228,5 @@ check(!/W\/S the power/.test(read("src/puzzles/minigolf.tsx")), "Crazy Golf: the
-    const want = game === "blockfall" ? [2, rev] : game === "cross" ? [rev] : [(rev ?? 0) - 1, rev];
+    // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): Spacewalk's crossRev 15 keeps crossRev 13's
+    // Normal play (14 is dealt only at the levels), so its list is 13 and 15, and 12 and 14 stay stopped; Rally's rallyRev 15
+    // and Tempo's beatRev 14 keep the play of the two stamps before (each played the one before it exactly at Normal), so
+    // theirs are the dealt stamp and the two before.
+    const want = game === "blockfall" ? [2, rev] : game === "cross" ? [13, rev] : game === "rally" || game === "beat" ? [(rev ?? 0) - 2, (rev ?? 0) - 1, rev] : [(rev ?? 0) - 1, rev];
@@ -230 +234 @@ check(!/W\/S the power/.test(read("src/puzzles/minigolf.tsx")), "Crazy Golf: the
-    check(!demoRevAccepted(game, game === "blockfall" ? 3 : (rev ?? 0) - 2) && !demoRevAccepted(game, game === "blockfall" ? 1 : undefined) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+    check(!demoRevAccepted(game, game === "blockfall" ? 3 : game === "cross" ? 14 : game === "rally" || game === "beat" ? (rev ?? 0) - 3 : (rev ?? 0) - 2) && !demoRevAccepted(game, game === "blockfall" ? 1 : game === "cross" ? 12 : undefined) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/arcade-self-replay-check.ts`

```diff
@@ -237 +237 @@ import { PIN_REV_LADDER } from "@/lib/arcade/pinball"; // Changed with Joe's app
-import { pinball9For } from "@/lib/arcade/pinball4"; // Changed with Joe's approval, 27 Nov 2026
+import { pinball9For, pinball10For } from "@/lib/arcade/pinball4"; // Changed with Joe's approval, 27 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): pinball10For
@@ -1437,0 +1438,5 @@ const GAMES: Game[] = [
+  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): the four new stamps, appended last.
+  { key: "pinball/overcharge", game: pinball10For(), checkpoint: pin4Checkpoint, mode: "events", rate: 120, encode: encodePinballRun, replay: (seed: number, raw: string) => replayPinballRun(seed, raw, 10), seedFor: (n: number) => pinballLevelDealSeed("normal", n) },
+  { key: "rally/overcharge", game: rallyGameFor(15), checkpoint: rallyCheckpoint, mode: "events", rate: 120, encode: encodeRallyRun, replay: (seed: number, raw: string) => replayRallyRun(seed, raw, 15) },
+  { key: "beat/overcharge", game: beatGameFor(14), checkpoint: beatCheckpoint, mode: "events", rate: 200, encode: encodeBeatRun, replay: (seed: number, raw: string) => replayBeatRun(seed, raw, 14), seedFor: (n: number) => BEAT_DEAL_V13.normal[n % BEAT_DEAL_V13.normal.length]! },
+  { key: "cross/overcharge", game: crossGameFor(15), checkpoint: crossCheckpoint, mode: "events", rate: 60, encode: encodeCrossRun, replay: (seed: number, raw: string) => replayCrossRun(seed, raw, 15) },
```

## `scripts/arcade-standard-check.ts`

```diff
@@ -77 +77 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "pinball", field: "pinRev", rev: 9, batch: "B" }, // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
+  { type: "pinball", field: "pinRev", rev: 10, batch: "B" }, // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -80 +80 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "rally", field: "rallyRev", rev: 14, batch: "B" }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+  { type: "rally", field: "rallyRev", rev: 15, batch: "B" }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -84 +84 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "beat", field: "beatRev", rev: 13, batch: "B" }, // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+  { type: "beat", field: "beatRev", rev: 14, batch: "B" }, // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -88 +88 @@ const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batc
-  { type: "cross", field: "crossRev", rev: 13, batch: "C" },
+  { type: "cross", field: "crossRev", rev: 15, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/arcade-standard/cross.ts`

```diff
@@ -8 +8,2 @@
-import { crossCheckpoint, crossGameFor, CROSS_INPUT_MOVE, CROSS_LIGHT_STD, CROSS_REV_KEEP, CROSS_REV_LIGHT, type CrossState } from "../../src/lib/arcade/cross";
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): CROSS_OC_STD and CROSS_REV_OVERCHARGE for crossRev 15 (crossRev 13's Normal play and parts, with Overcharge).
+import { crossCheckpoint, crossGameFor, CROSS_INPUT_MOVE, CROSS_OC_STD, CROSS_REV_OVERCHARGE, type CrossState } from "../../src/lib/arcade/cross";
@@ -17 +18 @@ function serverScore(seed: number, events: ArcadeInputEvent[]): number {
-  const game = crossGameFor(CROSS_REV_LIGHT);
+  const game = crossGameFor(CROSS_REV_OVERCHARGE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -26 +27 @@ function serverScore(seed: number, events: ArcadeInputEvent[]): number {
-  return replayCrossRun(seed, raw, CROSS_REV_LIGHT).score;
+  return replayCrossRun(seed, raw, CROSS_REV_OVERCHARGE).score; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -35,4 +36,6 @@ export const entry: StdEntry = {
-  rev: CROSS_REV_LIGHT,
-  before: CROSS_REV_KEEP,
-  parts: CROSS_LIGHT_STD.parts,
-  spec: CROSS_LIGHT_STD,
+  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15 since 4 Dec 2026 (stage 12 O2):
+  // crossRev 13's Normal play and parts with one Overcharge window; crossRev 14 (the levels) is the stamp before it.
+  rev: CROSS_REV_OVERCHARGE,
+  before: CROSS_REV_OVERCHARGE - 1,
+  parts: CROSS_OC_STD.parts,
+  spec: CROSS_OC_STD,
@@ -41 +44 @@ export const entry: StdEntry = {
-      const r = crossCeilingRun(roomSeed(n), 1, CROSS_REV_LIGHT);
+      const r = crossCeilingRun(roomSeed(n), 1, CROSS_REV_OVERCHARGE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/arcade-tuning-g2-check.ts`

```diff
@@ -549,2 +549,3 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-      [...SAME_PLAY_DEMO_REVS.beat].sort((a, b) => a - b).join() === [BEAT_REV_STD + 1, BEAT_REV_STD + 2].join(),
-    "Tempo's demo plays only on beatRev 12 and 13 (13 plays 12 exactly at Normal since D5's ladder; beatRev 11, 10, 9 and 6 before them)",
+      // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): 14 plays 13 with Overcharge, so the list is 12, 13 and 14.
+      [...SAME_PLAY_DEMO_REVS.beat].sort((a, b) => a - b).join() === [BEAT_REV_STD + 1, BEAT_REV_STD + 2, BEAT_REV_STD + 3].join(),
+    "Tempo's demo plays only on beatRev 12, 13 and 14 (14 plays 13 with Overcharge; 13 plays 12 exactly at Normal since D5's ladder; beatRev 11, 10, 9 and 6 before them)",
```

## `scripts/beat-ladder-check.ts`

```diff
@@ -75,0 +76,5 @@ import type { BeatLegacyFixture } from "./beat-ladder-legacy-record";
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): these proofs were written for beatRev 13, whose deals and play beatRev 14 keeps exactly (overcharge-o2-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name beatRev 14.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("beatPreOvercharge", true);
+}
@@ -144 +149,2 @@ section("2. The stamp and the pin");
-  ok(LIVE_BANDS.beat.rev === 13 && LIVE_BANDS.beat.std === beat.BEAT_STD_SPEC_V13 && ARCADE_STANDARD.beat.spec === beat.BEAT_STD_SPEC_V13, "LIVE_BANDS and the standard name beatRev 13's spec");
+  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): beatRev 14 is beatRev 13's play and parts with Overcharge.
+  ok(LIVE_BANDS.beat.rev === 14 && LIVE_BANDS.beat.std === beat.BEAT_STD_SPEC_V14 && ARCADE_STANDARD.beat.spec === beat.BEAT_STD_SPEC_V14 && JSON.stringify(beat.BEAT_STD_SPEC_V14.parts) === JSON.stringify(beat.BEAT_STD_SPEC_V13.parts), "LIVE_BANDS and the standard name beatRev 14's spec, beatRev 13's parts");
@@ -148 +154 @@ section("2. The stamp and the pin");
-  ok(PRACTICE_STAMPS.beat.includes("beatRev=13"), `practice stamps read beatRev=13 (${PRACTICE_STAMPS.beat})`);
+  ok(PRACTICE_STAMPS.beat.includes("beatRev=14"), `practice stamps read beatRev=14 (${PRACTICE_STAMPS.beat})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/beat-standard-check.ts`

```diff
@@ -66 +66 @@ for (const run of legacy.runs) {
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 13 (beatRev 12's play at Normal, D5's ladder)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 14 (beatRev 13's play with Overcharge; 13 is beatRev 12's play at Normal, D5's ladder)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/cross-ladder-check.ts`

```diff
@@ -41,0 +42,5 @@ import { roomSeed } from "./arcade-skill-bands/games";
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): these proofs were written for crossRev 13 (Normal) and crossRev 14 (the levels), whose deals and play crossRev 15 keeps exactly (overcharge-o2-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name crossRev 15.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("crossPreOvercharge", true);
+}
@@ -89 +94 @@ section("2. The stamp");
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_LIGHT, "LIVE_BANDS names Normal's crossRev 13");
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 2, "LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/cross-rev11-check.ts`

```diff
@@ -180,2 +180,3 @@ function scriptedRun(seed: number, waits: readonly number[]): ArcadeInputEvent[]
-  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_FLOW + 2 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 13, crossRev 12's rules (crossRev 10 before 3 Nov 2026)");
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_FLOW + 2 && LIVE_BANDS.cross.curve === CROSS_V11_BAND_CURVE, "LIVE_BANDS deals crossRev 13 on crossRev 11's core line");
+  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15 is crossRev 13's Normal play with Overcharge.
+  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_FLOW + 4 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026)");
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_FLOW + 4 && LIVE_BANDS.cross.curve === CROSS_V11_BAND_CURVE, "LIVE_BANDS deals crossRev 15 on crossRev 11's core line");
```

## `scripts/cross-x200-check.ts`

```diff
@@ -199 +199 @@ for (let n = 0; n < 6; n++) {
-  ok(generateCross().crossRev === CROSS_REV_FLOW + 2, "rooms deal crossRev 13 (crossRev 12's rules on lighter traffic), the no-stop streak on crossRev 9's world");
+  ok(generateCross().crossRev === CROSS_REV_FLOW + 4, "rooms deal crossRev 15 (crossRev 13's play with Overcharge: crossRev 12's rules on lighter traffic), the no-stop streak on crossRev 9's world"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/deal-identity-check.ts`

```diff
@@ -181 +181,2 @@ tasks.push({
-    ok(names.size === 92, `92 era switches (${names.size})`);
+    // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): pinballPreOvercharge, rallyPreOvercharge, beatPreOvercharge, crossPreOvercharge, 96.
+    ok(names.size === 96, `96 era switches (${names.size})`);
```

## `scripts/deal-identity-lib.ts`

```diff
@@ -153 +153 @@ export function digest(value: unknown): string {
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
```

## `scripts/expansion-e2-check.ts`

```diff
@@ -72 +72 @@ ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_OVERCHARGE /* Changed
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 12 (beatRev 11 before the Retro overhaul, (beatRev 10 before the scoring standard, beatRev 9 before the phone notes)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 14 (beatRev 13's play with Overcharge; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -75 +75,2 @@ ok(ROUND_MAX.snake === 200 && ROUND_MAX.beat === 200, "ROUND_MAX: Meteor and Tem
-ok(LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE && LIVE_BANDS.beat.std === BEAT_STD_SPEC_V13 && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "the help reads the new curves (Meteor: snakeRev 12's straight core line; Tempo's standard since beatRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): Tempo's live spec is beatRev 14's, beatRev 13's parts.
+ok(LIVE_BANDS.snake.curve === SNAKE_V13_BAND_CURVE && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 1 && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_STD_SPEC_V13.parts) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "the help reads the new curves (Meteor: snakeRev 12's straight core line; Tempo's standard since beatRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
```

## `scripts/pinball-ladder-check.ts`

```diff
@@ -30 +30,2 @@ import { PIN_FLIP_LEN, PIN_INPUT_FLIPPERS, PIN_REV_LADDER, PIN_REV_SAVE, PIN_REV
-import { pinballGameForAny, pinballStdParts, pinCheckpointAny, pinFlipLenFp, pinFlipLenOf, PIN_STD_SPEC_V9, PIN_V9_BAND_CURVE, PIN_V9_COMBO_EACH, PIN_V9_FULL_AT, PIN_V9_JACKPOT_EACH, type Pin4State } from "../src/lib/arcade/pinball4";
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): PIN_STD_SPEC_V10 added.
+import { pinballGameForAny, pinballStdParts, pinCheckpointAny, pinFlipLenFp, pinFlipLenOf, PIN_STD_SPEC_V9, PIN_STD_SPEC_V10, PIN_V9_BAND_CURVE, PIN_V9_COMBO_EACH, PIN_V9_FULL_AT, PIN_V9_JACKPOT_EACH, type Pin4State } from "../src/lib/arcade/pinball4";
@@ -51,0 +53,5 @@ import { replaySample } from "./d5-ladder-lib";
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): these proofs were written for pinRev 9, whose deals and play pinRev 10 keeps exactly (overcharge-o2-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name pinRev 10.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("pinballPreOvercharge", true);
+}
@@ -106 +112 @@ section("Rooms and every level deal pinRev 9 from the level's proved list; pinba
-  ok(activeDealPins().length === 0, "nothing left pinned");
+  ok(activeDealPins().join() === "pinballPreOvercharge", "nothing left pinned but the Overcharge era set at the top"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -112,2 +118,3 @@ section("Rooms and every level deal pinRev 9 from the level's proved list; pinba
-  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER && LIVE_BANDS.pinball.curve === PIN_V9_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_STD_SPEC_V9, "LIVE_BANDS reads pinRev 9, its core line and its spec");
-  ok(standardPinball.spec === PIN_STD_SPEC_V9 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && stdSpecMax(PIN_STD_SPEC_V9) === 200, "the standard's spec is pinRev 9's, 200 in all");
+  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): pinRev 10 is pinRev 9's play and parts with Overcharge (PIN_STD_SPEC_V10 is PIN_STD_SPEC_V9 with its own stamp).
+  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 1 && LIVE_BANDS.pinball.curve === PIN_V9_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_STD_SPEC_V10, "LIVE_BANDS reads pinRev 10, pinRev 9's core line and its spec");
+  ok(standardPinball.spec === PIN_STD_SPEC_V10 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 10's, pinRev 9's parts, 200 in all");
@@ -118 +125 @@ section("Rooms and every level deal pinRev 9 from the level's proved list; pinba
-  ok(/pinRev=9\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 9 (${PRACTICE_STAMPS.pinball})`);
+  ok(/pinRev=10\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 10 (${PRACTICE_STAMPS.pinball})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/pinball-standard-check.ts`

```diff
@@ -197 +197,2 @@ section("Rooms deal pinRev 6; the help, intro line, band, maximum and run length
-  ok(playRevOf("pinball", live.rev) === PIN_REV_STD && live.std === PIN_STD_SPEC_V9 && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length && live.curve === PIN_V9_BAND_CURVE, "LIVE_BANDS lists pinRev 6 and its spec");
+  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): pinRev 10's spec is pinRev 9's parts with its own stamp.
+  ok(playRevOf("pinball", live.rev) === PIN_REV_STD && live.std?.rev === 10 && JSON.stringify(live.std?.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length && live.curve === PIN_V9_BAND_CURVE, "LIVE_BANDS lists pinRev 6 and its spec");
```

## `scripts/rally-ladder-check.ts`

```diff
@@ -50,0 +51,5 @@ import { RALLY_LADDER_LEGACY } from "./rally-ladder-legacy-record";
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): these proofs were written for rallyRev 14, whose deals and play rallyRev 15 keeps exactly (overcharge-o2-check proves the new stamp on the same seeds), so they deal with the Overcharge era pinned; the live stamp's lines below name rallyRev 15.
+{
+  const { setDealPin } = await import("../src/lib/duel/dealEra");
+  setDealPin("rallyPreOvercharge", true);
+}
@@ -57 +62 @@ stampSection("rally", "rallyRev", RALLY_REV_LADDER, RALLY_REV_LIVES, "rallyPreLa
-ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER} (${LIVE_BANDS.rally.rev})`);
+ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 1, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER + 1}, rallyRev ${RALLY_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.rally.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/retro-demos-check.ts`

```diff
@@ -42 +42 @@ const stopRules = readFileSync("src/lib/duel/introDemo.functions.ts", "utf8");
-const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { breaker: "breakerPreOvercharge", snake: "snakePreOvercharge", blockfall: "blockfallPreOvercharge", hover: "hoverPreOvercharge", burst: "burstPreOvercharge", wavefront: "wavPreOvercharge" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the five, as Breaker's
+const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { breaker: "breakerPreOvercharge", snake: "snakePreOvercharge", blockfall: "blockfallPreOvercharge", hover: "hoverPreOvercharge", burst: "burstPreOvercharge", wavefront: "wavPreOvercharge", pinball: "pinballPreOvercharge", rally: "rallyPreOvercharge", beat: "beatPreOvercharge", cross: "crossPreOvercharge" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the five, as Breaker's; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): the four, as Breaker's
```

## `scripts/retro-overhaul-check.ts`

```diff
@@ -119 +119 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 13"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 14, beatRev 13's play with Overcharge"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -123,2 +123,2 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES, "beat: unpinned again, rooms deal beatRev 13"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
-  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES && LIVE_BANDS.beat.std === BEAT_STD_SPEC_V13 && ARCADE_STANDARD.beat.spec === BEAT_STD_SPEC_V13, "beat: the help and the reveal read beatRev 13's spec"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1, "beat: unpinned again, rooms deal beatRev 14"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 1 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 1 && ARCADE_STANDARD.beat.spec === LIVE_BANDS.beat.std && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_STD_SPEC_V13.parts), "beat: the help and the reveal read beatRev 14's spec, beatRev 13's parts"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -201 +201 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 13"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER + 1 && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 15, rallyRev 14's play with Overcharge"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -205 +205 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER && LIVE_BANDS.rally.std === RALLY_STD_SPEC_V14 && ARCADE_STANDARD.rally.spec === RALLY_STD_SPEC_V14, "rally: the help and the reveal read rallyRev 13's spec"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 1 && LIVE_BANDS.rally.std?.rev === RALLY_REV_LADDER + 1 && ARCADE_STANDARD.rally.spec === LIVE_BANDS.rally.std && JSON.stringify(LIVE_BANDS.rally.std?.parts) === JSON.stringify(RALLY_STD_SPEC_V14.parts), "rally: the help and the reveal read rallyRev 15's spec, rallyRev 14's parts"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -337 +337 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 2 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 9 (pinRev 7 two below it)");
+  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 3 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 10 (pinRev 7 three below it)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -341 +341 @@ const LEVELS = ["weak", "average", "good", "great", "near", "elite", "perfect"]
-  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 2 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 2 && playRevOf("pinball", PIN_REV_JOULZ + 2) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 9, pinRev 6's play"); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
+  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 3 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 3 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 10, pinRev 6's play"); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/scoring-audit-arcade-check.ts`

```diff
@@ -56 +56 @@ pinPreRetro(true);
-const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 3, burst: BURST_REV_SMALL + 1, cross: CROSS_REV_KEEP + 1 }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15
+const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 3, burst: BURST_REV_SMALL + 1, cross: CROSS_REV_KEEP + 3 }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15
```

## `scripts/scoring-targets-revs.ts`

```diff
@@ -124 +124 @@ export const D5_LADDER_REVS: Partial<Record<LiveBandGame, readonly [rev: number,
-export const OVERCHARGE_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [14, 13], matchup: [15, 14], skyline: [13, 12], snake: [17, 16], blockfall: [4, 2], hover: [13, 12], burst: [15, 14], wavefront: [17, 16] }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14; matchupRev 15; skylineRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's snakeRev 17, blockfallRev 4 (blockfallRev 2's Normal play), hoverRev 13, burstRev 15, wavRev 17)
+export const OVERCHARGE_REVS: Partial<Record<LiveBandGame, readonly [rev: number, play: number]>> = { breaker: [14, 13], matchup: [15, 14], skyline: [13, 12], snake: [17, 16], blockfall: [4, 2], hover: [13, 12], burst: [15, 14], wavefront: [17, 16], pinball: [10, 9], rally: [15, 14], beat: [14, 13], cross: [15, 13] }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14; matchupRev 15; skylineRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's snakeRev 17, blockfallRev 4 (blockfallRev 2's Normal play), hoverRev 13, burstRev 15, wavRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's pinRev 10, rallyRev 15, beatRev 14, crossRev 15 (crossRev 13's Normal play))
```

## `scripts/tempo-ease-check.ts`

```diff
@@ -75,2 +75,3 @@ const spec = GAME_BY_TYPE.get("beat" as never)!;
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
-ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES && LIVE_BANDS.beat.std === BEAT_STD_SPEC_V13 && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): rooms deal beatRev 14, beatRev 13's play with Overcharge.
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 1 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 1 && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_STD_SPEC_V13.parts) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
```
