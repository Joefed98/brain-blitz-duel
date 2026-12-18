# Retro review • survival and portrait art

## Recommendation

Keep Hover 14 and its bank frozen. Prototype **Hover 15** with up to 170 points for the existing skills and progress, preserving the first 100, 20 more for crossing real barriers late in the run and 10 for flying to the buzzer. Only ship a deal with a legal, server-replayed 200 at tick 3,600 with no crash. An earlier max followed by a crash currently qualifies. Changing only that scoring rule would leave many current Hard and Expert deals without qualifying evidence.

No score, bank, generation, input or stamp change is part of this review. The [earlier portrait audit](retro-portrait-audit.md) explains why these 400 courses differ from the first expansion experiment. This pool contains all 83 current deals. Counts for the two pools overlap.

**The search found 258 alive perfect runs, including 66 of 83 current deals.** Additional attempts recovered 152 courses that failed to finish in the original 400 recordings. Even after that search, 8 current Hard and 9 current Expert courses still lack an alive proof. I would hold both the expansion and the scoring change until every selected deal qualifies.

## What can finish alive at 200?

| Level | Baseline current | Best current | Additional candidates only | Best combined | Unresolved |
| --- | --- | --- | --- | --- | --- |
| Easy | 14 / 24 | 24 / 24 | 76 / 76 | 100 / 100 | 0 |
| Normal | 11 / 24 | 24 / 24 | 70 / 76 | 94 / 100 | 6 |
| Hard | 0 / 19 | 11 / 19 | 30 / 81 | 41 / 100 | 59 |
| Expert | 0 / 16 | 7 / 16 | 16 / 84 | 23 / 100 | 77 |

[Per-course evidence](experiments/survival/courses.csv) includes each baseline timing, final approach diagnosis, winning policies, best replay length, tap count and trial index. A successful survival proof requires the actual score of 200, no crash and the full 3,600 ticks. The best combined column is the union across all policies tested. Current deals got extra attempts, so use the equal-budget Poise row below for direct pool comparisons.

A success is a concrete input sequence. A miss means that this search found no such run. Each attempt uses fixed settings. Selecting among complete attempts answers whether a perfect finish was demonstrated on a course. It does not estimate a player's first-try success rate. In the expansion, the proof requirement is much more restrictive than finding 100 early maximum scores.

### Separating the objective from the difficulty

Alive 200s across the 100 courses per level, with current deals in parentheses. Rescue and Reserve were current-only.

| Policy | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Base | 67 (14) | 38 (11) | 1 (0) | 0 (0) |
| Cap | 75 (17) | 37 (9) | 1 (0) | 1 (0) |
| Early | 64 (13) | 28 (6) | 1 (0) | 1 (0) |
| Retry | 96 (24) | 84 (22) | 7 (3) | 1 (0) |
| Rescue | 24 (24) | 22 (22) | 3 (3) | 0 (0) |
| Poise | 99 (24) | 94 (24) | 40 (10) | 19 (3) |
| Reserve | — | — | 10 (10) | 7 (7) |

- **Baseline** regenerates the 400 corrected recipes. It continues to chase stars, chains and tight paths after the points have stopped increasing.
- **Cap** switches after reaching 200. It drops optional stars, prefers regular gaps, rewards clearance, looks for visible shields and aims for a position near the middle. **Early** instead switches as soon as the 80 non-core points are full. Switching can sacrifice a previously successful route. A single switch helps some layouts and hurts others.
- **Retry** retains the baseline and tries up to 32 predetermined combinations of target height, planning cadence, search width and position resolution after the cap. **Rescue** tries up to 96 from full non-core points on the 83 current deals. Both optimize for surviving with the score, then duration. They never choose a sequence of different policies gate by gate using future results.
- **Poise** changes the timing target. Gate spacing and horizontal speed are predictable. Instead of aiming at the middle at an arbitrary lookahead time, the player aims to be descending at about 4.5 units per tick, with the tap available, when the next gate can be acted on. This leaves a choice between a quick climb and continuing downward. It switches at 80 non-core points, tries up to 48 settings and keeps the original if better. It predicts when to look, never the unseen opening.
- **Reserve** repeats the Poise approach on current Hard and Expert with up to 144 fixed settings, varying the target descent from 0 to 8 and height from 205 to 460. The expansion did not receive this additional search.

All proof runs use the corrected observer with x ≤ 359.85 (the conservative lower bound on the right edge is 360.0224), a 506-unit vertical window, HUD exclusions, partial openings and delayed motion cues. Newly visible information is at least 15 ticks old. Taps are at least nine ticks apart. The player can predict its own motion. The prefix comes from that same delayed observer, computed from scratch. No recorded inputs, future gaps or crash times guide the flight. Each selected sequence is stepped again and encoded with checkpoints for revision 14 server replay. The alternative scores are computed offline only.

### What actually caused the late crashes?

The original objective explains some deaths. Other approaches were already beyond recovery at the first opportunity to react. On the baseline, **8 of 33 Easy, 24 of 62 Normal, 54 of 99 Hard and 55 of 100 Expert crashes** were provably beyond recovery from that approach position. Even flawless execution from there would have failed.

The [post-run diagnostic](experiments/survival/diagnosis.ts) starts at the first possible horizontal reveal plus 15 ticks, even if the gate is vertically obscured. It grants knowledge of every passage and the entire gate motion from then on. It propagates a range of possible heights for each exact velocity and tap cooldown to the end of overlap or the buzzer, merging disjoint intervals by filling their holes. This extra freedom favours the player. An empty frontier proves there was no legal route from that state. The analysis excludes shielded or invulnerable starts, possible intervening pickups, ambiguous previous gates and floor or ceiling deaths. A nonempty frontier is inconclusive. The diagnostic never feeds observations into the player. This is a bound on individual approaches, not a proof of impossible courses.

## When the score stops moving

All figures below are seconds from the start or seconds remaining on a 60-second clock. First 200 covers all baseline proofs. The last three columns cover crashes only. The interval from 200 to impact is the median of paired differences. Subtracting the two separate medians will not generally give the same result.

| Level | Pool | First 200 | Left at 200 | Crashes | Impact | Left at impact | 200 to impact |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | Current | 54.62 | 5.38 | 10 | 58.70 | 1.30 | 4.08 |
| Easy | All | 54.62 | 5.38 | 33 | 58.70 | 1.30 | 4.08 |
| Normal | Current | 54.62 | 5.38 | 13 | 58.70 | 1.30 | 3.12 |
| Normal | All | 54.62 | 5.38 | 62 | 57.63 | 2.37 | 1.95 |
| Hard | Current | 40.33 | 19.67 | 19 | 45.10 | 14.90 | 3.65 |
| Hard | All | 40.33 | 19.67 | 99 | 46.32 | 13.68 | 3.65 |
| Expert | Current | 36.23 | 23.77 | 16 | 41.35 | 18.65 | 5.20 |
| Expert | All | 37.05 | 22.95 | 100 | 42.62 | 17.38 | 5.20 |

These are optimized recordings. Players who never reach 200 have no first-200 time. The skill simulations below show why the two populations must be kept separate.

## Single-attempt skill simulation

One fixed player across all courses, with three deterministic noise streams per course and profile. The shared [skill profiles](../scripts/arcade-skill-bands/human.ts) supply reaction means and spreads, timing error, lapses and mistakes. Mean reaction / tap timing standard deviation in milliseconds are Average 300 / 45, Good 230 / 30, Great 190 / 20, Near 160 / 12 and Elite 145 / 9. Reaction delay is drawn per barrier with a 250 ms floor. A lapse adds 150–450 ms. A mistake adds six ticks to the tap error. A planned tap within five ticks is committed. Taps still obey the spacing rule. The same search width of 64, 14-tick cadence and x 359 apply throughout. Each level has 300 attempts per profile, with 72, 72, 57 and 48 of them on current deals respectively. The current subset is included in the 300.

| Profile | Level | Current P10 / P50 / P90 | All P10 / P50 / P90 | All mean | Progressive median | Median impact (s) | Alive, both pools |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Average | Easy | 11 / 14 / 22 | 11 / 14 / 22 | 15.4 | 11 | 11.12 | 0% |
| Average | Normal | 2 / 5 / 8 | 2 / 5 / 8 | 5.0 | 4 | 5.52 | 0% |
| Average | Hard | 4 / 8 / 8 | 4 / 8 / 8 | 6.9 | 6 | 5.52 | 0% |
| Average | Expert | 1 / 3.5 / 6 | 1 / 6 / 6 | 3.9 | 5 | 3.58 | 0% |
| Good | Easy | 11 / 14 / 23 | 11 / 14 / 22 | 16.3 | 11 | 11.12 | 0% |
| Good | Normal | 2 / 5 / 9 | 2 / 5 / 11 | 6.4 | 4 | 5.52 | 0% |
| Good | Hard | 4 / 8 / 12 | 4 / 8 / 12 | 8.1 | 6 | 5.52 | 0% |
| Good | Expert | 1 / 6 / 12 | 1 / 6 / 12 | 5.1 | 5 | 3.58 | 0% |
| Great | Easy | 11 / 17 / 25 | 11 / 17 / 27 | 18.6 | 14 | 12.90 | 0% |
| Great | Normal | 2 / 5 / 11 | 2 / 5 / 11 | 7.0 | 4 | 5.55 | 0% |
| Great | Hard | 4 / 8 / 17 | 4 / 8 / 17 | 9.5 | 6 | 5.52 | 0% |
| Great | Expert | 1 / 6 / 12 | 1 / 6 / 12 | 5.5 | 5 | 3.58 | 0% |
| Near | Easy | 11 / 17 / 31 | 11 / 17 / 28 | 18.8 | 14 | 12.90 | 0% |
| Near | Normal | 2 / 5 / 14 | 2 / 8 / 14 | 8.0 | 6 | 7.42 | 0% |
| Near | Hard | 4 / 8 / 20 | 4 / 8 / 20 | 10.9 | 6 | 5.61 | 0% |
| Near | Expert | 1 / 6 / 12 | 1 / 6 / 12 | 7.5 | 5 | 3.58 | 0% |
| Elite | Easy | 14 / 17 / 36 | 11 / 19.5 / 34 | 21.1 | 16.5 | 13.06 | 0% |
| Elite | Normal | 5 / 8 / 14 | 5 / 8 / 14 | 8.4 | 6 | 7.42 | 0% |
| Elite | Hard | 8 / 12 / 24 | 8 / 12 / 21 | 12.4 | 10 | 7.42 | 0% |
| Elite | Expert | 1 / 6 / 12 | 1 / 6 / 18 | 8.8 | 5 | 3.58 | 0% |
| Fixed | Easy | 20 / 27 / 40 | 17 / 30 / 62 | 34.7 | 25 | 18.05 | 0% |
| Fixed | Normal | 5 / 11 / 20 | 5 / 14 / 25 | 14.2 | 11 | 10.23 | 0% |
| Fixed | Hard | 8 / 12 / 42 | 8 / 17 / 37 | 20.5 | 14 | 9.28 | 0% |
| Fixed | Expert | 6 / 9 / 30 | 6 / 12 / 30 | 14.3 | 10 | 5.52 | 0% |

None of the 6,000 noisy runs survived or reached 200. Fixed is the same budget with no motor error, a 15-tick delay and one run per course. It also failed to finish any of 400. These are synthetic first-attempt results, not measured human rates. The planner itself is a bottleneck. It cannot learn from repeated flights, and spread between skill bands is compressed by early failures. Hard and Expert award core points faster, which can lift raw scores even when players die sooner. Do not infer equivalent difficulty or set live thresholds from these results. Compare with real practice runs before tuning. The simulations do not model attention, individual visual acuity or device latency.

## Scoring experiment

Let S be today's 0–200 score, including Overcharge. Zero input always earns zero. For a run with input use one of the following, preserving the one-point floor.

| Option | Earned during play | At tick 3,600 with no crash |
| --- | --- | --- |
| Flat reserve | max(1, floor(19 × S / 20)) | +10 |
| Progressive reserve | max(1, floor(17 × S / 20)) + one for each real barrier 23 through 42 cleared | +10 |
| Recommended progressive variant | min(S, 100) + floor(7 × max(0, S − 100) / 10) + one per real barrier 23 through 42 | +10 |

| Level | Baseline survivors per 100 | Crashed median, flat | Crashed median, progressive | Crashed range, progressive |
| --- | --- | --- | --- | --- |
| Easy | 67 | 190 | 188 | 185–189 |
| Normal | 38 | 190 | 187 | 184–189 |
| Hard | 1 | 190 | 177 | 171–189 |
| Expert | 0 | 190 | 174 | 170–187 |

At S = 20, 50 and 100 before the late gates, the simple progressive version pays 17, 42 and 85. The recommended version pays 20, 50 and 100. At S = 150 it pays 135 before the late gates. Both progressive versions are identical at S = 200, so the crash table applies to both. The skill table shows the simple progressive version for comparison. Each noisy attempt scored below 100. Keeping those points matters more to typical early failures than a change to the last few points.

The flat reserve fixes the definition of perfect, but still leaves long stretches at 190. The progressive reserve keeps a reason to clear the next gate through tick 3,597. Its 20 points use physical passes with no Overcharge double counting. A crash at tick 3,600 earns no finish credit. A player with a full original score and all 42 gates still needs to remain alive for three more ticks. Finishing with fewer skill points does not grant 200.

All terms are nondecreasing on a continuing run. Stopping an input log cannot add a pass or trigger the finish award. Coasting without taps still has to survive in the simulation. A crash cannot improve on the points already earned by continuing safely. A partial result can tie another partial result through integer rounding. Do not add an early-end tie-break or grant unused-time credit. The study tests each replay prefix for decreases and incorrect perfect eligibility under the flat and simple progressive options. The [separate scoring experiment](experiments/survival/points.ts) exhaustively checks the recommended variant on all 17,286 combinations of integer scores, real gate counts and survival flags. It checks monotonicity in each input, the zero floor and exclusive 200 eligibility. Current S and actual gate count never decrease, so their monotone combination cannot decrease either. Server scores remain those of revision 14.

### What to change first, subject to approval

1. Keep the current speeds, shields, gap sizes and scoring targets in the first trial. Search more seeds using the alive-at-200 criterion. Count only certified layouts and retain the existing era and exact seed order for older puzzles.
2. If the harder pools remain too small, filter late transitions using the delayed observation window. Test several plausible approach heights and velocities after each exit. Reject transitions that require committing to an unseen side or have only one exact tap tick. Prefer resampling just that transition over widening every gap. Measure how often this shifts the difficulty distribution.
3. Require logged completions across all four levels, small timing perturbation tests, human playtesting and score-band recalibration before enabling a new selector. Preserve every old scorer, checkpoint, selector and replay fixture. The new score needs a new band and hoverRev 15, era pins and an appended self-replay entry. Any changed check line requires separate review.

## Reproduction

From the repository root, run the following with Bun. The experiment is separate from all existing checks. The independent [player](experiments/survival/player.ts) retains the previous masked observer as a control. [Study runner](experiments/survival/study.ts) prints one CSV row per selected attempt.

```sh
bun docs/experiments/survival/points.ts
# Recompute just the selected trajectories for all 400 rows.
for policy in base cap early retry rescue poise reserve
do
  RETAINED=1 bun docs/experiments/survival/study.ts "$policy"
done
# Repeat the full searches and the profile experiment.
for policy in base cap early retry rescue poise reserve fixed
do
  bun docs/experiments/survival/study.ts "$policy"
done
for profile in average good great near elite
do
  for replicate in 1 2 3
  do
    bun docs/experiments/survival/study.ts "$profile" "$replicate"
  done
done
```

Columns are policy, level, seed, current flag, actual score, first tick at 200 (zero if never), end tick, survived flag, flat reserve score, shield breaks, input count, retained trial index (−1 for no retry selected), progressive score and approach diagnosis. Optional LEVEL restricts the difficulty and EXPANSION_ONLY=1 skips the current deals. A proof is an attainable result, not a difficulty calibration.
