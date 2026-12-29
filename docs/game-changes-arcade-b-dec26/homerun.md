# Home Run in three innings (`homerunRev` 10)

## What was wrong

Three quick outs ended the innings, so a weaker player could be finished at 40 seconds and watch the room for over a minute, while a strong one batted on. Between a play and the next pitch there were 3.3 seconds of nothing, so the good decision (is this one worth a swing?) came round too seldom.

## What changed, and why

- **Three innings of exactly 25 seconds**, an 80 second run. At each bell the bases, the count and the outs start again for everyone.
- **Nine pitches an innings on fixed ticks, the same for the whole room.** They come from the dealt pitches alone, spread so the last is decided just before the bell. No ball is ever in the air when a bell goes, so no hit can be lost. The time from the plate to the next release is 1.8 to 2.2 seconds, down from 3.3 after the result. The obvious other way, a gap that follows each result, leaves dead time at the end of an innings and puts players out of step.
- **Nobody sits out.** The third out clears the bases, and so does every out after it, but the batting goes on to the bell.
- **Each out still in hand at a bell pays 5**, only in an innings with a swing in it.
- **A ball outside the box hit fair now pops up for an out.** This goes past "the swing stays exactly as it is", so it is Joe's to accept or refuse. Without it the change did not work: measured on Normal, a batter who swung at everything averaged 175 and one who left the balls alone 136, so laying off was simply wrong. With it they average 111 and 142. The swing's reading, its windows, the pitches, the fielders and the lit gaps are untouched, and missing or fouling a ball is as before.

The moment to protect, two outs and the last pitch before the bell: swinging at a strike is worth 1 to 13 points with nobody on, 6 to 23 with a runner on second, 12 to 43 with the bases loaded (weak to elite batters, before the caps). Swinging at a ball loses 3 to 5. Both answers can be right, and it is reading the pitch that decides.

## The stamp and its 200

`homerunRev` 10.

| Part           | Max | How it pays                                   |
| -------------- | --: | --------------------------------------------- |
| Runs           | 110 | 10 each, full at 11                           |
| Hits and walks |  45 | 3 each, full at 15                            |
| Outs left      |  45 | 5 for each out still in hand at the three bells |

The starting point was 105, 50 and 45. More pitches filled those too early, so runs and hits pay a little less each and need more of them.

No input scores 0. One swing and then nothing scores 5 as a rule, 13 at the most measured.

## Round length

- Before: up to 117 seconds, and anywhere from about 40 to 116 for the room (it ended at three outs or full marks).
- After: 80.0 seconds for everyone, always. The proved runs all finish at 80.0. The round's own limit is 83 seconds.

## Numbers to tune

All in `src/lib/arcade/homerunInnings.ts`: `HR10_RUN_EACH` 10, `HR10_RUNS_FULL` 11, `HR10_ON_BASE_EACH` 3, `HR10_ON_BASE_FULL` 15, `HR10_OUT_EACH` 5, `HR10_PITCHES` 9, `HR10_LEAD` 30, `HR10_BREAK` 75, `HR10_HOLD` 120 (ticks, 60 a second). The deal has to be built again after any change to the last four.

Measured batters, median score and the share of runs at 200:

| Level  | Weak | Average | Good     | Great     | Near-perfect | Elite     |
| ------ | ---: | ------: | -------: | --------: | -----------: | --------: |
| Easy   |   92 |     144 | 185, 3%  | 195, 27%  | 200, 62%     | 200, 70%  |
| Normal |   61 |     106 | 173, 1%  | 195, 23%  | 200, 58%     | 200, 71%  |
| Hard   |   37 |      84 | 156      | 190, 13%  | 195, 40%     | 200, 67%  |
| Expert |   32 |      68 | 148      | 189, 8%   | 195, 42%     | 200, 61%  |

On `homerunRev` 9, Normal was 106, 160, 197 and 200 for the first four. These are bots, not people.

## Pictures

`homerun-before.png` and `homerun-after.png`: two runners on, the pitch half a second out of the hand. New on the board are the third out lamp, the innings and its clock, and the eleventh run lamp. Between innings the same board says, for instance, "2 outs left: +10" and "Innings 2 of 3".

## Check lines changed

No limit was loosened. Lines starting with `-` are the old text and `+` the new, exactly.

**`scripts/arcade-standard-check.ts`**: the roster names the stamp rooms deal.

```diff
-  { type: "homerun", field: "homerunRev", rev: 9, batch: "Sports" },
+  // 26 Dec 2026 (the outside review): homerunRev 10, runs 110, hits and walks 45, outs left 45.
+  { type: "homerun", field: "homerunRev", rev: 10, batch: "Sports" },
```

**`scripts/homerun-v9-check.ts`**: it still proves `homerunRev` 9, now under the era pin, because rooms deal 10. No assertion changed.

```diff
- *  6. rooms deal homerunRev 9 with its words; the pin `homerunPreSwipe` deals homerunRev 8 with its own; no intro demo
+ *  6. with the pin `arcadePreB` (rooms deal homerunRev 10 since 26 Dec 2026), homerunRev 9 is dealt with its words; the pin `homerunPreSwipe` deals homerunRev 8 with its own; no intro demo
+  // Rooms deal homerunRev 10 since 26 Dec 2026 (arcade-b-check); this check keeps proving homerunRev 9 under its era pin.
+  const preB = setDealPin("arcadePreB", true);
+  setDealPin("arcadePreB", preB);
```

**`scripts/arcade-standard/homerun.ts`**: the game's entry follows the dealt stamp. Every kind of assertion in it stays, on the new parts (the grand slam is 43 where it was 65, being 4 runs and a hit). It gains three: outs pay 5 each, they pay at the bell and not before, and one out made is 195.

```diff
- * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 9 since 23 Dec 2026, the swipe is the swing:
- * runs 150 and hits or walks 50; see ./entry.ts and docs/arcade-standard/homerun.md). Perfect runs are the flawless
- * batter's (scripts/homerun-v9-oracle.ts, full swipes alone and smooth swipes alone) on rev 8's proved Normal deal, replayed through
- * the server path; at quick depth 24 of the 120 (spread through the deal), at full depth all of them and every level's.
+ * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 10 since 26 Dec 2026, three innings of 25 s: runs 110,
+ * hits and walks 45, outs left 45; see ./entry.ts and docs/arcade-standard/homerun.md). Perfect runs are the flawless
+ * batter's (scripts/homerun-v10-oracle.ts, full swipes alone and smooth swipes alone) on its proved Normal deal, replayed
+ * through the server path; at quick depth 24 of the deal (spread through it), at full depth all of them and every level's.
+ *
+ * Changed on 26 Dec 2026 (the outside review, listed for Joe in the PR): the entry follows the dealt stamp, homerunRev 10.
+ * Rev 9's entry is in git history; homerun-v9-check still proves rev 9's deal and scoring.
-import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V9, HOMERUN_REV_9, HOMERUN_STD_SPEC_V9, type HomerunState } from "../../src/lib/arcade/homerun";
-import { hr5InitInn, HR_LEVELS, HR9_INPUT_START, HR9_INPUT_SWING, HR8_ON_BASE_FULL, HR8_RUNS_FULL } from "../../src/lib/arcade/homerunInnings";
-import { HOMERUN_DEAL_V8 } from "../../src/lib/duel/homerunDealV8.server";
+import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V9, HOMERUN_REV_10, HOMERUN_STD_SPEC_V10, type HomerunState } from "../../src/lib/arcade/homerun";
+import { hr5InitInn, HR_LEVELS, HR9_INPUT_START, HR9_INPUT_SWING, HR10_ON_BASE_FULL, HR10_RUNS_FULL } from "../../src/lib/arcade/homerunInnings";
+import { HOMERUN10_DEAL } from "../../src/lib/duel/homerunDealV10.server";
-import { oracleRunV9, playLogV9, storedScoreV9 } from "../homerun-v9-oracle";
+import { oracleRunV10, playLogV10, storedScoreV10 } from "../homerun-v10-oracle";
-const REV = HOMERUN_REV_9;
+const REV = HOMERUN_REV_10;
-const normal = HOMERUN_DEAL_V8.normal;
+const normal = HOMERUN10_DEAL.normal;
-  const score = storedScoreV9(seed, events, level);
-  const parts = homerunStdParts(playLogV9(seed, events, level)) ?? [];
+  const score = storedScoreV10(seed, events, level);
+  const parts = homerunStdParts(playLogV10(seed, events, level)) ?? [];
-const oracle = (seed: number, level: (typeof HR_LEVELS)[number], style: HrStyle) => oracleRunV9(seed, level, style).events;
+const oracle = (seed: number, level: (typeof HR_LEVELS)[number], style: HrStyle) => oracleRunV10(seed, level, style).events;
-  before: 8,
-  parts: HOMERUN_STD_SPEC_V9.parts,
+  before: 9,
+  parts: HOMERUN_STD_SPEC_V10.parts,
-      ...seeds.map((seed) => replayed(seed, oracle(seed, "normal", style), `the flawless ${style} batter on rev-9 Normal deal seed ${seed}`)),
-      ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN_DEAL_V8[l].map((seed) => replayed(seed, oracle(seed, l, style), `the flawless ${style} batter on rev-9 ${l} seed ${seed}`, l))) : []),
+      ...seeds.map((seed) => replayed(seed, oracle(seed, "normal", style), `the flawless ${style} batter on rev-10 Normal deal seed ${seed}`)),
+      ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN10_DEAL[l].map((seed) => replayed(seed, oracle(seed, l, style), `the flawless ${style} batter on rev-10 ${l} seed ${seed}`, l))) : []),
-  core: { fullAt: HR8_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
+  core: { fullAt: HR10_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
-    ok(HOMERUN_STD_SPEC_V9.parts.map((x) => `${x.key}:${x.max}`).join() === "core:150,onbase:50", "homerunRev 9's parts (150 + 50)");
-    for (let n = 0; n <= 12; n++) ok(p(base({ onBase: n }), "onbase") === Math.min(50, 5 * n), `${n} hits or walks → ${Math.min(50, 5 * n)}`);
-    for (let n = 0; n <= 12; n++) ok(p(base({ runs: n }), "core") === Math.min(150, 15 * n), `${n} runs → ${Math.min(150, 15 * n)}`);
-    ok(game.score(base({ runs: 4, onBase: 1 })) === 65, "a grand slam alone is 65");
-    ok(p(base({ runs: 6, onBase: 10 }), "core") === p(base({ runs: 6 }), "core"), "the hits and walks never cost runs");
+    ok(HOMERUN_STD_SPEC_V10.parts.map((x) => `${x.key}:${x.max}`).join() === "core:110,onbase:45,outs:45", "homerunRev 10's parts (110 + 45 + 45)");
+    for (let n = 0; n <= 18; n++) ok(p(base({ onBase: n }), "onbase") === Math.min(45, 3 * n), `${n} hits or walks → ${Math.min(45, 3 * n)}`);
+    for (let n = 0; n <= 13; n++) ok(p(base({ runs: n }), "core") === Math.min(110, 10 * n), `${n} runs → ${Math.min(110, 10 * n)}`);
+    for (let n = 0; n <= 9; n++) ok(p(base({ kept: [Math.min(3, n), Math.min(3, Math.max(0, n - 3)), Math.max(0, n - 6)] }), "outs") === 5 * n, `${n} outs left at the bells → ${5 * n}`);
+    ok(p(base({ kept: [3], outs: 0 }), "outs") === 15, "outs are paid at each bell, not before it");
+    ok(game.score(base({ runs: 4, onBase: 1 })) === 43, "a grand slam alone is 43");
+    ok(p(base({ runs: 6, onBase: 15, kept: [0, 0, 0] }), "core") === p(base({ runs: 6 }), "core"), "the other parts never cost runs");
-    ok(game.score(base({ runs: HR8_RUNS_FULL, onBase: HR8_ON_BASE_FULL })) === 200, `${HR8_RUNS_FULL} runs and ${HR8_ON_BASE_FULL} hits or walks → 200`);
-    ok(game.score(base({ runs: HR8_RUNS_FULL - 1, onBase: HR8_ON_BASE_FULL })) < 200, "a run short of the full core is short of 200");
-    ok(base({}).rev === REV && base({}).inn!.level === "normal9", "the dealt game's state carries homerunRev 9 on its own Normal");
+    ok(game.score(base({ runs: HR10_RUNS_FULL, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 3] })) === 200, `${HR10_RUNS_FULL} runs, ${HR10_ON_BASE_FULL} hits or walks and nine outs left → 200`);
+    ok(game.score(base({ runs: HR10_RUNS_FULL - 1, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 3] })) < 200, "a run short of the full core is short of 200");
+    ok(game.score(base({ runs: HR10_RUNS_FULL, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 2] })) === 195, "one out made is five short of 200");
+    ok(base({}).rev === REV && base({}).inn!.level === "normal10", "the dealt game's state carries homerunRev 10 on its own Normal");
```

**`scripts/arcade-self-replay-check.ts`**: two entries added at the end of the list, `homerun/v10` and `homerun/v10-expert`, with their import. Nothing else in the file changed.

**`scripts/fixtures/replay-runs.json`**: one run added; the 420 there are kept as they were.

**`scripts/fixtures/staged-demos/homerun.json`**: the intro demo recorded again on `homerunRev` 10. The one recorded on 9 no longer plays, by the app's own rule.

Not a check's assertion, but in the same build: `scripts/score-row-build.ts` gains `"homerun:Hits and walks": { short: "Hits" },`, so the intro chip reads "Hits 45" and not "Hits and 45". `scripts/shots/` and `scripts/audit/playthrough/runs.ts` play the new stamp.

## Checks

Run on the game's own branch, one at a time on a very busy machine; the merged branch's results are in this folder's `README.md`. Home Run's own server replay prints "client/server desync" lines during `homerun-v9-check`: those are its tampering tests, as before.

| Check | Result |
| --- | --- |
| arcade-b-check --type=homerun | pass, 55 of 55 |
| arcade-b-legacy-check --type=homerun | pass, 40 of 40 runs identical |
| arcade-standard-check homerun | pass (the whole roster timed out at 600 s, with Home Run's own line passed) |
| arcade-self-replay-check, the 14 Home Run entries | pass, 40 of 40 runs each |
| replay-check | pass |
| reveal-score-check | pass |
| arcade-fx-check, parts 57/114 and 58/114 (Home Run's) | pass (the whole check timed out at 600 s) |
| homerun-check, homerun-innings-check, homerun-v7-check, homerun-v8-check, homerun-v9-check | pass |
| home-run-top-bins-demos-check, staged-demos-check homerun | pass |
| practice-bests-check, practice-goals-check, practice-stamps --check, round-max-check, score-bug-check | pass |
| game-catalogue-check, game-guide-check, category-pool-check, clock-display-check | pass (the catalogue failed once until it was rebuilt) |
| score-row-check, design-lint-check, haptics-check, voice-cues-check, moments-group4-check | pass |
| sports-controls-legacy-check, comebacks2-legacy-check, d6-sports-levels-check, empty-sports-runs-check, sports-overhaul-fx-check | pass |
| three-sports-check, three-tilt-check, sound-batch6-check, sound-review-fixes-check, offline-media-refresh-check, server-task-check, ci-shards-check | pass |
| eslint on the changed files | pass, no errors |
| tsc | pass on the first commit; two small text edits in `homerun.tsx` and `homerunPark.renderer.ts` came after it |
| score-row-other-check, room-practice-parity-check, presentation-geometry-check, desktop-buttons-check, offline-art-check | fail, and fail the same way without this change |
| deal-identity-check | fail, 3: "rooms" fails without this change too; the pin count (219, now 220) and "options arcadePreB" come from the shared `arcadePreB` pin. Home Run's 12 recorded deals are identical |
| score-chips-fit-check --games=homerun | fail: 375 by 667 and 390 by 844 pass, 320 by 568 timed out loading the page; run it again |
| arcade-play-check homerun | not proved: the page or its server never loaded; run it again |
| practice-switch-check | not proved: a page reload timed out; run it again |

## Not certain

- The new intro demo passes its check and was watched through all five clips in the app's real intro.
- The deal was proved with a flawless batter, and the scores above are bots'. Whether nine pitches in 25 seconds feels brisk or rushed is for Joe's thumb.
