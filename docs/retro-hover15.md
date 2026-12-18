# Hover 15 • Offline scoring and difficulty trial

**Keep production on 14.** The new scoring makes the last barrier and the final second matter. All 83 slots can have verified finishes without shrinking the selection. Neither candidate selection makes the full minute reliably accessible to the Average simulation. Test with people before shipping. No human sessions took place in this study.

[Ten phone comparisons](retro-redesign.md#individual-phone-comparisons) · [All failing checks and separate proposed diffs](retro-check-review.md) · [Integration notes for #743](retro-portrait-audit.md#integration-with-743)

## Try it locally

From the repository root with dependencies installed, run `bun docs/experiments/hover15/play.mjs`. Open http://127.0.0.1:5195 after verification. Choose a level, selection and course, then tap or use Space. The local page uses the game renderer with its own menu. It shows the server result, its three components and the same flight under 14. Nothing is stored. Startup replays every eligible proof and fails closed. Browser smoke tests covered both phone sizes. For the first course in each of the eight menus, the endpoint returned 200 on the proof and rejected a false score with HTTP 422.

## What earns 200

For the existing score S, keep min(S, 100) and add floor(7 × max(0, S − 100) / 10). This awards 100 at 100, 135 at 150 and 170 at 200. Add one per physical barrier numbered 23 through 42, including both ends. Overcharge can affect S but cannot double a crossing. Add ten only when alive at tick 3,600. No input scores zero. Crashing or ending early cannot improve the score and caps it at 190. Missing even one point from the old 200 caps a surviving run at 199.

Only explicit revision 15 selects this logic. It reuses revision 14 motion and course generation. No replacement bank, room or practice switch, shared layout, data migration, replay format change or new historical pin was installed. Revisions through 14 retain their paths. The trial compared checkpoints for the same inputs on both revisions, checked every score prefix for monotonicity and verified early stops on every qualifying flight. Stopping at tick 3,596 scored 189 and at 3,599 scored 190. The full flight scored 200. This prototype has no dependency on #743. Recheck that branch's Fission 17 additions before any future replay-list reconciliation.

## Qualification and replacements

| Level | Current verified | Other verified | Total verified | Unresolved current | Slots in each trial |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 24/24 | 76/76 | 100 | 0 | 24 |
| Normal | 24/24 | 70/76 | 94 | 0 | 24 |
| Hard | 11/19 | 30/81 | 41 | 8 | 19 |
| Expert | 7/16 | 25/84 | 32 | 9 | 16 |

The 400 courses are the [previous survival study](retro-survival.md) sample. Regenerating the earlier recipes confirmed 258. Up to 96 additional search variations on each of 68 unresolved outside Expert candidates found nine more. The remaining 133 lack qualifying recordings. This does not establish impossibility. Every one of the **267 distinct layouts** has a [recording, policy, attempt and replay hash](experiments/hover15/qualified.jsonl). The proof player restricts observations to the common view (right edge at most x = 359.85, height 506, HUD excluded), waits at least 15 ticks for new information and leaves at least nine ticks between taps. Retry selection after a run and frame-perfect execution make these proofs of feasibility. The server replay must be unflagged, reach all 42 crossings and finish alive without client lag at 60 seconds with 200. No pilot trial qualifies a course.

**Slot** keeps the 66 verified current courses in place and fills eight Hard and nine Expert slots from the best remaining candidates. **Rank** selects the same number per level from the entire verified pool, retaining 6 Easy, 5 Normal, 7 Hard and 4 Expert originals. Both have 83 unique layouts. The ranking first minimizes blocked late approaches at 350 ms, then penalizes recovery below 50% or over two blocked approaches at 400 ms, then minimizes forced contacts at 350 ms and favors recovery without extra shield use or immediate crashes. The thresholds were exploratory. Pilot scores and finish times were excluded from ranking. All 17 replacements pass those thresholds with zero blocked approaches at 350 ms.

| Level | Slot | Unresolved seed | Verified alternative | Late two-second recovery | Blocked at 400 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hard | 5 | 1552559434 | 887632552 | 55.9% | 0 |
| Hard | 9 | 1194025825 | 1978341403 | 80.9% | 0 |
| Hard | 12 | 653685107 | 640114144 | 70.9% | 2 |
| Hard | 13 | 1797668523 | 764490724 | 71.4% | 1 |
| Hard | 14 | 1321697019 | 164303671 | 81.3% | 0 |
| Hard | 15 | 1972853207 | 2048639558 | 69.4% | 0 |
| Hard | 17 | 2088854700 | 201309378 | 60.8% | 1 |
| Hard | 19 | 1652277999 | 803608054 | 69.9% | 0 |
| Expert | 1 | 375698285 | 1921623880 | 77.8% | 0 |
| Expert | 4 | 2098028836 | 491254364 | 70.9% | 0 |
| Expert | 6 | 583898984 | 1953157461 | 81.3% | 0 |
| Expert | 7 | 231797883 | 1233546442 | 65.3% | 1 |
| Expert | 11 | 786007486 | 1371100081 | 53.9% | 1 |
| Expert | 12 | 1797668523 | 1766300701 | 56.7% | 0 |
| Expert | 13 | 1276757712 | 1183340151 | 53.8% | 0 |
| Expert | 14 | 1972853207 | 1565196798 | 55.3% | 1 |
| Expert | 16 | 744040138 | 1046017727 | 55.3% | 1 |

## Why the previous 6,000 failed

I repeated five profiles × three random streams × 400 courses. All crashed. The furthest reached barrier 17 and **all 6,000 scores stayed identical** on 14 and 15. A retrospective reachability calculation ruled out an unprotected escape from the position at first response on 143 Easy, 88 Normal, 75 Hard and 41 Expert runs. For 4,784 runs it left an escape possible, with another 869 boundary, pickup or other cases. This optimistic calculation allows full future information and fills holes between reachable positions. An open result cannot guarantee escape. A blocked result describes a particular approach, not the course as a whole.

The old player sought skill rewards with a 64-state search and periodic replanning. On a saturated step, sampling in discovery order with a zero accumulator always discards the first candidate, often the coasting trajectory. Even with exact timing it finished 0/400. Shifting just the sampling offset in a scratch copy retained the first candidate and produced **62 Easy and 9 Normal** finishes. An independent survival controller with 192 states also went from zero to 90 Easy and 12 Normal finishes with that offset alone. Search bias contributed to the zero, alongside genuine late pressure.

## Separating reaction from execution

The new [pilot](experiments/hover15/pilot.ts) aims through the next visible opening and prepares for the next observation. It has no recorded route, seed-specific settings or objective to collect stars. It samples a delayed view at x < 359, with HUD and vertical clipping, and requires at least 30 visible units of opening. It can predict visible motion, has precise self-motion feedback, can replan after a tap and commits within five ticks. The main search retains up to 768 states with four-unit height bins. One run per course below, 100 courses per level.

| Condition | Easy finishes | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| 250 ms response, exact taps | 100 | 74 | 7 | 1 |
| 350 ms response, exact taps | 99 | 23 | 0 | 0 |
| Average response with lapses, exact taps | 80 | 18 | 0 | 0 |
| 250 ms response, Average timing errors and slips | 2 | 0 | 0 | 0 |

Repeated timing errors hurt Easy most. Normal also loses 51 finishes from 100 ms additional reaction alone. Hard and Expert already require unusually accurate approaches at 250 ms. The controller matters greatly. With 512 states and coarser bins the exact 250 ms result was 45/1/0/0. Across another 10,000 noisy runs at that setting only 238 Easy and three Normal runs finished. The models cannot measure a human completion probability.

## Single-attempt outcomes under revision 15

These are simulated profile names from [the project model](../scripts/arcade-skill-bands/human.ts). In ascending skill order, response mean ± SD in milliseconds is 300 ± 55, 230 ± 40, 190 ± 30, 160 ± 20 and 145 ± 15. Responses round up to ticks with a 250 ms floor. Lapses add 150–450 ms. Timing SD is 45, 30, 20, 12 and 9 ms with occasional extra 100 ms slips. Taps remain at least 150 ms apart. Repeated independent timing errors can exaggerate difficulty for rhythmic players. Perfect self-tracking, instant motion prediction and no fatigue may favor the controller. No practice, learning or enjoyment is modeled.

Two streams per profile per seed across all 400 courses yield 4,000 flights. The table selects the 83-course Slot subset. Scores and seconds show the 10th percentile, median and 90th percentile with linear interpolation. **Perfect rate was 0% in every profile and difficulty** across all 4,000. The survival objective leaves skill rewards incidental. A perfect-rate forecast for people cannot be inferred from this controller or the repeatedly optimized proofs.

| Level | Profile | Finished | Rate | Score P10 / P50 / P90 | Seconds P10 / P50 / P90 |
| --- | --- | ---: | ---: | --- | --- |
| Easy | Average | 0/48 | 0.0% | 42.1 / 82.5 / 117.6 | 24.5 / 34.7 / 46.3 |
| Easy | Good | 9/48 | 18.8% | 99.1 / 136.5 / 161.3 | 40.0 / 51.6 / 60.0 |
| Easy | Great | 36/48 | 75.0% | 141.7 / 165.0 / 169.0 | 54.4 / 60.0 / 60.0 |
| Easy | Near | 48/48 | 100.0% | 157.0 / 166.5 / 171.3 | 60.0 / 60.0 / 60.0 |
| Easy | Elite | 48/48 | 100.0% | 154.0 / 165.0 / 175.0 | 60.0 / 60.0 / 60.0 |
| Normal | Average | 0/48 | 0.0% | 10.4 / 22.0 / 56.7 | 8.9 / 15.0 / 28.1 |
| Normal | Good | 0/48 | 0.0% | 22.0 / 70.0 / 126.2 | 16.6 / 30.7 / 43.8 |
| Normal | Great | 4/48 | 8.3% | 44.4 / 106.5 / 146.3 | 25.6 / 41.4 / 53.1 |
| Normal | Near | 18/48 | 37.5% | 111.8 / 149.0 / 171.3 | 42.6 / 57.2 / 60.0 |
| Normal | Elite | 25/48 | 52.1% | 120.4 / 160.0 / 174.6 | 46.3 / 60.0 / 60.0 |
| Hard | Average | 0/38 | 0.0% | 10.8 / 21.0 / 34.0 | 6.8 / 11.3 / 16.4 |
| Hard | Good | 0/38 | 0.0% | 15.5 / 42.0 / 111.9 | 9.1 / 19.2 / 34.8 |
| Hard | Great | 0/38 | 0.0% | 39.0 / 102.0 / 134.3 | 18.3 / 31.3 / 39.2 |
| Hard | Near | 0/38 | 0.0% | 106.1 / 132.5 / 141.3 | 34.3 / 40.0 / 43.9 |
| Hard | Elite | 1/38 | 2.6% | 114.4 / 133.5 / 153.0 | 34.7 / 40.1 / 53.9 |
| Expert | Average | 0/32 | 0.0% | 6.0 / 12.0 / 29.4 | 3.6 / 5.9 / 11.0 |
| Expert | Good | 0/32 | 0.0% | 6.0 / 18.0 / 52.8 | 3.9 / 7.8 / 17.7 |
| Expert | Great | 0/32 | 0.0% | 12.0 / 46.0 / 116.7 | 5.9 / 15.0 / 27.8 |
| Expert | Near | 0/32 | 0.0% | 30.0 / 123.5 / 140.0 | 11.1 / 31.2 / 42.5 |
| Expert | Elite | 0/32 | 0.0% | 23.1 / 118.5 / 141.9 | 7.7 / 30.5 / 41.1 |

## Can players recover?

On every eligible proof, move one tap ±1 or ±2 ticks (about 17 or 33 ms), excluding illegal intervals and the last two seconds. Follow the recording for two seconds, or correct once by shifting the first eligible later tap up to three ticks to recover rehearsed altitude after the reaction delay. Late means at least 22 crossings at the original tap. These are **local survival percentages**, including shields. Clean means no more shield breaks than the original by the same endpoint. A correction can also spoil a safe path. These repeated perturbations of the same flights are correlated.

| Slot | Early ±1 corrected | Late ±1 unchanged → corrected | Late ±2 unchanged → corrected | Late ±2 clean | Late ±2 crashed within reaction delay | Late ±2 rescued by correction |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 100.0% | 96.2% → 96.5% | 94.6% → 95.3% | 60.0% | 11/1717 | 32 |
| Normal | 95.3% | 77.7% → 79.1% | 64.4% → 69.4% | 51.3% | 155/1689 | 152 |
| Hard | 93.2% | 68.0% → 72.2% | 49.7% → 60.1% | 31.3% | 116/1358 | 205 |
| Expert | 71.7% | 60.1% → 66.0% | 37.6% → 50.3% | 23.1% | 117/1140 | 191 |

To test pressure to act before seeing a barrier, follow the proof to 250 ms after its leading edge first enters the common horizontal view. Coast for 0, 3, 6 or 9 additional ticks. Then allow full knowledge of openings and future motion in the retrospective reachability bound. At the shortest late transition only 28 ticks remain at 250 ms and 19 at 400 ms. Vertical clipping can delay useful information further. A forced contact can be survivable with a shield. The counts below only mark blocked approaches when no protection or nearby pickup can help. They are lower bounds across the 20 late barriers per course, specific to these trajectories. A different entry height or earlier anticipation could change the result.

| Level | Slot late approaches | Slot blocked at 250 / 300 / 350 / 400 ms | Rank blocked at same delays | Slot → Rank forced contacts at 350 ms, ignoring protection |
| --- | ---: | --- | --- | ---: |
| Easy | 480 | 0 / 0 / 1 / 3 | 0 / 0 / 0 / 1 | 38 → 8 |
| Normal | 480 | 0 / 2 / 10 / 16 | 0 / 0 / 0 / 6 | 35 → 6 |
| Hard | 380 | 0 / 0 / 3 / 10 | 0 / 0 / 0 / 7 | 26 → 25 |
| Expert | 320 | 0 / 2 / 8 / 20 | 0 / 1 / 1 / 19 | 24 → 19 |

## Selection decision and human test

| Current → Slot → Rank | Average median seconds | Good finishes | Elite finishes | Elite median seconds |
| --- | --- | --- | --- | --- |
| Easy | 34.7 → 34.7 → 36.1 | 9 → 9 → 15 of 48 | 48 → 48 → 48 of 48 | 60 → 60 → 60 |
| Normal | 15.0 → 15.0 → 15.7 | 0 → 0 → 0 of 48 | 25 → 25 → 30 of 48 | 60 → 60 → 60 |
| Hard | 9.6 → 11.3 → 11.3 | 0 → 0 → 0 of 38 | 1 → 1 → 1 of 38 | 39.5 → 40.1 → 42.0 |
| Expert | 5.5 → 5.9 → 5.5 | 0 → 0 → 0 of 32 | 0 → 0 → 0 of 32 | 34.8 → 30.5 → 30.5 |

* **Easy** gives room to recover and meaningful partial progress. Even the ranked sample gave Average zero finishes and Good 15/48. Try Rank first with ordinary players. The evidence does not yet support promising an accessible finish.
* **Normal** is a sharp jump. Only 2/200 Average runs on the entire sample crossed barrier 23. Late filtering helps expert execution but misses where most attempts fail. Test selecting gentler early changes of height and fewer immediate reversals after a forced descent. Keep the same gaps, speed and shields.
* **Hard** has a viable set of eight swaps. Compare Rank and Slot with experienced players. Rank removed the observed 350 ms blocks and increased Elite median survival, though just one of 38 Elite attempts finished.
* **Expert** has nine legitimate alternatives but both selections shortened Elite median runs. Screen additional seeds for early recovery and late transitions that tolerate two-tick errors without consuming a shield. Require a second independent approach to the tightest transitions before recommending rollout. Keep 16 distinct courses at minimum.

Start with a counterbalanced phone trial of both menus, including first-time and practiced players on both viewport sizes. Give each person practice, then compare first and repeat attempts, time to first shield loss, recovery, final score, completion, self-reported fairness and willingness to play again. Ask which cues arrived too late. A human may learn a rhythm that these independent errors miss. Enjoyment is unmeasured. I recommend selection and testing before any global movement or protection change.

## Reproduction

* [Pilot outcomes](experiments/hover15/outcomes.csv) include every selection, level, control and profile. The three selections reuse the same runs. The all group includes unresolved courses for comparison only. The wide prefix means the 768-state pilot. The exact 250 ms reference is pilot-wide. The five pilot profile rows per level use 512 states.
* [Margin counts](experiments/hover15/margins.csv) include both phases, offsets, recovery and delay bounds. Current here includes only verified originals. Delay columns repeat for each phase and offset and are counted once per level. In the pilot file Current includes every original.
* Run `bun docs/experiments/hover15/verify.ts` for the eligibility audit or `bash docs/experiments/hover15/reproduce.sh` for the full search, controls and CSV comparisons. The latter writes a temporary directory and compares its regenerated files byte for byte. The individual experiments were run separately for this report.
