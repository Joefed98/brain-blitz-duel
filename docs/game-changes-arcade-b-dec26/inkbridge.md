# Rainbow Bridge: six anchor puzzles in 75 seconds (`inkRev` 20)

Game changes, Arcade B, 26 December 2026. The rules are in `docs/arcade-standard/inkbridge.md`.

![Before](inkbridge-before.png) ![After](inkbridge-after.png)

Both at 390 × 844, mid-play on level 4, the coin off the ink. Before: `inkRev` 19, one of ten levels. The picture after is still to
be taken (the coin hopping over a bird, one of six levels); the command is in section 7.

## 1. What was wrong

The bending ink surprises once, but ten drops in 120 s asked much the same thing of it over and over, and holding a line at an
anchor rarely mattered. The game's best decision, where to hold the ink, was buried in repeats.

## 2. What changed

Six levels in 75 s, at every difficulty. Each asks the ink a different question, always in this order:

| Level | The question | The wrong line |
| --- | --- | --- |
| 1 Spring | a long free line throws the coin up into a high pot | rolling in |
| 2 Roll | held stiff at an anchor, the coin rolls | the same line left free throws it off |
| 3 Half | an anchor part of the way along lets the ink give only some of its spring | all of the spring, or none |
| 4 Both | one line used twice: spring off its free side over a bird, then roll down its held side | the same line all stiff, or all free |
| 5 Slip | an anchor stands just off the good line, which must stay clear of it | the line through the anchor |
| 6 Two | a second line, held at an anchor, under the first | the second line alone, or one straight ramp |

- `ink-anchor-check` measures each question on every dealt level (how much the ink gives where the coin lands, held or not, the
  bounces, the bird in the way) and proves that the wrong kind of line misses. No level's proved line pots the coin on another
  level of its course.
- **The steps up:** Easy's pots stand still and nothing is drawn in flight. Normal moves the pot on level 5 and draws level 6 in
  flight. Hard and Expert move it on level 3, draw levels 5 and 6 in flight and spring the coin twice on level 6.
- The ink, its preview, the coin, the anchors, the drawing and undo are `inkRev` 19's, tick for tick.

**Different from the brief in four places.**

- **Half, both and slip** replace the brief's slots 3 to 5 (half and half, a bird in the way, a moving pot). A moving pot is about
  timing, not about the ink, so it is a step up on the harder levels instead of a question of its own.
- **Easy's pot is 88 px, not 110.** At 110 almost any line on level 4 potted, stiff or springy, so there was no question.
- **80 deals a level, not 120** (40 courses and their mirrors), the floor the brief allowed. The extra rule below made the search
  several times longer.
- **An extra rule: a real finger must find the line.** The older proof shook a line but always drew it with evenly spaced
  points. Redrawn at a finger's own speed, the first courses' level 4 potted only about one time in four. Every proved line is now
  redrawn by twelve different fingers, and at least 8 of the 12 must pot on Easy, 6 on Normal, 5 on Hard and Expert.

| Redraws that pot, of 12, on average | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| `inkRev` 19 (first 20 courses) | 10.8 | 7.0 | 6.2 | 7.3 |
| `inkRev` 20 (every deal) | 10.8 | 9.3 | 8.6 | 8.7 |

## 3. Stamp and points

`inkRev` 20: **Coins potted 120** (20 each) + **Ink efficiency 48** (8 each) + **Completion speed 32** (all six only) = 200.

## 4. Round length

| | Before (rev 19) | After (rev 20) |
| --- | --- | --- |
| Clock | 120 s | 75 s |
| Proved run at a finger's pace, the slowest of all deals | 55.0 s to the last Release (Easy 31.9, Normal 44.9, Hard 53.9, Expert 55.0) | 31.2 s (Easy 23.8, Normal 27.7, Hard 30.1, Expert 31.2) |

All 80 deals at each level score exactly 200 through the server's own grading. The proved run knows its lines, so it is far quicker
than a person working them out.

## 5. Numbers to tune

| Number | Easy / Normal / Hard / Expert | Where |
| --- | --- | --- |
| Clock | 75 s | `INK_ANCHOR_RUN_S`, `src/lib/arcade/inkAnchors.ts` (and `INKBRIDGE_ANCHORS_TIME_MS`, `src/lib/duel/types.ts`) |
| Seconds left for all the speed points | 30 / 28 / 25 / 22 | `INK_ANCHOR_LEVELS.speedFullLeftS`, same file (mirrored in `src/lib/levels/gameLevels.ts`) |
| Ink allowed, % of the target | 250 / 200 / 160 / 135 | `inkPct`, same table |
| Pot width | 88 / 64 / 58 / 58 px | `potW`, same table; needs new courses |
| Ink target, % of the proved line | 140 / 125 / 118 / 112 | `parPct`, same table; needs new courses |
| How sure a finger's line must be | 8 / 6 / 5 / 5 of 12 | `HANDS`, `scripts/ink-anchor-courses.ts`; needs new courses |

**The one to watch is the clock on Normal and above.** Bot trials, 24 runs each:

| Bot | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Average | 143, 5.0 coins | 101, 3.6 coins | 85, 3.0 coins | 77, 2.8 coins |
| Good | 161, 5.4 coins | 122, 4.3 coins | 105, 3.8 coins | 108, 3.8 coins |
| Great | 180, 5.7 coins | 147, 5.0 coins | 110, 3.9 coins | 126, 4.4 coins |
| Elite | 197, 6.0 coins | 182, 5.8 coins | 175, 5.7 coins | 164, 5.4 coins |

The average bot clears all six on Easy 4 times in 24 (about 18 of the 32 speed points when it does) and never on Normal or above.
So "an ordinary player who pots all six gets some speed" is shown on Easy only. Hard is a little harder than Expert for the great
bot, which may be chance over 24 runs. If the last level feels out of reach on the phone, try 85 s first. Changing the clock or
the points after rooms have dealt this stamp needs a new stamp.

## 6. Checks run

Headless, in this game's own worktree. **Pass:** ink-anchor (new; at full depth, and ten runs of ten), ink-flex, ink-levels, ink-v13, ink-v14, ink-x200,
ink-birds, ink-line, ink-live, ink-live-bottom, ink-rainbow, ink-rev3-fix, arcade-b `--type=inkbridge` (also `--full`), arcade-b-legacy
`--type=inkbridge` (40/40), arcade-standard `inkbridge`, arcade-self-replay (this game's four new entries), replay, strategy-demos,
strategy-intro-replay, strategy-historical-demos, strategy-redesign, strategy-visual, six-game-scoring, arcade-batch5,
practice-challenge-fit, practice-bests, practice-goals, arcade-help-bands, game-guide, game-catalogue, game-identity, score-row,
intro-demo, moments-group4, sound-manifest, sound-retheme, sound-review-fixes, round-max, hills, play-control-clearance,
reduced-motion-end, no-side-effect-imports, ci-shards, design-lint. eslint: 0 errors.

**Fail, with the same failing lines before this change:** ink-v11, strategy-overhaul, d6-strategy-levels, scoring-targets,
arcade-tuning-c, practice-challenges (Sudoku and Target), skyline-overhaul, presentation-geometry, room-settings, desktop-buttons.

**Not run:** tsc on the final code (it last passed before the courses were built, and the course builder, the new check, the demo
and the band curve have changed since), arcade-play, arcade-fx, reveal-score, arcade-lowend, strategy-bounds and
safe-area-screens. **staged-demos `inkbridge` will fail** until the demo is recorded on `inkRev` 20.

## 7. The picture after

From the merged tree (it starts its own server, on the port given):

```sh
cd /home/user/brain-blitz-duel && S=/tmp/claude-0/s/592444938297/scratchpad/ink && INK_PORT=5231 INK_CACHE=$S/vite-new bun $S/shot.ts /home/user/brain-blitz-duel 20 0 4 docs/game-changes-arcade-b-dec26/inkbridge-after.png 43
```

It plays deal 0 on Normal by touch at 390 × 844 (scale 2), pots levels 1 to 3 and stops 43 ticks after the coin first lands on level 4,
when the sim has it over the bird (ticks 29 to 57). The log should read `level 3 -> 4 fails 0`.

## 8. Check lines changed

Every line follows from the new stamp. No limit was loosened and no assertion removed. `-` is the exact old line, `+` the new.
Also: `scripts/fixtures/replay-runs.json` (one run added, 420 kept), `scripts/fixtures/strategy-demos.json` (Rainbow Bridge's example
run only, re-recorded on rev 20, 200 points), and the intro demo's plan `scripts/staged-demos/games/inkbridge.ts` (rewritten, proved in the sim by
ink-anchor-check, still to be recorded).

### `scripts/arcade-self-replay-check.ts`

```diff
-import { INK_REV_FLEX } from "@/lib/arcade/inkBridge";
+import { INK_REV_ANCHORS, INK_REV_FLEX } from "@/lib/arcade/inkBridge";
+import { INK_ANCHOR_DEALS } from "@/lib/arcade/inkAnchors";
+  // Rainbow Bridge inkRev 20 (six anchor puzzles, 26 Dec 2026) at every level on its dealt seeds, appended last so every earlier entry keeps its stream.
+  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `inkbridge/anchors-${lv}`, game: inkBridgeGameFor(INK_REV_ANCHORS, lv), checkpoint: inkCheckpoint, mode: "events" as const, rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, INK_REV_ANCHORS, lv), seedFor: (n: number) => (n % INK_ANCHOR_DEALS) + 1 })),
```

### `scripts/arcade-standard-check.ts`

```diff
-  { type: "inkbridge", field: "inkRev", rev: 19, batch: "C" }, // Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
+  { type: "inkbridge", field: "inkRev", rev: 20, batch: "C" }, // Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20. Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
```

### `scripts/audit/playthrough/runs.ts`

```diff
-    const { inkFlexDeal } = await import("../../../src/lib/arcade/inkFlex");
-    const { play, readFlexWitnesses, witnessLevels } = await import("../../ink-flex-courses");
-    const deal = inkFlexDeal(s);
-    const own = (readFlexWitnesses() as any)[l][deal >> 1]!;
-    return { events: full(decodeInputEvents((play as any)(l, witnessLevels(own, (deal & 1) as never), own.go[deal & 1])!.log)) };
+    const { inkAnchorDeal } = await import("../../../src/lib/arcade/inkAnchors");
+    const { anchorWitnessEvents } = await import("../../ink-anchor-courses");
+    return { events: full(anchorWitnessEvents(l, inkAnchorDeal(s))) };
```

### `scripts/d6-strategy-levels-check.ts`

```diff
-import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";
+import { INK_ANCHOR_LEVELS } from "../src/lib/arcade/inkAnchors";
-    check(INK_LEVEL_SETS[l].potW === pots[l] && reg.inkbridge!.levels[l]!.settings["potW"] === INK_FLEX_LEVELS[l].potW, `inkbridge ${l}: the pot ${pots[l]} px (Normal's ${INK_BUCKET_W}), the registry inkRev 19's (${INK_FLEX_LEVELS[l].potW})`); // Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
+    check(INK_LEVEL_SETS[l].potW === pots[l] && reg.inkbridge!.levels[l]!.settings["potW"] === INK_ANCHOR_LEVELS[l].potW, `inkbridge ${l}: the pot ${pots[l]} px (Normal's ${INK_BUCKET_W}), the registry inkRev 20's (${INK_ANCHOR_LEVELS[l].potW})`); // Changed 26 Dec 2026 (routine consequence of inkRev 20); Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
```

### `scripts/ink-flex-check.ts`

```diff
+import { INK_ANCHOR_LEVELS } from "../src/lib/arcade/inkAnchors";
-    const now = withSeededRandom(1900 + n, deal);
-    const again = withSeededRandom(1900 + n, deal);
+    // Changed 26 Dec 2026 (routine consequence of inkRev 20): arcadePreB deals inkRev 19, as rooms did.
+    const now = withSeededRandom(1900 + n, () => withDealOptions({ pins: ["arcadePreB"] }, deal));
+    const again = withSeededRandom(1900 + n, () => withDealOptions({ pins: ["arcadePreB"] }, deal));
-  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(F.INK_FLEX_LEVELS[level]), `${level}: gameLevels.ts copies INK_FLEX_LEVELS`);
+  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(INK_ANCHOR_LEVELS[level]), `${level}: gameLevels.ts copies INK_ANCHOR_LEVELS`); // Changed 26 Dec 2026 (routine consequence of inkRev 20): the registry mirrors the dealt stamp's levels
-  ok(LIVE_BANDS.inkbridge?.rev === 19, "LIVE_BANDS lists inkRev 19");
-  ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("19"), "practice deals inkRev 19");
+  ok(LIVE_BANDS.inkbridge?.rev === 20, "LIVE_BANDS lists inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
+  ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("20"), "practice deals inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
```

### `scripts/ink-flex-courses.ts`

```diff
-export interface Stroke { from: P; to: P; at?: number }
+/** `via`: the points a phone sent for it, where they are not a dead straight, even drag's (ink-anchor-courses.ts's redraws). */
+export interface Stroke { from: P; to: P; at?: number; via?: readonly number[] }
-export const points = (s: Stroke) => ink.inkPhoneLine([s.from.x, s.from.y, s.to.x, s.to.y]);
+export const points = (s: Stroke) => (s.via ? [...s.via] : ink.inkPhoneLine([s.from.x, s.from.y, s.to.x, s.to.y]));
-function wobbled(s: Stroke, k: number, px: number): Stroke {
+export function wobbled(s: Stroke, k: number, px: number): Stroke {
```

### `scripts/ink-levels-check.ts`

```diff
-import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";
+import { INK_ANCHOR_LEVELS } from "../src/lib/arcade/inkAnchors";
-  for (const d of DIFFS) ok(JSON.stringify(GAME_LEVELS.inkbridge?.levels[d]?.settings) === JSON.stringify(INK_FLEX_LEVELS[d]), `${d}: gameLevels.ts settings mirror INK_FLEX_LEVELS.${d}`); // Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
+  for (const d of DIFFS) ok(JSON.stringify(GAME_LEVELS.inkbridge?.levels[d]?.settings) === JSON.stringify(INK_ANCHOR_LEVELS[d]), `${d}: gameLevels.ts settings mirror INK_ANCHOR_LEVELS.${d}`); // Changed 26 Dec 2026 (routine consequence of inkRev 20); Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
```

### `scripts/ink-v13-check.ts`

```diff
-  INK_REV_FLEX,
+  INK_REV_ANCHORS,
-  INK_V13_BAND_CURVE,
+import { INK_ANCHOR_LEVELS, INK_V20_STD } from "../src/lib/arcade/inkAnchors";
+import { bandCurve } from "../src/lib/arcade/scoreBands";
-  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures) (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
+  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 20 on its core's straight line (20 a level), still against inkRev 8");
-  ok(/* Changed 22 Dec 2026 (routine consequence of inkRev 19): its three parts */ ["12 for each level’s coin in the pot", "Coins potted", "Ink efficiency", "Completion speed", "ink target", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ "40 s", "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Coins potted", 120) && hasScorePart(help.score, "Ink efficiency", 50) && hasScorePart(help.score, "Completion speed", 30), `the help's SCORE states every part and its maximum (${help.score})`);
+  ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): 20 a coin, ink 48, speed 32, full with 28 s left */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): its three parts */ ["20 for each level’s coin in the pot", "Coins potted", "Ink efficiency", "Completion speed", "ink target", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ `${INK_ANCHOR_LEVELS.normal.speedFullLeftS} s`, "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Coins potted", 120) && hasScorePart(help.score, "Ink efficiency", 48) && hasScorePart(help.score, "Completion speed", 32), `the help's SCORE states every part and its maximum (${help.score})`);
```

### `scripts/ink-v14-check.ts`

```diff
-  INK_REV_FLEX,
+  INK_REV_ANCHORS,
-  INK_V13_BAND_CURVE,
+import { INK_V20_STD } from "../src/lib/arcade/inkAnchors";
+import { bandCurve } from "../src/lib/arcade/scoreBands";
-  ok(generateInkBridge().inkRev === INK_REV_FLEX, "with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
-  ok(live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(generateInkBridge().inkRev === INK_REV_ANCHORS, "with inkRev 15's pin off, rooms deal inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 20 on its core's straight line (20 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

### `scripts/ink-x200-check.ts`

```diff
-  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19 */ live.rev === 19 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 19, measured against inkRev 8");
+  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19 */ /* Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20 */ live.rev === 20 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 20, measured against inkRev 8");
```

### `scripts/practice-challenge-numbers.ts`

```diff
-import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";
+import { INK_ANCHOR_LEVELS, INK_ANCHOR_LEVELS_N } from "../src/lib/arcade/inkAnchors";
-    "inkbridge.pot-of-gold": { say: [[10, 10]] },
-    "inkbridge.quick-draw": { say: [[10, 10], [35, INK_FLEX_LEVELS.hard.speedFullLeftS]] },
+    // Changed 26 Dec 2026 (routine consequence of inkRev 20): six levels, and Hard's own seconds left.
+    "inkbridge.pot-of-gold": { say: [[6, INK_ANCHOR_LEVELS_N]] },
+    "inkbridge.quick-draw": { say: [[6, INK_ANCHOR_LEVELS_N], [25, INK_ANCHOR_LEVELS.hard.speedFullLeftS]] },
```

### `scripts/release-standard.ts`

```diff
+import { inkAnchorEntry } from "./ink-anchor-entry";
-    historicalEntries.push(ribbon);
-    return inkFlexEntry;
+    // Changed 26 Dec 2026 (routine consequence of inkRev 20): the live entry is inkRev 20's (ink-anchor-entry.ts); inkRev 19's
+    // proofs all still run, archived, but for the help and the live band, which are inkRev 20's now.
+    const { help: _was, liveSpec: _band, ...flex } = inkFlexEntry;
+    historicalEntries.push(ribbon, flex);
+    return inkAnchorEntry;
```

### `scripts/shots/round-ends/inkbridge.ts`

```diff
-import { decodeInputEvents } from "../../../src/lib/arcade/engine";
-import { inkFlexDeal } from "../../../src/lib/arcade/inkFlex";
-import { play, readFlexWitnesses, witnessLevels } from "../../ink-flex-courses";
+import { inkAnchorDeal } from "../../../src/lib/arcade/inkAnchors";
+import { anchorWitnessEvents } from "../../ink-anchor-courses";
-  const deal = inkFlexDeal(Number(puzzle.seed));
-  const own = readFlexWitnesses().normal[deal >> 1]!;
-  const all = decodeInputEvents(play("normal", witnessLevels(own, deal & 1), own.go[deal & 1])!.log);
+  const all = anchorWitnessEvents("normal", inkAnchorDeal(Number(puzzle.seed)));
```

### `scripts/strategy-demos-check.ts`

```diff
-ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_FLEX/.test(rules), "Rainbow Bridge: only an inkRev 19 demo plays"); // Changed 22 Dec 2026 (routine consequence of inkRev 19)
+ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_ANCHORS/.test(rules), "Rainbow Bridge: only an inkRev 20 demo plays"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed 22 Dec 2026 (routine consequence of inkRev 19)
```
