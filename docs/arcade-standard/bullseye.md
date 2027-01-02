# Flightpath (`bullseye`) on the arcade scoring standard — bullRev 9

29–30 Oct 2026, batch B of the arcade scoring standard (`src/lib/arcade/arcadeStandard.ts`). Rooms deal **bullRev 9**
(was bullRev 8). Every older stamp replays and scores exactly as before.

## Levels that step up and a round that builds (bullRev 13, 2 Jan 2027: what rooms deal)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). On bullRev 12 a beginner hitting 9s scored 154 to 167 at every level, a
good player about 10 more, and no master reached 200 above Easy: every ring paid one and a half points, so the gold hardly
counted, and on the harder levels the steady sight still wandered 4 to 5 cm, which no skill could help. Rooms deal
**bullRev 13** (`BULLSEYE_REV_BUILD`, `FP13_LEVELS`) on bullRev 12's seeds. The controls, the sight (the dot is still exactly
where the arrow strikes), twelve arrows and 60 seconds are as they were.

| Part        | Max | How it pays                                                                                     |
| ----------- | --: | ----------------------------------------------------------------------------------------------- |
| Arrow total | 140 | gold points on a straight line, full with all twelve arrows in the 10: a 10 is worth 2 and a 9 worth 1 (Easy 3, 2 and 1 for an 8; Expert the 10 alone) |
| Inner tens  |  60 | 5 for each X                                                                                    |

- **Every level starts calm and builds.** Easy: a light wind from set 3, a slow slide on set 4. Normal: wind from set 2, gusts
  from set 3, the slide and the far range on set 4. Hard: a new wind every arrow, gusts from set 2, the slide and the far range
  from set 3. Expert: gusts and the far range from set 2, the slide and the bob from set 3.
- **A steady hand is steady**: the closed sight holds within 1.2 to 1.4 cm at every level (3 to 4.8 before). The wind and the
  gusts lean half as far, and the boss slides 8, 14, 16 and 16 cm over 5.3 to 8 seconds (26 to 38 cm in 3.3 to 4.7 before).
- The steady window, the wobble it starts from and how far off the gold an arrow starts are bullRev 12's.
- **A lift a moment early still shoots.** From 15 of the draw's 22 ticks (`FP13_LOOSE`) a lift looses at once, and the arrow strikes where the dot
  was; a lift sooner lowers the bow. On bullRev 12 any lift before tick 21 lowered it. The ring is at its widest then, so letting go early at every
  arrow scores 17 on Normal, whichever of those ticks it is.
- All 260 dealt seeds a level are proved again at 200, twelve Xs each (`arcade-difficulty-check bullseye --full`).
  `arcadePreDifficulty` deals bullRev 12, which replays and grades as before.

## Sports feel (bullRev 12, 30 Dec 2026)

Joe, on his phone: "aiming is hard and the crosshair never seems to converge on where the throw will go". On bullRev 11 the
sight showed the aim and the hand's sway only; the wind, a short draw and the boss's travel during the flight moved the
arrow up to 14, 120 and 29 cm off it, and the ring was always the same size. Rooms deal **bullRev 12** at every level;
bullRev 11 and older replay and score as before (`sports-feel-legacy-check`, `sports-gameplay-legacy-check`,
`comebacks-legacy-check`). Same sim file (`src/lib/arcade/flight10.ts`), same scoring, arrows, sets and clock.

- **The dot is the truth** (`fpReticle`): the point of the face the arrow strikes if the finger lifts now, to a 256th of a
  cm. The wind (`fpLean`) and the gusts (`fpGust12`) lean on the sight while it is aimed and leave a loosed arrow alone; a
  sliding boss's lead is taken off where the dot is drawn, so what is under the dot is what is hit.
- **The ring holds the whole wobble** and closes as the hand steadies (`steady` ticks), stays closed and green while the
  breath lasts (3 / 2.5 / 1.8 / 1.3 s, its light running round), then opens to half again its first size.
- **One thing to do**: a press anywhere draws the bow by itself (`FP12_DRAW_TICKS`), the drag only aims. No short draws.
- **Forgiveness**: a slow drag (`FP12_SLOW`) keeps steadying, a fast one takes some steadiness, not all; a lift before the
  bow is drawn spends no arrow; a press during a flight draws the next arrow as it is nocked; the finger's roll in its last
  two ticks on the glass is left out (the stage).
- Every arrow starts 75 to 100% of the level's `off` away from the gold, so each one is aimed.
- **Telegraphing**: the flags snap out `FP12_GUST_WARN` ticks before a gust leans the sight.
- **Weight**: a 20-tick flight (24 from the far range), the strike's ring, what it scored, a knock to the butt and the
  picture. With the bow drawn the picture looks closer at the target (display only), however far it has been walked back.
- Levels in `FP12_LEVELS` (trial values). Proved deal `src/lib/duel/flightDealV12.server.ts`
  (`bun scripts/sports-gameplay-deal.ts bullseye --set=feel`), 260 of 260 at every level; check `sports-feel-check`.
- Simulated hands that simply put the sight on the gold (`bun scripts/sports-feel/bullseye-hands.ts --runs=30`, median):

| Level  | Weak 11 → 12 | Average 11 → 12 | Good 11 → 12 | Great 11 → 12 |
| ------ | ------------ | --------------- | ------------ | ------------- |
| Easy   | 174 → 175    | 184 → 185       | 196 → 196    | 200 → 200     |
| Normal | 146 → 168    | 151 → 179       | 153 → 185    | 157 → 190     |
| Hard   | 123 → 162    | 123 → 169       | 129 → 176    | 131 → 178     |
| Expert | 97 → 151     | 102 → 162       | 108 → 167    | 110 → 171     |

## The agreed gameplay (bullRev 11, 22 Dec 2026)

From `docs/gameplay/games/bullseye.md`. Rooms dealt bullRev 11 at every level until bullRev 12; bullRev 10 and older rounds replay and score
as before (`sports-gameplay-legacy-check`, `comebacks-legacy-check`). The same range, bow and flight as bullRev 10
(`src/lib/arcade/flight10.ts`, `rev` 11), replay `replayFlight10Run(seed, raw, level, 11)`.

- Twelve arrows in four sets of three, 60 s. No hoops, no calm-end award, no heartbeat.
- **Steady, then let go**: held still at full draw the sway drops to a third for the level's window (2.5 / 2 / 1.5 / 1 s).
  Held on past it the sway grows from half again its size to three times it over `FP11_OVERHOLD_TICKS` (2 s).
- **Levels** (`FP11_LEVELS`): Easy has no wind and a still boss. Normal brings in wind on set 2, gusts on set 3 and the
  sliding boss on set 4. Hard has a wind an arrow, slides on sets 2 and 4, gusts on 3 and 4, set 4 from 22 m. Expert has
  gusts throughout, slides and bobs from set 2, and shoots sets 3 and 4 from 22 m.
- An arrow already shot when the clock runs out is flown out and counts.
- After each set a line shows its rings out of 30, its X count and its grouping (the distance between its two furthest
  arrows, `fpSets`); the reveal lists all four.
- **Half points**: rings × 1.5 is worked out once, on the twelve arrows' total, and rounded down (99 rings are 148).
- The same deal is always the same four sets. Practice's "Play again" still deals a new range.
- Proved deal: `src/lib/duel/flightDealV11.server.ts` (`bun scripts/sports-gameplay-deal.ts bullseye`), 260 of 260 seeds
  at every level; the oracle pulls over six inputs, holds one aim still and lets go inside the steady window.

| Part        | Max | How it pays                                             |
| ----------- | --: | ------------------------------------------------------- |
| Arrow total | 180 | the twelve arrows' rings (0 to 10) × 1.5                |
| Inner tens  |  20 | 2 for each X                                            |

## Flightpath's comeback (bullRev 10, 18 Dec 2026)

Flightpath came back to rooms on 18 Dec 2026 as archery (comebacks build 1, Joe's signed gallery round 2,
`docs/mockups/retired-return-dec-2026/bullseye/` on draft PR 754). Rooms deal bullRev 10 at every level; bullRev 1 to 9
rounds replay, score and draw exactly as before (`comebacks-legacy-check`). Sim `src/lib/arcade/flight10.ts`, camera
`flightLayout.ts`, 2D art `flight10.renderer.ts`, 3D view `src/lib/three/games/flight3d.ts` (behind the 3D switch),
stage `Flight10Stage` (`src/puzzles/bullseye.tsx`), replay `replayFlight10Run(seed, raw, level)`
(`src/lib/duel/flight10.ts`), proved deal `src/lib/duel/flightDealV10.server.ts` (`bun scripts/flight10-deal.ts`),
oracle `scripts/flight10-oracle.ts`, check `flight10-check`.

- Twelve arrows in four ends of three, or 60 s (the puzzle carries its own `timeLimitMs`, 63 000). Inputs: hold (k1)
  and release (k2), each with the draw `a` (0 to 1024) and the aim `b`/`c` (quarter cm). The draw only grows during a
  pull; a let-go under 64 shoots nothing (`FP_MIN_SHOT`; the stage sends none).
- At full draw the sight sways; held still for 10 ticks the breath steadies it while the level's breath lasts (Easy
  2.5 s, Normal 2 s, Hard 1.5 s, Expert 1 s with a heartbeat). The arrow flies the sim's arc at a pace set by the draw;
  the wind drifts it (Normal one wind an end, Hard and Expert a wind an arrow; Expert gusts in flight).
- The boss slides on Normal's end 4, Hard's ends 3 and 4 and Expert's ends 2 to 4 (Expert's also bobs, and its end 4 is
  shot from 22 m). Hoops stand on the line of a full-draw arrow to the gold: Easy 5 on arrows 8 to 12, Normal 6 from
  arrow 7, Hard 6 and Expert 7 from arrow 4.

| Part        | Max | How it pays                                                        |
| ----------- | --: | ------------------------------------------------------------------ |
| Arrow total | 130 | the ring points (10 to 1, an X counts 10), a straight line, full at 108 |
| Inner tens  |  30 | 3 for each X                                                       |
| Hoop shots  |  25 | 5 for each arrow through its hoop that lands on the face           |
| Calm ends   |  15 | 5 for each of ends 2 to 4 with all three arrows 8 or better        |

**Proved deal**: for each level, the seeds of the 260 candidates on which the oracle (no release sooner than 0.25 s
after its arrow is nocked, a full draw on every arrow) scores exactly 200 through the server's grade of the dealt
puzzle: 260 of 260 at every level (`flight10-check` replays a sample, all of them with `CHECKS_FULL=1`).

**Skill bot** (`scripts/arcade-skill-bands/bots/bullseye.ts`, `botV10`): the oracle's aim plus the human's aim error,
the draw held 12 ticks before the release, the release off by the human's timing error. `--rev=now`, Normal, 10 seeds,
median (p10 to p90): Average 80 (64 to 87), Good 98 (87 to 106), Great 128 (118 to 136), Near-perfect 156 (140 to 163).

---

## Parts (200 in all)

| Part | Max | How it pays |
| --- | --- | --- |
| Dart total (core) | 150 | Straight line: `floor(150 × min(total, 112) ÷ 112)`. The dart total exactly as bullRev 8 counts it: rings 10 / 9 / 8 / 3 / 2 / 1 from the centre out, 12 for the inner bull, +1 / +2 / +3 for each balloon popped on the way in. |
| Bull streaks | 30 | bullRev 8's streak points exactly ("as today"): the third gold 10 in a row +2, the fourth +4, the fifth +6 …, counted up to 30. |
| Dead-centre darts | 20 | 20 shared between the darts that have a dead-centre ring on this seed (the darts whose 10 is the middle ring, 6–9 of the 10, fixed at init from the seed): `floor(20 × hit ÷ darts)`, about 2 or 3 a dart. Hitting every one gives 20 on any seed. |

No speed part. A run with no input scores 0; any run that threw scores at least 1. No part costs points for a
mistake (a missed dart adds nothing and ends a streak, as on bullRev 8).

Both features are earned only by bulls (a dead-centre dart is always in the inner bull, and streak points come only
from bulls), so earning a feature never means giving up dart total.

## Two deviations from Joe's row, and why

Joe's row: "core up to 150 = dart total, full at 130 … Dead-centre 20 (2 per dart)". As written, no run on any seed
could score 200:

1. **Core full at 112, not 130.** A dart scores at most 12 (the inner bull), and only where the 10 is the centre
   ring: always on darts 1–6, on darts 7–10 only when the shuffle leaves it there. With the three balloons (+6) a
   seed's on-paper ceiling is 118–124. 130 is above every seed's.
   The lead first chose 118 (the lowest on-paper ceiling), but that ceiling counts every balloon popped *and*
   every dead centre hit, and often both can't happen on one dart. A balloon flies a seeded line across the board
   up to 65 % of the radius off centre, so on many darts it never covers the dead-centre ring. Playing the best
   possible run for real (`scripts/bullseye-best-run.ts`: ten bulls, every dead centre, every balloon that such a
   landing can also pop) gives a dart total of only 113–124 on the 260 tuning and fresh seeds. At 118, 96 of them
   (37 %) could not reach 200.
   112 is the guaranteed figure: ten bulls with every dead centre is `12 × k + 10 × (10 − k) = 100 + 2k`, and k
   (the dead-centre darts) is at least 6 on every seed. So a perfect run fills the core on **any** seed, balloons or
   not. bullseye-standard-check plays that run on all 260 seeds through the server replay: 200 on every one (lowest
   dart total 113).
2. **Dead-centre shared, not 2 a dart.** The dead-centre ring exists only on the darts whose 10 is the middle ring
   (6–9 a seed), so 2 a dart tops out at 12–18. Sharing 20 between those darts (the lead's decision) makes the full 20
   reachable on every seed: about 2.2–3.3 a dart.

The near-perfect skill-band level's median dart total is 109 on tuning seeds and 108 on fresh seeds, so 112 sits just
above near-perfect play. Elite's median is 112–113 and flawless 117–118.

## What changed

- **Scoring only.** Play is bullRev 8's exactly: `bullseyeInitRev9` is `bullseyeInitRev8` plus `std: 1` (every seeded
  draw unchanged), and the step is the same code. The marker folds into the checkpoint checksum last; bullRev 8's sums
  are unchanged.
- **Removed:**
  - bullRev 8's knotted dart-total curve (`BULLSEYE_V8_BAND_CURVE`), replaced by the straight line;
  - bullRev 8's 7 a dead centre (up to 42), replaced by the shared 20.
  - The bull streak keeps its rising +2, +4, +6 … steps because Joe's row says "as today" (capped at 30 as before).
- **Display:**
  - The renderer's "DEAD CENTRE +n" pop shows what that dart added (`bullseyeDeadEach`: its share on bullRev 9, the
    pops adding up to 20; +7 on bullRev 8).
  - bullRev 9 draws bullRev 8's taller range everywhere bullRev 8 did (`bullseyeTallRev`: the stage, the reveal
    renderer, the answer view).
  - The HUD line ("Dart n/10 · streak s · dead-centre d") shows no score and is unchanged.
- **Help:**
  - The SCORE text is `liveStdHelp`: the three parts and "Together 200 points.".
  - The How lines say a dead centre adds about +2 or +3, the 20 shared between the darts that have one.
  - The intro SCORE line ("Rings 10 / 9 / 8 / 3 / 2 / 1, inner bull 12; streaks, dead-centre add more. Up to {max}.")
    still reads right and is unchanged.
- **Reveal:** the arcade reveal's lines are the standard's parts (`stdLines`, the dead-centre line "d of n
  dead-centre"); tiles and axis unchanged. The grade extras' `deadPts` is bullRev 9's share.
- **Intro demo:** stays stopped until one is recorded on bullRev 9 (a bullRev 8 demo would show "+7" dead-centre pops).

## Medians before → after

Skill-band tool, `--rev=now --levels=all --jobs=2`. Before is bullRev 8 on the untouched tree; after is bullRev 9 with
the core full at 112 and the shared dead-centre. Zero scores: none at any level, before or after.

Tuning seeds 0–59 (`--seeds=60`):

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Before (bullRev 8) | 56 | 77 | 103 | 141 | 172 | 181 | 200 |
| After (bullRev 9) | 70 | 95 | 112 | 152 | 181 | 186 | 200 |
| Dart total (both) | 52 | 69 | 82 | 96 | 109 | 112 | 118 |

Fresh seeds 10000–10099 (`--from=10000 --seeds=100`):

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Before (bullRev 8) | 55 | 71 | 104 | 143 | 172 | 181 | 200 |
| After (bullRev 9) | 70 | 90 | 115 | 149 | 178 | 188 | 200 |
| Dart total (both) | 52 | 67 | 82 | 97 | 108 | 113 | 117 |

- Medians rise from each level to the next.
- The gaps at the top:
  - near → elite is 5 (tuning) / 10 (fresh);
  - elite → flawless is 14 / 12.
- The elite bots' dart total is only 3–5 above near-perfect's, so the near → elite gap comes mostly from the
  features.
- Every level scores higher than on bullRev 8 except flawless, which stays at 200. The straight line ends at 112, so
  the lower levels' dart totals are worth more than on bullRev 8's curve.

## Checks

- `scripts/bullseye-standard-check.ts` (~10 s):
  - expansion E9's stored Flightpath runs (every older stamp, bullRev 8 and its stored 200) replay to the same score
    and state;
  - bullRev 9 starts from bullRev 8's state plus `std`, every bullRev 8 log replays on bullRev 9 to bullRev 8's state,
    and the bots throw the same darts on both;
  - 42 bot runs on bullRev 9 (weak → flawless) replay through `replayBullseyeRun` to the claimed score, which equals
    the standard's sum worked out independently, and grade through `gradeAnswer` to the same score, with reveal lines
    that add up;
  - dead-centre and streak points come only from bulls;
  - the dead-centre pops add up to 20 on every seed;
  - rooms deal 9, and the help is right;
  - the best possible run, played and replayed through the server, scores exactly 200 on every tuning (0–59) and
    fresh (10000–10199) seed.
- `scripts/bullseye-best-run.ts`: that best run, played for real (exact launches found from the sim's own aim and
  wind functions).
- `scripts/arcade-standard/bullseye.ts`: the case for arcade-standard-check. Its perfect state is the best run on one
  seed (reachable); it also checks 200, 1, 0, the straight line, older states and the shared dead-centre amounts.
- `scripts/scoring-targets-revs.ts`: `LIFT_REVS.bullseye = [9, 8]`, so checks written for bullRev 8's play
  (expansion-e5-check, expansion-e9-check, arcade-batch5-check, tuning-b-check) keep proving it through `playRevOf`.
