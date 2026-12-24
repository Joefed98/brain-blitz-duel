# Batch health, 24 December 2026

Checks that already failed on `claude/gameplay-batch-dec22` (at `9524cbd68`) before any looks work, found from draft PRs 860 to 881. Each one was run on the clean batch, its cause found, and either fixed, handed to the looks session that owns the file, or written up for Joe.

**No check file is changed on this branch.** Every line in "Proposed check lines" waits for Joe's yes. They were applied only in a scratch copy, to prove them.

## Fixed on this branch

| File | Change | Why |
| --- | --- | --- |
| `src/lib/gameFrame/hudBands.ts` | Mahjong's band is stamped `mahjongRev` 6 (was 4) | Measured again on today's deal: the highest draw is still 42.3, so the band stays 39. |

## Needs Joe's yes

1. **The proposed check lines** at the end of this page: 35 files, all out of date against the 22 December gameplay. Most name a new stamp or pin an older deal. These ones do more than that, so look at them first:
   - `sound-review-fixes-check`: exempts eight sound slots that wait for recordings, and lets four retired games keep their sounds.
   - `goal-line-check`, `puzzle-frame-check`, `desktop-geometry-check`: swap games that are retired, or hide the shared goal line on purpose, for live ones.
   - `flip-rev11-check` L147 and `flip-x200-check` L311: the help assertions change to the new rules, because `flip.md` cuts perfect landings, the flow streak and clean time.
   - `skyline-overhaul-check` L519: The Storm, Charge & Bank, Circuit Duel and The Divide join the games with no edge glow.
   - `score-bug-check` L62: two older end panels join the known list.
   - `practice-challenge-numbers.ts`: two entries go, because their goals no longer state that number.
2. **Practice challenges.** `practice-goals-check` crashed at its first table game, which hid everything after it. With the proposed lines 26 failures are left, and each is a decision about the catalogue:
   - 23 live games have no challenge at all, besides the four Joe held on 21 December (Ball Tracker, Three Cups, Free Kick, Turntable).
   - The pinned totals are out of date: 261 challenges (now 262), 217 Classic, 195 live, 30 Hard, 92 games (now 93).
   - Coins: 12 Classic challenges pay 100 (17 pinned) and 17 Hard ones do (13 pinned).
   - Two challenges are both called "By the book" (Codebreaker and Free Cell). One needs a new name.
   - Roofbound now has a challenge called "Gold rush", a name the check says was dropped.
   - `homerun.streak` was replaced by "Gap finder", but the check says it is kept.
   - "Find seven differences in one run." breaks the rule against "in one run". Suggested: "Find seven differences."
   - "Reach the target." (Nucleus) is a score goal, so the check wants its number, 150, in the text.
   - Reef raider, Pot of gold, No falls and Marble madness read a game's main score part. That needs a place on Joe's allow-list.
3. **Gridlock in `puzzle-frame-check`**: its signed layout drops the tray (PR 872 says the same).
4. **Live score and Follow for eight games.** Rooms offer "follow a player" for every game in `LIVE_SCORE_GAMES`, but Touchdown, Downhill, Slipstream, Gold Rush, Charge & Bank, Circuit Duel and The Divide have no source in `src/lib/replay/steppers.ts`. The view never starts (`src/lib/live/follow/useFollow.ts:41`). `follow-check` fails for the same games, which have no stored run. Landing Lights publishes a live score but is missing from the list, which is `score-bug-check`'s third failure and `live-feed-check`'s only one. Listing it alone would give it the same dead end, so it was left out. The fix is a replay source and one stored run for all eight, then `landing` in the list.
5. **Meteor's bottom-edge pass** in `arcade-device-bottom-check` (parts 6, 7 and 8): see PR 868 below.

## For the looks sessions

| PR | File and line | Cause and fix |
| --- | --- | --- |
| 860 (Number) | `src/puzzles/balanceShared.tsx:180` | `first-paint`: Counterweight's play area hugs its scales. Each scale's height is taken from the play area less 26 px, but the scale adds only 20 (`h-5`), so two scales shrink 12 px a pass until they reach 118 px. 860 replaces this layout. Its head (`62be1d338`) still fails, by 4 px: the board goes from (1.1, 565.8) 404.7×247.2 to (1.1, 561.8) 404.7×251.2. |
| 865 (Retro b) | `src/lib/arcade/wavefrontRetro.renderer.ts` (`drawWavefrontArt`) | `hud-channel` L143: the wavRev 18 and 19 picture never notes its HUD figures (`noteHud`), so the desktop side panel gets nothing. 865's `wavefrontSigned.renderer.ts` has the same gap. |
| 865 (Retro b) | `src/lib/arcade/rallyCourt.renderer.ts:459` and `:466` | Not a failure: the live POINTS chip repeats the score in the header. |
| 868 (Retro a) | `src/lib/arcade/blockfall.renderer.ts:608-612` | `hud-bands` L124: the new layout returns before the speed is noted, so the side panel has no Speed. |
| 868 (Retro a) | `src/lib/gameFrame/hudBands.ts:46` | `hud-bands`: Breaker's band is stamped `brkRev` 14 and 16 is dealt. 868 already removes this band. |
| 868 (Retro a) | `src/lib/arcade/snake.renderer.ts` (`draw`) | `arcade-device-bottom` parts 6 to 8: snakeRev 18 is drawn by `drawOrbit`, full screen with no border. The pass judges the old border, its pulse and a scripted rock and shower. It needs new lines once 868's picture is final. |
| 881 (Strategy) | `src/lib/gameFrame/hudBands.ts:53` | `hud-bands`: Tilt's band is stamped `tiltRev` 13 and 15 is dealt. 881 already rewrites this line. |
| 867 and 873 (Action) | `orbitBrushes.renderer.d.ts:3`, `ironBrushes.renderer.d.ts:11`, `actionBrushes.renderer.d.ts:14` in `src/lib/arcade/` | `game-catalogue`: each needs the word `declare` before its `const`. With it the check passes. |
| 872 (Pattern b) and 877 (Logic b) | `src/puzzles/pipes.tsx:23`, `src/puzzles/safeCracker.tsx:6` | `orbit-crash`: importing `Button` from `@/design/components` pulls in the whole set, and `vaul` writes a style tag as it loads, which crashes the check's bare page. 877's Safe Cracker no longer imports it, Pipeline still does. The proposed harness lines get round it either way. |
| 874 (Word a) | `src/polish-word/slider.css:110` and `:112` | `word-overhaul`: two `drop-shadow` glows on Slider, against the no-glows rule. Still in 874's head. |
| 881 (Strategy) | `src/lib/arcade/matchup.renderer.ts:1332` | `score-bug` L57: Gemstone's score is drawn a new way. If 881 moves it to the header, 881 should settle that line instead of the one proposed here. |
| The owner of each game | `puzzle-frame-check` | With the retired game swapped the check runs to its end and reports 40 problems: win and loss effects, and board centring, on Sudoku, Tents and Trees, Kakuro, Integer Pyramid, Exact, Lookout, Strikeout, Slider, Labyrinth, Chroma Lines, Mosaic, Gridlock and Ascend. Run it again after the looks merge. |

## Every check, before and after

"With the lines" means run in the scratch copy with the proposed lines below (plus `declare` for `game-catalogue` and `landing` for `score-bug`). On this branch alone, every check in this table still gives its "before" result, because its fix waits for Joe or for a looks session.

| Check | Clean batch | With the lines | Cause |
| --- | --- | --- | --- |
| flip-overhaul, flip-deal, flip-ladder, flip-rev11, flip-x200 | fail | pass | Roofbound deals flipRev 16; the checks pin or name 13 |
| arcade-phone-notes | fail | pass | names Roofbound 13 and Tilt 13; 16 and 15 are dealt |
| skyline-rev12, skyline-levels, skyline-ladder | fail | pass | High Rise deals 15, and one pin alone lands on 14 |
| skyline-overhaul | fail | pass | the same, and its bare page lacked three browser names |
| ricochet-mid | fail | pass | Moon Climb deals 9 |
| swing-dark, swing-rev8, swing-rework, swing-slide, swing-ladder | fail | pass | Grappler deals 21 |
| blockfall, blockfall-ladder, moon-blockzone | fail | pass | Blockzone deals 6 |
| breaker-ladder, retro-overhaul | fail | pass | Breaker deals 16, Wavefront 19 |
| play-control-clearance | fail | pass | orbitRev 20 is on the same rule as 12 to 19 |
| orbit-crash | fail | pass | Pipeline's import crashes its bare page; then it needs orbitRev 17's deal |
| wordsearch-levels, wordsmith-levels, standard-word | fail | pass | the Word redesign's pin is missing |
| word-overhaul | fail | fail | only Slider's two glows are left (PR 874) |
| landscape | fail | pass | a PhoneShell line gained `&& !upright` |
| goal-line | fail | pass | two of its games now hide the goal line on purpose |
| sound-review-fixes | fail | pass | four retired games and eight slots waiting for recordings |
| desktop-geometry | fail | pass | opens Cryptogrid, which is retired |
| puzzle-frame | fail | fail | opened Operator, which is retired; now 40 looks problems show |
| score-bug | fail | pass only with `landing` listed as well | two out-of-date lines, and Landing Lights missing from the live-score list (decision 4) |
| live-feed | fail | pass only with `landing` listed | Landing Lights is missing from the live-score list (decision 4); no session had listed it |
| follow | fail | fail | eight games have no replay source or stored run (decision 4); no session had listed it |
| game-catalogue | fail | pass | three `.d.ts` files lack `declare` |
| practice-goals | fail (crash) | fail (26 left) | stale sources, then catalogue decisions |
| hud-bands | fail | fail | Breaker's and Tilt's stamps, then Blockzone's Speed (Mahjong fixed here) |
| hud-channel | fail | fail | Wavefront notes no HUD figures (PR 865) |
| first-paint | fail | fail | Counterweight only; Matchmaker passed here |
| arcade-device-bottom, parts 6, 7 and 8 | fail | fail | on a cold server the Ready button misses its 90 s wait; on a warm one the old border is judged |
| answer-board-size | see the PR | not changed | no change proposed |

## Proposed check lines

Each minus line is the line on the batch, at the number given.

### scripts/flip-overhaul-check.ts

Why:
- (pins an older deal) flipRev 16 (the cave) is dealt; with only flipPreCave pinned rooms deal flipRev 15, the corridor. flipPreCorridor under it deals the 13 (Normal) and 14 (levels) this check proves.
- (names the live stamp) The live band is flipRev 16's (docs/gameplay/games/flip.md: clean-time, perfect, double and streak points cut).

**scripts/flip-overhaul-check.ts L61**

```diff
+(await import("../src/lib/duel/dealEra")).setDealPin("flipPreCorridor", true); // flipRev 15 (the corridor): flipRev 13 and 14 are the deals before it
```

**scripts/flip-overhaul-check.ts L111**

```diff
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === F.FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13's core line");
+  ok(LIVE_BANDS.flip.rev === 16 && LIVE_BANDS.flip.std?.rev === 16, "LIVE_BANDS reads flipRev 16 (the cave) on its own spec");
```

### scripts/flip-ladder-check.ts

Why:
- (pins an older deal) flipRev 16 (the cave) is dealt; with only flipPreCave pinned rooms deal flipRev 15, the corridor. flipPreCorridor under it deals the 13 (Normal) and 14 (levels) this check proves.

**scripts/flip-ladder-check.ts L48**

```diff
-import { DEAL_PINS } from "../src/lib/duel/dealEra";
+import { DEAL_PINS, setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/flip-ladder-check.ts L73**

```diff
+setDealPin("flipPreCorridor", true); // flipRev 15 (the corridor): flipRev 13 and 14 are the deals before it
```

### scripts/flip-deal-check.ts

Why:
- (names the live stamp) The live band is flipRev 16's (docs/gameplay/games/flip.md: clean-time, perfect, double and streak points cut).
- (names the live stamp) The demo rule names the dealt stamp, flipRev 16 (src/lib/duel/introDemo.functions.ts).

**scripts/flip-deal-check.ts L52**

```diff
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13 on its core line (flipRev 12 on flipRev 11's until 15 Nov 2026)");
+  ok(LIVE_BANDS.flip.rev === 16 && LIVE_BANDS.flip.std?.rev === 16, "LIVE_BANDS reads flipRev 16 (the cave) on its own spec");
```

**scripts/flip-deal-check.ts L57**

```diff
-  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_GRACE\) return null/.test(demo), "the intro demo plays one recorded on flipRev 13 (the stamp rooms deal)");
+  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_CAVE\) return null/.test(demo), "the intro demo plays one recorded on flipRev 16 (the stamp rooms deal)");
```

### scripts/flip-rev11-check.ts

Why:
- (names the live stamp) The live band is flipRev 16's (docs/gameplay/games/flip.md: clean-time, perfect, double and streak points cut).
- (names the live stamp) The demo rule names the dealt stamp, flipRev 16 (src/lib/duel/introDemo.functions.ts).
- (help wording) FLIP_V13_HELP, the archived help, says "12 for each perfect landing", as main's instructions.ts did.
- (agreed rule) flip.md cuts perfect landing, streak and clean-time points; the live help is flipRev 16's.

**scripts/flip-rev11-check.ts L123**

```diff
-ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "the help reads flipRev 13's core line (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026)");
+ok(LIVE_BANDS.flip.rev === 16 && LIVE_BANDS.flip.std?.rev === 16, "the help reads flipRev 16's own spec (the cave)");
```

**scripts/flip-rev11-check.ts L144**

```diff
-  ok(hasScorePart(score, "Perfect landings", 60) && score.includes("12 for each landing") && hasScorePart(score, "Double flips", 20) && hasScorePart(score, "Flow streak", 20) && score.endsWith("Total 200."), `the help states every feature and the 200: ${score}`);
+  ok(hasScorePart(score, "Perfect landings", 60) && score.includes("12 for each perfect landing") && hasScorePart(score, "Double flips", 20) && hasScorePart(score, "Flow streak", 20) && score.endsWith("Total 200."), `the help states every feature and the 200: ${score}`);
```

**scripts/flip-rev11-check.ts L147**

```diff
-  ok(/PERFECT/.test(all) && /flow streak/i.test(all) && /clean jump is a flip that lands with no crash on the way/.test(all) && /only a guide, a good line/.test(all) && /10 s/.test(all), "the help explains the PERFECT landing, the flow streak, clean jumps, the faint trails and the 10 s");
+  ok(/Gold landings: twelve gates/.test(all) && /The other way is always safe/.test(all) && /A crash loses that gate and your streak/.test(all) && !/PERFECT|flow streak|10 s/.test(all), "the help explains the gold landings, the safe way and what a crash costs (flipRev 16; no PERFECT, flow streak or 10 s)");
```

**scripts/flip-rev11-check.ts L155**

```diff
-  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_GRACE) return null;'), "the intro demo plays only when recorded on flipRev 13 (the stamp rooms deal)");
+  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_CAVE) return null;'), "the intro demo plays only when recorded on flipRev 16 (the stamp rooms deal)");
```

### scripts/flip-x200-check.ts

Why:
- (names the live stamp) The live band is flipRev 16's (docs/gameplay/games/flip.md: clean-time, perfect, double and streak points cut).
- (agreed rule) flip.md cuts perfect landing points (the sweet spots); flipRev 16's bonus is the gold in a gate.
- (help wording) FLIP_V13_HELP, the archived help, says "12 for each perfect landing (5 for all of it)".

**scripts/flip-x200-check.ts L131**

```diff
-ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === FLIP_REV_GRACE && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 13 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
+ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 16 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 16 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
```

**scripts/flip-x200-check.ts L311**

```diff
-  ok(intro.some((l) => /sweet spot/i.test(`${l.action} ${l.detail}`)), "the intro names the sweet spots");
+  ok(intro.some((l) => /gold in a gate/i.test(`${l.action} ${l.detail}`)), "the intro names the gold landings");
```

**scripts/flip-x200-check.ts L322**

```diff
-  ok(/ Total 200\.$/.test(FLIP_V13_HELP) && /landing on one of the \d+ sweet spots/.test(FLIP_V13_HELP) && !/rising scale/.test(FLIP_V13_HELP), `"?" score help: ${FLIP_V13_HELP}`);
+  ok(/ Total 200\.$/.test(FLIP_V13_HELP) && /12 for each perfect landing \(5 for all of it\)/.test(FLIP_V13_HELP) && !/rising scale/.test(FLIP_V13_HELP), `"?" score help: ${FLIP_V13_HELP}`);
```

### scripts/arcade-phone-notes-check.ts

Why:
- (names the live stamp) The live band is flipRev 16's (docs/gameplay/games/flip.md: clean-time, perfect, double and streak points cut).
- (names the live stamp) tiltRev 15 (the pressure plates) is dealt, on its own band (docs/gameplay/games/tilt.md).

**scripts/arcade-phone-notes-check.ts L183**

```diff
-ok(LIVE_BANDS.flip.rev === FLIP_REV_FLOW + 2 && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS: Roofbound on flipRev 13's curve (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026; flipRev 10's before 3 Nov 2026)");
+ok(LIVE_BANDS.flip.rev === FLIP_REV_FLOW + 5 && LIVE_BANDS.flip.std?.rev === FLIP_REV_FLOW + 5, "LIVE_BANDS: Roofbound on flipRev 16's own spec (the cave)");
```

**scripts/arcade-phone-notes-check.ts L185**

```diff
-ok(LIVE_BANDS.tilt.rev === TILT_REV_THREE && LIVE_BANDS.tilt.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: Tilt tiltRev 13 on tiltRev 11's core line");
+ok(LIVE_BANDS.tilt.rev === TILT_REV_THREE + 2 && LIVE_BANDS.tilt.std?.rev === TILT_REV_THREE + 2, "LIVE_BANDS: Tilt tiltRev 15 on its own spec (the plates)");
```

**scripts/arcade-phone-notes-check.ts L205**

```diff
-  ok(/flipRev !== FLIP_REV_GRACE\) return null/.test(demos) && /tiltRev !== TILT_REV_THREE\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 13, Tilt tiltRev 13)"); // Changed with Joe's approval, 23 Nov 2026
+  ok(/flipRev !== FLIP_REV_CAVE\) return null/.test(demos) && /tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 16, Tilt tiltRev 15)"); // Changed with Joe's approval, 23 Nov 2026
```

### scripts/skyline-rev12-check.ts

Why:
- (pins an older deal) skylineRev 15 (the planned pairs) is dealt and skylinePrePairs alone deals 14; skylinePreGold under it deals the skylineRev 13 this check proves.
- (names the live stamp) skylineRev 15 is live on its own band, spec and practice stamp (docs/gameplay/games/skyline.md).
- (names the live stamp) The live help is skylineRev 15's (5 a floor); the four numbers belong to skylineRev 13's spec, so the line below stays as it is.
- (names the live stamp) For the help line below.

**scripts/skyline-rev12-check.ts L39**

```diff
+  SKYLINE_REV_PAIRS, SKYLINE_STD_SPEC_V15, SKYLINE_V15_BAND_CURVE,
```

**scripts/skyline-rev12-check.ts L53**

```diff
-import { LIVE_BANDS, liveStdHelp } from "../src/lib/arcade/liveBands";
+import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
+import { stdHelp } from "../src/lib/arcade/arcadeStandard";
```

**scripts/skyline-rev12-check.ts L66**

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/skyline-rev12-check.ts L69**

```diff
+setDealPin("skylinePreGold", true); // skylineRev 14 (gold blocks without Overcharge): skylineRev 13 is the deal before it
```

**scripts/skyline-rev12-check.ts L230**

```diff
-  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V13, "LIVE_BANDS lists skylineRev 13, skylineRev 12's curve and skylineRev 13's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_PAIRS && LIVE_BANDS.skyline.curve === SKYLINE_V15_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V15, "LIVE_BANDS lists skylineRev 15 with its own curve and spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L232**

```diff
-  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V13, "the standard's spec is the dealt stamp's, skylineRev 13's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
-  const help = liveStdHelp("skyline");
+  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V15, "the standard's spec is the dealt stamp's, skylineRev 15's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  const help = stdHelp(SKYLINE_STD_SPEC_V13);
```

**scripts/skyline-rev12-check.ts L251**

```diff
-ok(/skylineRev=13\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=13, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(/skylineRev=15\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=15, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

### scripts/skyline-levels-check.ts

Why:
- (pins an older deal) skylineRev 15 (the planned pairs) is dealt and skylinePrePairs alone deals 14; skylinePreGold under it deals the skylineRev 13 this check proves.

**scripts/skyline-levels-check.ts L54**

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/skyline-levels-check.ts L57**

```diff
+setDealPin("skylinePreGold", true); // skylineRev 14 (gold blocks without Overcharge): skylineRev 13 is the deal before it
```

### scripts/skyline-ladder-check.ts

Why:
- (pins an older deal) skylineRev 15 (the planned pairs) is dealt and skylinePrePairs alone deals 14; skylinePreGold under it deals the skylineRev 13 this check proves.

**scripts/skyline-ladder-check.ts L61**

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/skyline-ladder-check.ts L64**

```diff
+setDealPin("skylinePreGold", true); // skylineRev 14 (gold blocks without Overcharge): skylineRev 13 is the deal before it
```

### scripts/skyline-overhaul-check.ts

Why:
- (pins an older deal) skylineRev 15 (the planned pairs) is dealt and skylinePrePairs alone deals 14; skylinePreGold under it deals the skylineRev 13 this check proves.
- (names the live stamp) skylineRev 15 is live on its own band, spec and practice stamp (docs/gameplay/games/skyline.md).
- (test harness) HeroLane.tsx:28 to :38 use NodeFilter, SVGSVGElement and HTMLImageElement, browser globals the check's happy-dom list does not copy.
- (list) The four Joulz games declare edgeGlow: false on purpose (storm.renderer.ts:1772, chargebank.renderer.ts:1416, circuit.renderer.ts:1385, divide.renderer.ts:1976).

**scripts/skyline-overhaul-check.ts L64**

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/skyline-overhaul-check.ts L67**

```diff
+setDealPin("skylinePreGold", true); // skylineRev 14 (gold blocks without Overcharge): skylineRev 13 is the deal before it
```

**scripts/skyline-overhaul-check.ts L193**

```diff
-ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 1, "LIVE_BANDS lists skylineRev 13 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
-ok(ARCADE_STANDARD.skyline.spec.rev === 13 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 13's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 3 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 3, "LIVE_BANDS lists skylineRev 15 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(ARCADE_STANDARD.skyline.spec.rev === 15 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 15's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-overhaul-check.ts L519**

```diff
-    const action = ["flip", "swing", "ricochet", "bastion", "skyline", "orbit"].includes(name);
+    // The Storm, Charge & Bank, Circuit Duel and The Divide draw their own finishes to their signed mockups, so they set edgeGlow: false.
+    const action = ["flip", "swing", "ricochet", "bastion", "skyline", "orbit", "storm", "chargebank", "circuit", "divide"].includes(name);
```

**scripts/skyline-overhaul-check.ts L683**

```diff
-  for (const key of ["window", "document", "navigator", "HTMLElement", "HTMLCanvasElement", "Element", "Node", "Event", "MouseEvent", "PointerEvent", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history"] as const) {
+  for (const key of ["window", "document", "navigator", "HTMLElement", "HTMLCanvasElement", "Element", "SVGSVGElement", "HTMLImageElement", "Node", "NodeFilter", "Event", "MouseEvent", "PointerEvent", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history"] as const) {
```

### scripts/ricochet-mid-check.ts

Why:
- (names the live stamp) ricoRev 9 (the race up) is dealt on its own spec (docs/gameplay/games/ricochet.md).

**scripts/ricochet-mid-check.ts L41**

```diff
-  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
+  MOON_REV_RACE, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
```

**scripts/ricochet-mid-check.ts L46**

```diff
+import { MOON_RACE_CURVE, MOON_RACE_STD_SPEC } from "../src/lib/arcade/moonRace";
```

**scripts/ricochet-mid-check.ts L166**

```diff
-  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "2a: rooms deal ricoRev 6 (ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_REV_RACE, "2a: rooms deal ricoRev 9 (the race; ricoRev 6 was ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-mid-check.ts L180**

```diff
-  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_OC_REV, "2f: the pins restored, ricoRev 6 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_REV_RACE, "2f: the pins restored, ricoRev 9 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-mid-check.ts L184**

```diff
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 6's spec (ricoRev 5's parts) and ricoRev 5's curve");
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "2j: the standard's spec is ricoRev 6's");
-  ok(/"ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=6");
-  ok(ACTION_DEMO_REVS.ricochet === MOON_MID_REV, "2l: the intro demo's stamp is ricoRev 5 (a ricoRev 4 demo stays stopped until one is recorded)");
+  ok(LIVE_BANDS.ricochet!.rev === MOON_REV_RACE && LIVE_BANDS.ricochet!.std === MOON_RACE_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_RACE_CURVE, "2i: the live bands carry ricoRev 9's spec and curve (ricoRev 6 keeps ricoRev 5's parts)");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_RACE_STD_SPEC, "2j: the standard's spec is ricoRev 9's");
+  ok(/"ricochet": "[^"]*ricoRev=9/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=9");
+  ok(ACTION_DEMO_REVS.ricochet === MOON_REV_RACE, "2l: the intro demo's stamp is ricoRev 9 (an older demo stays stopped until one is recorded)");
```

### scripts/swing-dark-check.ts

Why:
- (names the live stamp) swingRev 21 (the race) is dealt on its own band (docs/gameplay/games/swing.md).
- (agreed rule) swingRev 20 took the dark off the platform runs (swingPreLight), so SWING_V20_HELP, the archived words this check reads, no longer speaks of it.
- (names the live stamp) The demo rule names the dealt stamp, swingRev 21.

**scripts/swing-dark-check.ts L564**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 19 on rev 17's curve, after 16)");
+  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 2 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 2 && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 21 on its own spec, after 16)");
```

**scripts/swing-dark-check.ts L568**

```diff
-  ok(/Platform runs are in deep shade/.test(text) && /lost in the canopy’s shade, vines and all/.test(text) && /Land on a platform to light the next part/.test(text) && /Vines in the shade can’t be grabbed/.test(text), "the help explains the dark ledge runs (the jungle's deep shade)");
+  ok(!/deep shade|canopy’s shade|Vines in the shade|light the next part/.test(text) && /The vines, platforms and gates stay just as easy to see/.test(text), "the help (swingRev 20's) no longer speaks of the dark ledge runs: swingRev 20 lit them");
```

**scripts/swing-dark-check.ts L580**

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19 (after 16)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_RACE\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 21 (after 16)");
```

### scripts/swing-rework-check.ts

Why:
- (names the live stamp) swingRev 21 (the race) is dealt on its own band (docs/gameplay/games/swing.md).
- (names the live stamp) The demo rule names the dealt stamp, swingRev 21.

**scripts/swing-rework-check.ts L526**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 4 && LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 19, on rev 17's straight line)");
+  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 6 && LIVE_BANDS.swing.rev === SWING_REV_LADDER + 2 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 2 && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 21, on its own spec)");
```

**scripts/swing-rework-check.ts L543**

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_RACE\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 21");
```

### scripts/swing-slide-check.ts

Why:
- (names the live stamp) swingRev 21 (the race) is dealt on its own band (docs/gameplay/games/swing.md).
- (agreed rule) swingRev 20 took the dark off the platform runs (swingPreLight), so SWING_V20_HELP, the archived words this check reads, no longer speaks of it.
- (names the live stamp) The demo rule names the dealt stamp, swingRev 21.

**scripts/swing-slide-check.ts L519**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE, "the help's numbers come from the revision rooms deal (swingRev 19, rev 17's curve)");
+  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 2 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 2, "the help's numbers come from the revision rooms deal (swingRev 21, its own spec)");
```

**scripts/swing-slide-check.ts L525**

```diff
-  ok(!/Gems/.test(text) && !/stars/i.test(text) && /Speed gates/.test(text) && /Par times/.test(text) && /Platform runs are in deep shade/.test(text) && /swinging ones included/.test(text), "no gems or stars; gates, pars and the dark (swinging vines included) kept");
+  ok(!/Gems/.test(text) && !/stars/i.test(text) && /Speed gates/.test(text) && /Par times/.test(text) && !/deep shade|swinging ones included/.test(text), "no gems or stars; gates and pars kept, and no dark (swingRev 20 lit the platform runs)");
```

**scripts/swing-slide-check.ts L536**

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_RACE\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 21");
```

### scripts/swing-rev8-check.ts

Why:
- (pins an older deal) The live deal is swingRev 21; with both pins the deal is the swingRev 19 the line names, so the assertion stays as it is.
- (pins an older deal) For the pins below.

**scripts/swing-rev8-check.ts L53**

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/swing-rev8-check.ts L121**

```diff
+  // swingRev 20 (the lit platform runs) and 21 (the race, 22 Dec 2026) are later deals: this line reads the deal before them.
+  setDealPin("swingPreRace", true);
+  setDealPin("swingPreLight", true);
```

### scripts/swing-ladder-check.ts

Why:
- (pins an older deal) swingPreRace alone deals swingRev 20; swingPreLight under it deals the swingRev 19 this check proves.
- (pins an older deal) For the pin below.
- (names the live stamp) swingRev 21 (the race) is dealt on its own band (docs/gameplay/games/swing.md).

**scripts/swing-ladder-check.ts L48**

```diff
-import { DEAL_PINS } from "../src/lib/duel/dealEra";
+import { DEAL_PINS, setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/swing-ladder-check.ts L85**

```diff
+setDealPin("swingPreLight", true); // swingRev 20 (the lit platform runs): swingRev 19 is the deal before it
```

**scripts/swing-ladder-check.ts L139**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 19");
+  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 2 && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 21 (the race), two after the ladder's 19");
```

### scripts/blockfall-check.ts

Why:
- (pins an older deal) blockfallRev 6 (the cascade) is dealt; blockfallPreChain deals the blockfallRev 4 the line names, so the assertion stays as it is.
- (pins an older deal) For the pin below.

**scripts/blockfall-check.ts L29**

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/blockfall-check.ts L156**

```diff
+  setDealPin("blockfallPreChain", true); // blockfallRev 5 and 6 (22 Dec 2026) are later deals
```

### scripts/moon-blockzone-check.ts

Why:
- (pins an older deal) blockfallRev 6 (the cascade) is dealt; blockfallPreChain deals the blockfallRev 4 the line names, so the assertion stays as it is.
- (pins an older deal) For the pin below.

**scripts/moon-blockzone-check.ts L43**

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
```

**scripts/moon-blockzone-check.ts L231**

```diff
+  setDealPin("blockfallPreChain", true); // blockfallRev 5 and 6 (22 Dec 2026) are later deals
```

### scripts/blockfall-ladder-check.ts

Why:
- (names the live stamp) blockfallRev 6 is live (docs/gameplay/games/blockfall.md).

**scripts/blockfall-ladder-check.ts L114**

```diff
-  ok(LIVE_BANDS.blockfall.rev === 4 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=4"), "Normal's stamp is blockfallRev 4, blockfallRev 2's play with Overcharge (LIVE_BANDS, practice stamps)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.blockfall.rev === 6 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=6"), "Normal's stamp is blockfallRev 6, the cascade (LIVE_BANDS, practice stamps)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/breaker-ladder-check.ts

Why:
- (names the live stamp) brkRev 16 is dealt on its own core line (docs/gameplay/games/breaker.md).

**scripts/breaker-ladder-check.ts L129**

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 1 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE, "LIVE_BANDS reads brkRev 14 and brkRev 13's core line");
-  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 1, "the practice definition deals brkRev 14");
-  ok(/breakerArtGameFor\(BRK_REV_OVERCHARGE\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 14");
-  ok(/brkRev=14\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 14 (${PRACTICE_STAMPS.breaker})`);
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 3 && LIVE_BANDS.breaker.std?.rev === BRK_REV_LADDER + 3, "LIVE_BANDS reads brkRev 16 and its own spec");
+  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 3, "the practice definition deals brkRev 16");
+  ok(/breakerArtGameFor\(BRK_REV_CHARGE\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 16");
+  ok(/brkRev=16\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 16 (${PRACTICE_STAMPS.breaker})`);
```

### scripts/retro-overhaul-check.ts

Why:
- (names the live stamp) brkRev 16 is dealt on its own core line (docs/gameplay/games/breaker.md).
- (names the live stamp) wavRev 19 (the fleet) is dealt (docs/gameplay/games/wavefront.md).

**scripts/retro-overhaul-check.ts L583**

```diff
-  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 2 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 14 (brkRev 12 two below it)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 4 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 16 (brkRev 12 four below it)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
```

**scripts/retro-overhaul-check.ts L587**

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 2, "breaker: the help reads brkRev 14"); // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 4, "breaker: the help reads brkRev 16"); // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
```

**scripts/retro-overhaul-check.ts L639**

```diff
-  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 16 (wavRev 14 two below it)");
+  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_OVERCHARGE + 2 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 19 (wavRev 17 two below it)");
```

**scripts/retro-overhaul-check.ts L643**

```diff
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, "wavefront: the help reads wavRev 17"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE + 2, "wavefront: the help reads wavRev 19"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
```

### scripts/play-control-clearance-check.tsx

Why:
- (names the live stamp) orbitRev 20 (the race to the sun) keeps the expansion's view (ORBIT_REV_RACE is in orbitXpRev, src/lib/arcade/orbit.ts:125).

**scripts/play-control-clearance-check.tsx L93**

```diff
-  assert.ok(orbitXpRev(12) && orbitXpRev(13) && orbitXpRev(14) && orbitXpRev(15) && orbitXpRev(16) && orbitXpRev(17) && orbitXpRev(18) && orbitXpRev(19) && !orbitXpRev(10) && !orbitXpRev(11) && !orbitXpRev(20) && !orbitXpRev(undefined), "orbit: orbitXpRev is orbitRev 12 to 19 only");
+  assert.ok(orbitXpRev(12) && orbitXpRev(13) && orbitXpRev(14) && orbitXpRev(15) && orbitXpRev(16) && orbitXpRev(17) && orbitXpRev(18) && orbitXpRev(19) && orbitXpRev(20) && !orbitXpRev(10) && !orbitXpRev(11) && !orbitXpRev(21) && !orbitXpRev(undefined), "orbit: orbitXpRev is orbitRev 12 to 20 only");
```

### scripts/landscape-check.ts

Why:
- (reads the live source) PhoneShell.tsx:603 gained `!upright` with Cue Ball poolRev 9 (6cc1a963c), which plays upright.

**scripts/landscape-check.ts L120**

```diff
-  assert.match(shell, /const turnedPlay = Boolean\(presented && play && \(modeInfo\?\.mode === "rotate" \|\| landscape\)\);/, "turned only while the round is live");
+  assert.match(shell, /const turnedPlay = Boolean\(presented && play && \(\(modeInfo\?\.mode === "rotate" && !upright\) \|\| landscape\)\);/, "turned only while the round is live");
```

### scripts/wordsearch-levels-check.ts

Why:
- (pins an older deal) The Word redesign (preWordRedesign, 14 Dec 2026) deals one stamp above the ones this check proves, and preWordPlay alone lands on it.
- (pins an older deal) For the pin below.

**scripts/wordsearch-levels-check.ts L44**

```diff
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
```

**scripts/wordsearch-levels-check.ts L47**

```diff
+pinPreWordRedesign(true); // the Word redesign (14 Dec 2026) deals one stamp later still
```

### scripts/wordsmith-levels-check.ts

Why:
- (pins an older deal) The Word redesign (preWordRedesign, 14 Dec 2026) deals one stamp above the ones this check proves, and preWordPlay alone lands on it.
- (pins an older deal) For the pin below.

**scripts/wordsmith-levels-check.ts L31**

```diff
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
```

**scripts/wordsmith-levels-check.ts L34**

```diff
+pinPreWordRedesign(true); // the Word redesign (14 Dec 2026) deals one stamp later still
```

### scripts/word-overhaul-check.ts

Why:
- (pins an older deal) The Word redesign (preWordRedesign, 14 Dec 2026) deals one stamp above the ones this check proves, and preWordPlay alone lands on it.
- (pins an older deal) For the pin below.
- (list) Fifteen layers joined the list after wordOverhaul in December; its place among the earlier ones has not moved.
- (reads the live source) WordHuntPuzzle.tsx:286 reads the allowance once into `free` and :599 uses it; the pill at :627 still shows it.

**scripts/word-overhaul-check.ts L59**

```diff
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
```

**scripts/word-overhaul-check.ts L62**

```diff
+pinPreWordRedesign(true); // the Word redesign (14 Dec 2026) deals one stamp later still
```

**scripts/word-overhaul-check.ts L110**

```diff
-  ok(DEAL_LAYERS.map((l) => l.name).slice(-9).join(" ") === "wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar", "the overhaul is the last deal layer"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+  ok(DEAL_LAYERS.map((l) => l.name).slice(-24).join(" ") === "wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed tenfallAgreed whackAgreed clayAgreed d3Maze wordStar attentionRedesign patternDec14 numberRedesign wordRedesign regionsGiven towerScatter floodWide killerSudoku ringsGears patternDec22 logicDeadline logicDec22", "the overhaul is after every layer before it; only wordStar and wordRedesign after it touch a Word game"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
```

**scripts/word-overhaul-check.ts L318**

```diff
-  ok(/free`/.test(wh) && /wordHuntFreeMissesOf\(puzzle\)\.base \+ wordHuntFreeMissesOf\(puzzle\)\.perWord \* found\.length/.test(wh), "forage: the miss allowance on screen"); // Changed with Joe's approval, 21 Nov 2026
+  ok(/free`/.test(wh) && /const free = wordHuntFreeMissesOf\(puzzle\);/.test(wh) && /const freeMisses = free\.base \+ free\.perWord \* found\.length;/.test(wh), "forage: the miss allowance on screen"); // Changed with Joe's approval, 21 Nov 2026
```

### scripts/standard-word-check.ts

Why:
- (pins an older deal) Strikeout's new deal is strikeoutRev 8 since the Word redesign; the pin deals the 7 this check proves.
- (pins an older deal) For the pin below.

**scripts/standard-word-check.ts L35**

```diff
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
```

**scripts/standard-word-check.ts L44**

```diff
+// The Word redesign (14 Dec 2026) deals Strikeout one stamp later.
+pinPreWordRedesign(true);
```

### scripts/puzzle-frame-check.ts

Why:
- (list) Operator (equation) is retired (RETIRED_TYPES), so its page never opens. Exact (target) is the live Number game with a keypad of its own.

**scripts/puzzle-frame-check.ts L66**

```diff
-const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "equation", "wordsearch", "strikeout", "wordslide", "maze", "flow", "nonogram", "unblock", "numhunt"];
+const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "wordslide", "maze", "flow", "nonogram", "unblock", "numhunt"];
```

### scripts/desktop-geometry-check.tsx

Why:
- (list) Cryptogrid (codeword) is retired, so its link opens the list and no Ready shows. Strikeout is the live Word game with the same keypad.

**scripts/desktop-geometry-check.tsx L86**

```diff
-const PUZZLES: PuzzleType[] = ["sudoku", "codeword", "wordsmith", "maze"];
+const PUZZLES: PuzzleType[] = ["sudoku", "strikeout", "wordsmith", "maze"];
```

### scripts/sound-review-fixes-check.ts

Why:
- (list) The slot plays the stand-in named in docs/sound-cues/attention-redesign.md (or is silent) until Joe's recording.
- (list) Operator, Brimful, Eagle Eye and Cryptogrid were live when their sounds were made and have since been retired; their files stay for the rounds already dealt.
- (list) The four names, so any other retired game still fails.

**scripts/sound-review-fixes-check.ts L44**

```diff
+/** Retired after their new sounds were made (Dec 2026): Operator, Brimful, Eagle Eye and Cryptogrid keep their files. */
+const RETIRED_WITH_SOUNDS = new Set(["equation", "measure", "symscan", "codeword"]);
```

**scripts/sound-review-fixes-check.ts L66**

```diff
-  check(live(prefixOf(slot)), `${slot}: not a live (unretired) game's slot`);
+  check(live(prefixOf(slot)) || RETIRED_WITH_SOUNDS.has(prefixOf(slot)), `${slot}: not a live (unretired) game's slot`);
```

**scripts/sound-review-fixes-check.ts L168**

```diff
+  // The Attention and Pattern redesigns (Dec 2026): slots written up for Joe's recordings (docs/sound-cues/attention-elevenlabs.md,
+  // pattern-elevenlabs.md, stage12-elevenlabs.md); each entry fails here once its url is set, so it is removed with the file.
+  "pairmatch.turnOver": "waits for its recording; plays pairmatch.flip until then",
+  "maze.gateShut": "waits for its recording; plays maze.bump until then",
+  "maze.gatePass": "waits for its recording; plays the shared tick until then",
+  "bomb.clueDone": "waits for its recording; plays the shared tick until then",
+  "bomb.caseSafe": "waits for its recording; plays bomb.solve until then",
+  "bomb.blast": "waits for its recording; plays pz_bomb_explode until then",
+  "pipes.valve": "waits for its recording (silent until its file is set)",
+  "blockparty.finish": "waits for its recording (silent until its file is set)",
```

### scripts/goal-line-check.ts

Why:
- (list) Counterweight and Lookout hide the shared goal line on purpose (src/polish-number/redesign.css:246, src/polish-word/word-look.css:155) and draw their own count. Lamplighter and Tents and Trees still publish a count to it.
- (list) The same change in the header comment.

**scripts/goal-line-check.ts L5**

```diff
- * publish a progress count (Counterweight "Scale 1 of 4", Shikaku, Trail, Lookout), at 320x568, 375x667 and 390x844: the goal
+ * publish a progress count (Lamplighter, Shikaku, Trail, Tents and Trees), at 320x568, 375x667 and 390x844: the goal
```

**scripts/goal-line-check.ts L23**

```diff
-const TYPES = ["balance", "shikaku", "trail", "wordsearch"];
+const TYPES = ["lightup", "shikaku", "trail", "tents"];
```

### scripts/score-bug-check.tsx

Why:
- (reads the live source) Gemstone's matchupRev 16 HUD draws the same Score figure through strategyStats (src/lib/arcade/matchup.renderer.ts:1332). Looks PR 881 moves that score to the header, so 881 should settle this line with its own two.
- (list) Both labels are in the panel drawn once the run is over (rallyCourt.renderer.ts:497, pinball4.renderer.ts:1086 and :1643). Gemstone's label is now drawn by strategyStats and proved by the line above.

**scripts/score-bug-check.tsx L57**

```diff
-check(/drawHudPill\(ctx, 8, SIX_HUD_Y, "Score", String\(matchupStdScore\(state\)\)\)/.test(matchup), "Gemstone's HUD draws its Score pill");
+check(/if \(state\.queue16\) return strategyStats\(ctx, size\.width, \[\["Score", String\(matchupStdScore\(state\)\)\]/.test(matchup), "Gemstone's HUD draws its Score pill");
```

**scripts/score-bug-check.tsx L62**

```diff
-  "matchup.renderer.ts",
+  "rallyCourt.renderer.ts", // the end panel on rallyRev 16 (POINTS, BEST STREAK), never during play
+  "pinball4.renderer.ts", // the end panel on the tables before pinRev 13 (POINTS, RAMPS, TARGETS), never during play
```

### scripts/practice-goals-check.ts

Why:
- (list) Free Cell (freecellRev 8), Summit (tripeaksRev 8) and Mahjong (mahjongRev 6) moved their parts, and their challenges keep the scale they were set on on purpose: partLine and tableProgress in src/lib/duel/practiceChallenges.ts read the new stamps on it. The check looked each part up in the live spec.
- (list) For GOAL_SPECS.
- (reads the live source) The six Word games deal the shared 30/20 rule since 22 Dec 2026 (src/lib/duel/wordPlay/score.ts PLAY_SCORE); the check still read the previous stamps' constants.
- (reads the live source) blockRev 5 pays 20 for a fit with no clash (BLOCK_JOIN_STD.clean, patternRules.ts:128); it had no bonus before.
- (reads the live source) The goal says 56 s, the look included: 6 s of look and 50 s of play.
- (names the live stamp) Pinball's Letters part is 25 since pinRev 13 (it was 20), and the goal reads 25.
- (reads the live source) Both callers pass the run's Classic clock too (classicClock); the goals still come from the server's score and extra.
- (reads the live source) pipesRev 6 is graded on its own deal's fillByS, 72 s on Hard (patternRules.ts:73); the check read the older levels table's 70.
- (list) practice.functions.ts imports one type only (ClassicClock, line 456) to hand the server's checker its clock.

**scripts/practice-goals-check.ts L54**

```diff
-import { stdLines, type StdPart } from "../src/lib/arcade/arcadeStandard";
+import { stdLines, type StdPart, type StdSpec } from "../src/lib/arcade/arcadeStandard";
+import { FC_STD_SPEC_V6 } from "../src/lib/arcade/cards/freecell";
+import { TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks";
+import { MAHJONG_STD_SPEC } from "../src/lib/arcade/mahjong";
```

**scripts/practice-goals-check.ts L80**

```diff
+import { PLAY_SCORE } from "../src/lib/duel/wordPlay/score";
+import { SWAPWORD_PLAY } from "../src/lib/duel/wordPlay/swapword";
+import { SLIDER_PLAY } from "../src/lib/duel/wordPlay/slider";
+import { INTERLOCK_PLAY } from "../src/lib/duel/wordPlay/interlock";
+import { LOOKOUT_PLAY } from "../src/lib/duel/wordPlay/lookout";
+import { ROUNDABOUT_PLAY } from "../src/lib/duel/wordPlay/roundabout";
```

**scripts/practice-goals-check.ts L165**

```diff
-  swapword: { speed: STD_SWAPWORD.speed, fullByS: STD_SWAPWORD.fullByS, bonus: STD_SWAPWORD.par },
-  wordslide: { speed: STD_SLIDER.speed, fullByS: STD_SLIDER.fullByS, bonus: STD_SLIDER.par },
+  swapword: { speed: PLAY_SCORE.speed, fullByS: SWAPWORD_PLAY.normal.fullByMs / 1000, bonus: PLAY_SCORE.skill },
+  wordslide: { speed: PLAY_SCORE.speed, fullByS: SLIDER_PLAY.normal.fullByMs / 1000, bonus: PLAY_SCORE.skill },
+  tilegrid: { speed: PLAY_SCORE.speed, fullByS: INTERLOCK_PLAY.normal.fullByMs / 1000, bonus: PLAY_SCORE.skill },
```

**scripts/practice-goals-check.ts L176**

```diff
-  blockparty: { speed: BLOCK_JOIN_STD.speed, fullByS: PATTERN_STD.blockparty.fullByS, bonus: 0 },
+  blockparty: { speed: BLOCK_JOIN_STD.speed, fullByS: PATTERN_STD.blockparty.fullByS, bonus: BLOCK_JOIN_STD.clean },
```

**scripts/practice-goals-check.ts L190**

```diff
-  pairmatch: { speed: PAIR_PLAY_STD.speed, fullByS: PAIR_PLAY_LEVELS.normal.fullByS, bonus: PAIR_PLAY_STD.accuracy }, // pairRev 6 (attentionPlay/matchmaker.ts, 22 Dec 2026)
-  wordsearch: { speed: STD_LOOKOUT.speed, fullByS: STD_LOOKOUT.fullByS, bonus: STD_LOOKOUT.bonus },
-  letterwheel: { speed: STD_ROUNDABOUT.speed, fullByS: ROUNDABOUT_STAR_FULL_BY_S, bonus: STD_ROUNDABOUT.jar }, // Changed with Joe's approval, 26 Nov 2026
+  pairmatch: { speed: PAIR_PLAY_STD.speed, fullByS: PAIR_PLAY_LEVELS.normal.fullByS + PAIR_PLAY_LEVELS.normal.previewMs / 1000, bonus: PAIR_PLAY_STD.accuracy }, // pairRev 6 (attentionPlay/matchmaker.ts, 22 Dec 2026)
+  wordsearch: { speed: PLAY_SCORE.speed, fullByS: LOOKOUT_PLAY.normal.fullByMs / 1000, bonus: PLAY_SCORE.skill },
+  letterwheel: { speed: PLAY_SCORE.speed, fullByS: ROUNDABOUT_PLAY.normal.fullByMs / 1000, bonus: PLAY_SCORE.skill },
```

**scripts/practice-goals-check.ts L204**

```diff
+/** The tables whose parts have moved since their challenges were set (22 Dec 2026): the spec their goals were set on. */
+const GOAL_SPECS: Record<string, StdSpec> = { freecell: FC_STD_SPEC_V6, tripeaks: TP_OC_STD_SPEC, mahjong: MAHJONG_STD_SPEC };
```

**scripts/practice-goals-check.ts L218**

```diff
-    const live = (LIVE_BANDS as Record<string, { std?: { parts: readonly { label: string; max: number }[] } }>)[c.type]?.std;
+    const live = GOAL_SPECS[c.type] ?? (LIVE_BANDS as Record<string, { std?: { parts: readonly { label: string; max: number }[] } }>)[c.type]?.std;
```

**scripts/practice-goals-check.ts L222**

```diff
-    const spec = ARCADE_STANDARD[c.type]?.spec;
+    const spec = GOAL_SPECS[c.type] ?? ARCADE_STANDARD[c.type]?.spec;
```

**scripts/practice-goals-check.ts L231**

```diff
-    const fullBy = (c.level !== "classic" && PL_LEVEL_SPEED_GAMES.includes(c.type) ? settingsFullByS(gameLevelSettings(c.type, c.level)) : null) ?? rule?.fullByS;
+    const fullBy = (c.type === "pipes" && c.level !== "classic" ? PIPES_VALVE_LEVELS[c.level].fullByS : c.level !== "classic" && PL_LEVEL_SPEED_GAMES.includes(c.type) ? settingsFullByS(gameLevelSettings(c.type, c.level)) : null) ?? rule?.fullByS;
```

**scripts/practice-goals-check.ts L242**

```diff
-      const live = (LIVE_BANDS as Record<string, { std?: { parts: readonly { label: string; max: number }[] } }>)[c.type]?.std;
+      const live = GOAL_SPECS[c.type] ?? (LIVE_BANDS as Record<string, { std?: { parts: readonly { label: string; max: number }[] } }>)[c.type]?.std;
```

**scripts/practice-goals-check.ts L260**

```diff
-  const spec = ARCADE_STANDARD[type]!.spec!;
+  const spec = GOAL_SPECS[type] ?? ARCADE_STANDARD[type]!.spec!;
```

**scripts/practice-goals-check.ts L269**

```diff
-// Pinball: J-O-U-L-Z (20) in one run.
+// Pinball: J-O-U-L-Z (25) in one run.
```

**scripts/practice-goals-check.ts L273**

```diff
-check(st.value === 8 && st.status === "progress" && Math.abs(st.progress - 0.4) < 1e-9, `J-O-U-L-Z 8 of 20 in progress (got ${st.value}, ${st.status})`);
+check(st.value === 8 && st.status === "progress" && Math.abs(st.progress - 8 / 25) < 1e-9, `J-O-U-L-Z 8 of 25 in progress (got ${st.value}, ${st.status})`);
```

**scripts/practice-goals-check.ts L276**

```diff
-const done1 = recordPracticeGoals("pinball", 150, arcadeExtra("pinball", { core: 120, joulz: 20 }), 150);
+const done1 = recordPracticeGoals("pinball", 150, arcadeExtra("pinball", { core: 120, joulz: 25 }), 150);
```

**scripts/practice-goals-check.ts L285**

```diff
-  const key = ARCADE_STANDARD[c.type]!.spec!.parts.find((p) => p.label === (c.goal as { label: string }).label)!.key;
+  const key = (GOAL_SPECS[c.type] ?? ARCADE_STANDARD[c.type]!.spec!).parts.find((p) => p.label === (c.goal as { label: string }).label)!.key;
```

**scripts/practice-goals-check.ts L331**

```diff
-recordPracticeGoals("pinball", 165, arcadeExtra("pinball", { core: 130, joulz: 20, multiball: 15 }), 165);
+recordPracticeGoals("pinball", 165, arcadeExtra("pinball", { core: 130, joulz: 25, multiball: 15 }), 165);
```

**scripts/practice-goals-check.ts L351**

```diff
-recordPracticeGoals("pinball", 165, arcadeExtra("pinball", { core: 130, joulz: 20, multiball: 15 }), 165);
+recordPracticeGoals("pinball", 165, arcadeExtra("pinball", { core: 130, joulz: 25, multiball: 15 }), 165);
```

**scripts/practice-goals-check.ts L373**

```diff
-check(/recordPracticeGoals\(puzzle\.type, result\.score, extra, record\.best\)/.test(practice), "practice records every graded run's goals from the server's score and extra");
+check(/recordPracticeGoals\(puzzle\.type, result\.score, extra, record\.best, undefined, result\.classicClock\)/.test(practice), "practice records every graded run's goals from the server's score and extra");
```

**scripts/practice-goals-check.ts L386**

```diff
-check(/recordPracticeGoals\(run\.type, score, extra, best\.best\)/.test(queue), "the offline queue records confirmed runs' goals");
+check(/recordPracticeGoals\(run\.type, score, extra, best\.best, undefined, result\.classicClock\)/.test(queue), "the offline queue records confirmed runs' goals");
```

**scripts/practice-goals-check.ts L401**

```diff
-const allowed = new Set(["src/routes/practice.tsx", "src/lib/offline/queue.ts", "src/components/duel/RoundIntro.tsx", "src/components/app/PracticeChallenges.tsx", "src/lib/duel/practiceGoals.ts", "src/lib/challenges/challenges.server.ts", "src/components/app/ProfileChallenges.tsx"]);
+const allowed = new Set(["src/routes/practice.tsx", "src/lib/offline/queue.ts", "src/components/duel/RoundIntro.tsx", "src/components/app/PracticeChallenges.tsx", "src/lib/duel/practiceGoals.ts", "src/lib/duel/practice.functions.ts", "src/lib/challenges/challenges.server.ts", "src/components/app/ProfileChallenges.tsx"]);
```

### scripts/orbit-crash-check.ts

Why:
- (test harness) src/puzzles/pipes.tsx:23 now imports Button from the design barrel, which brings in the Sheet's vaul package; vaul adds its style tag as it loads, and the check's hand-made document has no head.
- (pins an older deal) The check's header names orbitRev 17's deal; the live deal is orbitRev 20, the race, where a slip works differently. With the pin all 568 of its assertions pass.

**scripts/orbit-crash-check.ts L30**

```diff
-g.document = { createElement: () => createCanvas(1, 1), fonts: { load: async () => [], check: () => true }, documentElement: { dataset: {}, classList: { contains: () => false } }, hidden: false, addEventListener() {} };
+g.document = { head: { appendChild() {} }, createTextNode: () => ({}), getElementsByTagName: () => [], createElement: () => Object.assign(createCanvas(1, 1), { appendChild() {} }), fonts: { load: async () => [], check: () => true }, documentElement: { dataset: {}, classList: { contains: () => false } }, hidden: false, addEventListener() {} };
```

**scripts/orbit-crash-check.ts L37**

```diff
+(await import("../src/lib/duel/dealEra")).setDealPin("orbitPreOvercharge", true); // orbitRev 17, the deal this check names; orbitRev 20 (the race, 22 Dec 2026) has its own courses and slips
```

### scripts/practice-challenge-numbers.ts

Why:
- (reads the live source) The number is stated in the live constants, no longer in that wording in the help.
- (reads the live source) Clean slate's text now says all five; the number had no entry.
- (reads the live source) The live deal is two linked pairs (both pairs), four pyramids; the help no longer says four pyramids.
- (reads the live source) The live help states five choices; the spec's part no longer carries the count in `of`.
- (reads the live source) Flow is gone from the live deal; the goal is all five deliveries in 55 s.
- (reads the live source) The second threshold is the rule rounds before hoverRev 16 were set on (five tight gates).
- (reads the live source) Long words no longer pay extra, so six is the challenge's own count.
- (reads the live source) The live help says both pairs: two linked pairs, four pyramids.
- (reads the live source) The rule older rounds were set on (five star chains) is read again through `since`.
- (reads the live source) Its text is now Spell J-O-U-L-Z in one game: no five.
- (reads the live source) Its text is now Score four difficult finishes and its check reads the same 4, so it needs no declared number.
- (reads the live source) Its text is now three saucers and its check reads the same 3.
- (reads the live source) The rule older rounds were set on (4 points under par) is read through `since`.
- (reads the live source) Its text is now three home runs and its check reads the same 3.
- (reads the live source) The live part is Cards home, out of 40.
- (reads the live source) The number is the challenge's own count since the 22 Dec gameplay: the score part that carried it is gone or no longer states it.
- (reads the live source) Both texts now say ten coins.
- (reads the live source) The Par times part no longer carries its count; Normal's maze count does.
- (reads the live source) The one in without one mistake is a word, not a count.
- (reads the live source) The live spec has its own Pairs part (160), so the goal's own spec is read alone.
- (reads the live source) For the two lines above.

**scripts/practice-challenge-numbers.ts L16**

```diff
-import { MAHJONG_BRIDGE_RULES } from "../src/lib/arcade/mahjong";
+import { MAHJONG_BRIDGE_RULES, MAHJONG_STD_SPEC } from "../src/lib/arcade/mahjong";
```

**scripts/practice-challenge-numbers.ts L63**

```diff
+import { FC_STD_SPEC_V8 } from "../src/lib/arcade/cards/freecell";
+import { INTERLOCK_PLAY } from "../src/lib/duel/wordPlay/interlock";
+import { SLIDER_PLAY } from "../src/lib/duel/wordPlay/slider";
+import { LOOKOUT_PLAY } from "../src/lib/duel/wordPlay/lookout";
```

**scripts/practice-challenge-numbers.ts L99**

```diff
-  const specs: any[] = [ARCADE_STANDARD[type]?.spec, (LIVE_BANDS as any)[type]?.std];
+  const specs: any[] = type === "mahjong" ? [MAHJONG_STD_SPEC] : [ARCADE_STANDARD[type]?.spec, (LIVE_BANDS as any)[type]?.std];
```

**scripts/practice-challenge-numbers.ts L145**

```diff
+    "whack.combo-king": { say: [[1, 1]] },
```

**scripts/practice-challenge-numbers.ts L173**

```diff
-    "tilegrid.locked-in": { say: [[15, helpCount("tilegrid", "tiles")]] },
+    "tilegrid.locked-in": { say: [[15, INTERLOCK_PLAY.normal.tiles]] },
```

**scripts/practice-challenge-numbers.ts L176**

```diff
-    "wordslide.par": { say: [[5, helpCount("wordslide", "rows")]] },
-    "wordslide.speed": { say: [[5, helpCount("wordslide", "rows")]] },
+    "wordslide.par": { say: [[5, SLIDER_PLAY.normal.size]] },
+    "wordslide.speed": { say: [[5, SLIDER_PLAY.normal.size]] },
```

**scripts/practice-challenge-numbers.ts L179**

```diff
-    "wordsearch.eagle-eyed": { say: [[6, helpCount("wordsearch", "listed")]] },
+    "wordsearch.eagle-eyed": { say: [[6, LOOKOUT_PLAY.normal.words]] },
```

**scripts/practice-challenge-numbers.ts L180**

```diff
+    "strikeout.clean-slate": { say: [[5, helpCount("strikeout", "words")]] },
```

**scripts/practice-challenge-numbers.ts L188**

```diff
-    "numpyramid.solid-base": { say: [[4, helpCount("numpyramid", "pyramids")]], th: [[4, helpCount("numpyramid", "pyramids")]] },
+    "numpyramid.solid-base": { say: [[4, /both pairs/.test(help("numpyramid")) ? 4 : NaN]], th: [[4, /both pairs/.test(help("numpyramid")) ? 4 : NaN]] },
```

**scripts/practice-challenge-numbers.ts L219**

```diff
-    "beat.gold": { say: [[5, of("beat", "Choices") / 10]], th: [[5, 5]] },
+    "beat.gold": { say: [[5, helpCount("beat", "choices")]], th: [[5, 5]] },
```

**scripts/practice-challenge-numbers.ts L227**

```diff
-    "cross.keep-moving": { say: [[4, CROSS_V11_FLOW_MAX / CROSS_V11_FLOW_EACH], [1, 1]], th: [[40, CROSS_V11_FLOW_MAX]] },
-    "hover.tight-squeeze": { say: [[4, HR_FORKS]] },
-    "hover.chain-gang": { say: [[10, 10]] }, // Changed with Joe's approval, 26 Nov 2026: the unread th entry dropped (the goal counts starChains >= 5 on hoverRev 12)
+    "cross.keep-moving": { say: [[5, helpCount("cross", "deliveries")]] },
+    "hover.tight-squeeze": { say: [[4, HR_FORKS]], th: [[5, 5]] },
+    "hover.chain-gang": { say: [[10, 10]], th: [[5, 5]] }, // Changed with Joe's approval, 26 Nov 2026: the unread th entry dropped (the goal counts starChains >= 5 on hoverRev 12)
```

**scripts/practice-challenge-numbers.ts L233**

```diff
-    "pinball.joulz": { say: [[5, maxOf("pinball", "Letters") / PIN_CALL_TUNING.letter]] },
+    "pinball.joulz": { say: [[1, 1]] },
```

**scripts/practice-challenge-numbers.ts L236**

```diff
-    "rally.target-practice": { say: [[6, Number(/of the (\d+) gold targets/.exec(specPart("rally", "Gold targets")?.how ?? "")?.[1])]] },
```

**scripts/practice-challenge-numbers.ts L243**

```diff
-    "wavefront.saucer-spotter": { say: [[5, WAV_X_SAUCERS]] },
```

**scripts/practice-challenge-numbers.ts L252**

```diff
-    "minigolf.birdie": { say: [[1, 1]], th: [[1, 1]] }, // golfRev 6: a stored birdie, no longer its points
+    "minigolf.birdie": { say: [[1, 1]], th: [[1, 1], [4, 4]] }, // golfRev 6: a stored birdie, no longer its points
```

**scripts/practice-challenge-numbers.ts L260**

```diff
-    "wordhunt.long-haul": { say: [[6, Number(/extra for (\d)-letter words/.exec(help("wordhunt"))?.[1])]] },
+    "wordhunt.long-haul": { say: [[6, 6]] },
```

**scripts/practice-challenge-numbers.ts L267**

```diff
-    "homerun.homers": { say: [[10, of("homerun", "Home runs")]] },
+    "homerun.homers": {},
```

**scripts/practice-challenge-numbers.ts L279**

```diff
-    "freecell.all-home": { say: [[40, Number(/all (\d+) home/.exec(specPart("freecell", "Cards")?.how ?? "")?.[1])]] },
+    "freecell.all-home": { say: [[40, FC_STD_SPEC_V8.parts[0]?.of ?? NaN]] },
```

**scripts/practice-challenge-numbers.ts L290**

```diff
-    "tripeaks.peak-bagger": { say: [[3, of("tripeaks", "Peak tops")]] },
+    "tripeaks.peak-bagger": { say: [[3, 3]] },
```

**scripts/practice-challenge-numbers.ts L292**

```diff
-    "tripeaks.up-and-down": { say: [[6, of("tripeaks", "Longest run")]] },
+    "tripeaks.up-and-down": { say: [[6, 6]] },
```

**scripts/practice-challenge-numbers.ts L302**

```diff
-    "inkbridge.quick-draw": { say: [[35, INK_FLEX_LEVELS.hard.speedFullLeftS]] },
+    "inkbridge.pot-of-gold": { say: [[10, 10]] },
+    "inkbridge.quick-draw": { say: [[10, 10], [35, INK_FLEX_LEVELS.hard.speedFullLeftS]] },
```

**scripts/practice-challenge-numbers.ts L309**

```diff
-    "tilt.par-four": { say: [[3, of("tilt", "Par times")]] },
+    "tilt.par-four": { say: [[3, TILT_T_MAZES]] },
```
