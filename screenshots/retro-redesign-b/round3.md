# Round 3 · Spacewalk and Wavefront

[Check review](checks.md) · [Spacewalk feedback](Spacewalk-Fast.jpg) · [200 proofs](cross17-proofs.csv) · [5,800 Spacewalk runs](cross17-runs.csv) · [3,312 Expert runs](wavefront-expert.csv)

## Spacewalk · crossRev 17

Five crossings in 60 seconds. The course bank, movement, collision geometry, lives, Overcharge, streak rule and 150/30/20 split are unchanged. **Fast is a completion bonus.** Before the fifth dock the simulation, live score, server and results give zero Fast. Any core and streak points remain, subject only to the existing hit penalty. The fifth dock releases the adjusted amount once. The shared RUN BANKED component has no changes.

[The Chromium captures](Spacewalk-Fast.jpg) show the start, second and fourth docks and win on Easy seed 992653281. The two rows are the 390 × 792 and 375 × 615 worlds inside 390 × 844 and 375 × 667 viewports. The outer header is omitted. The deck says FAST AT 5/5 and counts down to par, then shows seconds late. Pending values reflect the current run adjustment. At dock two the player sees 8 PENDING, at dock four 12 PENDING and at the finish FAST +10. The recorded grades at these frames are 0, 70, 175 and 190. The renderer left each sampled state unchanged. No physical device testing.

### Fixed timing and awards

- Each trip adds four pending points through eight seconds, then one fewer per started second, down to zero. Only the completed trips contribute. A transfer sets the next trip's start tick to the end of the forced wait.
- At dock five the pool loses one point for each started second beyond the deal par, floored at zero. The full-run targets already include all four automatic one-second transfers. Equivalently, remove 240 ticks from both elapsed time and target. A forced respawn exempts another 60 ticks from both the trip and full-run clocks. It does not extend the 60-second round.
- [Fixed pars](../../src/lib/arcade/crossFast.ts) start at 17/18/20/20 seconds. The same 74 exceptions as the [prior offline calibration](cross-distribution.csv) raise a target only to a recorded clean winning route. These are integer ticks fixed by difficulty and seed. There is no account, session, historical player score or adaptive input to the lookup. The HUD rounds remaining time up to a tenth of a second. Server thresholds use exact ticks.
- [Proof list](cross17-proofs.csv) gives every seed, par, route, finish tick, grade and matched stopping result. The verifier reconstructs the level floor or exact exception from a fresh winning route. All 200 deals reached 200 unflagged through replay and gradeAnswer. The perfect profile supplied 194 proofs, near supplied four, and the deterministic planner supplied two (Hard 1197473427 and Expert 1013219936). The planner waits 15 ticks to look and spaces swipes by 12 ticks. The other witnesses used HUMAN_LIMITS and at least ten ticks between swipes. These are modelled limits, not measured human performance.
- The revision 16 fixture was recorded on beeb3fe17 before production edits. Its 20 grades, extras and deals matched exactly using crossPreFast. The older 36 grades from f2d73cc2 matched too. All 734 historical proof logs separately graded 200 when paired with the correct era. The unchanged retro-b-check still asks the latest generator for a puzzle to grade a revision 16 log. That mismatch is listed in [checks.md](checks.md).

### Why the original proposal stopped

The first proposal would have paid Fast on incomplete runs, reducing it only on completion. [Matched counterexamples](cross-monotonicity.csv) use the identical input prefix to the last safe deck on crossing five. Each branch replayed unflagged on revision 16. The first proposal was then calculated offline. Overcharge sometimes filled the core before the finish, leaving too little benefit to outweigh that deduction.

| Level | Deals | Stopping better | Tied | Finishing better | Largest gain from stopping | Reversals with Overcharge |
|---|---|---|---|---|---|---|
| easy | 50 | 25 | 1 | 24 | 8 | 25 |
| normal | 50 | 29 | 0 | 21 | 9 | 29 |
| hard | 50 | 30 | 0 | 20 | 9 | 30 |
| expert | 50 | 32 | 1 | 17 | 10 | 32 |

The approved pending rule removed all 116 reversals. On the example seed, waiting now scores 180 and finishing scores 190. The earlier trial gave 196 for waiting. On all 200 routes the fifth dock won outright. The test also branches on the upper safe deck in trips one through four. All 1,000 stopped branches timed out with their exact core and streak and zero Fast. No later clean branch scored less. Every tick on the clean routes was nondecreasing. The Fast function passed 75,621 timing and pool cases.

The reason generalizes. Each dock replaces up to 12 reached rows with 12 banked rows and two crossing units. Overcharge can only add units. The capped core never decreases. Earned links remain and the hit count cannot increase on a successful dock. Fast starts at zero and finishes nonnegative. A subsequent collision can still cost points under the original rules. A timeout on a safe deck avoids that risk but cannot collect an extra bonus.

### Balance study

Run `bun scripts/cross17-check.ts` for reachability, branches, Overcharge and timing, and `bun scripts/cross16-legacy.ts` for the frozen revision 16 comparison. Run `bun scripts/cross17-study.ts N` once with each of 0, 409, 503 and 607. Each row in [the raw study](cross17-runs.csv) went through both server replay and grading. All matched. P10 and P90 use inclusive interpolation. Counts are runs, Fast is the mean credited amount including zeroes. Each level has 50 distinct deals.

#### Original input streams

| Level | Profile | N | P10 | Median | P90 | ≥190 | 200 | Finished | Died | Timeout | Fast |
|---|---|---|---|---|---|---|---|---|---|---|---|
| easy | weak | 50 | 120.0 | 140.0 | 180.1 | 0 | 0 | 36 | 14 | 0 | 0.54 |
| easy | average | 50 | 153.6 | 178.5 | 188.0 | 1 | 0 | 50 | 0 | 0 | 4.94 |
| easy | good | 50 | 170.0 | 190.0 | 192.0 | 29 | 0 | 50 | 0 | 0 | 10.18 |
| easy | great | 50 | 174.9 | 194.0 | 196.0 | 41 | 0 | 50 | 0 | 0 | 13.88 |
| easy | near | 50 | 196.9 | 198.0 | 199.0 | 48 | 1 | 50 | 0 | 0 | 17.74 |
| easy | elite | 50 | 198.0 | 199.0 | 200.0 | 50 | 19 | 50 | 0 | 0 | 19.14 |
| easy | perfect | 50 | 200.0 | 200.0 | 200.0 | 50 | 50 | 50 | 0 | 0 | 20 |
| normal | weak | 50 | 50.8 | 120.0 | 150.0 | 0 | 0 | 9 | 41 | 0 | 0.12 |
| normal | average | 50 | 120.0 | 150.0 | 183.1 | 0 | 0 | 38 | 12 | 0 | 1.38 |
| normal | good | 50 | 165.7 | 187.0 | 191.0 | 12 | 0 | 50 | 0 | 0 | 7.74 |
| normal | great | 50 | 165.0 | 192.0 | 194.0 | 37 | 0 | 50 | 0 | 0 | 12.12 |
| normal | near | 50 | 195.0 | 197.0 | 199.0 | 49 | 0 | 50 | 0 | 0 | 17.02 |
| normal | elite | 50 | 197.0 | 199.0 | 200.0 | 48 | 8 | 50 | 0 | 0 | 18.72 |
| normal | perfect | 50 | 200.0 | 200.0 | 200.0 | 50 | 50 | 50 | 0 | 0 | 20 |
| hard | weak | 50 | 27.9 | 56.0 | 91.0 | 0 | 0 | 0 | 50 | 0 | 0 |
| hard | average | 50 | 72.1 | 102.0 | 130.0 | 0 | 0 | 3 | 47 | 0 | 0 |
| hard | good | 50 | 120.0 | 150.0 | 183.2 | 2 | 0 | 34 | 16 | 0 | 1.74 |
| hard | great | 50 | 162.0 | 189.0 | 194.0 | 24 | 0 | 48 | 2 | 0 | 10.34 |
| hard | near | 50 | 195.0 | 197.0 | 199.0 | 46 | 4 | 50 | 0 | 0 | 16.98 |
| hard | elite | 50 | 197.0 | 199.0 | 200.0 | 46 | 17 | 50 | 0 | 0 | 19.02 |
| hard | perfect | 50 | 200.0 | 200.0 | 200.0 | 47 | 47 | 50 | 0 | 0 | 20 |
| expert | weak | 50 | 2.9 | 18.0 | 85.0 | 0 | 0 | 0 | 50 | 0 | 0 |
| expert | average | 50 | 34.6 | 82.0 | 143.0 | 0 | 0 | 0 | 50 | 0 | 0 |
| expert | good | 50 | 103.9 | 150.0 | 180.0 | 0 | 0 | 14 | 36 | 0 | 0.18 |
| expert | great | 50 | 158.9 | 188.0 | 193.0 | 18 | 0 | 47 | 3 | 0 | 8.86 |
| expert | near | 50 | 193.0 | 196.0 | 198.0 | 46 | 2 | 49 | 1 | 0 | 16 |
| expert | elite | 50 | 197.0 | 199.0 | 200.0 | 48 | 13 | 50 | 0 | 0 | 18.72 |
| expert | perfect | 50 | 200.0 | 200.0 | 200.0 | 47 | 47 | 50 | 0 | 0 | 20 |

#### Independent validation

The deal seed never changes. The Human random stream uses the deal seed XOR 409, 503 or 607. Each profile has three additional attempts per deal. The flawless profile has no noise and is measured only once. All bots use the repository's 250 ms mean reaction floor and 150 ms movement parameter. Perfect still depends on the bot's route choice.

| Level | Profile | N | P10 | Median | P90 | ≥190 | 200 | Finished | Died | Timeout | Fast |
|---|---|---|---|---|---|---|---|---|---|---|---|
| easy | weak | 150 | 119.7 | 140.0 | 180.0 | 0 | 0 | 99 | 51 | 0 | 0.44 |
| easy | average | 150 | 143.9 | 172.0 | 187.0 | 2 | 0 | 149 | 1 | 0 | 4.3 |
| easy | good | 150 | 168.9 | 189.0 | 192.0 | 68 | 0 | 150 | 0 | 0 | 9.87 |
| easy | great | 150 | 182.9 | 194.0 | 196.0 | 128 | 0 | 150 | 0 | 0 | 13.84 |
| easy | near | 150 | 196.9 | 198.0 | 199.0 | 142 | 4 | 150 | 0 | 0 | 17.78 |
| easy | elite | 150 | 198.0 | 199.0 | 200.0 | 148 | 52 | 150 | 0 | 0 | 19.17 |
| normal | weak | 150 | 39.8 | 117.5 | 150.0 | 0 | 0 | 23 | 127 | 0 | 0.03 |
| normal | average | 150 | 120.0 | 155.0 | 183.0 | 0 | 0 | 116 | 34 | 0 | 1.4 |
| normal | good | 150 | 162.0 | 187.0 | 190.0 | 27 | 0 | 150 | 0 | 0 | 8.05 |
| normal | great | 150 | 175.0 | 192.0 | 194.1 | 119 | 0 | 149 | 1 | 0 | 12.3 |
| normal | near | 150 | 195.0 | 197.0 | 199.0 | 143 | 0 | 150 | 0 | 0 | 17.07 |
| normal | elite | 150 | 197.0 | 199.0 | 200.0 | 147 | 31 | 150 | 0 | 0 | 18.78 |
| hard | weak | 150 | 25.3 | 65.5 | 100.1 | 0 | 0 | 0 | 150 | 0 | 0 |
| hard | average | 150 | 77.0 | 120.0 | 140.0 | 0 | 0 | 4 | 145 | 1 | 0.02 |
| hard | good | 150 | 130.0 | 155.0 | 186.0 | 2 | 0 | 118 | 32 | 0 | 1.97 |
| hard | great | 150 | 163.0 | 190.0 | 194.0 | 79 | 2 | 150 | 0 | 0 | 10.75 |
| hard | near | 150 | 192.9 | 197.0 | 199.0 | 136 | 9 | 150 | 0 | 0 | 17 |
| hard | elite | 150 | 195.8 | 199.0 | 200.0 | 135 | 47 | 150 | 0 | 0 | 18.87 |
| expert | weak | 150 | 11.0 | 31.0 | 80.5 | 0 | 0 | 0 | 150 | 0 | 0 |
| expert | average | 150 | 13.0 | 88.0 | 135.0 | 0 | 0 | 0 | 150 | 0 | 0 |
| expert | good | 150 | 119.7 | 150.0 | 180.0 | 3 | 0 | 45 | 105 | 0 | 0.53 |
| expert | great | 150 | 157.9 | 188.0 | 192.1 | 52 | 1 | 134 | 16 | 0 | 8.37 |
| expert | near | 150 | 192.9 | 196.0 | 199.0 | 136 | 9 | 150 | 0 | 0 | 16.57 |
| expert | elite | 150 | 197.0 | 199.0 | 200.0 | 144 | 40 | 149 | 1 | 0 | 18.56 |

Near reached 190 or more on 557 of 600 validation runs with 22 perfect grades. Elite recorded 170 perfect grades. The deterministic profile earned 194 of 200. The hardest deals still admit 200, but a single strategy does not solve them all. The Expert great median of 188 shows a real skill gap.

#### Deliberate starting delays

The perfect bot observes the state after the specified idle time, then plans against the resulting traffic. The replay starts at tick zero. These runs include changed routes and any resulting hits, so their score difference measures the combined effect of waiting and replanning. The full-minute controls never move. A two-second delay still allowed 13 perfect runs across 200 deals. With six seconds of delay none scored 200, and the four medians were 193, 193, 193 and 192.

| Level | Delay (s) | N | P10 | Median | P90 | ≥190 | 200 | Finished | Died | Timeout | Fast |
|---|---|---|---|---|---|---|---|---|---|---|---|
| easy | 0 | 50 | 200.0 | 200.0 | 200.0 | 50 | 50 | 50 | 0 | 0 | 20 |
| easy | 2 | 50 | 197.0 | 198.0 | 199.0 | 50 | 1 | 50 | 0 | 0 | 18 |
| easy | 6 | 50 | 192.0 | 193.0 | 194.0 | 50 | 0 | 50 | 0 | 0 | 13.06 |
| easy | 12 | 50 | 183.0 | 184.0 | 185.0 | 0 | 0 | 50 | 0 | 0 | 4.08 |
| easy | 60 | 50 | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 0 | 50 | 0 |
| normal | 0 | 50 | 200.0 | 200.0 | 200.0 | 50 | 50 | 50 | 0 | 0 | 20 |
| normal | 2 | 50 | 197.0 | 198.0 | 199.0 | 50 | 2 | 50 | 0 | 0 | 18.08 |
| normal | 6 | 50 | 191.0 | 193.0 | 194.0 | 50 | 0 | 50 | 0 | 0 | 12.88 |
| normal | 12 | 50 | 183.0 | 184.0 | 185.0 | 0 | 0 | 50 | 0 | 0 | 4 |
| normal | 60 | 50 | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 0 | 50 | 0 |
| hard | 0 | 50 | 200.0 | 200.0 | 200.0 | 47 | 47 | 50 | 0 | 0 | 20 |
| hard | 2 | 50 | 197.9 | 198.0 | 199.1 | 47 | 5 | 50 | 0 | 0 | 18.52 |
| hard | 6 | 50 | 190.9 | 193.0 | 194.1 | 46 | 0 | 50 | 0 | 0 | 13.02 |
| hard | 12 | 50 | 183.0 | 184.0 | 185.1 | 0 | 0 | 50 | 0 | 0 | 4.62 |
| hard | 60 | 50 | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 0 | 50 | 0 |
| expert | 0 | 50 | 200.0 | 200.0 | 200.0 | 47 | 47 | 50 | 0 | 0 | 20 |
| expert | 2 | 50 | 196.9 | 198.0 | 199.1 | 47 | 5 | 50 | 0 | 0 | 18.26 |
| expert | 6 | 50 | 190.0 | 192.0 | 194.1 | 46 | 0 | 50 | 0 | 0 | 12.62 |
| expert | 12 | 50 | 183.0 | 184.0 | 186.0 | 0 | 0 | 50 | 0 | 0 | 4.48 |
| expert | 60 | 50 | 0.0 | 0.0 | 0.0 | 0 | 0 | 0 | 0 | 50 | 0 |

#### Incomplete outcomes

Across the study there were 4,314 finishes, 1,285 deaths and 201 timeouts. The timeout counts below include 50 deliberate idle runs per level. One other timeout was active. The separate safe-deck tests above exercise meaningful timeouts at all levels. In 935 completed runs with hits the independent trip and total calculations also excluded the forced waits. Each incomplete grade matched core plus links less the existing penalty, even with a positive pending pool.

| Level | Outcome | N | Median | Max | Positive pool | Earned links | Fast awarded |
|---|---|---|---|---|---|---|---|
| easy | death | 66 | 120.5 | 140 | 66 | 40 | 0 |
| easy | timeout | 50 | 0.0 | 0 | 0 | 0 | 0 |
| normal | death | 215 | 112 | 150 | 208 | 125 | 0 |
| normal | timeout | 50 | 0.0 | 0 | 0 | 0 | 0 |
| hard | death | 442 | 91.0 | 150 | 422 | 250 | 0 |
| hard | timeout | 51 | 0 | 140 | 1 | 1 | 0 |
| expert | death | 562 | 82.0 | 160 | 453 | 275 | 0 |
| expert | timeout | 50 | 0.0 | 0 | 0 | 0 | 0 |

## Wavefront · isolated Expert experiment

**Recommend C for a future trial.** Change only the fourth shot's start from wave 3 to wave 4. It gave the best pooled boss access and most 200s for near and elite while retaining a demanding finish. D gave more boss kills but required both rule changes and did not improve near boss access. B barely moved combined access. No production Wavefront code, stamp, dealt seed or lower difficulty changed.

| Variant | Paired dives from | Fourth shot from |
|---|---|---|
| A · current | 2 | 3 |
| B | 3 | 3 |
| C | 2 | 4 |
| D | 3 | 4 |

Every variant kept two lives, single dives from wave 1, three base shots, the cap of 18 hostile bolts, full pressure from wave 4, boss and scoring. The experiment cloned only the initialized Expert level object in memory, changing diveTwoFrom and upFrom. All used the same revision 18 step, termination and score functions. Current A also passed the production server replay for every input log. B–D are isolated simulation results and have no production stamp or server proofs.

### Highly skilled attempts

The primary comparison pools near and elite equally. The 18 deals are the entire Expert bank. Each has 15 independently seeded attempts per profile per variant. Repeated attempts are correlated by deal. Perfect has zero random error and is reported separately as a ceiling diagnostic.

| Version | N | Median | Boss | Kills | 200 | Death | Timeout | ≥190 |
|---|---|---|---|---|---|---|---|---|
| A | 540 | 145.0 | 265 | 156 | 17 | 214 | 170 | 108 |
| B | 540 | 145.0 | 269 | 176 | 18 | 220 | 144 | 115 |
| C | 540 | 147.0 | 290 | 173 | 26 | 200 | 167 | 119 |
| D | 540 | 147.0 | 282 | 183 | 22 | 207 | 150 | 128 |

C raised encounters from 49.1% to 53.7%, deaths fell by 14 and kills rose by 17. Only 173/540 defeated the boss and 26/540 got 200. The gain is modest. On the deterministic profile C reached the boss on 12/18 instead of 14/18, and defeated it on 8 instead of 10. A player with a different strategy could see a different ranking. The original 18 perfect Expert proofs are for A only. Any production change needs a new stamp and a separate solvability proof for every deal.

### Replication and uncertainty

First pass noise masks were 407, 509, 613, 719 and 821. For near and elite I repeated with 907, 1009, 1103, 1201, 1301, 1409, 1501, 1601, 1709 and 1801. Current A led on encounter count in the first sample. C's edge emerged in the larger repeat. Avoid treating a small median change as conclusive.

| Sample | Version | N | Boss | Kills | 200 |
|---|---|---|---|---|---|
| Initial | A | 180 | 86 | 50 | 3 |
| Initial | B | 180 | 82 | 47 | 6 |
| Initial | C | 180 | 84 | 48 | 4 |
| Initial | D | 180 | 73 | 48 | 4 |
| Repeat | A | 360 | 179 | 106 | 14 |
| Repeat | B | 360 | 187 | 129 | 12 |
| Repeat | C | 360 | 206 | 125 | 22 |
| Repeat | D | 360 | 209 | 135 | 18 |

The next table counts deals with more, equal or fewer boss encounters than A across those 30 attempts per deal. The last columns are paired percentage-point changes and a descriptive 95% bootstrap range (10,000 resamples of the 18 whole deals, RNG seed 743). This describes sensitivity to the deal mix. It cannot establish a human win probability.

| Version | More | Same | Fewer | Change (pp) | Low | High |
|---|---|---|---|---|---|---|
| B | 9 | 3 | 6 | 0.7 | -4.6 | 5.7 |
| C | 11 | 1 | 6 | 4.6 | 0.2 | 8.9 |
| D | 13 | 1 | 4 | 3.1 | -1.3 | 7.4 |

### Full distributions

[All 3,312 observations](wavefront-expert.csv) include skill, noise mask, seed, score, terminal tick, highest formation entered, flagship arrival tick, outcome and actual lives lost by cause. Noise masks apply only to Human via XOR. The bot uses the same limits and fixes in each arm. Its local prediction uses the 52 × 40 player and 44 × 44 diver in combined spans. Target selection and difficulty logic stay the same. Random inputs are paired by seed and mask. Paths can diverge after a different threat appears.

Boss means flagship encounters, Kills means flagship defeats. Death means out of lives. Line means the formation reached the ship. Diver and Bolt count life losses including nonfatal ones, determined from ram increments on life-loss ticks. Low and high percentiles use inclusive interpolation.

| Skill | Version | N | P10 | Median | P90 | ≥190 | 200 | Death | Timeout | Line | Boss | Kills | Diver | Bolt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| average | A | 90 | 30.9 | 80.5 | 127.2 | 1 | 0 | 86 | 1 | 0 | 5 | 3 | 8 | 167 |
| average | B | 90 | 32.8 | 92.0 | 124.1 | 0 | 0 | 88 | 0 | 0 | 3 | 2 | 5 | 172 |
| average | C | 90 | 30.9 | 85.0 | 119.0 | 0 | 0 | 88 | 0 | 0 | 2 | 2 | 3 | 174 |
| average | D | 90 | 32.8 | 89.5 | 119.4 | 0 | 0 | 88 | 0 | 0 | 2 | 2 | 3 | 174 |
| good | A | 90 | 55.0 | 108.5 | 169.3 | 3 | 0 | 68 | 12 | 0 | 20 | 10 | 8 | 147 |
| good | B | 90 | 54.9 | 106.0 | 148.6 | 3 | 0 | 74 | 7 | 0 | 12 | 9 | 5 | 158 |
| good | C | 90 | 57.7 | 108.0 | 169.6 | 4 | 0 | 65 | 15 | 0 | 18 | 10 | 6 | 145 |
| good | D | 90 | 65.6 | 109.5 | 150.7 | 2 | 0 | 77 | 4 | 0 | 11 | 9 | 3 | 160 |
| great | A | 90 | 101.7 | 127.0 | 190.0 | 10 | 2 | 52 | 22 | 0 | 29 | 16 | 7 | 121 |
| great | B | 90 | 93.1 | 128.0 | 190.0 | 11 | 0 | 57 | 15 | 0 | 27 | 18 | 9 | 124 |
| great | C | 90 | 98.7 | 126.5 | 190.0 | 10 | 2 | 59 | 17 | 0 | 26 | 14 | 5 | 133 |
| great | D | 90 | 98.1 | 128.0 | 190.0 | 14 | 0 | 56 | 14 | 0 | 31 | 20 | 11 | 121 |
| near | A | 270 | 110.9 | 143.0 | 195.0 | 47 | 4 | 107 | 86 | 0 | 131 | 77 | 34 | 273 |
| near | B | 270 | 112.9 | 145.0 | 195.0 | 50 | 2 | 108 | 72 | 0 | 136 | 90 | 25 | 277 |
| near | C | 270 | 112.9 | 145.0 | 192.0 | 53 | 6 | 108 | 75 | 0 | 144 | 87 | 31 | 279 |
| near | D | 270 | 112.0 | 145.0 | 192.0 | 47 | 4 | 116 | 69 | 0 | 131 | 85 | 25 | 298 |
| elite | A | 270 | 115.9 | 147.0 | 195.0 | 61 | 13 | 107 | 84 | 0 | 134 | 79 | 44 | 253 |
| elite | B | 270 | 114.9 | 147.0 | 197.0 | 65 | 16 | 112 | 72 | 0 | 133 | 86 | 34 | 263 |
| elite | C | 270 | 117.9 | 149.0 | 195.0 | 66 | 20 | 92 | 92 | 0 | 146 | 86 | 32 | 236 |
| elite | D | 270 | 116.0 | 150.0 | 197.0 | 81 | 18 | 91 | 81 | 0 | 151 | 98 | 31 | 254 |
| perfect | A | 18 | 118.8 | 186.0 | 195.0 | 8 | 1 | 4 | 4 | 0 | 14 | 10 | 5 | 12 |
| perfect | B | 18 | 142.6 | 157.5 | 195.6 | 5 | 1 | 3 | 9 | 0 | 12 | 6 | 1 | 11 |
| perfect | C | 18 | 119.5 | 162.5 | 195.6 | 7 | 1 | 6 | 4 | 0 | 12 | 8 | 3 | 16 |
| perfect | D | 18 | 147.0 | 186.0 | 200.0 | 9 | 4 | 1 | 7 | 0 | 16 | 10 | 0 | 10 |

### Formations reached

Cumulative starts of each formation. Reaching the intermediate gunship alone does not count as starting formation four. The flagship follows formation five.

| Skill | Version | W1 | W2 | W3 | W4 | W5 | Boss | Kills |
|---|---|---|---|---|---|---|---|---|
| average | A | 90 | 90 | 75 | 45 | 19 | 5 | 3 |
| average | B | 90 | 90 | 77 | 49 | 15 | 3 | 2 |
| average | C | 90 | 90 | 75 | 47 | 13 | 2 | 2 |
| average | D | 90 | 90 | 77 | 48 | 14 | 2 | 2 |
| good | A | 90 | 88 | 88 | 72 | 28 | 20 | 10 |
| good | B | 90 | 88 | 88 | 64 | 24 | 12 | 9 |
| good | C | 90 | 88 | 88 | 73 | 29 | 18 | 10 |
| good | D | 90 | 88 | 88 | 74 | 25 | 11 | 9 |
| great | A | 90 | 90 | 88 | 82 | 46 | 29 | 16 |
| great | B | 90 | 90 | 90 | 81 | 49 | 27 | 18 |
| great | C | 90 | 90 | 88 | 82 | 42 | 26 | 14 |
| great | D | 90 | 90 | 90 | 81 | 48 | 31 | 20 |
| near | A | 270 | 270 | 269 | 263 | 184 | 131 | 77 |
| near | B | 270 | 270 | 269 | 263 | 182 | 136 | 90 |
| near | C | 270 | 270 | 269 | 266 | 195 | 144 | 87 |
| near | D | 270 | 270 | 269 | 260 | 187 | 131 | 85 |
| elite | A | 270 | 269 | 269 | 260 | 197 | 134 | 79 |
| elite | B | 270 | 269 | 269 | 256 | 189 | 133 | 86 |
| elite | C | 270 | 269 | 269 | 266 | 207 | 146 | 86 |
| elite | D | 270 | 269 | 269 | 263 | 201 | 151 | 98 |
| perfect | A | 18 | 18 | 18 | 18 | 14 | 14 | 10 |
| perfect | B | 18 | 18 | 18 | 18 | 17 | 12 | 6 |
| perfect | C | 18 | 18 | 18 | 18 | 13 | 12 | 8 |
| perfect | D | 18 | 18 | 18 | 18 | 18 | 16 | 10 |

### Matched changes from A

Score changes use the same skill, deal and noise seed. The Better deals column counts deals whose mean score rose. Gained and lost are paired changes in flagship access.

| Skill | Version | Median Δ | Mean Δ | Higher | Same | Lower | Better deals | Gained | Lost |
|---|---|---|---|---|---|---|---|---|---|
| average | B | 0.0 | 0.4 | 30 | 27 | 33 | 7 | 1 | 3 |
| average | C | 0.0 | -1.8 | 28 | 35 | 27 | 8 | 1 | 4 |
| average | D | 0.0 | 0.4 | 44 | 9 | 37 | 7 | 1 | 4 |
| good | B | 0.0 | -5.8 | 42 | 9 | 39 | 10 | 5 | 13 |
| good | C | 0.0 | 0.5 | 37 | 27 | 26 | 10 | 7 | 9 |
| good | D | 3.0 | 0.5 | 50 | 2 | 38 | 9 | 6 | 15 |
| great | B | 0.0 | 1.0 | 39 | 11 | 40 | 8 | 16 | 18 |
| great | C | 0.0 | -2.4 | 25 | 34 | 31 | 9 | 10 | 13 |
| great | D | 0.0 | 2.9 | 42 | 6 | 42 | 10 | 20 | 18 |
| near | B | 0.0 | 2.1 | 112 | 47 | 111 | 10 | 52 | 47 |
| near | C | 0.0 | 3.2 | 98 | 78 | 94 | 10 | 55 | 42 |
| near | D | 0.0 | 1.2 | 133 | 14 | 123 | 9 | 63 | 63 |
| elite | B | 0.0 | -0.2 | 106 | 50 | 114 | 9 | 46 | 47 |
| elite | C | 0.0 | 3.9 | 114 | 75 | 81 | 11 | 45 | 33 |
| elite | D | 0.0 | 5.2 | 134 | 17 | 119 | 12 | 65 | 48 |
| perfect | B | 0.0 | -3.8 | 8 | 2 | 8 | 8 | 2 | 4 |
| perfect | C | 0.0 | -5.6 | 6 | 6 | 6 | 6 | 1 | 3 |
| perfect | D | 4.0 | 6.4 | 10 | 1 | 7 | 10 | 4 | 2 |
