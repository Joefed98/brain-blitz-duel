# Wavefront on the arcade scoring standard (wavRev 12, 29 Oct 2026; wavRev 19, 22 Dec 2026; wavRev 20, 2 Jan 2027)

## wavRev 20 (the signed sizes, and a run that builds, 2 Jan 2027: what rooms deal)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`) and Joe's signed sizes, in one stamp. Every level deals **`wavRev 20`**
(`WAV_REV_BUILD`): wavRev 19's game, controls and attacks, with bodies, levels and points of its own (`FLEET_BODY_20`,
`FLEET20_LEVELS`, `FLEET20_POINTS`). `arcadePreDifficulty` deals 19, which keeps its sizes on screen and replays as before.

**Sizes**, CSS px at 390x844, drawn and hit alike (at 375x667 the whole field is drawn a little smaller):

| | Signed | wavRev 20 | wavRev 19 |
| --- | --- | --- | --- |
| Gold leader | 82 x 68 | 82 x 68 | 48 |
| The player's ship | 66 x 50 | 66 x 50 (hit: 64 x 48) | 54 x 42 |
| Armoured ship | 52 x 45 | 52 x 45 | 48 |
| Plain ship | 48 | 48 (hit: 44) | 48 |
| Between ships | 62 | 62 | 54 |
| Mothership | 390 wide | 390 | 334 |

A formation is as wide as the screen now, so it slides only 16 px before it drops; it drops 9 px a time (12 on Expert) where
wavRev 19's dropped 16 to 24. The places on either side of a leader stay open.

**A run builds.** Each level starts calm and moves to its `late` figures (`FLEET_BUILD`: 0, 40 and 90 per cent for waves one to
three, then all the way).

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Lives | 5 | 4 | 4 | 3 |
| A shot every, s (start → end) | 3.3 → 1.4 | 2.8 → 0.9 | 2.2 → 0.6 | 1.7 → 0.6 |
| An attack every, s | 7.0 → 4.3 | 5.8 → 3.2 | 4.7 → 2.3 | 4.0 → 2.5 |
| Its warning, s | 1.1 → 1.0 | 1.1 → 0.8 | 1.0 → 0.7 | 0.8 → 0.7 |
| Bolt speed, px a tick | 3.6 → 6.3 | 3.7 → 8.3 | 5.1 → 10.2 | 3.5 → 9.8 |
| A barricade's gap, px | 155 → 131 | 155 → 120 | 155 → 112 | 155 → 112 |
| The mothership down by, s, for all the speed points | 57 | 57 | 57 | 58 |
| Hits: leader / cannon / gunship core | 2 / 3 / 6 | 2 / 4 / 6 | 2 / 5 / 6 | 2 / 5 / 8 |
| Hits: generator / weapon / mothership core | 3 / 2 / 8 | 3 / 2 / 8 | 3 / 2 / 8 | 3 / 2 / 12 |

| Part | Points |
| --- | --- |
| Waves (the core) | 20, 20, 15, 10, 10: the share of each wave's hits dealt, 75 |
| Gunship | 5, by the share of its hits dealt |
| Mothership | 20, by the share of its hits dealt |
| Leaders first | 45: 5, 5, 5 and 10 for the leaders of waves one to four, 10 for each of the last two. Each pays by how many of its linked ships still stand when it falls: all of it at six of seven (four of five), nothing at one or none |
| Clean fights | 50: 10 for wave three, 10 for the gunship, 15 and 5 for waves four and five and 10 for the mothership, each for clearing it without losing a life in it |
| Completion speed | 5 at the level's par, falling to 0 at 90 s |

**What the points reward.** Shooting ships pays enough to let a beginner in. What tells players apart is knowing what to shoot
first and seeing a shot in time, so that is where the rest sits. Good hands that ignore the leaders used to lose nothing by it.
The late waves are hard enough to hit a good player about once each and a master seldom; a player who is hit still fights on,
with a life more than before. Nothing is ever taken away: every part is added when it is earned.

**The proof** (`scripts/wavefront20-deal.ts`, `wavefront20-check`): 60 seeds a level of its own, each with a 200-point run through
the server by the player held to human limits, no life lost and every leader shot down first.

**Two pairs of hands.** The deal-proof player used to measure the strengths read a dive's whole path and never misjudged one; it
was too good. It now sees dives only as they drift, watches a few bolts at a time and misreads by a few pixels
(`scripts/arcade-difficulty/players/wavefront.ts`). A second player that shares none of its code
(`scripts/arcade-difficulty/second/wavefront.ts`) plays by feel. The pass is tuned to both.

## wavRev 19 (linked leaders, 22 Dec 2026)

Every level deals **`wavRev 19`** (`WAV_REV_FLEET`, `src/lib/arcade/wavefrontFleet.ts`), built from
`docs/gameplay/games/wavefront.md`: break the formations and defeat the mothership in 90 seconds. The world, the ship, the
controls and the drawing are wavRev 18's; the rules are its own, so wavRev 18 and older are untouched (`wavPreFleet` deals 18).

- **Leaders.** Each of the first four waves has one, the last two; a line joins a leader to its ships. O: its ships stop plain
  bolts. A: each carries a plate worth one more hit. V: they dive together. F: they fire faster. All of it ends with the leader.
- **Attacks** are shown for the level's warning first: a volley (a fan of three), a dive, a barricade (a row of bolts with one
  gap) and a pincer (two dives closing in). Wave one brings volleys and dives, wave two barricades, wave three pincers; waves
  four and five bring all four, more often. The seed draws them in advance; ships already shot down cannot make them.
- **Holding** one second and lifting fires the heavy blast (through three ships, breaking plates, three hits to a boss's part,
  past a shield) and pulses for 0.2 s, 16 px beyond the ship: enemy bolts there turn back for two damage.
- **The saucer** (one in each wave from the second) brings the ships that fill the leader's open column unless it is shot down.
  Then it drops what it shows: Spread (8 volleys) or a one-hit Shield, two of each a run. Neither it nor its ships score.
- **The gunship** (after wave three): two cannons and a core that opens 70 of every 120 ticks. **The mothership** (after wave
  five): escorts and two generators, then four weapons, then the core. A core's fall takes what is left of its ship.
- **A hit** costs a life and never points, then 1.5 s of protection. A ship diving into the player flies on.
- **The end:** the mothership's fall, a formation at the ship's line, the last life or the clock.

| Part | Points |
| --- | --- |
| Waves (the core) | 20, 25, 30, 35, 40: the share of each wave's hits dealt, 150 |
| Gunship | 20, by the share of its hits dealt |
| Mothership | 20, by the share of its hits dealt |
| Completion speed (the mothership down) | 10 at the level's par, falling to 0 at 90 s |

No Overcharge, no saucer, reinforcement, weak-point or reflection points, no piercing pickup, no charge for a life, no ghosts.

**Trial numbers** are all in `src/lib/arcade/wavefrontFleetTuning.ts` (`FLEET_LEVELS`, `FLEET_TUNING`, `FLEET_FORMS`): lives
4/3/3/2, the pace of shots and attacks, the warning (0.9/0.75/0.67/0.6 s), the hits of leaders and parts, the par
(66/70/74/76 s) and the 0.2 s deflection window, which the page asks to be tried on a phone before threats are added.

**The proof** (`scripts/wavefront19-deal.ts`, `wavefront19-check`). Rooms deal 60 seeds a level. On each, a player that sees a
bolt, a dive or a warning only 250 ms after it appears, moves at most 6 px a tick (what the arrow keys give), decides every
150 ms and lifts and touches again to charge scores exactly 200 through the server's replay without losing a life. No seed tried
was refused.

**States** add `fleet`, folded into the checkpoint checksum last. The intro demo needs a new recording (older demos play the
older rules).

## wavRev 17 (Overcharge, stage 12 O1, 3 Dec 2026)

Rooms, practice, rated play and the Daily deal **`wavRev 17`** (`WAV_REV_OVERCHARGE`), Joe's rule for Overcharge (a new stamp per
game, older rounds replay exactly, no score-band tuning). It is wavRev 16's game exactly at every level (the same proved deals, formation, fire and full lines),
on exactly the seed wavRev 16 dealt, with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every core unit won inside the window (ships, armour hits, 15 a wave cleared, the gunship's hit points; `wavStdUnits`) counts twice towards the core (`ocExtra`; the core's straight line takes the units + those, still capped at 150, and the total at 200). The boss, the kill time, saucers, weak points and the lives are wavRev 16's. The reveal's line ends "(40 more in Overcharge)". A good player's core is often already full at wavRev 16, so the window then adds nothing: no tuning here, Joe tunes the numbers later.
- **Built** by the shared wrapper `withOvercharge(game, units)` (overcharge.ts): the game before it, plus the window on the
  state and the units won inside it counted once more.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`. The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, folded into the checkpoint checksum last, so every older stamp's checksums are
  unchanged. The pin `wavPreOvercharge` deals wavRev 16 as before.
- **Intro demo:** a demo recorded on wavRev 16 or 17 plays; re-recording comes in the final pass.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o1-check proves it.

## Levels (D5, 23 Nov 2026)

Folded into the unshipped **wavRev 16** (no round was ever dealt on it; no new stamp number), with Normal's scoring refit
(Joe's rule of 23 Nov 2026 and his approval of the refit: the wider formation had dropped the realistic elite's 200s from
21 % to 0 %). The spec's lever (`docs/polish-plan-final/difficulty-spec.md` "### Wavefront"): **the enemy bolts in the
air**. wavRev 15 keeps its own table (`WAVEFRONT_LEVELS`) and every older round replays and scores exactly as before
(`scripts/fixtures/d5-levels-legacy.json.gz`, `wavefront-wide-legacy.json.gz`).

**Normal's scoring** (`WAVEFRONT_STD_WIDE`, `WAV_V16_SAUCERS_FULL`, `WAV_V16_WEAK_FULL`): the saucers part (20) is full at
**4 of the 5** saucers a run flies (5 a saucer), the cannons and weak points part (10) at **5 of the 6** (2 each); the
core (150 at 294 units), the boss's two parts and the lives are wavRev 15's. Play is unchanged: the Normal-play legacy
fixture (`scripts/fixtures/wavefront-ladder-legacy.json.gz`, 100 runs recorded before the refit) replays to the same final
state; only scores move, never down.

**The levels** (`WAVEFRONT_LEVELS_WIDE` in `src/lib/arcade/retroLevels.ts`, read from the run's state `lv`; the registry
mirrors it; the sim's fire table is `wavWideVolley` / `wavWideLv` in `src/lib/arcade/wavefront.ts`):

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Bolts a volley | 1 for the whole run | 1, two from wave 3 on one volley in three | **2** from wave 1, 3 from wave 3 | **3** from wave 1, 4 from wave 3 |
| Bolts in the air at most (the boss's included) | 4 | 10 | 14 | 18 |
| Divers | none | from wave 3, two at once from wave 4 | from wave 2, two from wave 3 | from wave 1, two from wave 2 |
| Lives | 4 | 3 | 3 | 2 |
| Bolt speed, boss hit points, boss kill time | 80 %, 80 %, 24 s | 100 %, 100 %, 20 s | as Normal | as Normal |
| Saucers full at / weak points full at | 3 / 4 | 4 / 5 | 4 / 5 | 4 / 4 |
| First seconds | a single slow bolt at a time, four lives | | bolts fall in pairs from the first volley | triple volleys, a ship diving within seconds, two lives |

Each volley's bolts come from different columns of the formation's lowest two rows; a level's divers start on its own
wave (160 ticks between dives on the first, 20 fewer each wave after, never under 100). The spec's "three from wave 3" is
every volley (`upOdds` 1): tried on Hard with Normal's one volley in three (`upOdds` 3), 48 deals left the average
player at 158 against 155 with every volley, too close to Normal's 161 for a step (the bots dodge pairs easily).

**The proof.** Each level deals from its own list (`src/lib/duel/wavefrontDealV16.server.ts`, built by
`bun scripts/wavefront-wide-deal.ts [--level=…] [--check]`; witnesses `scripts/fixtures/wavefront-wide-deal-witness.json.gz`):
a seed is kept at a level only when the skill-band flawless player **held to the human limits** (0.25 s to react, 0.15 s
to move; its saucer reaction only ever later, by one of the jitter ticks) scores exactly 200 through the server replay at
that level, unflagged. 100 seeds a level: Normal 100 of 101 candidates, Easy 100 of 100, Hard 100 of 104, Expert 100 of
106.

**Measured** (the D5 ladder, `bun scripts/d5-ladder-record.ts wavefront --deals=96`, both players held to HUMAN_LIMITS,
real deals graded by the server; `scripts/fixtures/d5-ladder-wavefront.json.gz`):

| Level | Average before → after | Elite before → after | Elite at 200, before → after |
|---|---|---|---|
| Easy | 171.4 → **182.7** | 191.9 → **198.2** | 4 % → **71 %** |
| Normal | 159.0 → **166.6** | 192.2 → **194.5** | 5 % → **41 %** |
| Hard | 152.4 → **150.6** | 190.6 → **194.1** | 6 % → **32 %** |
| Expert | 126.4 → **136.7** | 185.1 → **182.4** | 3 % → **26 %** |

"Before" is wavRev 16 as first built (wavRev 15's levels, the old lines, the first deal). Joe's ladder test passes: the
average player steps down 16, 16 and 14 points; the elite reaches 200 on 71 %, 41 %, 32 % and 26 % of runs. The spec's
average targets (Hard 55–75, Expert 25–45) are far below what the bots score here: they dodge every bolt they have seen
for a reaction, so the extra bolts cost the average player time (slower clears, fewer boss kills: 57 %, 28 %, 19 % of
runs at Normal, Hard, Expert) more than lives.

`scripts/wavefront-ladder-check.ts` proves it all (Normal's play, the older stamps, the rules on every tick, the lines,
the deals and witnesses, the recorded ladder and a live sample of it, the lever picture). **The intro demo needs
recording on wavRev 16** (as before; only a wavRev 16 demo plays).

## wavRev 16 (D5, 22 Nov 2026): the wider formation

Joe's approval of 20 Nov 2026 (earlier plan C1.6, `docs/polish-plan-final/earlier-plan.md`; plan section 8.2). wavRev 15's
world, waves, bosses, charged shot, larger hit cells, levels (`WAVEFRONT_LEVELS`; since 23 Nov 2026 its own, "Levels" above), parts and scoring (Normal refit since 23 Nov 2026) exactly,
with the formation spread wider so it fills more of the 390 px sky (`WAV_REV_WIDE`, `src/lib/arcade/wavefront.ts`):

- **Wave 1's grid** sits on a 52 px column pitch (`WAV_V16_PITCH_X`, was 44): 288 px wide instead of 248, centred
  (`WAV_V16_START_X` 51). Rows (36 px) unchanged.
- **Waves 2–5's shapes** (`WAV_FORMS_W`, with their six escorts `WAV_FORMS_XW`): every outline ship spread about the
  shape's centre until the shape is 326 px wide (`WAV_V16_FORM_W`; was 306, 288, 290 and 306), rows unchanged; the armour
  core keeps its 44 px spacing (so the warship is drawn over its cells exactly as before) and its centre moves by the same
  spread. No two cells overlap that did not already.
- **Everything that places a ship follows**, because it all reads the state's geometry (`wavShapeBox`, `wavForm`,
  `wavPitchX`): the hit boxes, the divers' starts and returns, the march's wall limits, enemy fire's columns and each
  wave's centring. The gunship and the mothership are centred on the world and move as before. States add `wide: 1`,
  folded into the checkpoint checksum last; every older revision plays, replays and scores exactly as before.
- **The art** follows with no renderer change: each hull is drawn on its own `wavShapeBox`, 4 px past the cell (inside
  the 3 px larger hit box plus the bounds rule's 2 px), and the renderer's own copy of the 44 px pitch is used only for
  the armour warship, whose spacing stays 44 (the renderer only gained wavRev 16's art game, `wavefrontArtGameFor`).

**Why 326 px, not the pitch's 52 / 44.** The plan's first recipe spread the shapes by the grid's own 52 / 44 (336–356 px).
That leaves the march 18 px of room on waves 2 and 5, so the formation drops a row at every second step and comes down
three to four times as fast. Measured with `bun scripts/wavefront-wide-variants.ts` (the skill-band bots held to
HUMAN_LIMITS, the deal builder's first candidate seeds; "reached" = runs the formation ended by reaching the ship's line):

| Players held to the limits | wavRev 15 | wider grid only | wavRev 16 (326 px) | 52 / 44 spread (336–356 px) |
|---|---|---|---|---|
| Average, Normal (60 seeds): mean, reached | 166.8, 0 | 167.2, 0 | 163.5, 0 | 151.1, 10 of 60 |
| Average, Hard (60 seeds): mean, reached | 157.3, 0 | 159.8, 0 | 149.5, 0 | 133.4, 17 of 60 |
| Normal, flawless (12 seeds × 8 jitters): mean, reached, at 200 | 194.3, 0, 21 | 194.7, 0, 31 | 193.6, 0, 14 | 173.8, 38, 4 |

326 px keeps 48 px of march, six 8 px steps a pass.

**The deal** (`src/lib/duel/wavefrontDealV16.server.ts`, built by `bun scripts/wavefront-wide-deal.ts [--check]`;
witnesses `scripts/fixtures/wavefront-wide-deal-witness.json.gz`; wavRev 15's `WAV_DEAL` untouched): a seed is dealt only
when, at Easy, Expert, Normal and Hard, a witness scores exactly 200 through the server replay, unflagged, and every
witness is the skill-band flawless player **held to the human limits** (`new Human("wavefront", seed, "perfect",
HUMAN_LIMITS)`, 0.25 s to react, 0.15 s to move, the Oct 2026 fixes on), its saucer reaction delayed by one of today's
jitter ticks (0–50) until one does. 100 of the first 397 candidates (the skill-band room seeds n = 0–59, then from
10000) were kept; the 297 left out first failed at Easy 181, Expert 71, Normal 24 and Hard 21 (Easy's boss, at 80 % of
its hit points, falls before the last cannon or saucer is taken more often). The wider formation halves the yield: on
the same first 100 candidates and the same human-limited search, wavRev 15 keeps 47 and wavRev 16 22 (a saucer is
harder to reach past ships spread across more of the sky). The wavRev 15 deal (100 of 212) was built without the limits.

**Pins.** `wavPreWide` (`DEAL_PINS`, `pinWavPreWide`) deals wavRev 15 from `WAV_DEAL` exactly as before; `preRetro` still
deals wavRev 13.

**Measured** (`bun scripts/d5-ladder.ts wavefront --deals=24`, real deals graded by the server, both players held to
HUMAN_LIMITS; at200 = the share of runs at 200):

| Level | Player | Before (wavRev 15, `WAV_DEAL`) | After (wavRev 16, `WAV_DEAL_V16`) |
|---|---|---|---|
| Easy | Average | avg 172.0, median 175, best 189, at200 0 %, boss killed 83 % | avg 169.5, median 168, best 185, at200 0 %, boss killed 67 % |
| Easy | Elite | avg 193.4, median 194, best 200, at200 13 % | avg 193.1, median 192, best 200, at200 8 % |
| Normal | Average | avg 169.3, median 173, best 185, at200 0 %, boss killed 75 % | avg 159.0, median 156, best 187, at200 0 %, boss killed 38 % |
| Normal | Elite | avg 195.3, median 196, best 200, at200 21 % | avg 193.4, median 194, best 198, at200 0 % |
| Hard | Average | avg 164.3, median 170, best 183, at200 0 %, boss killed 58 % | avg 151.0, median 143, best 185, at200 0 %, boss killed 29 % |
| Hard | Elite | avg 193.5, median 194, best 200, at200 8 % | avg 189.7, median 191, best 200, at200 4 % |
| Expert | Average | avg 149.0, median 140, best 183, at200 0 %, boss killed 29 % | avg 125.7, median 118, best 182, at200 0 %, boss killed 8 % |
| Expert | Elite | avg 192.7, median 194, best 200, at200 17 % | avg 182.5, median 190, best 200, at200 4 % |

The two columns are different seeds (each stamp's own deal). On the same 24 wavRev 16 deals, played as wavRev 15, as
wavRev 16 with only the wider grid, and as wavRev 16 (averages; scratch measurement with the ladder's players):

| Level | Player | wavRev 15 | wider grid only | wavRev 16 |
|---|---|---|---|---|
| Normal | Average | 164.9 | 167.1 | 159.0 |
| Normal | Elite | 194.9 | 193.2 | 193.4 |
| Hard | Average | 156.3 | 156.5 | 151.0 |
| Hard | Elite | 193.0 | 193.3 | 189.7 |
| Expert | Average | 134.5 | 128.3 | 125.7 |
| Expert | Elite | 189.2 | 191.4 | 182.5 |

So the wider grid alone costs little (Average −6 to +2, Elite −2 to +2); with the wider shapes the Average player loses 5
to 9 points and the Elite 1.5 to 7 against wavRev 15 (slower clears: bolts pass between ships spread further apart, so
fewer bosses fall in the 90 s). The levels' tables are unchanged; tune them on this Normal.

**Proofs.** `scripts/wavefront-wide-check.ts`: wavRev 15 (every level), 14 and 13 runs recorded before the change
(`scripts/fixtures/wavefront-wide-legacy.json.gz`, `bun scripts/wavefront-wide-legacy-record.ts`) replay to their recorded
score and final state; the stamp and pins; the geometry (the grid, each shape's rule and width, no new overlap, the
escorts, the march's room, no ship drawn or hit outside the world on any tick of runs at every level, each ship's drawing
on its hit box); the deal file rebuilt from its witnesses, every witness at 200 at every level and re-played as the
human-limited player's own log; 2,000 deals on proved seeds; the parts' 200 and a witness through `gradeAnswer` on a
dealt puzzle. **The intro demo needs re-recording on wavRev 16** (only a wavRev 16 demo plays now).

## wavRev 15 (the Retro overhaul, stage 3, 16 Nov 2026): larger hit cells

wavRev 14's world, waves, bosses, charged shot, parts and scoring exactly, with each ship's hit box reaching
`WAV_V15_HIT_PAD` (3 px) further on every side (34 px where the cell is 28), formation and divers; the hull is drawn 4 px
past the cell (`WAV_V15_HULL_BLEED`), inside the bounds rule. The flawless bot still reaches 200 (4 recorded runs,
scripts/fixtures/wavefront-big-runs.json.gz, `bun scripts/wavefront-big-record.ts`), but on fewer seeds than wavRev 14:
its bolts now meet ships first more often, so a saucer can pass unhit. So rooms deal wavRev 15 only on proved seeds
(`WAV_DEAL`, `wavefrontDeal.server.ts`, `bun scripts/wavefront-big-deal.ts [--check]`): each has a stored witness scoring
exactly 200 through the server replay at Normal, Easy, Hard and Expert (wavefront-deal-check). Levels: lives, enemy bolts'
speed, the final boss's hit points and the kill time (Expert 16 s, as Hard). States add `big: 1` (checksum, last). Rooms
deal it (preRetro: wavRev 13 on the room seed). The wider formation followed in wavRev 16 (above).

Rooms and practice deal **wavRev 12**. Play is wavRev 11's exactly (Joe's phone notes: carriers, saucer lasers, no
streak, the mothership only after wave 5): a wavRev 11 log steps tick for tick on wavRev 12 with every checkpoint the
same (wavefront-phone-check). Only the scoring changed. States add `std: 1` and `coresHit` (which bosses' open cores
were hit), both outside the checkpoint checksum. wavRev 11 and every older round replay and score exactly as before.

Code: `WAV_REV_STD`, `WAVEFRONT_STD`, `wavStdScore`, `wavefrontStdParts` and `WAV_V12_BAND_CURVE` in
`src/lib/arcade/wavefront.ts`, built on `src/lib/arcade/arcadeStandard.ts`.

## The parts (total 200)

| Part | Max | How it counts |
|---|---|---|
| Ships, hits and waves (core) | 150 | Units: each ship shot 1, each armour hit 1, each gunship hit point 1, each cleared wave 15 (the gunship counts as a wave). A straight line, `stdLine(150, units, 294)`: about 0.51 a unit, full at 294. |
| Boss destroyed | 10 | The mothership destroyed. |
| Boss speed | 10 | Only with the mothership destroyed: full within 20 s of its arrival (`bossAt`), 0 at 40 s, a straight line between (`stdSpeed(10, fight, 1200, 2400)`). |
| Saucers | 20 | 4 a saucer, of the 5 a run flies. |
| Cannons and weak points | 10 | Equal shares of 6: each of the 4 cannons destroyed (two on the gunship, two on the mothership) and each boss's open core hit at least once (2). `stdLine(10, taken, 6)`. |
| Power-ups | 0 | Spread, shield and the laser pay nothing (they still help). |
| Lives | −5 each | Each life lost costs 5. The total is clamped to 1–200 for anyone who plays; no input scores 0. |

150 + 10 + 10 + 20 + 10 = 200.

## The core's fixed maximum (294)

The waves are deterministic: five formation waves of 36 ships each (`WAV_X_SHAPES`), waves 2–5 with an armoured piece
whose cells are not ships but whose hits count (`WAV_ARMOUR_BY_WAVE`: 4/6, 6/8, 8/10, 10/12 cells/hits, so 28 cells
and 36 hits), six cleared waves (five formations and the gunship) at 15, and the gunship's 16 hit points:
180 − 28 + 36 + 90 + 16 = **294**, which is `WAV_PAR_X − WAV_X_BOSS_HP` (wavRev 10's perfect base less the mothership's
36 hit points). The mothership's hit points are not core units; destroying it is its own part. wavefront-phone-check
derives the figure from the wave tables and checks that every recorded perfect run holds exactly 294 units on the tick
the mothership arrives and still 294 at the end. A ship that rams you is not shot, so it is never counted.

## Assumptions where the brief left room

- **Five saucers, not six.** A saucer flies every 15 s while the 90 s clock runs (`SAUCER_EVERY`, `tick < runTicks`):
  at 15, 30, 45, 60 and 75 s, so 5 (`WAV_X_SAUCERS`). They are 4 each. wavefront-phone-check proves that every run
  flies exactly the saucers due by its end tick, all 5 for any run that lasts the 90 s.
- **Saucers after a quick kill.** Destroying the mothership ends the run, so a fast finish could never meet the
  saucers still to come. A run that ends with the boss destroyed is credited the saucers its clock had not yet flown
  (`wavStdSaucers`). A missed saucer still costs 4. A run lost or timed out gets no credit. Without the credit the
  speed part would cost saucer points, and a perfect run would have to wait for the 75 s saucer.
- **Weak points.** The brief's "cannons and weak points" is read as the bosses' six weak points: four cannons, and
  each boss's open core, which counts once when hit at least once (`coresHit` bits 1 = gunship, 2 = mothership).
  Precision (`precise`) pays nothing on wavRev 12.
- **The gunship's hit points are core units** (they were base units on wavRev 10 and 11 and come before the boss);
  the mothership's are not.
- The help and intro: the "?" SCORE line states every part with its maximum and that they total 200 (`liveBandHelp`
  plus `stdFeaturesHelp`). The "how" lines no longer mention skill points or precision. The intro line is "Ships,
  hits, waves, a fast boss kill, saucers, cannons, cores; a lost life −5. Total 200." (at most 90 characters).
- Intro demo: the play HUD shows the run's score, so only a demo recorded on wavRev 12 plays (none is recorded yet).
  This follows flipRev 9.

## Bots (skill-band tool, wavRev 12 only)

On wavRev 11's bots the core was already full from the average level up (median 294 units), so near-perfect, elite and
flawless bunched at 189–191. They were never planning for the parts that now pay. The bot
(`scripts/arcade-skill-bands/bots/wavefront.ts`) now plans these parts, on `seen.std` states only, so every older
revision's recorded and pinned runs are unchanged. The chance of each rises with the level:

- cannons first on a boss (`STD_CANNON_FIRST`), switching to the other cannon when the bolts already in flight will
  finish the current one;
- then one open-core hit, standing clear of the boss while its core is shut (`STD_CORE_WAIT`);
- a saucer before a falling power-up (`STD_SAUCER_FIRST`);
- with the clock short for what is left of the mothership, the kill first.

## Measured (after)

`bun scripts/arcade-skill-bands.ts wavefront --rev=now --levels=all --seeds=30 --jobs=1`, wavRev 12, fixed bots:

| Level | Median | p10–p90 |
|---|---|---|
| Weak | 136 | 108–158 |
| Average | 155 | 130–175 |
| Good | 173 | 159–185 |
| Great | 186 | 169–191 |
| Near-perfect | 191 | 187–196 |
| Elite | 194 | 188–198 |
| Flawless | 196 | 192–200 |

The medians rise at every level. The top gaps are small (191 → 194 → 196) because the core is full from the average
level up. Above that, only the 50 feature points separate players, and the flawless bot loses most of its remaining
points on saucers that a formation column blocks. Before the bot's wavRev 12 planning, near-perfect, elite and flawless
were 191, 189 and 191.

The core target is the fixed maximum (294 units, everything before the boss), not a measured median. The near-perfect
median of core units is also 294.

## Proofs

- `bun scripts/arcade-standard-check.ts wavefront` covers the sum (200) and dealing. It checks four recorded flawless
  runs scoring 200 through the server replay (`scripts/fixtures/wavefront-std-runs.json.gz`, from
  `bun scripts/wavefront-std-record.ts`, each checked clean: 3 lives, all cannons and cores, the kill within 20 s) and
  a built full state. It also checks that played runs score at least 1 and idle runs 0, and the help.
- `bun scripts/wavefront-phone-check.ts`:
  - wavRev 11 logs step tick for tick on wavRev 12;
  - the 294 derivation;
  - five saucers a run;
  - every part's rule on built states;
  - the core bits;
  - random drags score 1–25.
- `arcade-self-replay-check` has an appended `wavefront/std` entry.

## The enemy ships restyled (3 Nov 2026, display only, every revision, no stamp)

Joe's mockups ("Wavefront ships: A + B combined", with the three directions board): every enemy ship, the boss and the
UFO in **gunmetal steel** with **magenta neon edge lights**, **orange furnace seams**, **side cannons** and **fire exhaust
with a blue-hot core**, mixing direction A's sleek darts and fighters with direction B's heavier, blockier warships.
Each type has its own silhouette (`src/lib/arcade/wavefront.renderer.ts`):

| Kind | Name | Look |
|---|---|---|
| 0 | Dart | a sleek arrowhead scout: swept wings, magenta leading edges, a cyan cockpit, twin exhausts |
| 1 | Raptor | a fighter: a narrow body on broad wings, magenta-tipped wingtip cannons, orange seams, twin exhausts |
| 2 | Bulwark | a blocky heavy: a furnace grid of orange seams, side cannons, a glowing furnace core, three exhausts |
| armoured ship | — | a gunmetal warship, orange-seamed plates (one a hit point), the furnace glowing through lost plates |
| boss | Leviathan | a broad warship with a row of exhausts, a furnace grid, magenta lower edges, gun pods and a glowing magenta-white weak core (wavRev 10+: the iris opens magenta-white) |
| saucer | UFO | a gunmetal disc, a blue-hot glass dome, a furnace band underneath and chasing magenta rim lights |

The hit boxes are unchanged (no stamp, no band change): every hull still fills its 28 px cell, the exhaust burning in
the cell's top fifth and the hull below it (`drawExhaust`), the armoured ship and boss inside their boxes (clipped), the
UFO inside the saucer's hit box. A ship's colour picks its steel (light, mid or dark gunmetal) and the 3-in-16 tints
(maroon, navy, dark red) stay (`wavHullTint`). `scripts/wavefront-ships-check.ts` proves the hulls and the UFO on their
boxes and three distinct silhouettes. The tile shows a Dart, a Bulwark and a Raptor in formation over the fighter's beam.

## wavRev 13: progress made always counts (Nov 2026, the scoring audit)

`docs/audit-nov-2026/scoring.md` issue 2: a slow sweep that shot 30 ships (core 15) and lost all three lives (−15) scored
1. wavRev 13 (`WAV_REV_KEEP`) is wavRev 12's play and parts exactly (states add `keep: 1` outside the checksum), with the
lives' cost changed: the life that ends the run is not charged (only lives lost before it cost 5), and lives never take
more than half the ships, hits and waves points.

| Level | Weak | Average | Good | Great | Near | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| wavRev 12 | 137 (108–159) | 155 (130–177) | 173 | 186 | 191 | 194 | 196 (192–200) |
| wavRev 13 | 140 (113–159) | 155 (135–177) | 173 | 186 | 191 | 194 | 196 (192–200) |

The bots rarely lose lives, so the medians barely move; the change matters for short runs (weak minimum 56 → 61). Issue 11
(Wavefront's compressed bands) is not part of this change. Proofs: scoring-audit-arcade-check, arcade-standard-check.

The table's medians (p10–p90) are 30 room seeds, measured with `bun scripts/arcade-skill-bands.ts cross wavefront burst skyline slice --rev=now --seeds=30 --levels=all` on main and on this branch.
