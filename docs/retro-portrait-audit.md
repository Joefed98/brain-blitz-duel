# Portrait audit for draft #742

Baseline [dc6881168](https://github.com/Joefed98/brain-blitz-duel/commit/dc68811686be1b03cb0c6b5c4cd2f8b8246baf51). Measurements use the **available arena** after the header and insets. The earlier 1.96 px maximum described two comparison sizes. It did not bound all portrait layouts.

## Rule 3 findings

Reproduction on Expert, in CSS pixels per edge. The original Breaker result is the maximum in the open flight. The original Meteor result is the vertical error of the final bead. The corrected values use the same definitions.

| Arena | Breaker before | After | Meteor before | After |
| --- | ---: | ---: | ---: | ---: |
| 390 × 858 | 2.600 | 1.950 | 2.314 | 1.950 |
| 430 × 930 | 2.600 | 1.950 | 2.316 | 1.950 |
| 430 × 946 | 2.867 | 1.950 | 2.551 | 1.950 |
| 430 × 645 | 2.150 | 1.950 | 0.368 | 1.950 |
| 375 × 599 | 1.267 | 1.267 | 0.321 | 1.740 |
| 390 × 776 | 1.233 | 1.233 | 1.108 | 1.108 |

At 430 × 645 the old tail missed the **horizontal** edge by 2.610 px. Increasing its circular radius trades a little vertical clearance for horizontal coverage. The corrected tail meets both limits. At 375 × 599 the horizontal miss was 1.740 px. The comparison here uses the nominal 2-unit end taper. Other exposed features included the falling capsules, paddle highlight and star tips.

- Breaker maps the wall and paddle at unit pitch and stretches the flight between them. On Expert the middle slope is (420H/W − 396) / 360. The old ball error there is 6 × |slope − 1| × W/420. The revised renderer projects both edges, clamping the original sprite only where an edge would miss by over 1.95 CSS px. The sprite centre is positioned before pixel rounding. A local adjustment also accounts for integer backing-store dimensions at fractional pixel ratios. The original wall, paddle location, inputs, simulation and contact boxes are intact.
- Meteor uses a 24-unit column pitch and (468H/W − 52)/34 row pitch. For each bead the two half-pitches define allowed radii within 1.95 CSS px. The renderer chooses the closest circular radius in the intersection. Only if that intersection is empty does it fit each axis independently. The ring includes its stroke. Five-point stars use the three distinct tip distances and round joins. The rock shader keeps central rows and columns out to the perimeter of each occupied footprint.

Run `bun docs/experiments/portrait-bounds.ts`. It sweeps all four levels and 552,288 integer boxes from 280 through 1,280 px wide, including two extra pixels of height on each side of the CSS range. It also evaluates fractional endpoints and the uniform-fit ratios. The largest calculated error was 1.950 px. For continuous heights the same bounds follow from the clamps. For any fixed ball or capsule radius the original error is piecewise linear in its centre coordinate, with knots at each projection join and one radius to either side. The test checks those knots and the straight sections. The new clamp caps either sign at every intermediate coordinate. All intermediate tail sizes use the same radius constraint.

A separate Chromium trace intercepted actual canvas rectangles, arcs and ellipses at 320 × 480, 375 × 599, 390 × 776, 390 × 858, 414 × 828, 430 × 645, 430 × 930, 430 × 946, 640 × 960, 640 × 1,408 and 960 × 2,112 across four levels. It placed a ball and capsule at y 477.625 in a disposable draw state and measured their painted spans, the paddle and the full tail. The maximum was under 1.951 px. These are pre-antialiasing silhouette envelopes. Glow, trails, countdown rings and finish-only movement do not collect or collide.

## Handoff for the shared aspect investigation

[The container query](../src/styles.css#L1843) uses 5/11 ≤ W/H ≤ 2/3 inclusive. Thus H/W spans 1.5 to 2.2. Outside that interval the existing uniform fit returns the game to its nominal ratio. A screen size alone does not identify which branch applies. Use the slot dimensions after safe areas, distinguish the background inset from the active canvas, and include both exact boundaries and adjacent pixels in any shared test. The fixed-aspect assertion at [arcade-play-check.ts line 700](../scripts/arcade-play-check.ts#L700) is unchanged. This PR revision does not pick a new shared policy. Re-evaluate the visibility bound below before widening the permitted range.

## Hover visibility

The camera anchors world x 130 at 30% of the canvas. Zoom is max(1.15, 390H/(727W)). The right edge is therefore 130 + 273/zoom. At H/W = 2.2 the minimum continuous right edge is **361.3181818**. The previously assumed 367 can reveal a gate about 5.68 world units early. The uniform-fit branch returns x 367.3913.

The new offline observer uses a smaller horizon. For a rounded canvas width w and height h, the narrowest possible slot width for that box is at least max(w − 0.5, (h − 0.5)/2.2). Allowing also for up to half a backing pixel lost at render ratio 0.75 or higher, a lower bound on the visible fraction is min(1, slotWidth/w) × (1 − 2/(3w)). Subtract the 0.30 anchor and multiply by 390/zoom to get the visible distance ahead. For widths 280–1,280 this gives a conservative right edge of at least 360.0224. The solver rejects settings above 359.85. The leftmost world coordinate in the ideal tallest layout is 30.864. The observer excludes x ≤ 32.

The shortest portrait shows about 508.7 world units vertically. The observer uses a 506-unit window following the delayed saucer position, clamped at both world edges. It excludes the upper 32 units and 54 on the right for the second HUD row. It remembers exposed portions of openings, withholds unseen star centres and split or tight paths, and requires both lips, a rail marker and the direction cue before predicting a moving gate. The proof uses the game's geometric observation convention. It does not simulate human visual acuity, attention or transient particle occlusion.

The original proof player and generation path still use their historical cutoff. Do not rely on that path for a fresh visibility guarantee. The new audit runs independently. The 15-tick delay applies to new course information. An initial input before that time can only be based on the starting motion and an empty view. Tap spacing is at least nine ticks. Search settings are fixed per attempt. The observer can replan on new observations and at a predetermined cadence. The server checks the resulting log, score and checkpoints. Server acceptance alone cannot prove legal observation timing.

## Hover proof and expansion

Run `bun docs/experiments/reprove-hover.ts` to construct fresh taps and checkpoints and submit the logs to the revision 14 server replay function. [Observer and planning code](experiments/hover-observer.ts) · [Offline search settings](experiments/hover-search.json). The settings contain no taps, paths or checkpoints. Each row supplies seed, replanning period, position quantization shift, clearance margin, beam width, initial wait, optional horizon, optional alternating period and optional stagger multiplier. Horizons used here are at most 359.6. One staggered search varies its interval between 6 and 28 ticks using only the previous planning tick. None of these settings is imported by the game.

| Difficulty | Current bank proved | Previous study retained / 100 | Additional courses selected | Selected unflagged 200s | Survived |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 24 / 24 | 85 | 15 | 100 | 67 |
| Normal | 24 / 24 | 75 | 25 | 100 | 38 |
| Hard | 19 / 19 | 58 | 42 | 100 | 1 |
| Expert | 16 / 16 | 45 | 55 | 100 | 0 |

The final search examined 147, 368, 602 and 1,815 distinct seeds respectively, including all 400 from the earlier experiment. It retried failures using different search settings, including fixed and varying replanning intervals. Substitutions in this table refer only to the **hypothetical expansion**. Every existing deal remains included. A missed proof is inconclusive about impossibility. The checker compares the selection with the actual live selector for each difficulty and rejects duplicate gate geometry across all levels. It prints a SHA-256 digest of the new encoded runs per difficulty. No stored log was edited. The earlier x 367 study remains useful for comparison but cannot establish this visibility guarantee.

Expert could expand from 16 to at least 100 distinct courses, an increase of 84 or 6.25 times the original count. This establishes individual attainability under the same game rules. It does not establish equivalent human difficulty across pools. Each course can use its own search parameters. In particular none of the selected Expert logs lasted to the buzzer. The current fitted score and Overcharge can fill the score before the saucer crashes. Measure the skill ladder and survival distribution before deciding on a pool change. The experiment did not install a bank, change scoring, or change the stamp.

## Integration with [#743](https://github.com/Joefed98/brain-blitz-duel/pull/743)

Read-only comparison against [31144b145](https://github.com/Joefed98/brain-blitz-duel/commit/31144b14580c12bfc6c7f5f65a4fed78d0c11efa) from the common foundations base. Neither branch was merged. Since [937d43e24](https://github.com/Joefed98/brain-blitz-duel/commit/937d43e24cd73b7686872e7e398a859f0b0cd200), #743 added Fission 17 without changing the generated deal file. It kept the 358 Fission deals and the revision 16 replay. Its selector now uses burstPreDirectional to restore 16 and otherwise deals 17 from the same bank. Preserve both generations of the input contract and the earlier pre-redesign era. Check the actual tail again at integration time.

| Shared path | Integration consequence |
| --- | --- |
| `src/lib/duel/retroDeals.server.ts` | Both branches add this entire generated file. #742's `scripts/retro-redesign-proof.ts --deals` owns Hover and Breaker. #743's `scripts/retro-b-deals.ts` owns Cross, Wavefront and Burst. Either generator can erase the other bank, even a single-game refresh. Keep separate generated modules or combine both sources with explicit ownership. Preserve exact ordering, exported `retroSeeds` where used, and per-family index semantics. #742 normalizes signed remainder and accepts null level. #743 uses absolute seed modulo length. These differ for negative seeds. |
| `scripts/arcade-self-replay-check.ts` | Both append to the same tail after the original 366 entries. Retain the historical prefix, imports and all eight additions once. #742 adds hover/zoom, breaker/smooth and blockfall/chain. #743 adds burst/retro, wavefront/retro, cross/retro, cross/fast and burst/directional (17). Keep the first integrated tail in place and append the incoming group, then verify the combined 374 entries. This combined run has not been performed. |
| `src/lib/duel/arcade.server.ts` | Preserve both selector imports and all stamped branches. Hover also calls the selector from `hover.server.ts`. |
| `src/lib/duel/dealEra.ts` | Preserve hoverPreZoom, breakerPreSmooth, blockfallPreChain, burstPreRedesign, burstPreDirectional, wavPreRedesign, crossPreRedesign and crossPreFast with their existing histories. |
| `src/lib/arcade/liveBands.ts` and `src/lib/duel/practiceStamps.data.ts` | Reconcile each game's own entries without replacing unrelated stamps. |
| `src/styles.css` | #742's bounded portrait query and #743's data-arena-fill selectors are different approaches. Check selector specificity and fallback behavior with the shared aspect investigation before any consolidation. |

No historical oracle, assertion, fixture, shared layout rule, lockfile, gameplay or deal generator changed during this review.
