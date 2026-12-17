# Full-bank balance study

**Analysis only.** No game rule, bot, proof, stamp or score has changed. The [Spacewalk runs](cross-distribution.csv) and [Wavefront runs](wavefront-distribution.csv) contain one seeded attempt per bot per dealt seed at each level. Each deal gets equal weight. This replaces the nine-draw estimate for those two games. The bank is selected for solvability, so these results describe the offered deals and these strategies. They cannot predict a human win rate.

For each level use the puzzle from dealAt at index 0, substituting each retroSeeds entry once. Run playDealt with HUMAN_LIMITS (250 ms minimum mean reaction, 150 ms movement parameter). Near and perfect denote bot profiles. Even the perfect profile is limited by its strategy and the timing model. Replay the raw log on the stamped server path, rejecting a flag or score mismatch. Adjusted is the paired experiment below. Percentiles use inclusive linear interpolation. Tick times are at 60 Hz. The last columns are counts unless labelled median.

## Spacewalk · 1,200 runs

The existing ceiling is too broad. Near scored 200 on 189 of 200 runs and perfect on 194. Five docks fill the core. Three clean links already fill the 30-point streak pool after four consecutive clean crossings. Each trip of eight seconds or less earns all four Fast points. This leaves much of the timer irrelevant once a player can route through traffic. A separate six-second starting delay on one complete proof route per level still earned 197, 197, 196 and 196. Hits and unfinished runs explain much of the drop at lower skills.

**Why five** · I chose five to give the proof route one trip to each of the five visible bays. The gallery's six is a crossing count. A bay can be reused, so the count and the number of bays need not match. The HUD now states the actual goal. A sixth trip would require revisiting the finish, scoring and proofs. I recommend resolving scoring first.

**Recommendation for a future stamp** · Keep five crossings and the 150/30/20 split. On completion, take one point from earned Fast per started second beyond a full-run par, including automatic pauses. Cap the deduction at the Fast points actually earned. Leave incomplete runs alone. Test 17/18/20/20 seconds by level. On each seed raise that floor to the fastest recorded 200 time if needed. Freeze the par before release. Never derive it from a live player's history.

The last two columns recalculate that proposal from saved observations. The fastest time uses both the existing proof and all six profiles, so each seed retains at least one observed 200 under the arithmetic. The stored proofs alone are too slow to serve as pars. All 200 near runs finish sooner than their matching proof. The experiment fits and evaluates on the same runs. The validation below varies the input noise. Fresh server proofs would still be essential before adopting a change. Overcharge or other interactions would need checking in that implementation.

| Level | Bot | N | Min | P10 | Median | P90 | ≥190 | 200 | Five docks | Took hits | Trial median | Trial 200 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| easy | weak | 50 | 43 | 135.8 | 155.5 | 199.0 | 9 | 4 | 36 | 43 | 145.0 | 0 |
| easy | average | 50 | 139 | 167.8 | 194.5 | 200.0 | 28 | 24 | 50 | 25 | 178.0 | 0 |
| easy | good | 50 | 178 | 180.0 | 200.0 | 200.0 | 43 | 37 | 50 | 13 | 190.0 | 0 |
| easy | great | 50 | 180 | 180.0 | 200.0 | 200.0 | 43 | 41 | 50 | 9 | 194.0 | 0 |
| easy | near | 50 | 180 | 200.0 | 200.0 | 200.0 | 48 | 48 | 50 | 2 | 198.0 | 1 |
| easy | perfect | 50 | 200 | 200.0 | 200.0 | 200.0 | 50 | 50 | 50 | 0 | 200.0 | 50 |
| normal | weak | 50 | 3 | 55.0 | 130.0 | 166.0 | 1 | 1 | 9 | 49 | 130.0 | 0 |
| normal | average | 50 | 93 | 135.7 | 166.0 | 200.0 | 11 | 8 | 38 | 39 | 150.0 | 0 |
| normal | good | 50 | 159 | 175.0 | 200.0 | 200.0 | 35 | 34 | 50 | 15 | 187.0 | 0 |
| normal | great | 50 | 150 | 175.0 | 200.0 | 200.0 | 39 | 39 | 50 | 11 | 192.0 | 0 |
| normal | near | 50 | 175 | 200.0 | 200.0 | 200.0 | 49 | 49 | 50 | 1 | 197.0 | 0 |
| normal | perfect | 50 | 200 | 200.0 | 200.0 | 200.0 | 50 | 50 | 50 | 0 | 200.0 | 50 |
| hard | weak | 50 | 16 | 29.8 | 60.5 | 96.3 | 0 | 0 | 0 | 50 | 60.5 | 0 |
| hard | average | 50 | 17 | 78.9 | 110.0 | 142.3 | 0 | 0 | 3 | 50 | 110.0 | 0 |
| hard | good | 50 | 42 | 134.8 | 166.0 | 199.1 | 8 | 5 | 34 | 42 | 161.5 | 0 |
| hard | great | 50 | 73 | 175.0 | 200.0 | 200.0 | 31 | 31 | 48 | 19 | 189.0 | 0 |
| hard | near | 50 | 175 | 200.0 | 200.0 | 200.0 | 46 | 46 | 50 | 4 | 197.0 | 4 |
| hard | perfect | 50 | 175 | 200.0 | 200.0 | 200.0 | 47 | 47 | 50 | 3 | 200.0 | 47 |
| expert | weak | 50 | 2 | 2.9 | 22.0 | 88.1 | 0 | 0 | 0 | 50 | 22.0 | 0 |
| expert | average | 50 | 13 | 38.6 | 89.5 | 155.0 | 0 | 0 | 0 | 50 | 89.5 | 0 |
| expert | good | 50 | 21 | 115.9 | 164.5 | 196.1 | 7 | 2 | 14 | 43 | 160.0 | 0 |
| expert | great | 50 | 37 | 170.0 | 200.0 | 200.0 | 33 | 30 | 47 | 17 | 188.0 | 0 |
| expert | near | 50 | 132 | 200.0 | 200.0 | 200.0 | 46 | 46 | 49 | 4 | 196.0 | 2 |
| expert | perfect | 50 | 170 | 200.0 | 200.0 | 200.0 | 47 | 47 | 50 | 3 | 200.0 | 47 |

**Near** · 189 current perfect scores → 7 in the trial. **Perfect** · 194 current perfect scores → 194 in the trial. The seed safeguard raises the nominal par on 74 of 200 deals.

## Wavefront · 880 runs

Near medians across the bank are 197, 191, 138.5 and 106.5. Hard and Expert still show a sharp drop despite the less severe Expert result than the nine-draw sample. A boss kill carries 20, speed up to 10, and boss damage contributes to the 130-point core. Dying early loses access to all three. Saucers carry another 30 and cannons and weak points 10.

| Level | Bot | N | Min | P10 | Median | P90 | ≥190 | 200 | Boss killed | Out of lives | Line | Time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| easy | average | 90 | 125 | 164.5 | 185.0 | 195.0 | 31 | 0 | 83 | 3 | 0 | 4 |
| easy | great | 90 | 144 | 185.0 | 195.0 | 197.0 | 75 | 4 | 86 | 0 | 0 | 4 |
| easy | near | 90 | 135 | 190.0 | 197.0 | 200.0 | 82 | 24 | 86 | 0 | 0 | 4 |
| easy | adjusted | 90 | 162 | 192.0 | 197.0 | 200.0 | 85 | 14 | 89 | 0 | 0 | 1 |
| easy | perfect | 90 | 163 | 195.0 | 200.0 | 200.0 | 87 | 52 | 88 | 0 | 0 | 2 |
| normal | average | 46 | 52 | 101.0 | 163.0 | 180.0 | 2 | 0 | 28 | 18 | 0 | 0 |
| normal | great | 46 | 90 | 151.5 | 188.0 | 194.0 | 12 | 1 | 41 | 5 | 0 | 0 |
| normal | near | 46 | 115 | 176.0 | 191.0 | 197.0 | 26 | 3 | 42 | 4 | 0 | 0 |
| normal | adjusted | 46 | 147 | 183.0 | 191.0 | 196.0 | 26 | 0 | 44 | 0 | 0 | 2 |
| normal | perfect | 46 | 108 | 185.0 | 195.0 | 200.0 | 35 | 15 | 44 | 1 | 0 | 1 |
| hard | average | 22 | 41 | 52.7 | 101.5 | 128.3 | 0 | 0 | 2 | 20 | 0 | 0 |
| hard | great | 22 | 53 | 105.0 | 172.5 | 187.6 | 0 | 0 | 12 | 7 | 0 | 3 |
| hard | near | 22 | 57 | 68.9 | 138.5 | 194.6 | 4 | 1 | 10 | 11 | 0 | 1 |
| hard | adjusted | 22 | 118 | 134.6 | 183.5 | 195.8 | 6 | 1 | 16 | 3 | 0 | 3 |
| hard | perfect | 22 | 113 | 137.0 | 198.0 | 200.0 | 15 | 10 | 19 | 3 | 0 | 0 |
| expert | average | 18 | 5 | 5.7 | 48.5 | 98.6 | 0 | 0 | 0 | 18 | 0 | 0 |
| expert | great | 18 | 5 | 31.0 | 63.0 | 185.8 | 2 | 0 | 3 | 15 | 0 | 0 |
| expert | near | 18 | 4 | 31.7 | 106.5 | 153.9 | 0 | 0 | 2 | 16 | 0 | 0 |
| expert | adjusted | 18 | 32 | 98.2 | 133.0 | 167.7 | 2 | 0 | 2 | 11 | 0 | 5 |
| expert | perfect | 18 | 62 | 113.8 | 189.0 | 200.0 | 8 | 3 | 10 | 7 | 0 | 1 |


### Separating the dodge model from the level

For adjusted, use the same seed, near profile and human limits in a local copy of the Wavefront bot. Substitute 52 × 40 for the old 40 × 24 player in its predictions and 44 for 28 in the combined diver contact spans. Leave the targeting logic, game, firing rules and collision code alone. Encode its events through proveWideWitness and replay on revision 18. Changing what the bot anticipates also changes its path and firing opportunities. This experiment measures the combined effect, without attributing each additional point solely to a collision.

For these three profiles a second pass through each decoded input log counted lives lost on ticks with a ram increment as diver hits and other lost lives as bolts. Ramming is resolved before bolts and grants invulnerability. Terminal ticks and scores matched server replay. Counts below are lives, including nonfatal hits. Mean red is the mean of each run's average active hostile bolt count. Blank CSV fields mean the second pass was omitted for that profile.

| Level | Bot | N | Diver lives | Bolt lives | Mean red | Boss reached | Kills |
|---|---|---|---|---|---|---|---|
| easy | near | 90 | 0 | 5 | 1.65 | 89 | 86 |
| easy | adjusted | 90 | 0 | 3 | 1.65 | 90 | 89 |
| easy | perfect | 90 | 0 | 0 | 1.66 | 90 | 88 |
| normal | near | 46 | 29 | 9 | 1.41 | 43 | 42 |
| normal | adjusted | 46 | 0 | 9 | 1.4 | 45 | 44 |
| normal | perfect | 46 | 16 | 2 | 1.41 | 45 | 44 |
| hard | near | 22 | 35 | 11 | 2.24 | 11 | 10 |
| hard | adjusted | 22 | 1 | 19 | 2.18 | 19 | 16 |
| hard | perfect | 22 | 20 | 0 | 2.1 | 19 | 19 |
| expert | near | 18 | 29 | 5 | 2.47 | 2 | 2 |
| expert | adjusted | 18 | 5 | 21 | 2.53 | 7 | 2 |
| expert | perfect | 18 | 16 | 2 | 2.39 | 12 | 10 |


**Hard** · Three lives, divers from wave 2, pairs and three-shot volleys from wave 3, up to 14 hostile bolts. Correcting anticipation cuts diver losses from 35 to 1 and raises kills from 10 to 16 out of 22. Bolt losses rise from 11 to 19 as paths and exposure change. Median reaches 183.5. Keep Hard unchanged for now and use the corrected bot for the next evaluation. If independent trials still show a cliff, test delaying paired dives from wave 3 to 4 in isolation.

**Expert** · Two lives, divers from wave 1, pairs from wave 2, three shots rising to four in wave 3 and up to 18 hostile bolts. Boss health, bolt speed and the 20 s full-speed target are the same as Hard. Corrected anticipation cuts diver losses from 29 to 5 but bolt losses rise from 5 to 21. The median reaches 133. Eleven runs still exhaust lives and five time out. Kills stay at 2 of 18. Even the perfect profile kills only 10. This points to sustained concurrent threats and lost firing time alongside bot error. Eighteen seeds and a single strategy cannot establish a human difficulty threshold.

**First Expert trial** · Delay paired dives from wave 2 to 3 and the fourth shot from wave 3 to 4. Preserve single dives from wave 1, two lives, final pressure, boss, scoring and speed targets. Test each shift separately and together against the same bank, tracking lives, timeouts, boss kills and 200s. These are untested proposals. Keep all historical replays and require fresh 200 proofs for any future stamp.

## Validation with fresh input noise

I froze the Spacewalk pars above, then ran both games three more times per deal and profile. The deal seed stayed fixed. Only the Human constructor's random seed changed, using the deal seed XOR 101, 202 and 303. Each paired attempt uses the same noise seed for both Wavefront strategies. These are repeated measurements on the same bank. They test sensitivity to lapses, reaction and aim variation within the model, without adding new deals or people. Current grades went through server replay again. The Spacewalk trial remains an offline calculation.

### [Spacewalk · 1,200 more runs](cross-validation.csv)

| Level | Bot | N | Median | 200 | Trial median | Trial 200 | Trial ≥190 |
|---|---|---|---|---|---|---|---|
| easy | great | 150 | 200.0 | 126 | 193.5 | 0 | 126 |
| easy | near | 150 | 200.0 | 143 | 198.0 | 3 | 143 |
| normal | great | 150 | 200.0 | 124 | 192.0 | 0 | 116 |
| normal | near | 150 | 200.0 | 141 | 197.0 | 0 | 141 |
| hard | great | 150 | 200.0 | 102 | 190.0 | 0 | 78 |
| hard | near | 150 | 200.0 | 131 | 197.0 | 10 | 131 |
| expert | great | 150 | 200.0 | 86 | 188.0 | 3 | 63 |
| expert | near | 150 | 200.0 | 141 | 197.0 | 8 | 141 |

### [Wavefront · 1,056 more runs](wavefront-validation.csv)

| Level | Bot | N | Median | 200 | Kills | Lives exhausted | Time | Line |
|---|---|---|---|---|---|---|---|---|
| easy | near | 270 | 197.0 | 72 | 263 | 0 | 7 | 0 |
| easy | adjusted | 270 | 197.0 | 53 | 249 | 0 | 21 | 0 |
| normal | near | 138 | 190.0 | 3 | 128 | 9 | 1 | 0 |
| normal | adjusted | 138 | 191.0 | 7 | 130 | 2 | 6 | 0 |
| hard | near | 66 | 181.0 | 0 | 40 | 24 | 2 | 0 |
| hard | adjusted | 66 | 186.0 | 0 | 48 | 5 | 13 | 0 |
| expert | near | 54 | 98.0 | 1 | 10 | 44 | 0 | 0 |
| expert | adjusted | 54 | 142.5 | 2 | 13 | 22 | 19 | 0 |

**Spacewalk** · Among the 600 near attempts, the number of perfect scores fell from 556 to 21 under the trial while 556 remained at 190 or higher. The pooled median was 197. The great profile dropped from 438 perfect scores to 3 and its trial median was 191. This separates the two profiles while retaining high scores. The perfect profile has no random slips, so repeating it with other noise seeds would give the same result.

**Wavefront** · The original Hard median is sensitive to which decisions go wrong on a small bank. With fresh noise it was 181, and adjusted reached 186. The more consistent Hard signal is the drop in fatal runs from 24 to 5. Expert still lost on 41 of 54 adjusted runs. Improved dodging trades some deaths for timeouts and even reduces Easy kills, so this strategy is a diagnostic tool. It does not establish an upper bound on skill.

Each row below compares the same deal and noise seed. The median paired change can differ from subtracting the two group medians.

| Level | Higher | Same | Lower | Median change | New kills | Lost kills |
|---|---|---|---|---|---|---|
| easy | 82 | 69 | 119 | 0.0 | 6 | 20 |
| normal | 67 | 11 | 60 | 0.0 | 10 | 8 |
| hard | 41 | 1 | 24 | 7.0 | 16 | 8 |
| expert | 39 | 1 | 14 | 66.5 | 13 | 10 |
