# Tight Fit · restore the choice to charge

## Before editing

The crystal is a good mental rotation puzzle. Two equally short first fits can leave different second turns. Keep that decision, the seeded walls, the shield counts and the four level layouts. The current controls interfere with it. In `Stage`, 14 still ticks (233 ms) on a swipe start a 4.5× charge. A slow read can cost a shield. Space can already be held independently. The aperture shows the goal but the leaning crystal hides its own front projection. The last turn is exactly when a player needs both. The fixed intro even draws three squares under a different hole.

On 40 Normal deals, a player who plans both holes but looks for 1.5 s instead of 1 s per wall takes 39.86 vs 33.95 s, yet scores 198.175 vs 200. On Expert, 48.64 vs 41.34 s earns 199.05 vs 200. The fixed full-speed window flattens too much of a clean race. The pair penalty itself works. A one-wall planner with 1.5 s per wall scores 185.6 on Normal. Fast, wasteful turns should keep costing their share.

The baseline local Practice capture at 390 × 844 reached the live board 4.778 s after Play, including the shared countdown. The longest in-play lock on rotating a new crystal is 44 ticks (733 ms after a crash, 333 ms after a pass). The two centre-hit targets are the menu and the tunnel. Two visible DOM words, one number and 0.70% text area. The Normal canvas is 375 × 599 and 390 × 776. At short height the crystal can cover the target during the approach.

## Plan

Give charge its own hold zone in the spare floor space. Let the other hand tumble or spin while it is held. Show the committed outline against the approaching hole, including a queued turn, with a distinct settled state. Tell a late turn from a wrong shape on the answer. Price the speed part against the journey with a second to read each wall and one fifth of a second per par turn on a new stamp. Preserve the old controls and replay. Recheck the grade including old logs, the proof of 200, gesture cancellation, both small layouts, desktop and the finish.

## What changed

Revision 2 makes charging deliberate. Hold the gold pad and roll or spin with a second finger. On desktop the existing handlers were unreachable because the controls menu defaulted to mouse only and offered no keyboard scheme. Arrows, Q, E and Space are now registered. A quick flick can end on the release event. A stationary hold in the tunnel does nothing. The dashed projection includes a queued turn and the solid rim confirms the last turn settled. It gives the player a way to see a bad fit without giving away the next turn.

The first playable frame shows the new crystal. The impact still shatters it, with recovery down by 12 ticks. The camera lifts on short screens without changing scale. The intro's three cubes now spin into the actual three-cell cutout. The answer separates late impacts from wrong shapes and gives a short sequence per wall. The cutout performance box still gets its figures from the stored grade. The existing turn, charge, perfect, pass and crash cues are driven by state changes. No new audio assets or haptic triggers.

## Result

[Measurement method](README.md) · [Score comparison](../../../scripts/audit-dec30/tightfit.ts) · [Rules and proof of the speed target](../../arcade-standard/tightfit.md)

| Normal, seed 41 | Before | After |
|---|---:|---:|
| Play to first live frame, controlled clock | 3.234 s | 3.224 s |
| Longest wait during play, after impact | 733 ms | 533 ms |
| Passing a wall before a new crystal | 333 ms | 333 ms |
| Simultaneous targets including menu | 2 | 3 |
| DOM words and numbers at 390 × 844 | 2 + 1 | 5 + 1 |
| Text area at 390 × 844 | 0.70% | 1.42% |
| Text area at 375 × 667 | 0.93% | 1.86% |
| 375 × 667 arena | 375 × 599 | 375 × 599 |
| 390 × 844 arena | 390 × 776 | 390 × 776 |
| Good vs great gap | 14.4 | 16.4 |

The earlier real-time observation included competition for the host CPU. Use the paired browser-clock readings above for comparison. Neither indicates a network speedup. The empty slot after a pass between paired walls can already accept the next turn. The signed post-play exit still takes 3.8 s on a win or 3.2 s on a loss, 1.2 s in the shared reduced-motion finish.

Each row below uses 40 server deals at `0x7166 + 7919 × i`, starting at zero. Good reads only the next wall for 90 ticks. Great plans both walls of a pair and reads for 60 ticks per wall. Both turn every 12 ticks and then charge. All these attempts fit every wall. The middle column holds the reading time fixed to isolate the planning reward.

| Level | Good, before → after | Plan both with the same 90 ticks | Great, both | Good / great duration |
|---|---:|---:|---:|---:|
| Easy | 198.1 → 197 | 198.1 → 197 | 200 | 34.11 / 29.46 s |
| Normal | 185.6 → 183.6 | 198.175 → 196 | 200 | 40.27 / 33.95 s |
| Hard | 180.825 → 177.925 | 198.925 → 196 | 200 | 44.86 / 37.61 s |
| Expert | 176.2 → 172.95 | 199.05 → 195 | 200 | 49.73 / 41.34 s |

Keep the difficulty progression. The measured number of fitting orientations out of 24 falls from 4.3 to 2.8 to 2.1 to 1.8. Easy asks for no paired fits. Expert has seven and makes a shortsighted fit cost at least two turns. No change to deal content, wall deadlines, movement, shields or the 120 / 60 / 20 split. Each stamp selects its own timing on the stage, server and replay. The revision is also part of the replay cache key.

## Approved stamp lines

`scripts/arcade-standard-check.ts`

```diff
-  { type: "tightfit", field: "tightFitRev", rev: 1, batch: "Pattern" },
+  { type: "tightfit", field: "tightFitRev", rev: 2, batch: "Pattern" },
```

`scripts/arcade-standard/tightfit.ts`

```diff
-  rev: 1,
+  rev: 2,
-      ok((p.level ?? "normal") === level && p.tightFitRev === 1 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 1 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
+      ok((p.level ?? "normal") === level && p.tightFitRev === 2 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 2 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "tightfit": "puzzleScoreRev=3 speedPar=1 tightFitRev=1",
+  "tightfit": "puzzleScoreRev=3 speedPar=1 tightFitRev=2",
```

`src/lib/duel/introDemo.functions.ts` adds this acceptance line where there was none.

```diff
+  if (type === "tightfit" && demo && (demo.puzzle.type !== "tightfit" || demo.puzzle.tightFitRev !== TIGHT_FIT_REV)) return null;
```

The run builder in `scripts/tightfit-run.ts` now passes the deal's revision to its simulator. It contains no assertions. Added a new revision 2 run to the end of `replay-runs.json`. The stored rows, including the original Tight Fit run, are unchanged.

## Play and layout

The viewports at 1440 × 900 and 1280 × 800 kept their 526 × 863 and 468 × 768 arenas. The former went from 3.235 s to 3.224 s at the gate, 2 to 3 targets, 45 to 43 words and 5.04% to 4.91% text coverage including the side panels. No clipped text was detected in any of the four live samples. The charge pad is 155 × 48 at the small width. The cave and the perspective stay at the same scale. On a short screen the new vertical limit reserves 128 world units for the furthest cube corner through a turn, plus 86 CSS pixels for the pad and clearance.

The Playwright probe held a still touch in the tunnel past the old threshold, lifted without turning, charged and rolled with different fingers, cancelled both, spun both ways and released a charge outside the pad. Desktop covered mouse drag, combined mouse and Space, Q and E, arrow keys, rapid queued turns and loss of window focus. These are browser checks. No phone was used.

### Checks run locally

| Check | Result |
|---|---|
| `tightfit-check` | Pass, 5,174 assertions. The random player scored 6 on Normal. A simple flurry scored 1. |
| `tightfit-200-check` | Pass in the regular sample and full depth. The final full run had 27,269 passing assertions. All 400 deals per level reached 200 via the public walls and server replay. Idle, forged, out-of-range and wasteful inputs were checked too. |
| `arcade-standard-check tightfit` | One early failure exposed a deal made with only the unrelated Ball Tracker engine selected. Fixed the new deal selector. Pass on ten consecutive runs, 856 checks each. |
| `arcade-self-replay-check` | Pass on the four Tight Fit entries, 40 runs each. These use the original default simulator. |
| Additional replay comparisons | Pass. Compared 224 revision 1 grades with a snapshot made before editing. For revision 2, 160 random runs and 160 deliberate crashes agreed with replay. The two stored runs both returned 200. |
| `game-controls-check`, `desktop-buttons-check` | Both pass, 1,477 and 282 assertions respectively. |
| `game-guide-check`, `game-catalogue-check`, `practice-bests-check`, `intro-score-text-check`, `design-lint-check` | All pass. |
| `tile-scenes-check`, `game-page-poster-check`, `reveal-palette-check` | All pass, 1,860, 11 and 1,168 checks respectively. |
| `demo-intro-check tightfit` | Pass with the new still and recorded demo. Zero shift between the two. |
| Targeted TypeScript, `puzzle-snapshot` | The initial type check caught a missing return annotation in the new measurement script. Fixed. Both now pass. |
| `arcade-device-bottom-check tightfit`, `bottom-clearance-check tightfit` | Both passed initially. The latter also noted 10 px of the pad in the emulated 34 px home-bar zone. Added a safe inset. Both passed again with zero controls in the home-bar zone. |
| `replay-check`, `reveal-score-check`, `deal-identity-check`, `arcade-fx-check` | The 300 s runner timed out on each cross-game sweep. The direct replay re-run passed 19,661 checks on 755 stored runs. See the [shared results](README.md) for the other re-runs and four deal partitions. |
| `arcade-play-check tightfit` | Pass on final run. Two segments, 1,007 ticks and mean frame interval 25.3 ms. First run under load failed on frame time and reading the timer. The warm re-run passed at 27.1 ms before the last visual pass. |
| `arcade-play-check tightfit --desktop` | **Fail** on the desktop frame limit. 76.8 then 34.6 ms initially. After caching reduced-effects lighting and pausing competing checks, 50.5 ms against 18.3 ms. No other desktop failures reported. Keep the gate unchanged. |
| `git diff --check` | Pass. The staged replay data retained the complete existing prefix and suffix around the one new entry. |

### Art and round review

Compared the short and tall [December gallery](../../design/new-games-dec27/README.md) with two holes, a win, a loss, the box and the answer. The earlier differences in the gallery notes still apply. The crystal is visible immediately. A gold dashed outline shows the committed shape, mint when it fits. The vanishing point moves up on the shortest screens to clear the new pad. The next-hole panel stays on the decorative frame, clear of the aperture. The reduced-effects setting holds the arches still and drops the speed streaks. The wall and turns keep moving. The camera, shields, wall and cutout art keep their size. The shorter crash, new time target and shorter answer line are the remaining play differences. The checks used real replay grades of 200 and 92. The still now fills the intro with the same cave and a matching three-cube example.

Two cold dev captures with `tile-photos` timed out waiting for Ready. Captured the same frame 130 with the bundled Practice harness at 1170 × 2532, then used `tile-photos --cut`, `tile-scenes`, `TILE_POSTER=1` and `reveal-palette`. The tile and poster show the outline. The poster uses the same crop. A warm dev server did reach the live stage.

In a second, descriptive 12 s bundled run at 390 × 700 with real mouse inputs the mean frame gap went from 52.5 ms to 24.9 ms, median 33 to 17 ms. Long tasks reached 1.25 s and 0.55 s respectively on this host. That variability makes this a spot check, not a device benchmark. The desktop gate remains open.

## Second look at the intro

The local example already demonstrates a roll. There was no saved staged lesson in the repository. A first-time player could still confuse a sideways tap with a swipe or keep rolling between linked walls. Record the opening five walls on revision 2. Show both kinds of turns, the separate hold and release and the first linked pair. Use all the actual inputs and check the result after each wall. No change to play or scoring.

#### Staged lesson

There was no staged recording for this game.

New recording in `scripts/fixtures/staged-demos/tightfit.json` · `puzzleScoreRev=3 speedPar=1 tightFitRev=2` · `46a46ab664705ade` · 5 clips · 16.82 s.

“Swipe to roll the crystal” · “Hold to charge through the gap” · “Tap either side to spin” · “Check the outline before you go” · “Two walls share one crystal”

**Pass** `staged-demos-check tightfit` (206 assertions) and type check of the recorder. A local round trip through the save function and a scratch database played every clip at both 375 × 667 and 390 × 844 in Chromium. No missed presses or page errors reported. I inspected the captions and boards at both sizes. No save to a live project.
