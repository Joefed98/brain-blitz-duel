# Retro review · isolated experiments

**Follow-up** — See the [portrait audit, visibility-limited Hover proofs and #743 integration notes](retro-portrait-audit.md). The comparison captures and x 367 search below describe the earlier visual revision. Use the follow-up for the corrected bounds and candidate counts.

[Visual review and production measurements](retro-redesign.md) · [All comparison sheets](../screenshots/retro-redesign-build)

These experiments have no runtime imports into the games. The only production edits in this pass concern drawing Hover, Breaker and Pinball. The candidates, planner adjustment, table positions, bonus markers and smaller Meteor board are separate proposals.

## Hover · 100 courses per difficulty

Run `bun docs/experiments/verify-hover.ts` from the repository root. The [compressed evidence](experiments/hover14.json.gz) contains 400 encoded input logs with checkpoints, level, seed, source, search parameters and layout digest. The [reader](experiments/verify-hover.ts) recomputes every layout from revision 14, replays each log through the server scorer and steps the game to measure survival. **400/400 scored 200 without a flag**. Each difficulty had 100 different seeds and 100 different first-four-gate layouts. All 400 full layouts were distinct even ignoring collectibles, phases and cosmetics. The digest covers each gate's horizontal position, main opening height and position, second opening position and tight opening position. I also compared all 4,950 pairs per level using the mean absolute difference in initial main opening centre heights across the 42 gates. Even the closest pairs differed by 62.4 world pixels on Easy, 53.5 on Normal, 57.2 on Hard and 58.7 on Expert. The game keeps the same obstacle counts across seeds. Each course has nine split gates, five tight openings and ten gate stars. Easy has no moving barriers and the other levels have seven each. Variety comes from routes and placements.

| Difficulty | Existing proofs | Previously untested, perfect / tried | Retried, perfect / tried | Additional seeds, perfect / tried | Additional selected |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 24 | 39 / 55 | 10 / 21 | 27 / 198 | 27 |
| Normal | 24 | 28 / 45 | 14 / 31 | 34 / 1,123 | 34 |
| Hard | 19 | — | 11 / 60 | 78 / 2,287 | 70 |
| Expert | 16 | — | 8 / 65 | 76 / 2,949 | 76 |

The search removed the 24-success cap in a scratch copy. It revisited the full old list, then followed the deterministic `roomSeed` sequence at indices 0–59 and 10,000 onward, skipping repeats. Two Hard and Expert passes overlapped. Counts use the highest verified score per level and seed. Existing proofs take priority, then successes on the old list, then additional seeds in index order. Eight surplus Hard successes are excluded from the 400.

| Difficulty | Candidates | Below 100 | 100–179 | 180–199 | 200 | Median best | Selected gates passed, min / median / max | Survived / 100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| Easy | 298 | 22 | 61 | 115 | 100 | 195 | 36 / 42 / 42 | 79 |
| Normal | 1,223 | 531 | 396 | 196 | 100 | 118 | 36 / 40 / 42 | 46 |
| Hard | 2,366 | 957 | 1,041 | 260 | 108 | 115 | 22 / 29 / 42 | 2 |
| Expert | 3,030 | 1,791 | 868 | 271 | 100 | 83 | 20 / 27 / 42 | 1 |

Score and survival diverge sharply. Gap percentages remain 127/100/75/70 and the barrier component fills at 42/42/28/20 credits. Overcharge can double credits. The player can earn 200 before crashing. A solver optimized for score has little incentive to protect a perfect run after that point. These are attainable scores under a search budget, neither predicted human win rates nor ceilings for failed seeds. The sample is selected for solvability. Before any rollout, measure human skill bands and survival on the proposed selection, particularly on Hard and Expert.

**Search controls.** The experiment retained the existing proof player's visibility calculation (horizontal cutoff at world x 367 using scroll distance 15 ticks earlier), immediate replanning on newly visible objects and a minimum of nine ticks between taps. The visibility convention is horizontal and does not model a human's attention or occlusion. The accelerated search expanded tap and coast choices, pruned equivalent motion states and varied replan interval, vertical quantization shift, clearance margin in fixed-point units and beam width. It tried (16,11,96,240), (27,10,32,410) and (10,12,96,230) on earlier misses and untested candidates. Additional searches used (19,11,96,180) and the last retry setting on a Hard/Expert subset. No obstacle, scoring line, radius, speed or input limit was relaxed.

All 317 new selected tap sequences were regenerated identically in a second search run. The 83 earlier fixture logs also matched a fresh run of the existing proof player with beam width 160. The minimum observed tap separation was nine ticks at every level. The offline reader verifies server results, geometry and timing from the saved logs. Reaction and visibility are properties of the search procedure and cannot be inferred from server acceptance alone. The experimental search itself ran outside the repository. No live pool or stamp changed.

## Blockzone · end-of-run bonus

[Current guide and proposed side markers](../screenshots/retro-redesign-build/blockzone-study.png)

The dotted line marks the full **16-point low-stack bonus** at the buzzer. Removing all guidance would hide scoring information. The renderer draws it at four rows for everyone. `bfZoneLowPoints` in [blockfall.ts](../src/lib/arcade/blockfall.ts#L563) and [level settings](../src/lib/arcade/retroLevels.ts#L349) give these thresholds.

| Level | Full through row | Zero from row |
| --- | ---: | ---: |
| Easy | 10 | 16 |
| Normal | 4 | 10 |
| Hard | 4 | 10 |
| Expert | 5 | 11 |

The study removes the dots and places two small gold pointers just outside the well at the actual full-bonus height. Keep the scoring explanation in the rules. Production still uses the current guide pending a decision.

## Blockzone · planning horizon

[Existing line 26](../scripts/blockfall-oracle.ts#L26) in `scripts/blockfall-oracle.ts`, followed by the isolated proposal.

```diff
-  const runTicks = bfRunTicksFor(rev === BLOCKFALL_REV_OVERCHARGE ? BLOCKFALL_REV_ZONE : rev);
+  const runTicks = bfRunTicksFor(rev === 5 || rev === BLOCKFALL_REV_OVERCHARGE ? BLOCKFALL_REV_ZONE : rev);
```

The helper recognizes the zone revision as 5,400 ticks. Passing 5 directly yields 3,600 ticks. The unrestricted planner consequently switches to its closing strategy at second 40 instead of 70. Its 20-second low-stack window is anchored to the wrong end time. The scratch copy changed only this line. The real revision 5 simulation and server still grade 90 seconds.

| Normal deal index | Seed | Historical 4 | Unchanged 5 | 90-second 5 | Final height | Lines |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 301794028 | 200 | 200 | 200 | 4 | 83 |
| 1 | 992653281 | 200 | 200 | 200 | 2 | 83 |
| 77 | 1746072369 | 200 | 184 | 200 | 3 | 84 |
| 299 | 1862142412 | 200 | 197 | 200 | 3 | 84 |

Every result was unflagged. The indices are positions in `BLOCKFALL_DEAL_V2`. The earlier review incorrectly called these raw room indices. For completeness, raw `roomSeed(77)` is 755882182 and `roomSeed(299)` is 207452834. Their unchanged revision 5 scores were 200 and 184 and both corrected scores were 200 unflagged. Indices 0 and 1 coincide. The unrestricted experiment is separate from the 1,200 limited-player proofs. No oracle, call site, check, fixture or proof input changed.

## Pinball · moving the bumper cluster

[390 × 844 sections](../screenshots/retro-redesign-build/pinball-390.png) · [375 × 667 sections](../screenshots/retro-redesign-build/pinball-375.png)

Each sheet enlarges the upper, middle and lower table at 2×. Read left to right for the signed scene, the live painter and an isolated visual study. Measurements below are CSS pixels before enlargement. Pitch means centre to centre. The row drop is the vertical distance from the upper pair to the third bumper.

| Screen | Version | Face diameter | Upper pitch | Clear gap | Row drop |
| --- | --- | ---: | ---: | ---: | ---: |
| 390 × 844 | Signed | 42.0 | 82.0 | 40.0 | 52.6 |
| | Build | 40.9 | 100.0 | 59.1 | 58.9 |
| | Study | 42.0 | 82.0 | 40.0 | 51.3 |
| 375 × 667 | Signed | 40.4 | 78.8 | 38.5 | 40.4 |
| | Build | 39.3 | 96.2 | 56.8 | 56.6 |
| | Study | 40.4 | 78.8 | 38.5 | 49.3 |

The gallery places the centres at x 140/222/180 and places the two rows at 35.5% and 42.5% of the area below its 40-unit top margin. The built table uses the collision centres (140,320), (240,320), (190,382). Matching the pitch by painting alone would move the second face 18 units off its collider. The study shows (140,302), (222,302), (180,356) with radius 21, using the same projection on both phones. It illustrates one fixed geometry, so the compact row drop remains greater than the illustration. The study is artwork only. A playable version would require a new table revision, matching bumper colliders and radius, verification of paths from both ramps and through the cluster, and fresh scoring and replay proofs while retaining revision 10.

## Meteor · fixed 15 × 23 prototype

[Signed scene, production and study](../screenshots/retro-redesign-build/meteor-study.png)

The scratch simulation and renderer use **345 cells for every player**. The signed gallery chooses the number of rows by screen height. I chose 23 fixed rows to keep the full field and HUD visible at both sizes. The board is centred, with the extra space above and below on the tall screen. All four edges, lane crossings, warnings and exits stay on screen. No crop, scrolling or off-screen simulation is needed.

| Screen | Current pitch, x × y | Study square | Study board | Study head | Board share of screen |
| --- | --- | ---: | --- | ---: | ---: |
| 390 × 844 | 20.00 × 21.55 | 25.16 | 377.4 × 578.7 | 23.15 | 66.3% |
| 375 × 667 | 19.23 × 16.39 | 23.80 | 357.0 × 547.4 | 21.90 | 78.1% |

The reference repeats its scripted scene. The production column uses the original comparison states. The study uses a greedy player in the isolated simulation on seed 301794028. Easy shows ticks 962 and 1,503, with 10 and 17 body segments and no rocks. Expert shows ticks 961 and 1,502, with 12 and 23 segments and 20 and 25 rocks. These are different routes. This tests populated screens and visibility, without claiming a human victory or a proven 200 on the smaller board.

- Space falls from 646 to 345 cells, down 46.6%. The same number of occupied cells takes 1.87 times the share of the board. Rocks with multi-cell footprints and a long tail can close escape routes faster.
- At an unchanged tick cadence, horizontal travel looks 26% faster on the tall screen and 24% faster on the short screen. Vertical travel looks 17% and 45% faster respectively. A full crossing takes 21% fewer horizontal steps and 32% fewer vertical steps. Warnings and wrap exits need a timing review.
- Shorter paths can increase star collection and combo frequency. Denser hazards and self-collisions can also end Expert runs sooner. The net score change needs measured ladders, solvability and human-limited proofs before setting any new scoring lines. Production remains on revision 17.
