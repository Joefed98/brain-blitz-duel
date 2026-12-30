# 01 · Hover

## Before changing it

I replayed the first six Normal deals on revision 16 through the server with the same clean wide line. Saving the boost took 56.8 s. Spending it eight times took 51.4 s. Both scored 200 on **all six**. The time term tops out at 58 s and a four-gate resource competes with the actual piloting. The faster pilot can win a tie yet add nothing to the match margin.

On the 390 × 844 local Chromium Practice capture the click reached the mounted stage in 11,551 ms, including a 4,233 ms stretch on “Making a puzzle”. The sim then has its own 180 ticks of lights. There are three live DOM targets including the menu, a single DOM word, one numeral and 0.56% text coverage. Frame intervals over startup averaged 24.93 ms, p95 83.3 ms. These are single, load-sensitive observations. The page at 375 × 667 has help below the fold, and the bottom swipe target takes over the last 60 px of the 390 px stage. A press there can't lift. The in-flight camera starts on empty sky and the boost gauge draws the eye away from the next gap. The Practice page, normal countdown and loading path are shared app concerns for part three.

The ship receives a single kick per tap. Releasing a key or a finger has no effect. A narrow fork can't add speed at full cruise. A gate is judged halfway through the wall, before the tail clears. The old controls and art explain a different technique from the one requested.

## Plan

Keep the starfield, saucer, arrow gates, fork choice, currents and shields. Rebuild the flight and race clock together on a fresh revision. Hold anywhere to pitch up, release to dive. Show the next line early, carry velocity through it, and let a clean fast exit determine the time to the next gate. Make each distinct finish time worth a distinct number of points, through the fastest physically possible finish. Prove it for every dealt seed and level, including the server's input and checkpoint checks. Keep the old flight, grade, playback and answer for old rounds. Compare the new line with a clean safer route, inspect both requested small viewports and desktop, and check the intro, reveal, sound events and finish.

## What shipped on this branch

[Before and after sheet](sheets/hover.webp) · [rules and proof](../../arcade-standard/hover.md) · [brief](../../design/game-briefs-dec30/hover.md)

I replaced the kick and the bank of boosts with pitch, dive and fast exits in **hoverRev 17**. A tap still gives five ticks of thrust. A hold changes vertical velocity until release, with a little more speed available diving. Space, W, Up, mouse and touch operate the same control. The full arena takes presses. A short queue keeps a rapid down and up in order. A pointer cancellation or loss of keyboard focus releases its hold.

A gold bracket shows where to pass. Match the arrow there to keep full speed on the next leg. The wide fork is safe, the narrow one earns time, and one narrow fork carries a spare shield. A split answers the pass beside the ship, after the tail clears the gate. A shield absorbs the heavier penalty. The air current, rim, gate lips, hull and shield pickup read the same positions as the sim. Steering works during recovery. A pilot parked against a rail eventually loses drive, with an arrow pointing out. In an early version one press could earn 110 by drifting along the floor. That exploit is gone.

The start now has one countdown. The flight shows both rails without panning, elapsed time next to progress and a new direction change in the intro film. I moved the clock up after spotting it over the low flight line. The signed starfield, neon pipes and finish stay. Performance and the answer now distinguish fast exits, narrow lanes and elapsed time. I reused the gate, star, impact and shield cues and gave press and release different thrust pitches. There is still no separate sound for entering a current. I verified cue dispatch and playback routes in code only.

### Tuning and evidence

| Level | Gap / narrow lane (px) | Centre tolerance (px) | Shields | Verified best |
|---|---:|---:|---:|---:|
| Easy | 230 / 158 | ±55 | 3 | 120 of 120 |
| Normal | 202 / 132 | ±42 | 2 | 120 of 120 |
| Hard | 180 / 118 | ±32 | 1 | 120 of 120 |
| Expert | 160 / 102 | ±25 | 0 | 120 of 120 |

A simple follower aiming at the wide lane every 14 ticks finished the first 24 Easy courses in 80.1 s on average, scoring 162.3. The same strategy scored 162.4, 159.4 and 158.3 on Normal, Hard and Expert. The larger difficulty difference is in the accuracy needed to keep full speed. These are scripted inputs. They do not establish human completion rates.

| Normal, same first six seeds | Good | Great | Score gap |
|---|---|---|---:|
| 16 | Wide route, save boost, 56.8 s / 200 | Wide route, eight boosts, 51.4 s / 200 | 0 |
| 17 | Clean arrows, four wide forks, 53.2 s / 196 | All 32 fast exits, 50.0 s / 200 | 4 |

All six pairs gave the same result. Distance pays 150 and each of the 50 reachable 0.8-second savings pays one more point. The proof pilot leaves at least eight ticks between adjacent edges and avoids the lips by six pixels. The new server replay and submission grade both certified every best at exactly tick 3,000. A successful proof uses at most 204 input edges. Old deals keep their generator pin, sim, stepper and scoring.

### Browser comparison

Local production builds in Chromium with a fresh context at each size. The first move is the first observed steerable tick after clicking Play. The idle sample is the longest unchanged text with no live DOM control before mount. The separate three-second red light in revision 16 is included in the first move. The 390 × 844 DOM has a word and a numeral in both versions. Revision 17 also draws elapsed time and a short split inside the canvas. DOM coverage excludes those pixels.

| Viewport | Play to first move, ms | Longest idle, ms | Targets | DOM words / area | Frame mean / p95, ms |
|---|---|---|---|---|---|
| 375 × 667 | 8,545 → 4,870 | 692 → 285 | 3 → 2 | 1 / 0.74% → 1 / 0.77% | 24.73 / 50.1 → 21.72 / 33.4 |
| 390 × 844 | 7,706 → 6,595 | 1,056 → 1,078 | 3 → 2 | 1 / 0.56% → 1 / 0.56% | 22.39 / 33.4 → 23.57 / 50.0 |
| 1440 × 900 | 6,639 → 6,652 | 327 → 702 | 3 → 2 | 36 / 4.49% → 40 / 4.56% | 22.35 / 49.9 → 22.93 / 50.0 |

One sample each. Concurrent work varied, so the difference between two loads is not a reliable measure of the shared app. The flight itself loses exactly 180 locked ticks. The header, challenges and key legend contribute to desktop text. I observed press and release in the sim with Chromium touch events, a mouse and Space. First pointer to action in these samples was 24 → 19 ms, 4 → 13 ms and 3 → 4 ms respectively. Chromium reported 41.5 → 39.8 MB of JS heap at 390 × 844. This excludes the graphics buffers. No physical handset, power or battery measurement.

The earlier build drew the entire world twice, once clipped to a thin strip at the bottom. I removed that second pass in 17. Live play now puts the still sky behind the moving foreground, caches the bracket sprites and stops the walls at the two rails. The small-screen sheet shows the new clock and progress bar above the course, a wider view of the approach, both rails, a hull ring and the gold exit marks. The old start deck, boost strip and swipe area are gone. Desktop keeps the cabinet, replacing speed with fast exits, the boost shortcut with the hold instruction and the older goal with the gate objective. The height of the shorter viewport still requires scrolling on the separate game page.

The first small-screen run failed at 515 ticks in 17.4 s, just below the 30 ticks per second limit. A second run in isolation passed at 769 ticks and 18.5 ms per frame. Performance under load is still a risk.

Under load, the desktop check failed at 39.8 ms. In consecutive tests with other checks running I saw 26.7 ms on revision 16 and 22.2 ms on early 17. The final renderer measured 26.8 ms under load and **17.8 ms in isolation**, passing `arcade-play-check hover --desktop` at both desktop sizes with the 18.3 ms limit unchanged. These measurements include the browser and compositor. I cannot attribute the whole improvement to the renderer.

### Verification

* **Pass** — production build, `hover-pitch-check` at full depth and `repeat-check hover-pitch-check` (10/10 at quick depth), `hover-check`, `arcade-self-replay-check 40` for all 20 Hover entries (800 runs), `ci-shards-check`. The stored-run guard compared 442 prior entries and the surrounding object with HEAD and found only one new 200-point run. No change to `bun.lock`.
* **Pass** — `arcade-fx-check` parts 7/130 and 8/130, the two Hover seeds in that check. Its entry exercises older Hover art. The live flight also ran in Chromium. `arcade-play-check hover` covered 15 s at 18.5 ms per frame, with a 4.8 px/tick maximum step. `arcade-device-bottom-check hover` passed all six configurations. `bottom-clearance-check hover` passed on the production stage after a Vite warm-up timeout. Desktop and timings above use the local production build.
* **Pass** — the new standard entry's four perfect lines, zero on idle, one on first action and all 52 extra assertions in isolation. `staged-demos-check hover` with the new bundled recording as input passed all 142 assertions. The original recording stays at 16 on disk. `game-guide`, `game-catalogue`, `practice-stamps`, both `tile-scenes` exports and `reveal-palette` ran. Browser photography timed out at full resolution, so I drew the real example at tick 2,340 at five times resolution in Chromium, then used `tile-photos --cut`. The poster is 28 KB.
* **Before approval, fail** — `hover-ladder-check` (6 of 116 assertions), `hover-standard-check` (4/85), `hover-x200-check` (4/71), `hoverRace-check` (19/4,865) and `arcade-standard-check hover` (4/619). These expect revision 16, its level table, intro acceptance or the old 58 s threshold. The older race proof still graded 480 of 480 at 200. The live roster now runs `scripts/arcade-standard/next/hover.ts`. The stamp lines are below.
* **Type check** — the TypeScript API checked the changed files. After correcting the staged log and Normal-level construction, all new code passed. The shared `arcade-self-replay-check.ts` still has 21 diagnostics on unchanged lines for duplicate imports, One Match and Tight Fit fixture shapes and an unchecked index. I left the existing test lines intact. This was a scoped check. The earlier repository-wide run was stopped for memory pressure.
* **Pass** — `reveal-score-check` (2,202 rows), `game-identity-check`, `design-lint-check`, `game-guide-check`, `game-catalogue-check`, `practice-bests-check`. The final production browser run used a Vite sidecar for the checker’s six source imports. A first attempt there failed to load React's CommonJS exports. The retry used Vite's normal prebundling, with the game and checks untouched.
* **Before approval, fail** — `staged-demos-check hover` on the original revision 16 recording (3 of 184). `replay-check` (7 of 19,693) sends the new run to the pre-race server in its private comparison table, resulting in zero on tick 96. The production grade returned 200 at tick 3,000. In an independent comparison of the actual replay with ReplayTimeline, the cut states at 1, 1,000, 1,507, 2,999 and 3,000 and reverse seeks back to 1,507 and 1 were equal. The production replay also marks fast exits. The unpartitioned `arcade-fx-check` exceeded 1,800 s. Both parts covering this game passed again after the last renderer change.

### After the stamp approval

* **Pass** — `hover-ladder-check` (116), `hover-standard-check` (86), `hover-x200-check` (72), `hoverRace-check` (4,865 including all 480 revision 16 courses), `staged-demos-check hover` (142) and `arcade-standard-check hover` (711, including the archived entries). An intentional checkpoint error in the older proof was detected. The file for the old demo stays on disk. The revised selector uses the staged log for 17.
* The check files have six existing TypeScript diagnostics on unchanged lines, involving an environment index, optional fields, a window index, two possibly missing values and `import.meta.path`. No diagnostic pointed to a new line.

### Direction review on 30 December

Joe asked to keep this build to play. [Direction](https://github.com/Joefed98/brain-blitz-duel/blob/ad964ead7ecc4655e6ef69d9858924cffff80de7/docs/build-dec-2026/joe-direction-dec30.md) agrees with the fast line. The feel note asks for momentum on release and moving through gates on a rise, fall or level line. In a 5.65 s Chromium capture, seven changes of press state moved the ship between those lines. The engine flame follows each press and the bracket and split stay with the gate.

The older concept specifies a stored boost activated from a bottom bar and an extra start on lights. The initial brief also suggested a second thumb could spend a boost. The approved pitch build replaces both with the line itself and a single countdown. Compared with the [signed look](https://github.com/Joefed98/brain-blitz-duel/tree/5de99b33/docs/design/mockups-dec-2026/claude/retro/round-3/hover), the bottom bar is gone. The camera shows both rails, with the saucer further left, more room ahead, a clock beside the progress line, gold brackets and a brief time split. The pixel saucer, bright gates, space background, [fly-out, falling saucer and banked marquee](https://github.com/Joefed98/brain-blitz-duel/tree/3472d3cc/docs/design/mockups-dec-2026/finishes/retro/hover) and the two-part saucer box remain. The live split is elapsed time lost, never points. No flight change in this review.

## Applied stamp changes

<details>
<summary>Hover · applied stamp updates</summary>

Applied under the 30 December approval. Revision 16 still runs under its own pin and standard proof. Its recording remains in place.

**`scripts/hover-ladder-check.ts`**

```diff
+ import { HOVER_REV_PITCH, HP_LEVELS } from "../src/lib/arcade/hoverPitch";
@@ line 119 @@
-   ok(LIVE_BANDS.hover.rev === HOVER_REV_RACE && LIVE_BANDS.hover.curve === HR_V16_BAND_CURVE, "LIVE_BANDS names hoverRev 16 (the race) and its core line"); // Changed 24 Dec 2026 (Joe's standing rule): hoverRev 16 (22 Dec 2026; hoverRace-check); before: hoverRev 13 on HOVER_V12_BAND_CURVE
+   ok(LIVE_BANDS.hover.rev === HOVER_REV_PITCH && LIVE_BANDS.hover.curve === HR_V16_BAND_CURVE, "LIVE_BANDS names hoverRev 17 (the race) and its core line");
@@ line 120 @@
-   ok(/hoverRev=16\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 16 (${PRACTICE_STAMPS.hover})`); // Changed 24 Dec 2026 (Joe's standing rule); before: 13
+   ok(/hoverRev=17\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 17 (${PRACTICE_STAMPS.hover})`);
@@ line 121 @@
-   ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_RACE, "practice's definition deals hoverRev 16"); // Changed 24 Dec 2026 (Joe's standing rule); before: hoverRev 12
+   ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_PITCH, "practice's definition deals hoverRev 17");
@@ line 167 @@
-     ok(JSON.stringify(reg) === JSON.stringify(HOVER_RACE_LEVELS[level]), `${level}: the registry is HOVER_RACE_LEVELS' row (${JSON.stringify(reg)})`);
+     ok(JSON.stringify(reg) === JSON.stringify(HP_LEVELS[level]), `${level}: the registry is HP_LEVELS' row (${JSON.stringify(reg)})`);
```

**`scripts/hover-standard-check.ts`**

```diff
+ import { HOVER_REV_PITCH } from "../src/lib/arcade/hoverPitch";
@@ line 143 @@
-   ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === 16, "rooms deal hoverRev 16 (the flight race)");
+   ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === 17, "rooms deal hoverRev 17 (pitch and dive)");
@@ line 145 @@
-   ok(HOVER_REV_RACE === 16 && /hoverRev: HOVER_REV_RACE, timeLimitMs: HOVER_RACE_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 16");
+   ok(HOVER_REV_RACE === 16 && HOVER_REV_PITCH === 17 && /hoverRev: HOVER_REV_PITCH, timeLimitMs: HOVER_PITCH_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 17");
@@ line 146 @@
-   ok(LIVE_BANDS.hover.rev === 16 && LIVE_BANDS.hover.curve === HR_V16_BAND_CURVE, "LIVE_BANDS lists hoverRev 16 on its core line");
+   ok(LIVE_BANDS.hover.rev === 17 && LIVE_BANDS.hover.curve === HR_V16_BAND_CURVE, "LIVE_BANDS lists hoverRev 17 on its core line");
@@ line 152 @@
-   for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
+   for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) {
@@ line 154 @@
-     ok((acceptIntroDemo("hover", row) !== null) === (rev === 16), `Hover intro accepts only revision 16 (tested ${rev})`);
+     ok((acceptIntroDemo("hover", row) !== null) === (rev === 17), `Hover intro accepts only revision 17 (tested ${rev})`);
```

**`scripts/hover-x200-check.ts`**

```diff
@@ line 163 @@
-   ok(generateHover().hoverRev === 16 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 16 (the flight race)");
+   ok(generateHover().hoverRev === 17 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 17 (pitch and dive)");
@@ line 165 @@
-   ok(/hoverRev: HOVER_REV_RACE, timeLimitMs: HOVER_RACE_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 16 (hoverRev 10 is hoverRev 9's play)");
+   ok(/hoverRev: HOVER_REV_PITCH, timeLimitMs: HOVER_PITCH_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 17 (hoverRev 10 is hoverRev 9's play)");
@@ line 170 @@
-   ok(LIVE_BANDS.hover.rev === 16 && LIVE_BANDS.hover.curve === HR_V16_BAND_CURVE, "the help reads the dealt curve for hoverRev 16");
+   ok(LIVE_BANDS.hover.rev === 17 && LIVE_BANDS.hover.curve === HR_V16_BAND_CURVE, "the help reads the dealt curve for hoverRev 17");
@@ line 173 @@
-   for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
+   for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) {
@@ line 175 @@
-     ok((acceptIntroDemo("hover", row) !== null) === (rev === 16), `Hover intro accepts only revision 16 (tested ${rev})`);
+     ok((acceptIntroDemo("hover", row) !== null) === (rev === 17), `Hover intro accepts only revision 17 (tested ${rev})`);
```

**`scripts/hoverRace-check.ts`**

```diff
+ import { HP_LEVELS } from "../src/lib/arcade/hoverPitch";
@@ line 89 @@
-     const d = generateHover(level);
+     const d = withDealOptions({ pins: ["hoverPrePitch"] }, () => generateHover(level));
@@ line 267 @@
-   for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(HOVER_RACE_LEVELS[level]), `${level}: the registry's settings are the sim's`);
+   for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(HP_LEVELS[level]), `${level}: the registry's settings are the sim's`);
```

**`scripts/arcade-standard-check.ts`**

```diff
@@ line 71 @@
-   { type: "hover", field: "hoverRev", rev: 16, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+   { type: "hover", field: "hoverRev", rev: 17, batch: "A" },
```

**`scripts/arcade-standard/hover.ts`**

```diff
+ export { entry } from "./next/hover";
@@ line 80 @@
- export const entry: StdEntry = {
+ export const flight16: StdEntry = {
```

**`scripts/release-standard.ts`**

```diff
+ import { flight16 } from "./arcade-standard/hover";
@@ line 217 @@
- export const historicalEntries: StdEntry[] = [leanEntry, outpostFirstEntry];
+ export const historicalEntries: StdEntry[] = [leanEntry, outpostFirstEntry, flight16];
```

**`scripts/replay-server-table.ts`**

```diff
+ import { HOVER_REV_PITCH } from "../src/lib/arcade/hoverPitch";
+ import { replayHoverPitchRun } from "../src/lib/duel/hoverPitch";
@@ line 92 @@
-   hover: (p, a) => (p.hoverRev === HOVER_REV_RACE ? replayHoverRaceRun(p.seed, a, puzzleLevel(p)) : replayHoverRun(p.seed, a, p.hoverRev)),
+   hover: (p, a) => p.hoverRev === HOVER_REV_PITCH ? replayHoverPitchRun(p.seed, a, puzzleLevel(p)) : (p.hoverRev === HOVER_REV_RACE ? replayHoverRaceRun(p.seed, a, puzzleLevel(p)) : replayHoverRun(p.seed, a, p.hoverRev)),
```

**`scripts/staged-demos-check.ts`**

```diff
+ import { existsSync } from "node:fs";
@@ line 41 @@
-   const f = JSON.parse(readFileSync(fixturePath(game), "utf8")) as StagedFixture;
+   const bundle = `src/lib/duel/bundledDemos/staged/${game}.json`;
+   const f = JSON.parse(readFileSync(existsSync(bundle) ? bundle : fixturePath(game), "utf8")) as StagedFixture;
```

</details>

### A second recording on the old stamp

During Rally’s checks, `retro-demos-check` failed four assertions. The in-app staged intro is on revision 17. The Retro recording used by the separate save tool still had a 96 s revision 16 puzzle. Its old inputs score 18 if fed to 17. I’ll preserve that original run and prove it on its original deal, then use `retro-demos-record.ts hover` for the 93 s revision 17 course. Only the current demo and stamp expectations move. No change to the game, the old staged fixture or the replay list.

<details>
<summary>Hover · second intro, applied stamp lines</summary>

The separate Retro save recording on revision 17 scored 200. The original revision 16 log moved intact to `scripts/fixtures/hover-retro-demo-16.json` and has a separate server proof. PASS `retro-demos-check` (127), `repeat-check retro-demos-check` (10/10) and `ci-shards-check`.

**`scripts/retro-demos-check.ts`**

```diff
@@ -48 +48 @@ const versions: Record<string, [number, number, boolean, boolean]> = {
-  snake: [16, 18, false, true], hover: [16, 16, true, true], breaker: [17, 17, true, true], blockfall: [6, 6, true, true],
+  snake: [16, 18, false, true], hover: [17, 17, true, true], breaker: [17, 17, true, true], blockfall: [6, 6, true, true],
@@ -53 +53 @@ const versions: Record<string, [number, number, boolean, boolean]> = {
-const replaced: Record<string, number[]> = { hover: [12, 14], breaker: [13, 15, 16], blockfall: [2, 5], burst: [14, 17], wavefront: [16, 18], cross: [13, 17, 18], rally: [16], beat: [15], pinball: [9, 10] };
+const replaced: Record<string, number[]> = { hover: [12, 14, 16], breaker: [13, 15, 16], blockfall: [2, 5], burst: [14, 17], wavefront: [16, 18], cross: [13, 17, 18], rally: [16], beat: [15], pinball: [9, 10] };
@@ -90,0 +91,9 @@ for (const demo of fixture.demos) {
+// The saved v16 tap run remains a v16 proof even after the live recording switches to pitch.
+{
+  const demo = JSON.parse(readFileSync("scripts/fixtures/hover-retro-demo-16.json", "utf8")) as RetroDemoFixture["demos"][number];
+  const { full, pub } = withDealOptions({ pins: ["hoverPrePitch"] }, () => exampleDeal("hover"));
+  ok(demo.type === "hover" && demo.field === "hoverRev" && demo.rev === 16 && pub.type === "hover" && pub.hoverRev === 16 &&
+    canon(demo.puzzle) === canon(pub) && runSeed(demo.run) === pub.seed, "hover: archived demo matches the original revision 16 example");
+  ok(demo.score === 200 && serverScore(full, demo.run) === demo.score && demo.run.length <= DEMO_MAX_CHARS, "hover: original revision 16 demo still scores 200");
+}
+
```

</details>

The scoped type check reported a missing global `Bun` in the original process-launch line of `retro-demos-check.ts`. None of the changed lines had diagnostics. The other nine Retro demos match their previous entries exactly.
