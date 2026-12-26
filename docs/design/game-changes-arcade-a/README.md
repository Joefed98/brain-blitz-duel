# Game changes, Arcade A (the next gameplay batch)

26 December 2026. Six arcade games opened well and then settled into one safe way to play, or had dead time (the outside review,
`docs/design/roster-review-dec26/` on `codex/roster-review-dec26`, "Change · 25"). Each has new rules on a new stamp. Older rounds deal,
replay and score as they did.

The player figures below are **simulated players' medians on Normal**, old stamp → new. They show the shape of the scoring, not how real people will do.
"Playing safe" is the same skilled player who never takes the new risk. The full tables are in each game's page in `docs/arcade-standard/`.

| Game | New stamp | The 200 | Round (clock) before → after | Average player | Great player | Playing safe, at most about |
|---|---|---|---|---|---|---|
| Roofbound | flipRev 17 | Clean gates 120, Gold landings 80 | 60 s (63) → the same | 160 → 135 | 196 → 197 | 120 |
| Swerve | swerveRev 5 | Shards 80, Near misses 50, Lance breaks 50, Untouched 20 | 60 s (63) → the same | 125 → 117 | 166 → 180 | 107 |
| The Reactor | reactorRev 3 | Electricity 100, Systems maintained 60, Emergencies 25, No meltdown 15 | 60 s (63) → the same | 190 → 167 | 200 → 196 | 137 (164 on Expert) |
| The Storm | stormRev 3 | Survived 90, Gold cells 90, Untouched 20 | 90 s (93) → the same, as three storms of 30 s | 41 → 70 | 80 → 142 | 110 |
| Breaker | brkRev 17 | Bricks 100, Charged hits 60, Wall cleared 20, Speed 20 | 90 s (93) → the same | 149 → 137 | 169 → 158 | 140 |
| Spacewalk | crossRev 19 | Deliveries 50, Open bays 85, Safe decks 30, Damage-free 15, Speed 20 | 90 s (93) → **75 s (78)** | 99 → 110 | 200 → 179 | 143 |

Every dealt seed was played to exactly 200 through the server's own replay and grade, inside human limits on reaction and spacing: 200 seeds
a level for Roofbound, 255 to 260 for Swerve, 120 for the other four.

## Roofbound

**Was wrong:** clean gates paid most of the score, so once the safe cadence stuck the ten gold landings could be ignored.
**Now:** each of the twelve gold gates is tied to the gate after it. Leave the gold and that next gate is one long open wall. Touch it and the gate
turns: the open wall shuts, another opens in each row, and the last row is a second gold landing. Clean gates pay 3, gold landings 4, and twenty of the
twenty-four gold landings pay in full. This follows the Call.

| Before | After: a gate that has just turned, its second gold ahead |
|---|---|
| ![Roofbound before](shots/roofbound-before.jpg) | ![Roofbound after](shots/roofbound-after.jpg) |

## Swerve

**Was wrong:** holding Fire crowded the dodging, and the Lance was worth only 30.
**Now:** the gun fires by itself, straight ahead. The second thumb has one button, the Lance. Five near misses still fill it, but a beam pays by the
rocks it cuts at once: 1, 3, 6, then 10 for four or more. The gun eats a lined-up column while you wait, and touching a rock empties the charge. A thin line shows what
the beam would cut. This follows the Call. It replaces the older "Hold Fire" agreement. The review's "fragments pay half" is not in the
rules: every shard already counted whole.

| Before | After: the Lance is full, with four rocks lined up |
|---|---|
| ![Swerve before](shots/swerve-before.jpg) | ![Swerve after](shots/swerve-after.jpg) |

## The Reactor

**Was wrong:** four gauges at once in the first seconds, and holding every gauge in the middle paid 165 to 185.
**Now:** Normal's turbine holds steady for the first eight seconds, and the first use of Steam runs a light along the pipe to the Pressure gauge (the Call). The
Call does not touch the safe middle, so there is a bet as well: the gold stripe at the top of power's range pays double all round and four times in
Peak Demand, and going over the red line above it cuts all output for three seconds. From Normal up, each Peak also strains a different gauge.

- **This reverses an agreed line.** `docs/gameplay/games/reactor.md` (21 December) had cut the all-round gold stripe.
- **Expert is not capped as well as the rest:** a great player who stays in the middle still gets about 162.

| Before | After: Peak Demand in the gold stripe |
|---|---|
| ![The Reactor before](shots/the-reactor-before.jpg) | ![The Reactor after](shots/the-reactor-after.jpg) |

| The first eight seconds | Steam's link to pressure |
|---|---|
| ![The calm start](shots/the-reactor-calm.jpg) | ![The link](shots/the-reactor-link.jpg) |

## The Storm

**Was wrong:** surviving paid 140 before gold mattered, and an early loss meant watching for most of 90 s.
**Now:** three storms of 30 s, each led by a different kind of strike. Hits are per storm: 3 / 2 / 2 / 1 from Easy to Expert. At 0:30 and 1:00 everyone returns on the
same tick, hits full. Eight of each storm's ten gold cells lie where a strike is about to land. Places go on score, then time survived, on the
new stamp only; the older stamp still places on survival. This follows the Call.

| Before | After: gold beside a strike's warning |
|---|---|
| ![The Storm before](shots/the-storm-before.jpg) | ![The Storm after](shots/the-storm-after.jpg) |

| Out, with the seconds to the return | The second storm starts |
|---|---|
| ![Out](shots/the-storm-out.jpg) | ![Return](shots/the-storm-return.jpg) |

## Breaker

**Was wrong:** plain rebounds could earn 180, the charge came with almost any catch, and the last bricks dragged.
**Now:** hits by a charged ball are a part of their own, so plain returns stop at 140. The charge needs a longer stand and does more. With three bricks or fewer left and five
seconds without a break, the next still catch holds the ball: drag to aim, let go to fire. On Normal a good player clears the last three in a median 18 s, from 28.

- **One step past the Call:** a launch that hits earns the next still catch another at once. Only a miss waits five seconds again. Waiting after a good shot was
  most of the dead air left.

| Before | After: a held ball, aimed at the last two bricks |
|---|---|
| ![Breaker before](shots/breaker-before.jpg) | ![Breaker after](shots/breaker-after.jpg) |

## Spacewalk

**Was wrong:** the order of deliveries hardly mattered and the five journeys were alike.
**Now:** each bay opens twice, at times dealt from the seed and shown on a strip in the bay from the first second. While a bay is open a safe bridge lies to it
across all ten rows. Docking at an open bay pays 13, 15, 17, 19, then 21. Openings shorten as the round goes on. The round is 75 s.

- **A different form of the Call:** the safe way is one bridge, not a set of decks that happen to line up. It is always true and it reads at a glance.
- **At 75 s** the average simulated player makes four deliveries on Easy and Normal, three on Hard, and one or two on Expert.

| Before | After: the purple bay is open |
|---|---|
| ![Spacewalk before](shots/spacewalk-before.jpg) | ![Spacewalk after](shots/spacewalk-after.jpg) |

## To judge by hand

Nothing here has been tried on a phone. The feel questions:

- **Swerve:** is the Lance's best moment (about 0.4 s once the iron clears) fair, and is the constant gun tiring to hear?
- **The Reactor:** does the red line's three-second cut feel earned?
- **The Storm:** an early loss when playing alone still means up to 30 s of watching. On Expert one hit ends a storm.
- **Breaker:** the time to stand still for a charge, and the drag to aim.
- **Spacewalk:** can five strips be read while dodging?
- **Scores:** weaker players score less in Swerve and Breaker, and average players less in Roofbound, because points moved to the risk.

The checks, and every existing check line that changed, are in [checks.md](checks.md).
