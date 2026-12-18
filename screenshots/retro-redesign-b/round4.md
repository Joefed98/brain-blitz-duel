# Input audit and Expert comparison

Reviewed #743 at `c0bce85a4` against #742 at `dc6881168`. The only player-facing edit here is [Spacewalk's Fast estimate](Spacewalk-estimate.jpg). All Wavefront experiments run in scripts. The Fission proposal awaits approval. The prior [check review and Ready reproduction](checks.md#ready-investigation) remain unchanged.

## Fission · confirmed on burstRev 16

Normal seed 1453580015 starts at x = 195. A tick-one right hold reaches 199. The same input with the old snap bit reaches 373, a 178-unit jump. With no more input, both complete logs ran to tick 4643 and graded 1 unflagged. This demonstrates acceptance of unavailable movement even though this test doesn't improve the score.

The [stage](../../src/puzzles/burst.tsx) disables thumb targeting for 16. The [simulation](../../src/lib/arcade/burst.ts) still declares c in [0,1] and assigns the snap target before the four-unit movement step. Server checkpoints establish agreement with that simulation. They cannot establish that the live controls sent the input.

[Read-only audit](../../scripts/retro-b-input-audit.ts) of the original transcripts, with both replay and server grade required to be unflagged at 200 each time.

| Level | Wins | Moves | Snaps | Other targets | Repeated starts |
|---|---:|---:|---:|---:|---:|
| Easy | 95 | 24,283 | 0 | 0 | 1,126 |
| Normal | 89 | 49,383 | 0 | 0 | 2,254 |
| Hard | 88 | 55,086 | 0 | 0 | 2,240 |
| Expert | 86 | 58,131 | 0 | 0 | 2,238 |

All 358 stayed within four units per tick. Every move targeted a wall or the rounded pre-step position. No release occurred while neutral. The 7,858 redundant same-direction starts are harmless in 16 and matter for a stricter future contract. No transcript was edited.

### Proposed burstRev 17 · approval required

1. Use the same fixed tick and four-unit speed. Keep k=7 with b=c=d=0. Start left with a=0 or right with a=390. A change to the other direction replaces the hold. A release requires an active direction and a equal to the rounded pre-step x. It stops movement on that tick. A wall keeps the direction held until release or reversal. Never treat an arbitrary interior x as a destination.
2. Track the effective held direction across keys, touches and cancellations. Suppress repeats at source. Keep movement active across shots. Send the movement transition first on a simultaneous edge and queue the shot for the next free tick. Fire stays k=0 with a=c=d=0 and alternating b starting at 1, toggled on dispatch. A round may end while held. Explicitly keep legacy thumb mode off on 17 as well as 16.
3. Validate the original fields, bounds, strict tick order, one event per tick and the held-state transition before repair or scoring. Reject malformed, duplicate, late or out-of-run events, unmatched releases, redundant starts, slide targets and every snap. An invalid log must be flagged and ineligible for points. Narrow the revision's declared ranges too. A range check alone cannot validate releases.
4. New deals only, with a proposed `burstPreDirectional` era pin restoring 16. Preserve all earlier factories, input ranges, grading, era choices and fixtures. Require fresh canonical wins on all 358 deals, negative cases, simultaneous input and cancellation tests, fresh legacy comparison and an appended self-replay entry before release.

**No change to Fission has shipped.** The hole remains on 16 until a new revision is approved and dealt.

## Wavefront · touch evidence

The 176 original wins all had c=0. They prove a simulation score but cannot support the previous touch claim. A keyboard can change aim by six units per tick. I discarded an initial interpolation experiment because it still needed occasional 47-unit steps.

[New proofs](touch-proofs.csv) · [Search settings](touch-search.csv) · [Independent verifier](../../scripts/wavefront-touch-check.mjs) · [Controller](../../scripts/wavefront-touch-bot.ts)

| Version | Level | 200, unflagged | Maximum step | Heavy shots per win | Wins using shields |
|---|---|---:|---:|---:|---:|
| A | Easy | 90/90 | 14 | 37–55 | 19 |
| A | Normal | 46/46 | 14 | 41–63 | 17 |
| A | Hard | 22/22 | 16 | 16–72 | 13 |
| A | Expert | 18/18 | 16 | 12–74 | 8 |
| C | Expert | 18/18 | 14 | 28–73 | 11 |

A used the actual dealt stamp and production gradeAnswer for all 176 new logs, plus the 176 originals. C used the same server replay code with a private Expert game changing only upFrom from 3 to 4. There is no production C stamp or production grade for C. Every winning log killed the boss without losing a life. Shields absorbed some hits, so this does not prove contact-free routes.

The controller starts at 195, holds at y=770 in the 800-unit world, drags horizontally while captured, lifts at the last x, then waits six ticks before touching down there again. Every completed hold lasts at least 60 ticks and produces exactly one heavy shot. A final hold can end with the game. The verifier captures the real React puzzle's pointer function at the canvas boundary, sends down, move and up, checks deduplication, calls recordInput and reconstructs the entire encoded log including checkpoints. These are simulated world-coordinate gestures. There was no physical device test.

The search varies only the swipe cap (14 then 16), charge duration and extra saucer reaction delay. 173 of 176 current wins used 14. The other three used 16. The [fixtures](../../scripts/fixtures) are separate from the old bank. The fixed-policy trials below never select a best route.

## Expert A versus C

**Keep A for now.** C improves the lower tail and reduces stalls in wave 3. It did not improve pooled boss access. Across 540 matched near and elite attempts each, A reached the boss 185 times and C 184. Both reached it on 112 pairs, only A on 73, only C on 72. C won seven more boss fights and both earned 21 perfect scores. The first five masks favoured C on access (63 vs 55), but the ten independent masks reversed it (121 vs 130). This supersedes the [earlier recommendation](round3.md) based on unrestricted movement, where the same two profiles reached the boss 265 times on A and 290 on C.

[2,448 attempts](touch-study.csv) used identical deals, profiles and noise masks across variants. Two lives, single dives from wave 1, paired dives from wave 2, boss, last wave and scoring are identical. The controller uses the 52 × 40 ship, 44-unit diver, repository Human limits (250 ms reaction and 150 ms tracking settings), 14 units per tick, a 90-tick charge and six ticks off the screen. The controller can track continuously. Its reaction model is not a measured human population. Perfect is a deterministic policy with no random errors. It can make poor strategic choices.

### No added input lag

W1–5 counts the highest formation entered, including the fifth for boss runs. Boss and kills refer to the final mothership. Percentiles use linear interpolation.

| Profile | Runs | P10 | Median | P90 | Death | Time | W1–5 | Boss | Kills | 200 |
|---|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|
| Average A | 90 | 28.8 | 85.5 | 119 | 84 | 1 | 0/15/28/35/12 | 6 | 5 | 0 |
| Average C | 90 | 28.8 | 91.5 | 147.3 | 80 | 3 | 0/15/26/32/17 | 10 | 7 | 0 |
| Good A | 90 | 52.9 | 103.5 | 177.3 | 76 | 2 | 1/4/21/45/19 | 15 | 12 | 0 |
| Good C | 90 | 59.9 | 108 | 172 | 76 | 3 | 1/4/12/48/25 | 14 | 11 | 0 |
| Great A | 90 | 69.9 | 122.5 | 192 | 61 | 5 | 0/3/10/37/40 | 29 | 24 | 0 |
| Great C | 90 | 60.9 | 124.5 | 189.1 | 64 | 5 | 0/3/10/40/37 | 27 | 21 | 0 |
| Near A | 270 | 96.8 | 136 | 195 | 173 | 23 | 2/3/20/95/150 | 95 | 74 | 6 |
| Near C | 270 | 103 | 134 | 195 | 177 | 22 | 2/3/11/103/151 | 91 | 71 | 7 |
| Elite A | 270 | 75 | 135 | 195 | 180 | 22 | 0/3/29/91/147 | 90 | 68 | 15 |
| Elite C | 270 | 110.9 | 140.5 | 195 | 178 | 14 | 0/3/11/99/157 | 93 | 78 | 14 |
| Perfect A | 18 | 95.8 | 131.5 | 159 | 15 | 1 | 0/1/1/7/9 | 3 | 2 | 1 |
| Perfect C | 18 | 79 | 132.5 | 192.9 | 14 | 0 | 0/1/2/8/7 | 4 | 4 | 1 |

### Why the earlier flawless profile fell

I reproduced all 36 original scores and end ticks and [traced the first divergence](flawless-trace.csv). Five deals never diverged. On 13 deals the first difference was a wave 3 volley of four versus three. Each shooter selection consumes a random draw. C skips a draw when the fourth column is available, so subsequent shooter choices and threats can change. The bot then changes its aim and firing lane. Later waves use the same difficulty settings but can follow different routes.

Six scores fell, six rose and six tied. On seed 992653281 the first volley differed at tick 2024 and aim diverged at 2092. C lost a life at 2518, exited wave 3 411 ticks later than A and died in wave 5. A killed the boss for 192. Conversely 285853415 changed from a 152 timeout to a 195 kill. The fixed legal policy no longer shows a median decline, but its charge cadence is brittle. One perfect score each with fixed timing versus 18 each after route search separates policy reliability from reachability.

### Latency and dodge windows

The following runs use only the same first five masks each time for near and elite. The controller sees the resulting game state as it plays. A queue delays every touch sample by 0, 3 or 6 ticks beyond the Human model. The delay is synthetic. No device latency is assumed.

| Version | Added input delay | N | Median | Death | Time | Boss | Kills | 200 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 0 ms | 180 | 135.5 | 125 | 15 | 55 | 40 | 7 |
| C | 0 ms | 180 | 137 | 117 | 15 | 63 | 48 | 5 |
| A | 50 ms | 180 | 124 | 153 | 6 | 30 | 21 | 0 |
| C | 50 ms | 180 | 126 | 153 | 8 | 29 | 19 | 0 |
| A | 100 ms | 180 | 105 | 177 | 1 | 6 | 2 | 0 |
| C | 100 ms | 180 | 108 | 175 | 0 | 7 | 5 | 0 |

[611 lost lives](touch-dodges.csv) cover those zero-delay attempts plus one perfect run per deal per version. I traced each colliding bolt backwards by x and fixed-point trajectory to its first visible frame. For simultaneous overlaps the shortest warning is reported. Rams are listed separately.

| Metric | A | C |
|---|---:|---:|
| Lives lost to bolts / rams | 272 / 36 | 262 / 41 |
| Bolt warning ticks P10 / median / P90 | 15 / 21 / 38 | 16 / 21 / 34 |
| Bolt warnings under 15 ticks | 24 | 16 |
| Bolt warnings under 18 ticks | 77 | 74 |
| Bolt warnings under 21 ticks | 122 | 126 |
| Local escapes at 14 units per tick | 297/308 | 288/303 |
| Local escapes at 6 units per tick | 297/308 | 285/303 |
| Neither probe found an escape | 8 | 14 |

At 60 Hz the median 350 ms warning on a damaging shot leaves six ticks after a 250 ms reaction, three with another 50 ms of input delay, zero with another 100 ms. From dead centre on one bolt the 28-unit clearance alone takes two ticks at 14 or five at six. Overlapping shots, wall position, regripping and prediction all matter.

For each lost life I forked the original state 1, 3, 6, 9, 12, 15, 18, 24, 30 or 45 ticks before impact. I tried left and right for 60 units or to the edge, then held still through 12 ticks after impact or the end. The 14-unit probe requires an active touch. The six-unit probe measures keyboard-speed movement from the same prefix. It is not a full keyboard run. A success preserves lives locally, possibly by spending a shield. The CSV stores the smallest successful tested lead, zero if none. Median successful leads were three ticks for touch and six at keyboard speed in both variants.

These forks know when the hit occurs. They test physical options, not whether a player could have noticed in time. With 15 ticks to react, 175/272 A and 171/262 C bolt losses left sufficient warning for a tested touch escape. With three more ticks of input delay that falls to 116 and 99. The unresolved cases do not prove unavoidable damage. Each deal has a no-life-loss route, but some late positions may require earlier anticipation. C leaves this sensitivity largely intact. Measure actual input delay before considering a production balance change.

## Spacewalk · retained crossRev 17

[New feedback at both sizes](Spacewalk-estimate.jpg) shows the updated estimate at docks two and four, then the actual award. The existing par clock and FAST AT 5/5 stay visible. The estimate can fall by one per started second beyond par. No points from it enter the score before dock five. On the captured route the estimate was 12 and the final server award was 10. Chromium via the local shim rendered the two world sizes, 390 × 792 and 375 × 615 inside the respective 390 × 844 and 375 × 667 viewports.

The original [revision 16 study](balance.md) had 189/200 near-perfect runs at 200. [Revision 17](round3.md) has 7/200 under the baseline policy and 22/600 on the independent validation streams, with 557/600 still reaching 190. A six-second start delay produced no 200s. The deterministic perfect policy still reached 194/200 perfect grades. The change separates near from perfect while retaining the ceiling.

All 200 deals again proved 200. Waiting on the safe deck after 0–4 crossings gave 1,000 branches. No further clean progress lowered the grade. Finishing beat the matched four-dock stop on all 200 routes, 124 with Overcharge units on the stop branch. Rows become banked on docking, crossing units and streak credit cannot go backwards and Fast can only add a nonnegative award at completion. Stopping has no scoring benefit on the same route. A later collision can still cost points. The check exhausts 21 pending pools across 3,601 clock positions.

## Integration with #742

Read-only comparison from common ancestor `f2d73cc27`. Neither branch was merged. No changes to these three files in this round.

| Path | Overlap and integration requirement |
|---|---|
| `src/lib/duel/retroDeals.server.ts` | Both add the same generated file. #742 writes private banks for hover and breaker from retro-redesign-proof.ts. #743 exports retroSeeds for cross, wavefront and burst from retro-b-deals.ts. Either generator currently overwrites the other's output. Split the generated modules or coordinate one writer and expose a single typed selector. Preserve all five ordered level lists and the retroSeeds export. The former accepts null levels and uses positive modulo, the latter absolute value modulo. Live arcadeSeed is positive, but negative test seeds differ. Preserve the existing per-family behaviour. |
| `src/lib/duel/arcade.server.ts` | #743 imports retroDeal at line 1, #742 at line 43. Retain one import and both groups of revision constants. #742 changes generateBlockfall and generateBreaker. #743 changes generateCross, generateWavefront and generateBurst, including crossPreFast returning 16. Keep each generator's own pin precedence and seed consumption. |
| `scripts/arcade-self-replay-check.ts` | Both append after base line 1442, cross/overcharge. #742 adds the retroDeal import plus hover/zoom, breaker/smooth and blockfall/chain. #743 appends burst/retro, wavefront/retro, cross/retro and cross/fast. Keep the landed sequence unchanged and append the second block intact. Both currently start at index 366. seedStream(index) and part selection depend on position, so the second block needs a fresh run at its final indices. |

Other shared paths are liveBands.ts, dealEra.ts, practiceStamps.data.ts and styles.css. No changes to #742 or its working tree.

## Verification

| Run | Result |
|---|---|
| `bun scripts/retro-b-input-audit.ts` | Pass, including the two historical acceptance cases and all 358 wins |
| `bun scripts/wavefront-touch-check.mjs` | Pass twice, identical output, 176 original grades, 176 fresh production proofs and 18 isolated C proofs |
| `bun scripts/wavefront-touch-study.ts` | Pass for A and C trial, repeat, warning and search. The C three-tick trial also reproduced byte for byte |
| Round 3 A/C flawless trace | Pass, 36 original scores and end ticks reproduced |
| `bun scripts/cross17-check.ts` | Pass on all four levels |
| `bun scripts/cross17-study.ts 0` | Pass, 2,200 output rows identical to Round 3 |
| `bun scripts/cross16-legacy.ts` | Pass, 20 frozen comparisons |
| `bun scripts/retro-b-legacy.ts` | Pass, 36 frozen comparisons |
| `bun scripts/arcade-self-replay-check.ts 40 cross/fast,cross/retro,wavefront/retro,burst/retro` | Pass, 40 each at indices 366–369 |
| Spacewalk estimate render probe | Pass, no state mutation or early award in either size |
| `bun scripts/design-lint-check.ts` | Pass |
| `tsc --noEmit -p tsconfig.json` | Pass |
| Additional TypeScript check of the new TS scripts | Pass after narrowing puzzle and level types and using the direct server generator |

The [prior named suite results and all outstanding assertion differences](checks.md#command-results) still stand. This round ran the targeted checks above. No existing assertions, gameplay, revision stamps, deal banks, lockfile, historical fixtures, stored data, shared layout or loading code changed.

### Reproduction

Run the verifier directly to read the saved witnesses. Search regenerates only the new offline fixtures. Use A with each of easy, normal, hard and expert, and C with expert only.

```sh
bun scripts/wavefront-touch-check.mjs
bun scripts/wavefront-touch-study.ts A search 0 expert
bun scripts/wavefront-touch-study.ts C search 0 expert
for v in A C
do
  for ticks in 0 3 6
  do
    bun scripts/wavefront-touch-study.ts "$v" trial "$ticks"
  done
  bun scripts/wavefront-touch-study.ts "$v" repeat
  bun scripts/wavefront-touch-study.ts "$v" warning
done
```

The trial masks are 407, 509, 613, 719 and 821. Repeat adds 907, 1009, 1103, 1201, 1301, 1409, 1501, 1601, 1709 and 1801. Only the Human noise seed is XORed. Warning writes the per-hit trace to stderr. In touch-study.csv the windows column lists impact tick / six-unit lead / fourteen-unit lead for each life lost.
