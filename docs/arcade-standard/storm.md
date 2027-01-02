# The Storm (`storm`, `stormRev` 4), a Joulz game

## stormRev 4 (storms that start kindly, 2 Jan 2027: what is dealt)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). On stormRev 3 a good player was out early on every level and even a master could
not reach the top of Hard and Expert. **`stormRev 4`** keeps the three storms, the spark, the threats and their warnings:

- **More hits a storm:** four on Easy, three on Normal and Hard, two on Expert (they were 3, 2, 2 and 1).
- **Each storm starts calmer and builds:** the first has the gentlest opening and the last runs hardest, further apart at each level
  (`STORM_THREE_V4` in `stormLevels.ts`).
- **Score:** Survived 80 (was 90) and Gold cells 90. Untouched is 30 (was 20) for being in at the end of the last storm, less 6 for each hit taken,
  so a hit costs a little and a clean run still pays most.
- **The deal**: 120 new seeds a level (`stormDealV4.server.ts`, `bun scripts/storm-three-deal.ts --rev=4`), each taken to exactly 200 by the
  oracle through the server's replay (`arcade-difficulty-check storm --full`).
- `arcadePreDifficulty` deals stormRev 3. Rounds on the stamps before replay and grade as before.

## stormRev 3 (26 Dec 2026): three storms

Rooms, practice, rated play and the Daily dealt **`stormRev 3`** (`STORM_REV_THREE`, `src/lib/arcade/storm.ts`). The outside
review (`docs/design/roster-review-dec26/`, Joe's call: "split into three scored storms with a shared respawn every 30 s")
found that survival paid 140 before a cell mattered, that the safe way faded into routine, and that an early loss left a
player watching for much of the 90 s. stormRev 2 and 1 deal (`stormPreThree`, `joulzPreDec22`), replay and score exactly as they
did. The spark, its speed, the cover after a hit, the threats' shapes and their warnings are untouched. The new values are in
`STORM_THREE` (`stormLevels.ts`) and `STORM_THREE_*`.

- **Three storms of 30 s.** Each has its own lead, in an order the seed picks: lightning (lanes and columns), rings (closing
  rings and shockwaves) or walls (walls and sweeps). From 10 s in, the other kinds join. Each storm builds from calm to fierce,
  and starts and ends stronger than the one before.
- **The shared return.** Every storm has its own hits. The last one puts you out of that storm only: the spark is gone, and lasts
  and collects nothing. On the storm's last tick (0:30 and 1:00, the same tick in every player's round) everyone out stands at the
  start place with 1.3 s of cover, and everybody's hits are full, survivors' too. The arena is empty for the last 0.8 s of a storm
  and the first 1.4 s of the next. Out of the third storm the run ends.
- **Gold in the way.** Thirty cells, ten a storm: two in the calm, then eight on ground a strike is about to hit. A cell
  comes with that strike's warning and burns as it lands: one alone, a pair, a fork (a pair in one place and a single in another
  at the same moment) and a last pair in the fiercest part. The fork is the choice: a strong player links both, a careful one
  picks.

| Part | Max | How |
|---|---|---|
| Survived (core) | 90 | a straight line of ticks lasted, 30 for each storm |
| Gold cells | 90 | 3 for each of the 30 dealt |
| Untouched | 20 | outlast all three storms with no hit |

| Level | Hits a storm | Strength at the start and end of each storm (0 the first rules' STORM 1, 1000 its STORM 5) | A strike cell lives at least |
|---|---|---|---|
| Easy | 3 | 0 to 450, 200 to 700, 400 to 1000 | 0.9 s |
| Normal | 2 | 0 to 500, 250 to 750, 450 to 1000 | 0.9 s |
| Hard | 2 | 100 to 600, 300 to 800, 500 to 1000 | 0.8 s |
| Expert | 1 | 100 to 600, 300 to 800, 500 to 1000 | 0.7 s |

- **Places** (`roundRank.ts`, `placeFact.server.ts`): there is no last player standing now, so a round places on the score, then
  the longer time survived over the three storms, then a draw. stormRev 2's rounds still place on survival first.
- **On screen:** three short bars between the lives and the players still in: the past storms full, this one filling, the next dim,
  with its name ("Storm 2 of 3") under them for its first 1.8 s. Struck out, the spark breaks as at a loss while the storm goes on
  behind it, and a gold ring at the start place closes over the seconds left. At the return the lives, the bar and one gold ring
  light together. "N alive" counts who is in now, so it falls and fills again.
- **The other sparks:** a spark that is out sends the mark that bursts it, and comes back on every screen with its next place. A
  round never ends early while anyone can still come back: the run only ends out of the third storm, or at 90 s.
- **The deal** (`scripts/storm-three-deal.ts`, `src/lib/duel/stormThreeDeal.server.ts`, 120 seeds a level): each proved by the
  oracle to take all thirty cells untouched for exactly 200 through the server's replay. The oracle plays one storm at a time and
  sees no threat before a person could react to it.
- **Checks:** storm-three-check (storm-check keeps stormRev 1 and 2).

Median scores of the simulated players (the first 14 dealt seeds a level; seconds lasted and gold cells in brackets), with
stormRev 2's under them (12 seeds):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Good, never for gold | Elite, never for gold | Left alone |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 71 (41 s, 10) | 124 (64, 18) | 166 (85, 27) | 177 (90, 28) | 197 (90, 29) | 180 (90, 30) | 93 (90, 1) | 113 (90, 1) | 41 (41, 0) |
| Normal | 47 (27, 7) | 70 (40, 11) | 127 (66, 20) | 142 (74, 22) | 177 (90, 29) | 177 (90, 29) | 77 (74, 1) | 110 (90, 0) | 26 (26, 0) |
| Hard | 42 (24, 6) | 60 (34, 8) | 99 (56, 15) | 138 (72, 23) | 162 (84, 26) | 174 (90, 28) | 72 (68, 1) | 96 (90, 1) | 22 (22, 0) |
| Expert | 16 (11, 2) | 26 (16, 4) | 54 (29, 9) | 72 (36, 12) | 134 (68, 23) | 138 (73, 22) | 45 (45, 0) | 85 (85, 1) | 13 (11, 0) |
| stormRev 2: Easy | 51 | 59 | 92 | 126 | 180 | 180 | | | 32 |
| stormRev 2: Normal | 34 | 41 | 78 | 80 | 132 | 180 | | | 19 |
| stormRev 2: Hard | 25 | 43 | 60 | 59 | 141 | 180 | | | 16 |
| stormRev 2: Expert | 14 | 27 | 25 | 55 | 62 | 108 | | | 10 |

Hiding through all three storms is worth 110, and a little more when a cell happens to lie on the way. "Left alone" is one touch and
then nothing; a phone never touched scores 0. Bands: `bun scripts/storm-bands.ts --rev=3 --seeds=14` (`--hide` for never for gold,
`--skills=idle` for left alone).

## stormRev 2 (22 Dec 2026): last player standing

The agreed gameplay changes (`docs/gameplay/games/storm.md`). The storm itself is untouched: the same plan for a seed and
level, the same warnings, cover, hits (struck down on the 4th / 3rd / 3rd / 2nd) and gold cells. What changed:

| Part | Max | How |
|---|---|---|
| Survived (core) | 140 | a straight line of ticks survived, full at the whole 90 s |
| Gold cells | 40 | 2 for each of the 20 dealt |
| Untouched | 20 | outlast the storm with no hit |

- **Close calls earn nothing.** The sim still counts a last-moment dodge, at most once a threat, for its label ("DODGED"),
  edge light and sound. The run-banked card, the reveal's headline and its big numbers drop the count; the reveal's picture
  keeps the dodge marks.
- **Placing** (`src/lib/duel/roundRank.ts`): the longest verified survival places a round first, then the score, and level
  on both is a draw whatever the clocks say. Survival is the server replay's own ticks (`extra.survived`). It reaches the
  round results, the placing points, the TV and the replays' round winner. Totals still add up scores. Every other game and
  stormRev 1 rounds place on score as before.
- **The other sparks** (display only): each is sent through the rooms' ghost layer (`COURSE_GHOSTS.storm`) and drawn as a
  plain disc of the spark's own size in that player's colour, under yours, fading as it nears you. A struck-down spark
  bursts and goes. "N left" stands under the stage chip. Names show once two or fewer rivals are left. Positions come once a
  second for up to four players and further apart in bigger rooms, so a rival glides between them.
- **Spectating**: The Storm now has a replay source (`steppers.ts`), so a struck-down player can follow one still in.

Trial values, one place each: cover `STORM_COVER_TICKS` (1.3 s) and `STORM_LEVELS` in the sim; `RIVAL_ALPHA`,
`RIVAL_FADE_NEAR` / `RIVAL_FADE_FAR` and `RIVAL_NAMES_UPTO` in the renderer.

**200 on every deal**: the four lists are stormRev 1's, seed for seed. `stormProveV2` (`scripts/storm-oracle.ts`) took all
480 to exactly 200 through the server replay on 22 Dec 2026; storm-check re-proves a sample, and all with `--full`. The
runs recorded on stormRev 1 before the change (`scripts/fixtures/storm-rev1-runs.json`) replay to the same score, parts
and state.

Everything below was written for stormRev 1. Its close-call points and score table no longer apply to new rounds.

## stormRev 1, first half

Built from Joe's prototype `prototypes/joulz-dec-2026/1-the-storm.html` (branch `claude/joulz-prototypes-dec-2026`) on
the deterministic arcade engine, born on the arcade scoring standard. **First half only**: every file is new and nothing
registers, deals, grades or shows the game in the app yet. The second half wires it in (list at the end).

Files: sim `src/lib/arcade/storm.ts`, art `src/lib/arcade/storm.renderer.ts`, round plumbing `src/lib/duel/storm.ts`
(puzzle shape, `stormDealOf`, encode / decode / `replayStormRun`), deal `src/lib/duel/stormDeal.server.ts` and
`src/lib/duel/storm.server.ts` (`generateStorm`), stage `src/puzzles/storm.tsx` (`stormPuzzleParts`), oracle and planner
`scripts/storm-oracle.ts`, deal builder `scripts/storm-deal.ts`, bots `scripts/storm-bots.ts`, bands tool
`scripts/storm-bands.ts`, check `scripts/storm-check.ts`, arcade-standard entry `scripts/arcade-standard/joulz/storm.ts`,
screenshots `scripts/shots/storm-shots.ts` + `storm-harness.tsx`.

## Round 2 (13 Dec 2026, after Joe saw the pictures)

Still stormRev 1 (never dealt, so the stamp didn't move); every deal re-proved.

- **The arena fills the play screen.** The world is now 390 × 780 (was 390 × 720), the shape of a modern phone's play
  box (390 × 844 less the 52 px header and the 16 px foot is 390 × 776): the arena runs down to 16 px above the bottom
  with no band under it. On a shorter phone (375 × 667) the world is fitted by height and the scene (`stormScene`, the
  night and its grid carried on past the world, `worldContinuedScene`) fills the narrow strips either side. The world is
  still the collision world (the bounds rule).
- **Close calls are last-moment dodges.** A close call is now counted only while a threat is lethal (a bolt's or lane
  pattern's strike, a ring's or closing ring's band, a wall's or sweep's bar, a spark in flight), at most once a threat,
  and only when it misses the spark by less than the level's margin **and would have hit the spot the spark stood on a
  quarter of a second before** (`STORM_DODGE_TICKS` = 15, `stormDodged`, the sim's one rule, which the oracle also
  uses). Standing beside a lane, a bolt, a ring's reach, a wall's gap or a pocket's rim that never strikes you counts
  nothing; warnings never count; a touch never counts. The oracle's close calls per run fell from 30–55 to about the
  cap (figures below), because it now has to put itself in a strike's way and step out as it lands.
- **Lane warnings are longer** on Normal, Hard and Expert (starting points for Joe; Easy unchanged): Normal 72 → 50
  became 82 → 60 ticks, Hard 62 → 44 became 76 → 54, Expert 54 → 40 became 68 → 48 (rows still get 16 more).
  Untouched stays 20 points. No "who's left" strip.
- **The reveal is a picture of the run.** `StormRunPicture` (`src/puzzles/storm.tsx`, exported on `stormPuzzleParts` as
  `RunPicture` for the second half to register) replays the stored log through the real sim (`stormRunSummary` in
  `src/lib/duel/storm.ts`, on the replay's own `observe`) and draws the arena (`drawStormRunPicture` in the renderer)
  at the stage the run reached: the spark's path faint in gold, every gold cell that appeared (taken bright, missed as a
  faint outline), each close call a cyan ring and each hit a numbered red burst; beside it four big numbers (seconds
  survived, gold x/20, close calls, hits) and a legend under it. The game's own `Reveal` adds one plain line and the four
  parts, small. The DOM names no colour: the legend's marks read `STORM_RUN_COLOURS` from the renderer.

## The rules as built

- **The arena**: a portrait world of 390 × 780 px; the top 60 px are the HUD band (score and close calls, seconds
  survived and the storm's stage, hits left as gold bolts, a progress bar), the arena below.
- **The spark** (radius 9, drawn and collided alike) is dragged with a **relative drag**: wherever the finger goes down,
  the target moves by the finger's movement × 1.35 from where it was, so the thumb never covers the spark. The phone sends
  the target (kind 7, `a` = x, `b` = y, whole world px) only on ticks where it changes; the sim moves the spark toward it
  at **13 px a tick** at most, so no teleport and an exact replay. Arrow keys move the target on a computer.
- **90 s run** (5,400 ticks). The storm rises every 18 s (STORM 1 → 5): shorter gaps, shorter warnings, faster threats,
  wider bolts, doubled bolts, twin lane patterns, single safe lanes, several sparks at once.
- **Seven threats, each telegraphed** (all drawn on exactly the shape they collide with). Three are **big** and cover most
  of the arena, so you are always moving and reading the storm (Joe's direction of 13 Dec 2026: the hunted feel with
  nothing aimed at you); at most one big threat is on at a time, and a big one comes about every few seconds:
  - *Lane pattern*: the arena splits into six lanes (columns across, or rows down) and all but one or two light up: the lit
    lanes flicker gold, faster as the strike nears, and the safe lanes are outlined in cyan with chevrons; then every lit
    lane strikes at once for 20 ticks. Rows always leave two safe lanes (a row can be up to 600 px away); columns leave
    one from a level's stage (`laneOneFrom`). From `laneTwinFrom` half the patterns come **twice running**: the second's
    warning starts as the first strikes, and its safe lanes are never the same as the first's.
  - *Closing ring*: a huge dashed red circle (out to 74–88 % of the distance to the arena's far corner, so it covers
    most of the arena), a faint red wash over the doomed ground, arrows pointing in and a gold **SAFE** pocket; then the
    ring closes in on the pocket at a fixed speed, stops at its edge, holds 0.4 s and fades. Get into the pocket, or
    stay outside the circle (the corners).
  - *Sweep*: a wall with one gap crosses the whole arena: down from the top (the gap marked along the top edge), or
    across from either side (a red edge strip with the gap marked in gold and arrows pointing the way it will come).
  - *Lightning column*: a gold strip with dashed edges flickers faster and faster, then the bolt strikes the whole strip
    for 16 ticks (a jagged white-cyan bolt inside the strip).
  - *Orange spark*: an arrow flashes just inside the edge where it will come in, then it crosses in a straight line.
  - *Shock ring*: a pulsing red dot plus a faint dashed circle at the ring's **reach**, then the ring expands to that
    reach. (Changed from the prototype: the reach is drawn and is 90–190 px, so the answer is "get out of the circle".)
  While a lane pattern or a closing ring is telegraphed or striking, no bolt or shock ring is dealt (it starts after the
  last one has gone); only orange sparks join it.
- **Hits**: contact with a live threat is a hit unless you are under **1.3 s of cover** from the last one; an orange spark
  that hits is spent. Three hits (Normal) and the storm **strikes you down** (the run ends early, score kept). Last the
  90 s and you **outlast it**.
- **Gold cells**: 20 a run on a seeded schedule (one roughly every 4.4 s, each alive 4.5 s on Normal); touch to take.
- **Close calls** (round 2): getting out of a threat's way at the last moment. While the threat is lethal it misses
  the spark by less than the level's margin (12 px on Normal) and would have hit where the spark was 0.25 s before:
  stepping out of a bolt's strip or a lit lane as it strikes, out of a spark's line as it arrives, out of a ring's
  circle ahead of its band, into a wall's gap as the bar arrives, into a closing ring's pocket just ahead of the ring.
  At most one a threat; never during a warning, never with a touch, never for standing beside a threat that wasn't
  going to hit you. Drawn big: a cyan shock ring round the spark, "CLOSE!" large and a cyan edge flash.

## The same storm for everyone

The whole run is dealt at init from the seed and the level (`stormPlan`): every threat's kind, tick, place, speed, width,
gap and reach, and every gold cell. Every threat's position is a pure function of the tick (`stormThreatAt`), so a still,
a replay and every player in a room see the same storm. **Nothing is aimed at the player** (the prototype fired sparks
at you and dropped bolts and rings near you; not allowed in rooms): sparks fly toward seeded points in the busy middle of
the arena from seeded edges, 40 % of the first bolts of an event walk a sweeping lane (a triangle wave across the arena,
phased by the seed), the rest fall at seeded places, and rings sit at seeded centres. storm-check proves two players
playing differently face the identical plan.

## Scoring (stormRev 1, the arcade standard, 200)

| Part | Max | How |
|---|---|---|
| Survived (core) | 100 | a straight line of ticks survived, full at the whole 90 s |
| Gold cells | 40 | 2 for each of the 20 dealt |
| Close calls | 40 | 4 each, up to 10 |
| Untouched | 20 | outlast the storm with no hit |

No input scores 0; any run that played at least 1 (`stdFinal`).

## Levels (plain data, `STORM_LEVELS` in the sim; pairs are STORM 1 → STORM 5)

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Hits | 4 | 3 | 3 | 2 |
| Event gap (ticks) | 96 → 48 | 80 → 34 | 66 → 27 | 56 → 23 |
| Bolt warning (ticks) | 78 → 54 | 66 → 42 | 56 → 36 | 48 → 32 |
| Bolt width (px, ± 8) | 30 → 46 | 32 → 54 | 36 → 60 | 40 → 64 |
| Doubled bolts from | STORM 5 | STORM 3 | STORM 2 | STORM 2 |
| Spark speed (px/tick) | 1.75 → 3 | 2 → 3.75 | 2.25 → 4.25 | 2.5 → 4.75 |
| Spark warning (ticks) | 40 | 32 | 26 | 22 |
| Several sparks from | STORM 3 | STORM 2 | STORM 2 | STORM 1 |
| Rings from | 10 s | 8 s | 6 s | 4 s |
| Ring warning (ticks) | 72 → 54 | 60 → 42 | 52 → 36 | 46 → 32 |
| Ring reach (px, + 0–30) | 90 → 120 | 100 → 140 | 110 → 150 | 120 → 160 |
| Lane patterns from | 6 s | 4 s | 3 s | 2 s |
| Lane warning (ticks; rows + 16) | 84 → 62 | 82 → 60 | 76 → 54 | 68 → 48 |
| One safe column from | never | STORM 3 | STORM 2 | STORM 1 |
| Twin patterns from | STORM 4 | STORM 3 | STORM 2 | STORM 2 |
| Closing rings from | 15 s | 10 s | 7 s | 4 s |
| Closing ring warning (ticks) | 80 → 60 | 66 → 48 | 58 → 42 | 50 → 38 |
| Closing speed (px/tick) | 1.75 → 2.5 | 2 → 3 | 2.25 → 3.5 | 2.5 → 3.75 |
| Pocket radius (px) | 76 → 64 | 66 → 54 | 60 → 50 | 56 → 46 |
| Walls down from | 24 s | 18 s | 12 s | 8 s |
| Sweeps across from | 30 s | 24 s | 16 s | 10 s |
| Sweep and wall gap (px) | 150 → 120 | 130 → 96 | 118 → 86 | 108 → 80 |
| Close-call margin (px) | 16 | 12 | 10 | 8 |
| Gold cell life (ticks) | 330 | 270 | 240 | 210 |
| Threats dealt (seed 2024) | fewest | | | most |

Spark speed (13 px a tick) and cover (1.3 s) are the same at every level. A level's run carries its level in the state;
a deal stores `level` only off Normal.

## The deal, the oracle and the drop rate

`scripts/storm-oracle.ts` is a receding-horizon planner: every 2 ticks it tries a fan of 12 directions × 7 distances
round the spark, every live gold cell, last-moment dodges for the next bolts and lane patterns while the close-call
part isn't full (hold a point just inside the strike's edge, then step just out of it 1 or 3 ticks before it lands:
a held first leg, then a second target), and the big threats' safe places (each
safe lane's middle and edges, a closing ring's pocket, a sweep's or wall's gap), rolls the spark toward each for 54 ticks
through the sim's own geometry, and keeps the best (no touch first, then gold, then close calls until the part is full,
then room to spare and the middle). When every straight line touches something it tries dog-legs (a short first leg, then
a second target). It sees the whole dealt storm. Its inputs are phone inputs: a target only when it changes, one a tick.

`scripts/storm-deal.ts` keeps only seeds on which the oracle's log, encoded as the phone encodes it (checkpoints
included), scores exactly 200 through `replayStormRun`: 120 seeds a level, salted per level, rebuilt byte for byte with
`--check` (about 25–35 minutes on 4 cores; it builds the four levels in parallel).

Round 2 (13 Dec 2026: the taller arena, the dodge rule for close calls, longer lane warnings), every list re-proved:

| Level | Seeds kept | Candidates tried | Dropped | Drop rate | Round 1's drop rate |
| --- | --- | --- | --- | --- | --- |
| Easy | 120 | 123 | 3 | 2.4 % | 1.6 % |
| Normal | 120 | 127 | 7 | 5.5 % | 14 % |
| Hard | 120 | 142 | 22 | 15 % | 30 % |
| Expert | 120 | 171 | 51 | 30 % | 47 % |

The oracle's close calls per run on each level's first 24 deal seeds (it stops looking for them once the part's 10 are
banked; the rest come on their own): Easy 10–13 (median 11), Normal 10–14 (11), Hard 10–13 (12), Expert 10–16 (11).
Round 1's rule gave it 30–55 a run, most for standing beside a lit lane or a pocket's rim.

A dropped seed is one the oracle didn't take to exactly 200 (a missed gold cell, or a touch when a lane pattern, a
closing ring and sparks land together on a dense Storm 4 or 5; the oracle is a look-ahead planner, not a solver, so
some dropped seeds are survivable); nothing about a dropped seed is unfair to a person, but rooms only deal proved ones.

## The bots' figures (figures only; nothing was tuned toward them)

`bun scripts/storm-bands.ts --seeds=12` (round 2): the bots of `scripts/storm-bots.ts` on each level's first 12 deal
seeds, scored through the server replay. A bot sees a threat only once its warning is on screen and it has reacted (a
reaction drawn per threat), replans after a think time, looks a shorter way ahead the weaker it is, aims with error and
lags; only great players and better go looking for close calls, which now means standing in a strike's way and
stepping out as it lands (the oracle's dodge); Flawless is the oracle.

**Easy (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 17 | 33 | 43 | 45 | 57 | 0/12 |
| Average | 32 | 46 | 50 | 58 | 112 | 0/12 |
| Good | 41 | 48 | 72 | 89 | 144 | 0/12 |
| Great | 21 | 37 | 54 | 61 | 111 | 0/12 |
| Near-perfect | 48 | 55 | 101 | 153 | 180 | 2/12 |
| Elite | 70 | 180 | 180 | 180 | 180 | 10/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

**Normal (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 14 | 20 | 30 | 32 | 47 | 0/12 |
| Average | 17 | 25 | 33 | 40 | 71 | 0/12 |
| Good | 31 | 49 | 64 | 80 | 110 | 0/12 |
| Great | 16 | 29 | 34 | 37 | 48 | 0/12 |
| Near-perfect | 12 | 38 | 50 | 68 | 156 | 0/12 |
| Elite | 36 | 53 | 71 | 77 | 159 | 0/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

**Hard (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 14 | 16 | 23 | 32 | 41 | 0/12 |
| Average | 14 | 28 | 34 | 39 | 60 | 0/12 |
| Good | 28 | 42 | 51 | 54 | 117 | 0/12 |
| Great | 14 | 19 | 24 | 26 | 40 | 0/12 |
| Near-perfect | 27 | 31 | 41 | 44 | 74 | 0/12 |
| Elite | 21 | 44 | 63 | 69 | 114 | 0/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

**Expert (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 7 | 9 | 12 | 13 | 19 | 0/12 |
| Average | 6 | 21 | 23 | 32 | 42 | 0/12 |
| Good | 15 | 22 | 25 | 28 | 53 | 0/12 |
| Great | 6 | 15 | 16 | 17 | 44 | 0/12 |
| Near-perfect | 12 | 19 | 30 | 39 | 71 | 0/12 |
| Elite | 16 | 30 | 51 | 58 | 99 | 0/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

**The same strong bots not looking for close calls** (`--no-close`, 12 deal seeds a level; medians, outlasted):

| Skill | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Great | 104 (2/12) | 65 (0/12) | 48 (0/12) | 42 (0/12) |
| Near-perfect | 144 (7/12) | 111 (2/12) | 110 (1/12) | 48 (0/12) |
| Elite | 152 (11/12) | 144 (7/12) | 152 (9/12) | 84 (2/12) |

Read with care: with round 2's rule a close call is a real risk (stand in the strike's way, step out as it lands), and a
bot with a human's reaction, aim error and lag pays for it in hits: Great and better seeking close calls score well
below themselves not seeking them (Normal's Elite 71 against 144), and Great falls below Good. Round 1's Normal Elite
median was 150 and Near-perfect 82, when close calls came from standing beside lanes. The longer lane warnings helped
survival (the oracle's drop rates halved). These are figures, not targets.

## What changed from the prototype, and why

- **Nothing aimed at the player** (rooms must be identical): seeded targets in the middle, a sweeping bolt lane, seeded
  ring centres (above). To keep the prototype's hunted feel without aiming (Joe, 13 Dec 2026), most of the storm is now
  big threats that cover most of the arena and force a move: lane patterns with one or two safe lanes, rings that
  close in on a pocket, and sweeps that cross the whole arena.
- **The spark has a speed cap** (13 px a tick) and the drag sets a target: the prototype moved the spark straight with
  the finger; on the engine a capped target keeps replays exact and teleports impossible. It still feels direct.
- **Honest collisions**: the prototype hit at 60–80 % of the spark's radius; here every threat collides with exactly the
  drawn shape and the spark's full drawn radius (the bounds rule), so the spark is smaller (9 px) to keep the feel.
- **Rings show their reach** and stop there (90–190 px instead of 200–300 px from a point near you): with a speed cap a
  ring's band can't be crossed, so the readable answer is to leave the circle (or stay just outside it for a close call).
- **Sparks warn** with an edge arrow (the prototype had none) and **walls warn** with a gap marker; every threat now warns.
- **Close calls are last-moment dodges** (round 2: once per threat, only in its lethal frames, and only when it would
  have hit where you were 0.25 s before; never with a touch, even under cover), and drawn bigger (README note 3): a cyan
  shock ring, large "CLOSE!", a cyan edge flash. Margins are tighter than the prototype's (12 px on Normal against its
  ~21 px band), which counted anything that came near.
- **Scoring on the standard** (200) instead of seconds × 10 + cells × 50 + closes × 10 + 250.
- Not done (README "next" ideas, not requirements): ghost players / "who's left", a shrinking safe zone.

## How close it feels to the prototype (an honest note)

Nobody has played this build on a phone yet (Joe does all device testing); this is judged from the frames, the
screenshots and the bots, not from a thumb.

- **The same bones**: one spark, 90 seconds, the storm rising every 18 s, telegraphed bolts, orange sparks, shock rings,
  gold cells, and the close-call burst. The look (night sky, gold, cyan lightning, red rings) is the prototype's.
- **Where the pressure comes from has changed.** In the prototype the storm hunted *you*: sparks were fired at where you
  were and bolts and rings landed near you, so every threat was personal and you mostly reacted. Here nothing can look at
  your spark, so the pressure comes from the arena filling up instead: a lane pattern, a closing ring or a sweep is on
  screen most of the time and each one leaves only a small part of the arena safe, so you are always moving and reading
  where the safe ground is. It is busier and more readable, a little less "it's coming for me".
- **The spark is capped** at 13 px a tick (780 px a second, far faster than any threat): it should still feel direct,
  but it trails a fast flick by a frame or two where the prototype was 1:1 with the finger.
- **Collisions are exact** (the art is the hitbox); the prototype forgave touches at 60–80 % of the spark's radius, so a
  few scrapes that were near misses there are hits here.
- **Close calls are a gamble now** (round 2): only a last-moment dodge counts, so a close call means standing in a
  strike's way and stepping out as it lands. It is the prototype's thrill made deliberate, and a real risk: the
  stronger bots score far less seeking them than not (see the figures and the open questions).

**What felt better in the prototype, and why it couldn't stay:** threats aimed at you (sparks fired at your spark, bolts
and rings dropped where you stood) made every second personal, but a room deals one storm from the seed to every player,
and anything that reads one player's spark would give each player a different storm.

## Look (second half, 18 Dec 2026)

Built to Joe's signed gallery round (`docs/mockups/joulz-games-gallery/storm/`, #691/#696); display only, so no stamp
(`src/lib/arcade/storm.renderer.ts`, the stage, reveal and run picture in `src/puzzles/storm.tsx`).

- **Scenery** under every threat, never in a threat's look: the storm front over the 60 px band (violet lobes cached per
  warmth step and drifting, forks and sheet lightning inside it, a warm rim), the wet slate plain (slabs on the six column
  lanes, puddles with rain rings, gold circuit runs on the seams with current, cached per warmth step), cloud shadows,
  rising motes, rain, the spark's light on the ground, a soft fall into shadow; warms violet to red by STORM 5 (heavier
  rain). A veil dims the plain while a lane pattern or a closing ring is on. Low-end (`arcadeReducedEffects`): no canvas
  blur, no cloud shadows, fewer motes and drops. Every random-looking thing is a hash of an index or the tick.
- **Round the world** (`stormScene`, the slot's scene, repainted per warmth step via `sceneKey`): the plain, rain, motes
  and front carried on into the side strips, dimmed a touch, and a faint cyan storm fence with posts just outside each
  arena edge.
- **Threats on their collision shapes**: lane patterns and bolts charge as gold hatched bands (dashed edges on the band,
  a fuse filling along its leading edge, the charge gathering in the front) with safe lanes in cyan (chevrons, SAFE),
  then strike as near-opaque sheets with white-hot cores on exactly the band; closing rings wash the doomed ground red,
  dashed while warning and an 8 px glowing band once closing (`STORM_RING_TH`), arrows in, the gold SAFE pocket inside
  the band's final inner edge; rings, walls and sweeps as before in red with gold gap marks; orange sparks at
  `STORM_ORB_R` with their trail and the edge arrow before them; gold cells as lit hexagons inside the pickup circle with
  a ring of life left; the spark's gold rim ends at `STORM_SPARK_R`, its trail from the sim's own look-back slots.
- **HUD** in screen px on the front: hits left as gold bolts (lost grey, the one just lost red), the seconds survived big
  and centred (40 px, shrunk only if it would meet the pips or chip), the STORM chip with five pips. No score (the game
  header shows it). Juice words only: CLOSE +4, +2 GOLD, HIT, SAFE, a small STORM n RISING.
- **Finishes** on the presentation clock (`finishPlaqueAge`), the stage holding the submit (`stormEndHoldMs`: 3.0 s won,
  2.7 s lost). Won: the last warnings drain up, the sparks fizzle, the front parts with gold shafts (0–0.7 s); the
  circuit lights gold from the spark outward, the spark flares with rays, gold rises, STORM OUTLASTED, a gold edge
  (0.7–1.5 s); then RUN BANKED. Lost: the strike stays on the spark, its lane flares red-white, a white-hot burst and shock
  ring, a red edge, the last pip red (0–0.45 s); then the struck lanes scorched, a crater with a hot rim and embers, the
  front sunk red, STRUCK DOWN · n s (0.45–1.2 s); then RUN BANKED in a red frame. The card's score is `stormScore`.
  Reduced motion: the finished still.
- **Run picture**: on the game's own plain, the path coloured by storm stage, the start ringed, an outlasted run's end
  lit, gold taken and missed, close calls cyan, numbered red hits, the four numbers, a timeline of the 90 s in five
  stages with every gold cell, close call and hit, and the legend. It starts at the size the width allows and shrinks by
  whatever its scrolling column overflows (never under 150 px), so the reveal does not scroll on a phone.
- Pictures: `bun scripts/shots/storm-shots.ts` (the gallery's moments on exact ticks, fake clock paused).

## Open questions for Joe

1. Close calls (round 2) are last-moment dodges, at most one a threat, and the oracle banks 10–16 a run against the cap
   of 10. They are now a real risk for a person: the strong bots seeking them score about half what they score not
   seeking them on Normal. Is 40 points the right weight for that risk, is a quarter of a second the right look-back
   (`STORM_DODGE_TICKS`), and should standing still while a spark flies past count (it doesn't now)?
2. Untouched (20) means a single hit costs a fifth of the features: right weight?
3. The levels' numbers are starting points (spark speed is the same everywhere; Expert has 2 hits). Round 2 made lane
   warnings longer on Normal (82 → 60 ticks), Hard (76 → 54) and Expert (68 → 48); Easy is unchanged at 84 → 62, so
   Normal's is now close to Easy's. Closing-ring warnings are the next lever if it is still too hard.
4. Should the arena show the sweeping bolt lane? (No "who's left" strip, Joe, 13 Dec 2026.)
5. Sounds: none wired (the manifest is shared); the slots it wants are in the list below.
6. The arena is 390 × 780 so it fills a 390 × 844 phone; on a 375 × 667 phone the scene fills about 37 px either side.
   Right trade, or should the world follow the phone (it can't, in a room: every player plays the same world)?

## What the second half must change (shared files this PR does not touch)

Nothing below is done on this branch; each line is a shared file and what it needs for The Storm.

- `src/lib/duel/types.ts`: `"storm"` in `PuzzleType` and `StormPuzzleData` (from `src/lib/duel/storm.ts`) in the
  puzzle-data union.
- `src/lib/duel/registry.ts`: an entry built from `stormPuzzleParts` (`src/puzzles/storm.tsx`; it already carries
  `RunPicture`, the arcade reveal's picture of the run, so ArcadeReveal draws it in place of the stat tiles) with its category or
  group, `desktop: "tall"`, the arcade flags the other arcade games carry; then `bun scripts/game-catalogue.ts`
  (rewrites `catalogue.data.ts` and `gameModules.ts`).
- `src/lib/duel/gameNames.ts`: `storm: "The Storm"`.
- `src/lib/duel/generate.server.ts`: a `storm` branch calling `generateStorm(gameSeed("storm", ctx), level)`
  (`src/lib/duel/storm.server.ts`; a Normal deal carries no `level`).
- `src/lib/duel/arcade.server.ts`: list `storm` with the arcade games whose seed comes from their own proved deal.
- `src/lib/duel/grade.ts`: a `storm` case: `stormDealOf(puzzle)`, `replayStormRun(seed, answer, level)`, score from
  `parts`, `extra` with `stormRev`, `level`, the result's fields and `flagged` when the replay refuses the run.
- `src/lib/duel/desktopModes.ts`: `storm: "tall"`.
- `src/lib/arcade/liveBands.ts`: a `born: true` entry with `std: STORM_STD_SPEC` (help numbers).
- `src/lib/arcade/standard/index.ts`: `STORM_STD_SPEC` and `stormStdParts`.
- `scripts/arcade-standard-check.ts`: `storm` in `STANDARD_ROSTER`, and move `scripts/arcade-standard/joulz/storm.ts`
  up into `scripts/arcade-standard/` (its imports go one level shallower); storm-check then keeps only its own sections.
- `src/lib/duel/arcadeGroups.ts`: the group (or the new Joulz category with its `--group-*` / `--category-*` token in
  `src/design/tokens.css`), so practice-switch-check and room-settings-check count it.
- `src/lib/levels/gameLevels.ts`: `storm` with Easy, Normal, Hard and Expert (each level's plain line from
  `STORM_LEVELS` in `src/lib/arcade/storm.ts`), and a lever picture beside the others in `src/lib/levels/pictures/`.
- `src/lib/duel/roundMax.ts`: `storm` at 200.
- `src/lib/duel/instructions.ts` / `introScore.ts`: the help and intro SCORE lines if they are not read from the
  definition (intro-score-text-check).
- `src/lib/duel/practiceStamps.data.ts`: `bun scripts/practice-stamps.ts` (the `stormRev` stamp).
- `src/lib/fx/manifest.ts` and `src/lib/fx/gameSounds.ts`: slots `storm.warn`, `storm.bolt`, `storm.lanes`, `storm.closingRing`, `storm.sweep`, `storm.close`,
  `storm.hit`, `storm.cell`, `storm.rise`, `storm.struck`, `storm.outlasted` and `music_storm`,
  an observer reading `pops`, `hits` and the Storm number from the state; `docs/sound-cues/` lines for them.
- Haptics: `impact` on a hit, `success` on outlasting it, through the listed call sites in `gameSounds.ts`
  (haptics-check's `CALL_SITES`).
- `src/lib/gameIdentity/games.data.ts`, `src/lib/words/moments.ts`, `docs/design/game-motifs/motifs.py` then
  `bun scripts/game-motifs-build.ts`: its motif, family, finish, moment name and feel line.
- Tile and poster: a scene in `scripts/shots/tile-scenes/` (drawn with `drawStorm`), then
  `bun scripts/shots/tile-scenes.ts storm` and the poster run; `bun scripts/reveal-palette.ts`.
- `src/lib/games/moods.ts`: a mood for it.
- `src/lib/arcade/arenaScene.renderer.ts` / `arenaFills.renderer.ts`: `stormScene` (already exported) where the
  play screen's fill list is kept, so arcade-fill-check covers it.
- `.github/ci/shards.ts`: `storm-check` in a fast shard (about 20 s quick).
- Checks that count games or read every game: category-pool-check, room-settings-check (its legacy digest moves when the
  pool changes), practice-switch-check, round-max-check, tile-scenes-check, game-motifs-check, game-identity-check,
  sound-manifest-check, intro-score-text-check, game-catalogue-check, arcade-play-check (its baseline), and the
  bottom-clearance, arcade-fill and arcade-room-practice parts that list games.
- `CLAUDE.md`: the counts at the top and a line for The Storm.
- Intro demo: stills only until one is recorded on `stormRev 1`.
