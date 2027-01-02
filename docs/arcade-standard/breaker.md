# Breaker under the arcade scoring standard (brkRev 11)

## brkRev 18 (levels that step up and the launch sooner, 2 Jan 2027: what rooms deal)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). Every level deals **`brkRev 18`** (`BRK_REV_DRILL`): brkRev 17's ball,
paddles, charge, powers, lives and 90 seconds, on walls of its own (`BREAKER18_LEVELS`) and points of its own (`BRK18_SPEC`).
`arcadePreDifficulty` deals 17, which replays as before.

What was wrong: a master averaged 152 on Normal. Their wall was nearly always one to three bricks short, and the launch that
finishes it came only after five seconds with no break.

- **The launch comes sooner**, with more bricks left and after a shorter wait, so the end of a wall is played and not waited for.
- **The walls** have fewer tough bricks on Normal, and on Hard and Expert one and three rows fewer as well, where nobody cleared them.
- **The charged hits** ask for a bigger share of the wall, so standing still under the ball is what tells players apart.
- **On screen:** "Stand still under the ball to charge it" shows from the first launch until the first ball leaves charged, and
  for 20 seconds at most. The paddle fills with gold as it charges, as before.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Rows | 7 | 9 | 10 (was 11) | 10 (was 13) |
| Reinforced, heavy and gold bricks | 8, 2, 1 | 12, 4, 2 (was 14, 5, 2) | 16, 6, 3 (was 20, 8, 3) | 18, 9, 4 (was 26, 12, 4) |
| Bricks left that bring the launch (was 3) | 4 | 6 | 8 | 10 |
| The wait for it (was 5 s) | 2 s | 1 s | 0.75 s | 0.75 s |
| Charged hits full at | 78 % of the wall's hits (50) | 52 % (50) | 68 % (45) | 76 % (40) |

| Part | Points | brkRev 17 |
|---|---|---|
| Bricks (the core) | 90 | 100 |
| Charged hits | 60 | 60 |
| Wall cleared | 25 | 20 |
| Speed | 25, all of it for a clear by 75 s | 20, by 75 s |

**The step between levels.** A good player nearly always fills the bricks and just misses the clear, so their score barely moved from
Normal to Expert while the charged hits asked about the same of every wall. They now ask more as the level rises, and a clear pays less.
Medians over 60 dealt rounds (beginner, good, master): Easy 101, 173, 184.5; Normal 84, 149, 193.5; Hard 55, 140, 179.5; Expert 21, 133,
172.5. Each of Normal's 60 dealt seeds played once: the master beats the good player on 51 (49 with the second pair of hands).

**The proof** (`scripts/breaker18-deal.ts`, `breaker18-check`): 60 seeds a level of its own, each cleared by
`scripts/breaker18-oracle.ts` inside a player's limits (0.25 s to react, 0.15 s between taps, 600 px a second) for exactly 200
through the server replay. The intro demo was recorded on 17, whose walls it shows, so it is off until one is recorded on 18.

## brkRev 17 (the last launch, 26 Dec 2026)

Rooms, practice, rated play and the Daily deal **`brkRev 17`** (`BRK_REV_LAUNCH`, `breakerLaunchGameFor`): brkRev 16's walls,
bricks, ball, paddles, powers, lives and 90 seconds. The outside review (`docs/design/roster-review-dec26/`) found that waiting
under the ball was enough, since plain hits owned 180 of the 200, and that chasing the last brick wears thin. brkRev 16 and
before deal (`breakerPreLaunch` and the earlier pins), replay and score exactly as they did. The new values are the `BRK17_…`
constants in `src/lib/arcade/breaker.ts` and `settle` / `ridePct` in `BREAKER17_LEVELS`.

| Part | Max | How |
|---|---|---|
| Bricks | 100 | the share of the wall's hits taken out |
| Charged hits | 60 | the hits made by a charged ball, on a straight line, full at the level's share of the wall's hits |
| Wall cleared | 20 | every brick gone |
| Speed | 20 | a clear by 75 s pays it all, falling evenly to 0 at the buzzer |

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| The stand that charges a return (`settle`) | 0.6 s (36 ticks) | 0.6 s (36) | 0.47 s (28) | 0.37 s (22) |
| Charged hits full at (`ridePct`) | 50 % of the wall's hits | 50 % | 45 % | 40 % |

- **The charge** asks for more: brkRev 16's 0.35 s came with almost any catch. It is shorter where the ball comes down quicker. It
  also does more: through up to 5 standard bricks (`BRK17_PIERCE`), or the first tougher one broken outright (`BRK17_HARD_HIT`), then
  it is spent. The hits it takes are a part of their own, so the whole wall by plain returns is worth 140 and no more.
- **The last launch:** with `BRK17_LAST` 3 or fewer bricks standing and `BRK17_WAIT_TICKS` 300 (5 s) gone since one last broke, the next
  ball caught by a settled paddle stays on it. The paddle stands; the drag turns the aim (120 px either side of the paddle's middle
  is the full 60 degrees) and letting go (or Space) fires the ball charged. It fires itself after `BRK17_HOLD_TICKS` 150 (2.5 s). The
  clock runs on, other balls play on, and a tap spends no power while a ball is held.
- **One launch a wait.** A miss starts the five seconds again. A launch that hits a brick earns the next still catch another at once:
  waiting out five more seconds after a good shot was most of the dead air left.
- **Nothing to wait for:** the last bricks pay the same however they go, and the clear and its speed are 40 points.
- **Inputs:** the drag and the button brkRev 16 has, in their own ranges. A drag that turns the aim is a drag in the log.
- **On screen:** the signed court. Two lights stand at the paddle's ends while the next still catch will hold the ball, gold once it is
  still enough. A held ball is gold, its ring runs out, and gold beads show the flight the sim would play, to its first bounce and,
  smaller, on to the next (`brk17Flight`, display only).
- **State:** `fin`, `rode`, `dry`, `hold`, `shots` and a ball's `l` exist only here and fold into the checkpoint last, with the aim.
- **The deal:** 120 proved seeds a level (`breakerDealV17.server.ts`, `bun scripts/breaker17-deal.ts`; 1, 12, 18 and 6 tried seeds
  dropped from Easy to Expert), each cleared by `scripts/breaker17-oracle.ts` inside brkRev 16's limits for exactly 200 through the
  server replay, the slowest clear at 71.4 s. 200 hardly ever needs a last launch: one of the 480 runs uses one.
- **Intro demo:** recorded on brkRev 17 (`scripts/staged-demos/games/breaker.ts`): launch, charge, a power, the last launch and its aim.
- **Checks:** breaker-launch-check (breaker16-check keeps brkRev 16). Figures: `bun scripts/breaker-launch-bands.ts --rev=17` and
  `bun scripts/breaker-last-bricks.ts`.

Median scores of the simulated players (24 walls a level), brkRev 16 → 17. "Never still" is the same player with a paddle that keeps
moving:

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless | Good, never still | Flawless, never still | Launch and leave it | Mashing |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 150 → 129 | 170 → 154 | 170 → 158 | 175 → 190 | 177 → 196 | 177 → 200 | 200 → 200 | 132 → 110 | 140 → 94 | 20 → 22 | 25 → 12 |
| Normal | 119 → 95 | 149 → 137 | 158 → 149 | 169 → 158 | 171 → 159 | 171 → 183 | 200 → 200 | 95 → 79 | 107 → 89 | 20 → 23 | 8 → 4 |
| Hard | 64 → 39 | 134 → 134 | 145 → 148 | 155 → 154 | 155 → 154 | 159 → 152 | 200 → 200 | 91 → 65 | 98 → 70 | 20 → 24 | 5 → 2 |
| Expert | 18 → 20 | 54 → 68 | 119 → 128 | 141 → 148 | 147 → 153 | 148 → 150 | 193 → 196 | 63 → 45 | 78 → 60 | 20 → 27 | 2 → 1 |

The elite player clears Easy 12 → 24; Normal 6 → 14; Hard 1 → 2; Expert 0 → 2 of 24. On Hard and Expert the top three players are within a few points of each other,
as they were on brkRev 16.

How long the last three bricks take, played from the same three on both stamps each on a fresh 90 s clock (30 starts; median and 90th
percentile, seconds), and the longest wait for a break on the way:

| Level | Player | brkRev 16 | brkRev 17 | Longest wait, 16 → 17: median | 90th percentile |
|---|---|---|---|---|---|
| Normal | Average | 34.2, 52.9 | 25.9, 48.9 | 20.4 → 12.6 | 35.4 → 32.1 |
| Normal | Good | 28.2, 52.9 | 17.9, 28.3 | 15.0 → 9.5 | 35.7 → 14.5 |
| Normal | Great | 29.6, 54.0 | 17.3, 26.0 | 16.9 → 9.3 | 34.4 → 15.8 |
| Normal | Elite | 20.6, 33.5 | 16.7, 26.2 | 11.4 → 8.4 | 20.2 → 17.5 |
| Hard | Average | 37.6, 59.5 | 24.8, 42.1 | 20.0 → 14.8 | 39.8 → 21.0 |
| Hard | Good | 37.9, 82.8 | 15.9, 37.8 | 24.6 → 9.5 | 57.6 → 23.4 |
| Hard | Great | 28.8, 49.6 | 15.2, 26.6 | 16.7 → 8.8 | 31.4 → 15.4 |
| Hard | Elite | 19.3, 35.0 | 13.2, 17.5 | 8.9 → 8.0 | 19.5 → 11.3 |

## brkRev 16 (22 Dec 2026): charged returns and stored powers

The rules agreed in `docs/gameplay/games/breaker.md`, Stage 1, at every level. Rooms deal **`brkRev 16`** (`BRK_REV_CHARGE`,
`breakerChargeGameFor`), 90 seconds. Every trial number is a `BRK16_…` constant in one block of `src/lib/arcade/breaker.ts`
or a field of `BREAKER16_LEVELS` (`src/lib/arcade/retroLevels.ts`). Gameplay only: the look comes later, and the charge bar,
the hit dots and the stored-power row are plain placeholders.

| Part | Max | How |
|---|---|---|
| Bricks | 180 | the share of the wall's hits taken out (a gold brick is 4, a standard one 1) |
| Wall cleared | 10 | every brick gone |
| Speed | 10 | a clear by 75 s pays it all (`BRK16_SPEED_FULL_S`), falling evenly to 0 at the buzzer |

- **Bricks:** standard, reinforced, heavy and gold take 1, 2, 3 and 4 hits. No brick is indestructible.
- **The charge:** the paddle settled for 0.35 s (`BRK16_SETTLE_TICKS` 21; a drift of `BRK16_SETTLE_PX` 2 px is still
  settled) when the ball lands sends it back charged. It passes through up to 3 standard bricks (`BRK16_PIERCE`), or takes 2
  hits off the first tougher one (`BRK16_HARD_HIT`) and is spent. Moving starts the settle again. Each ball carries its own,
  and each landing sets it afresh.
- **Aim:** `brkAim`, never flatter than 60 degrees from straight up; bricks and walls only mirror a ball, so no loop runs flat.
- **Powers:** two Double Balls (+1 ball), a Triple Ball (up to 3) and a Laser (one hit on the first 4 bricks above the
  paddle) fall from their bricks and are stored, oldest first. A tap (Space) launches a waiting ball first, else uses the
  oldest power that can act; at `BRK16_MAX_BALLS` 3 balls the multi-balls keep their place and are passed over; nothing able
  to act spends nothing. Keys: 2, 3 and L use a Double, a Triple or the Laser. A drag never fires. No Fireball, no shots.
- **The last ball lost:** a life and every stored power (a power still falling stays). The clock runs on; a tap launches the
  next ball, or it goes by itself after 3 s (`BRK16_AUTO_TICKS`). A clear, the last life or the buzzer ends the run.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Rows of nine | 7 | 9 | 11 | 13 |
| Reinforced / heavy / gold | 8 / 2 / 1 | 14 / 5 / 2 | 20 / 8 / 3 | 26 / 12 / 4 |
| Open lanes in the lower half | 2 | 1 | 1 | 0, and the heavy bricks stand low |
| Sliding rows (from the start) | 0 | 1 | 2 | 3 |
| Lives | 5 | 4 | 3 | 2 |
| Paddle | 100 px | 88 | 78 | 70 |
| Ball speed | 88 % | 100 | 110 | 120 |

- **The deal:** 120 proved seeds a level (`breakerDealV16.server.ts`, `bun scripts/breaker16-deal.ts`; 2 tried seeds dropped
  on Expert). breaker16-check replays an oracle run (0.25 s to react, 0.15 s between taps, the paddle at 600 px a second) to
  exactly 200 through the server on every one; the slowest clear is at 74.6 s.
- **Older stamps:** brkRev 1 to 15 replay and score as before; the state's `arc`, `lv16`, `queue`, `settle`, `settleX` and
  `charged` and a ball's `c` exist only here and fold into the checkpoint last. Era pin `breakerPreCharge` deals brkRev 15.
- **Intro demo:** stopped until one is recorded on brkRev 16.

## brkRev 14 (Overcharge, 29 Nov 2026)

Rooms, rated play and the Daily deal **`brkRev 14`** (`BRK_REV_OVERCHARGE`, `breakerOverchargeGameFor`), Joe's decisions of
29 Nov 2026 (lane C, set 2). It is brkRev 13's game exactly at every level (the same proved deals, walls, ball, paddle,
power-ups and lines) with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream
  (`ocWindow` in `src/lib/arcade/overcharge.ts`, the seed salted), inside 25 %–65 % of the 90 s run. The same for every
  player and every level of the seed, and never from how a run is going.
- **Scoring:** every brick destroyed inside the window counts twice towards the Bricks part (`ocExtra`; the part's
  straight line takes bricks + those, still capped at 140, and the total at 200). Wall cleared, Speed and Gold bricks are
  brkRev 13's. The reveal's line reads "75 / 81 bricks (3 in Overcharge)"; the grade stores `ocBricks`.
- **On screen** (the shared game-feel layer, presentation only): a charge haptic and the gold edge building in the last
  1.5 s before it, the steady gold edge, the "2× OVERCHARGE" pill with its draining bar and `shared.overchargeStart`
  during it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`.
- **States** add `oc` (the window) and `ocExtra`, folded into the checkpoint checksum last, so brkRev 13's checksums are
  unchanged. The pin `breakerPreOvercharge` deals brkRev 13 as before.
- **Intro demo:** the live demo (recorded on brkRev 13) keeps replaying on its own stamp with no window; re-recording on
  14 comes in the final pass.
- No score simulations or tuning were made: Joe tunes the numbers later. breaker-overcharge-check proves it.

## brkRev 13 (D5's ladder, 23 Nov 2026): Normal's refit

Rooms, rated play and the Daily deal **`brkRev 13`** (`BRK_REV_LADDER`, `breakerLadderGame`). At Normal it is brkRev
12's game exactly: initClear's 9-row wall of 81 bricks (3 gold), the 84 px paddle, the ball, the power-ups and the two
sliding rows from 30 s and 60 s; the state adds `lad: 1`, folded into the checkpoint checksum last. Only the lines move
(Joe's rule of 23 Nov 2026: each feature's full line at about what the realistic elite takes on three runs in four):

| Part | Max | brkRev 12 | brkRev 13 (Normal) |
|---|---|---|---|
| Bricks | 140 | a straight line on all 81 | a straight line, full at 79 of the 81 (`BRK_V13_CORE_SHORT` 2: the wall and one gold brick) |
| Wall cleared | 10 | on a clear | on a clear |
| Speed | 20 | full with half the clock left (by 45 s) | full by 80 s (`BRK_V13_SPEED_FULL_S`, ten seconds left), then evenly to 0 at the buzzer |
| Gold bricks | 30 | 10 each | 15 each (`BRK_V13_GOLD_EACH`): 2 of the 3 fill it |

The speed line was measured, not taken from the brief's "about a sixth of the clock": the realistic elite's Normal clears
bunch at 74–80 s, so a full line at 75 s left it at 200 on 32 % of 96 proved deals, 80 s on 45 % (Joe's band is 40–60 %).
Normal deals only the seeds whose human-limited flawless run scores 200 (`breakerLevelDeals.server.ts`, below). The pin
`breakerPreLadder` deals brkRev 12 as before (`dealEra.ts`); every older stamp replays and scores exactly as before
(`scripts/fixtures/breaker-ladder-legacy.json.gz`, brkRev 12 at every level and brkRev 11, recorded before any brkRev 13
code by `scripts/breaker-ladder-legacy-record.ts`).

The ladder players (`scripts/d5-ladder-lib.ts`: the skill-band bot at Average and Elite under the human limits) feel the
paddle's width since D5: with the competence fixes and the human limits the bot puts the paddle with a seeded normal error
of its own each catch (`PLACE` in `scripts/arcade-skill-bands/bots/breaker.ts`: sd 16 px average, 6 px elite, none for the
flawless player), the spec's aim-error bot. Without the limits every check plays the bot it was proved with.

## Levels (D5, 23 Nov 2026)

The lever is **the wall's rows**: each level its own wall from brkRev 11's 12-row board, the middle rows (from row 3)
left out to the level's rows (`brkLadderDropRows`; 9 rows is brkRev 12's wall brick for brick), the power bricks lost
with them placed again lower. The table is `BREAKER_LEVELS` (`src/lib/arcade/retroLevels.ts`, on the state as `lv`;
brkRev 12's rounds replay on `BREAKER_LEVELS_V12`); the deal stamps `level`, and every level deals brkRev 13.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Wall | 6 rows (54 bricks), every brick but gold one hit | 9 rows (81), the dealt hits | 11 rows (99), one hit | 12 rows (108, the whole dealt wall), one hit |
| Paddle | 112 px | 84 px | 44 px | 36 px |
| Ball | Normal's | brkRev 12's | Normal's | 110 % |
| Sliding rows | none | 2, from 30 s and 60 s | 2, from the first second | 4, from the first second |
| A lost ball | its 3 s relaunch | its 3 s relaunch | a life: 2 balls, the last ends the run | a life: 2 balls, the last ends the run |
| Lines | Bricks full at 46 of 54; speed full on any clear | 79 of 81; by 80 s | 97 of 99; by 80 s | 106 of 108; by 80 s |
| Gold | 15 each | 15 each | 15 each | 15 each |
| Average (mean) | 118.0 | 105.4 | 81.4 | 70.8 |
| Elite (mean) | 182.5 | 174.8 | 172.4 | 166.0 |
| Elite at 200 | 63 % (60 of 96) | 45 % (43) | 32 % (31) | 22 % (21) |
| Proof | 100 seeds of 208 | 100 of 218 | 100 of 213 | 100 of 168 |

Measured on the recorded ladder (`scripts/fixtures/d5-ladder-breaker.json.gz`, `bun scripts/d5-ladder-record.ts breaker
--deals=96`: 96 real deals a level, each graded by the server). Before (brkRev 12 at every level, the same players, 96
deals): average 117.0 / 99.1 / 92.4 / 64.8, elite 174.5 / 160.7 / 147.7 / 124.1, elite at 200 8 % / 5 % / 4 % / 0 %.

Why the numbers moved from the spec's row:

- **One-hit bricks on Hard and Expert.** With the dealt hits (2–3 on about a third of the bricks) the realistic elite
  cleared the 99- and 108-brick walls in 90 s on only 3–27 % of runs, and a run without a clear can't reach 200 (clear and
  speed need it): Expert stayed at 3–20 % at 200 whatever the paddle, ball or lives. One-hit bricks put the time a clear
  takes back in reach; the rows, the paddle, the sliding rows and the lives make the step.
- **Lives.** A lost ball costs a life on Hard and Expert (2 balls each; Joe's decision 20): 3 on Hard left its average
  player at 99, only 6 under Normal; 2 put it at 81. The HUD's top right shows `BALLS n` (red on the last).
- **Hard's paddle 44 px** (spec 52): at 52 px Hard's elite reached 200 about as often as Normal's.
- **Expert's ball 110 %**: at Normal's speed the elite seldom cleared 108 bricks in time.
- **Per-level lines** (decision 12): Easy's Bricks part full at 46 of 54 and its speed full on any clear (a welcoming
  Easy), Hard and Expert full by 80 s like Normal.

**The proof.** Every level, Normal included, deals only seeds on which the flawless skill-band player held to the human
limits (0.25 s to react, 0.15 s to move) scores exactly 200 through the server's grade: `scripts/breaker-level-deal.ts`
tries the skill-band room seeds in order and keeps 100 a level, writing `src/lib/duel/breakerLevelDeals.server.ts` and the
witness logs `scripts/fixtures/breaker-level-deal-witness.json.gz` (`--check` replays them all and rebuilds the file byte
for byte). `scripts/breaker-ladder-check.ts` (~15 s) proves the legacy fixture, the stamp and pin, Normal's same play and
lines, each level's rules as dealt, the proof and the ladder test.

29 Oct 2026. Batch A of the arcade scoring standard. Rooms and practice deal **`brkRev 11`** (was 10). Play is
brkRev 10's exactly: the same 420 × 784 court, 9 × 12 board, gold bricks (any 4 hits), power-up bricks, the second
double-ball brick, sliding rows and first launch (`initPhone`, then the marker `std: 1`). Only the score changes.
Every older stamp keeps its own scoring and replays exactly as before.

## Parts (total 200)

| Part | Max | Rule |
|---|---|---|
| Bricks (core) | 140 | A straight line on the share of the board's bricks destroyed: `floor(140 × destroyed ÷ 108)`. Every brick counts, the 3 gold bricks and the power-up bricks included (each brick is worth the same, about 1.3). |
| Wall cleared | 10 | Breaking the 105 wall bricks (the last one ends the run, as on every revision; the gold bricks are not needed to clear). Only when cleared. |
| Speed | 20 | Only when cleared: the full 20 with at least half the 90 s left (cleared by 45 s), then falling evenly to 0 at the buzzer: `floor(40 × ticks left ÷ 5400)`. |
| Gold bricks | 30 | Split evenly over the gold bricks dealt: 10 each (3 dealt). |
| Power-up bricks | 0 extra | They are bricks (core), and their effect still helps. |
| Combos | 0 | brkRev 9's combo points and the rising skill-pay scale (`BRK_V9_SKILL_PAY`) are not used on this stamp. |
| Losing the ball | time only | The 3 s relaunch; no points. |

A played run (any input) scores at least 1; a run with no input scores 0; never above 200. A perfect run (every
brick, all 3 gold, the wall cleared by 45 s) is 140 + 10 + 20 + 30 = 200. Gold bricks count in the core as well as in
their own part, so earning the feature never costs core points; because the last wall brick ends the run, the gold
bricks must be broken before the wall is cleared to count.

Code: `BRK_REV_STD`, `breakerStdParts`, `brkStdScore`, `breakerStdBandParts` (reveal lines) and
`BRK_V11_BAND_CURVE` (the core's straight line, 0 → 140 over 0 → 108, read by LIVE_BANDS and the help) in
`src/lib/arcade/breaker.ts`.

## Core target

Breaker has a fixed maximum (all 108 bricks), so the core is full at every brick, not at a measured level. For
reference the near-flawless level's median is 95 of 108 bricks (123 core points) and the elite level's 105.

## Medians, weak → flawless

`bun scripts/arcade-skill-bands.ts breaker --rev=now --levels=all --seeds=30 --jobs=4`, median (p10–p90).

| Revision | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| brkRev 10 (before, main) | 66 (36–103) | 73 (62–144) | 115 (76–179) | 142 (87–185) | 170 (94–189) | 179 (128–188) | 181 (130–192) |
| brkRev 11 (after) | 45 (24–79) | 58 (41–109) | 105 (62–166) | 119 (82–168) | 137 (92–186) | 154 (115–187) | 168 (106–196) |

After: bricks broken (median of 108) 35 / 43 / 80 / 88.5 / 95 / 105 / 107; walls cleared 0 / 0 / 1 / 3 / 7 / 7 / 14 of
30. The medians rise at every level with clear gaps at the top (near 137, elite 154, flawless 168); the flawless bot
reached 200 on 3 of 30 seeds. brkRev 10's knotted curve paid weak and average play far more per brick (66 at 34 bricks);
the straight line pays every brick the same, so ordinary scores come down and the top spreads out.

## Gameplay changes and assumptions

- No gameplay change: brkRev 11 is brkRev 10's board and step. The state adds only `std: 1`, folded into the checkpoint
  checksum last (so brkRev 10's checksums are unchanged).
- Display: the HUD's bricks readout counts every brick (`BRICKS n/108`, what the core counts) and the top right shows
  `GOLD n/3` in place of brkRev 9–10's `SKILL n/50`. The reveal's axis is all 108 bricks with a Gold bricks tile (no
  Best combo tile); its lines are the bricks line and one line for clear, speed and gold. The intro still drops the
  "COMBO ×2" label; the "?" help drops the combo lines and states the four parts and their 200.
- The intro demo stays stopped until one is recorded on brkRev 11 (the HUD differs).
- "Clearing the board" is taken as the wall clear that ends the run on every revision (105 bricks); the gold bricks
  count in the share (they are bricks) and in their own 30.
- The skill-band bot values gold bricks at their fixed 10 and combos at nothing on brkRev 11 (gated on `std`, so every
  older revision's bot plays as before).

## Checks

`scripts/breaker-standard-check.ts` (~5 s): older stamps (unstamped and brkRev 2–10) replay to the score and state
recorded on main (`scripts/fixtures/breaker-standard-legacy.json`, `bun scripts/breaker-standard-legacy.ts <main
checkout>`); brkRev 11 runs (`breaker-standard-runs.json`, `--after`); the dealt stamp; brkRev 10's play on brkRev 11;
every part's rule, the floor of 1 and the cap; the stored flawless run (`breaker-standard-perfect.json`) at 200 with
every part at its maximum. `scripts/arcade-standard/breaker.ts` exports `STANDARD` for the umbrella check.

## Can a player break all 108 bricks? (30 Oct 2026)

Yes. The run ends when every non-gold brick is broken (`stepDeep`: `cleared` = every brick broken or gold); the 3 gold
bricks are never needed for the clear, but any 4 hits break one at any time before it. A player who breaks the gold
before the last wall brick breaks all 108, so the full core (140) and 200 are reachable in real play. The stored perfect
run (`scripts/fixtures/breaker-standard-perfect.json`, seed 301794028) replays through `replayBreakerRun` to 108 of 108,
gold 3 of 3, the wall cleared at 35.3 s, no ball lost: 140 + 10 + 20 + 30 = 200. Bot runs reaching 108 (room seeds 0–29 /
fresh 10000–10029): great 3 / 0, near 6 / 5, elite 5 / 10, flawless 11 / 11; every other clear without 108 left a gold
brick when the last wall brick went. The 108 denominator stays.

Fresh-seed medians (`--from=10000`): weak 49, average 74, good 99, great 126, near 153, elite 166, flawless 182. Flawless
sits under 200 because the bot runs out of time (it looks one ball trip ahead), not because 200 is out of reach; by Joe's
decision (30 Oct 2026) the ceiling, speed and clear rules are not reworked.
