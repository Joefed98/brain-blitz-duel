# Rainbow Bridge on the arcade scoring standard (inkRev 12, 29 Oct 2026; inkRev 13, Nov 2026; inkRev 14, 3 Nov 2026)

## inkRev 22 (firm ink and the pluck, 1 Jan 2027)

Rooms, practice, rated play and the Daily deal **`inkRev 22`** (`INK_REV_PLUCK`; the sim `src/lib/arcade/inkPluck.ts`, the drops
`inkPluckDeal.ts`, the finger `inkPluckHand.ts`, the picture `inkPluck.renderer.ts` and `inkPluckSay.ts`). Joe played the prototype
(`docs/design/mockups-dec-2026/prototypes-dec31/rainbow/`) and passed it; the agreed design is "Rainbow Bridge" in
`docs/build-dec-2026/races-final-dec31.md`.

- **Ink is firm.** However long a line is, the coin lands on it and rolls. Nothing springs it back: over hundreds of straight bridges an
  unplucked coin never rises at all (ink-pluck-check).
- **The pluck.** Once the coin is dropping, touch any empty part of the screen and pull down ("Anywhere", the prototype page's own default
  of its three ways of holding the bridge). A cord joins the bridge to a dial round the thumb. Let go as the coin lands and it is thrown
  square off the bridge; the further the pull the harder, and leaning the pull leans the throw. A bridge has as much pull in it as it is long.
- **Six drops in 75 seconds,** dealt from the seed, one of each kind in this order: a plain ramp, a gap to cross, a pot above the spout, a pot
  that moves, a bird in the way, and two bridges for one drop. The pots narrow a little at each of the first five; the last, the hardest
  to work out, has a wide one.
- **A miss keeps the bridge** and says what went wrong in one line (let go early or late by how much, or how far off the coin fell). After
  two misses a dashed bridge shows a place that works.

| Part | Most | Paid for |
|---|---|---|
| Coins potted | 60 | 10 a coin |
| Ink saved | 54 | 9 a coin potted within its ink target, falling to 0 at `inkZero` % of it |
| Plucks | 55 | 11 for letting go right on the landing of a throw that pots, less the further off; the best five count, so the first drop may be rolled in |
| Speed | 31 | all six with the level's seconds in hand, falling to 0 at the buzzer |

| Level | Pots, drops 1 to 6 (px) | Whole throw within | Full pluck pay within | Path shown past the landing | Ink target, of the proved line | Speed full with |
|---|---|---|---|---|---|---|
| Easy | 130 112 108 108 108 130 | 8 ticks | 2 ticks | all of it | 112 % | 36 s |
| Normal | 130 94 88 86 82 130 | 6 | 1 | 90 ticks | 105 % | 40 s |
| Hard | 130 80 78 76 74 110 | 5 | 1 | 48 | 105 % | 37 s |
| Expert | 130 70 68 66 64 98 | 4 | 1 | 30 | 104 % | 36 s |

**The players** (`bun scripts/ink-pluck-players.ts "" 120`: the median of 120 dealt rounds a level, the middle four fifths in brackets, coins
potted on average). They read the same dots a player does, draw and let go with a hand's own error, and learn from a miss.

| Level | Beginner | Good | Master |
|---|---|---|---|
| Easy | 120 (88 to 156), 4.9 coins | 177 (165 to 187), 6.0 | 195 (190 to 199), 6.0 |
| Normal | 91 (66 to 123), 4.5 | 158 (140 to 173), 6.0 | 186 (175 to 193), 6.0 |
| Hard | 84 (55 to 116), 4.1 | 153 (122 to 169), 5.8 | 187 (178 to 193), 6.0 |
| Expert | 75 (55 to 105), 3.7 | 147 (112 to 168), 5.7 | 185 (174 to 194), 6.0 |

How often one go pots on Normal, drop by drop: a beginner 91, 43, 43, 44, 29, 25 %; a good player 96, 70, 74, 71, 61, 65 %; a master 94, 96, 98, 90,
88, 93 %. What stops a beginner at four or five coins is mostly the clock: about half of them reach the last drop, with some ten seconds left.

**The deal** (`inkPluckDeal.server.ts`, built by `scripts/ink-pluck-deal.ts`): 120 seeds a level, each proved to score exactly 200 through the
server replay. Seeds were left out (13 on Easy, 2 on Normal, 1 each on Hard and Expert) where the oracle fell short of 200, a firm line rolled
into a pluck's pot for under 1.1 times its target, or one bridge did the work of two.

**The proof.** `ink-pluck-check` replays all 480 stored runs at 60 + 54 + 55 + 31, holds the firm ink, the pluck and the finger to what is
written here, plays the three players, and replays 208 runs on inkRev 0 to 21 recorded on the code before this one
(`scripts/fixtures/ink-pluck-legacy.json.gz`) to the same run string, score and end state. The pin `inkPrePluck` deals inkRev 21 as before.

## inkRev 21 (the way the coin will go, 30 Dec 2026)

Rooms deal **`inkRev 21`** (`INK_REV_AIM`, `src/lib/arcade/inkAnchors.ts`). Joe: "since the bridge became bouncy it is very hard to get past level
1." The spring could not be read, and a miss wiped the line. The courses, pots, ink, coin and score are inkRev 20's.

- **The coin's way is drawn as the line is drawn** (`inkAimOf`, the sim's own coin on a copy; picture only): dots down to the ink and on after
  the bounce, green when they reach the pot, red at a bird. How far past the bounce: Easy all the way, Normal 75 ticks, Hard 45, Expert 28.
  Pots and birds that move are taken where they will be if the coin drops now.
- **After two misses on a level** the whole way shows, at every level.
- **A miss stays, faint:** the line and the way its coin went, to draw the next one beside.
- **The rim is kind:** a coin that comes down on the pot's rim tips in, where it used to bounce off. That doubles the width that counts. Twelve
  fingers' redraws of the proved lines now pot more often on level 1: 10.4 of 12 on Normal (9.3 before), 9.7 on Expert (8.2).

**The proof.** inkRev 20's 80 deals a level and their stored runs (`scripts/ink-aim-proof.ts`); every one is replayed through the server at exactly 200 by `action-feel-check`, and rounds on the stamps before replay to the same
run string, score and end state (`action-feel-legacy-check`). The pin `actionPreFeel` deals inkRev 20 as before.

## inkRev 20 (six anchor puzzles in 75 seconds, 26 Dec 2026)

Rooms, practice, rated play and the Daily deal **`inkRev 20`** (`INK_REV_ANCHORS`, `src/lib/arcade/inkAnchors.ts`). The ink, its
preview, the coin, the anchors, the drawing and undo are inkRev 19's, tick for tick. What changed is the round: ten drops in
120 s became **six in 75 s**, and each of the six asks the ink for something else, so where to hold it is the whole game.

| Level | The question | What proves it (ink-anchor-check) |
|---|---|---|
| 1 | **Spring**: a long free span throws the coin up into a high pot, past a bird | full give where it lands; the pot is above the ink; no rolling line in |
| 2 | **Roll**: held stiff at an anchor under the coin | no spring at all; the same line without its anchor misses, and so do springing lines |
| 3 | **Half**: an anchor part of the way along lets the ink give only some of its spring | between a quarter and four fifths of the give; all of it and none of it both miss |
| 4 | **Both**: one line used twice, sprung off its free side over a bird, then rolled down its held side | two landings on one stroke, the first sprung, the second held; the same line all stiff or all free misses |
| 5 | **Slip**: an anchor just off the good line, which must stay free of it | the ink springs; the same line moved on to the anchor misses |
| 6 | **Two**: a second line, held at an anchor, under the first | the coin lands on both; the second alone or unheld misses; no single straight ramp |

- **The steps up:** Easy's pots stand still, it draws nothing in flight and its first level marks the bridge between two
  anchors. Normal's pot moves on level 5 and level 6 is drawn in flight. Hard and Expert move the pot on level 3, draw levels
  5 and 6 in flight and spring the coin twice on level 6; Expert's birds sway from level 3.
- **No drawing twice:** no level's proved drawing pots the coin on another level of its course.
- **The pot on Easy is 88 px**, not inkRev 19's 110: at 110 almost any line on level 4 found the pot, stiff or springy.
- **The clock:** `timeLimitMs` 78,000 on the dealt puzzle (75 s and the usual 3 s of slack). Older rounds keep 123,000.

| Part | Max | How |
|---|---|---|
| Coins potted (core) | 120 | 20 a level |
| Ink efficiency | 48 | 8 for each potted level within its ink target, falling in a straight line to 0 at twice the target |
| Completion speed | 32 | all six potted only: all of it with the level's time left, falling to 0 at the buzzer |

| Trial value (`INK_ANCHOR_LEVELS`) | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Pot width, px | 88 | 64 | 58 | 58 |
| Ink, % of the target | 250 | 200 | 160 | 135 |
| Target, % of the proved line's ink | 140 | 125 | 118 | 112 |
| Seconds left for all the speed points | 30 | 28 | 25 | 22 |

**The proof.** 80 deals a level: 40 courses found by `bun scripts/ink-anchor-courses.ts` (`src/lib/arcade/inkAnchorCourses.data.ts`)
and each one's mirror. The dealt seed is one of 1 to 80, a deal each. Every deal has a stored run
(`scripts/fixtures/ink-anchor-witness.json.gz`) drawn at a finger's pace, whose lines still pot when the hand shakes, and the
server's replay grades it exactly 200. Of some 1,100 plain lines tried on each level of the wrong sort for its question, at
most 5 pot on Normal and 4 on Hard and Expert (12 on Easy, 24 on its fourth level and 40 on its first, which only teaches the bridge).
The proved line is also redrawn as twelve different fingers draw it, each at its own speed with a slight bow (`redraws`): at least
8 of the 12 still pot on Easy, 6 on Normal and 5 on Hard and Expert (`HANDS`), so the right idea is not lost to a px.

The pin `arcadePreB` deals inkRev 19 as before.

## inkRev 19 (flexible ink, Stage 1, 22 Dec 2026)

Rooms, practice, rated play and the Daily dealt **`inkRev 19`** (`INK_REV_FLEX`, `src/lib/arcade/inkFlex.ts`), Stage 1 of
[docs/gameplay/games/inkbridge.md](../gameplay/games/inkbridge.md), on inkRev 18's sky, pot, coin and drawing:

- **Flexible ink, one rule:** ink is held at both ends of a line and wherever it passes within 14 px of an anchor. What
  counts is how far along the ink the coin lands from the nearest hold: within 40 px it is stiff and the coin rolls, from
  there to 110 px it springs more and more, past that all it can. A stroke whose end is within 28 px of another stroke
  carries on into it, so joining very short strokes makes one long flexible line, not a stiff one.
- **The preview:** white dashes under the ink show where it will bend and how deep, from the same rule, before RELEASE.
- **Anchors** stand still, stop nothing by themselves and hold any ink drawn across them.
- **The courses:** ten levels, the same for everyone. Easy's first level marks the bridge to draw between two anchors.
  Normal 5–10 have moving pots and 9–10 are live; Hard is live from 8, Expert from 7 with swaying birds. Hard and Expert
  have levels that need two launches (chained).
- **Ink par** is the ink of the level's proved line plus the level's margin. A failed drop clears the lines and gives the
  ink back, and only the ink in the drop that pots the coin counts.
- **The end:** a coin already falling at the buzzer finishes its drop on the last tick and counts if it lands in the pot.
  Potting the tenth coin ends the run.
- **Removed:** bouncing clouds (scenery now), clovers and trick shots.
- **Left for Stage 2:** rotating paddles, one-way gates and moving platforms.

| Part | Max | How |
|---|---|---|
| Coins potted (core) | 120 | 12 a level |
| Ink efficiency | 50 | 5 for each potted level within its ink par, falling in a straight line to 0 at twice the par |
| Completion speed | 30 | all ten potted only: all of it with the level's time left, falling to 0 at the buzzer |

| Trial value (`INK_FLEX_LEVELS`) | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Pot width, px | 110 | 64 | 58 | 58 |
| Ink, % of the par | 250 | 200 | 160 | 135 |
| Par, % of the proved line's ink | 140 | 125 | 118 | 112 |
| Seconds left for all the speed points | 40 | 40 | 35 | 30 |

`INK_FLEX` holds the bounce's own trial values (stiff and full spans, spring, dip, how long the coin stays on the ink). The
score is rounded once from the exact sum (`stdRoundOnce`).

**The proof.** 120 deals a level: 60 courses found by `bun scripts/ink-flex-courses.ts` (`src/lib/arcade/inkFlexCourses.data.ts`)
and each one's mirror. Every deal has a stored run (`scripts/fixtures/ink-flex-witness.json.gz`) drawn at a finger's pace
with HUMAN_LIMITS before each act, whose lines still pot when the hand shakes, and the server's replay grades it exactly
200. `--check` replays all 480 in about five seconds; ink-flex-check proves the rules.

**Measured** with a player that imagines drawings and draws them with a hand's error
(`scripts/arcade-skill-bands/inkflex.ts`, 8 deals a level), the median score: weak 165 / 85 / 68 / 51, near-perfect
200 / 194 / 153 / 118, elite 200 / 200 / 193 / 136 (Easy / Normal / Hard / Expert). A guide for Joe's tuning, not a target.

The pin `inkPreFlex` deals inkRev 18 as before. The intro demo is stopped until one is recorded on 19. Not built: the
page's side-by-side comparison of players' drawings after play, which needs a new server read of every player's run.

## Levels (stage 3)

The Strategy overhaul's stage 3 (16 Nov 2026) gives Rainbow Bridge Easy, Hard and Expert on the live stamp, inkRev 15,
with the level read from the stored puzzle (`level`, `puzzleLevel`). **Normal is inkRev 15 exactly**: a Normal deal has no
`level` field and builds byte for byte as before (`scripts/fixtures/ink-levels-normal.json`, recorded on 6987d8bb).
Rated play and the Daily always deal Normal (the framework's `modeLevel`). Scoring is inkRev 15's parts (levels 120 +
ink par 30 + trick shots 20 + clovers 10 + speed 20 = 200) at every level; the 120 s run is unchanged.

Joe's levels: "Easy 1.5× ink, about half the birds, no moving levels, 25 % par margin; Normal 1.25×, today's birds,
moving from level 9, 10 %; Hard 1.1×, more birds, from level 8, 10 %; Expert 1.0×, more birds some moving, from level 7,
5 %." (Expert's margin is now 0 %: the second pass below.) "Moving levels" are read as the **live levels** (the coin falls while you draw): today's Normal is exactly that
(live from level 9). Today's pot also slides from level 5 on Normal; Easy's "no moving levels" is read as nothing moves,
so Easy's pot stands still on every level as well (a decision for Joe).

| | Easy | Normal (today) | Hard | Expert |
| --- | --- | --- | --- | --- |
| Ink (× inkRev 10's; live levels × 1.5 more) | 1.5 | 1.25 | 1.1 | 1.0 |
| Birds a level | a quarter of today's (rounded up, at least one) | today's | +2 (levels 2–10) | +2 on level 2, +3 on 3–10 |
| Swaying birds | none | none | none | up to 3 on levels 5–6 (moving-pot levels) |
| Live levels | none | 9–10 | 8–10 | 7–10 |
| Moving pot | none | 5–10 | 5–10 | 5–10 |
| Ink par margin | 25 % | 10 % | 10 % | 0 % |
| Pot width (rim cap to rim cap) | 110 px, kept whole on screen | 64 px | 48 px | 42 px |
| Speed part full with | 10 s left | 50 s left | 70 s left | 85 s left |
| Clovers | on the easy line's own path | off the route | off the route | off the route |
| Trick shots / clovers parts full at | 2 trick shots (10 each) / 1 clover (10) | 4 (5 each) / 2 (5 each) | 4 / 2 | 4 / 2 |

**Second pass (16 Nov 2026, for a clear step up):** the first pass (Joe's figures alone) left Hard and Expert scoring like
Normal for the bots, so three levers that cost a planning player were added on the harder levels: a narrower pot (its
collision opening, `InkLevel.potW` / `inkPotHalf`, the rim caps and the crossing test; the pot art drawn to the same
width, `drawPot(…, w)`), Expert's par margin at 0 %, and a stricter speed part (`inkSpeedFullTicks(diff)`). Easy's pot is
wider (80 px then; 110 px since the Easy pass below). The help's "50 s left" line is the game's, not the level's (a decision for Joe).

Code: `INK_LEVEL_SETS` / `InkLevelSet` / `INK_LEVEL_NORMAL` in `src/lib/arcade/inkBridge.ts` (the rules; mirrored as plain
data in `GAME_LEVELS.inkbridge`, `src/lib/levels/gameLevels.ts`), `inkBridgeGameFor(rev, level)`,
`replayInkBridgeRun(seed, raw, rev, level)`. A level's run carries `diff` on its state; the build and every step run under
the level's rules (`withLevelDiff`), so the server replay builds the identical world from the stored puzzle. Helpers for
the stage, art, sounds and bots: `inkLiveNow(state)`, `inkBudgetNow(state)`, `inkBirdDx(lvl, bird, tick)`.

**Swaying birds** (Expert): a bird sways sideways `18–35 px` (seeded) on its level's pot period with its own seeded phase
(`InkBlock.sway`, `inkBirdDx`), only on a moving pot's level that isn't live, its whole swept box on screen and clear of the
other birds and the pot's mouth. Collision, art (`drawBirds` on the moved box, stage 2's flap effect keyed by the bird's
place), the failed-on-a-bird flash and the near-bird sound all read the bird where it is on the tick. Because the birds
share the pot's period, every proof's release search over one period (landingRelease, steadyRelease) covers them; the
generation shortcuts that assumed "the pot is the only thing that moves" (stillPrefix, movingRelease) play such a level's
drops whole.

**The deals.** Each level deals from its own proved list (`src/lib/duel/inkHillsDeal{Easy,Hard,Expert}.server.ts`
through `inkLevelDeals.server.ts`), built by `bun scripts/ink-big-deal.ts --rev=15 --level=<level> [--check]`: 60 seeds a
level, each with every level's proof passing under the level's rules (drawable within its ink, the bonus lines, two
clovers, the level's live levels, every ink par at least its proved line's ink) and the oracle's perfect run exactly 200
through the server replay of the level (witnesses `scripts/fixtures/ink-hills-<level>-deal-witness.json.gz`).
Easy and Hard kept the first 60 candidates, Expert dropped 7 of its first 67 (after the second pass); every entry re-proved by
`--check`. The witnesses are the oracle's (the flawless planner), so **200 is reachable on every dealt seed at every level**.

**Checks**: ink-levels-check (the registry, Normal identical, each level's rules on dealt runs, every deal entry at 200
through the server replay (sampled; all with `CHECKS_FULL=1`), swaying birds deterministic, periodic, in the world and
collided where drawn, the clock, rated and the Daily Normal).

**Measured** (`bun scripts/ink-levels-bands.ts [levels] --seeds=N --human`: the skill-band bot at every skill on each
level's dealt seeds, every run through the server replay of the level; "elite (human limits)" holds the elite's reactions
at 250 ms and its finger moves at 150 ms or more, Joe's human floor; the shared Human model's elite reacts in 145 ms):

Main's shared tool, `bun scripts/level-tune.ts inkbridge --level=all --seeds=20` (each level's real deals, the bot's
log graded by the server; inkbridge's checkpoints are every 300 ticks, the tool's own spacing), after the second pass:

| Level | Near-perfect avg (median) | Elite avg (median) | Finished (near / elite) |
| --- | --- | --- | --- |
| Easy | 190.0 (190) | 197.2 (199) | 100 % / 100 % |
| Normal | 180.5 (180) | 188.6 (188) | 100 % / 100 % |
| Hard | 169.8 (169) | 181.4 (181) | 100 % / 100 % |
| Expert | 153.4 (153) | 164.7 (168) | 70 % / 90 % |

Every skill, `bun scripts/ink-levels-bands.ts --seeds=16 --human` (the first 16 seeds of each level's deal; average,
runs at 175+ and at 200 of 16 in brackets; Normal's from the first pass, its game unchanged):

| Skill | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Weak | 83.6 | 56.3 | 46.2 | 36.6 |
| Average | 126.7 (0) | 90.8 (0) | 75.4 (0) | 68.6 (0) |
| Good | 162.4 (2) | 131.8 (0) | 103.3 (0) | 92.9 (0) |
| Great | 181.8 (14) | 155.6 (1) | 129.5 (0) | 122.1 (0) |
| Near-perfect | 193.5 (16; 5 at 200) | 180.9 (13; 1) | 172.3 (8) | 155.2 (1) |
| Elite | 196.9 (16; 8 at 200) | 190.8 (16) | 181.8 (12) | 166.9 (3) |
| Elite, human limits | 196.9 (8 at 200) | 190.0 | 182.9 (15) | 166.3 (3) |
| Oracle | 200 on every entry | 200 | 200 on every entry | 200 on every entry |

A clear step at every skill: Easy above Normal, then Hard, then Expert. Expert stays humanly possible to score well on:
the elite held to 250 ms reactions averages 166 and reaches 193 on its best seed; every Expert entry is proved to 200 by
the oracle. The first pass (Joe's figures alone: ink, birds, swaying birds, live levels, par margins) moved the bots
little (elite 191 / 190 / 192 on Normal / Hard / Expert); Expert +4 birds and faster, wider pot slides were also tried
and dropped. The average player's Easy star share was still 0 of 16 (its average 127, Good 162); the Easy pass below
fixes that.

**The Easy pass (16 Nov 2026, Joe: an average player should have a real shot at a star, a run of 175+).** On the
first Easy the average bot reached 175+ on 0 of 16 runs. Its runs showed why: it never goes for the bonus lines (one try
in ten), so the trick shots and clovers (30 points) were out of its reach and its ceiling was 170 (levels 120 + ink
par 30 + speed 20), and about ten failed drops a run (birds just under the spout, coins rolling past the pot) left it
out of time before level 10, so speed rarely paid. More ink alone moved nothing (1.5× → 2.5×: 125 → 127). Easy only
(Normal, Hard and Expert byte for byte as before, ink-levels-check sections 2 and 5c); no stamp (Easy was never dealt
live):

- **Fewer birds**: a quarter of today's on each level (`birdsPct` 25, was 50).
- **A wider pot**: 110 px (`potW`, was 80), kept whole on screen with its rim caps (a pot wider than today's is clamped
  in from the world’s sides, `layout`; narrower pots never move).
- **Clovers on the way** (`cloverOnRoute` 60): a plain clover level's clover sits on its easy line's own drop, 60 % of
  the way along the points a pickup may take (inside the sides, clear of the spout, the pot's mouth and every bird;
  `routeClover`), and the easy line is its proved line, so a coin that takes the natural route picks it up. A cloud
  level's clover stays at the top of its trick line's bounce.
- **The bonus parts full sooner** (`tricksFullAt` 2, `cloversFullAt` 1; the parts' maximums and the 200 unchanged): 10 a
  trick shot up to 20, and 10 for a clover. Every other level keeps 5 a trick shot (4) and 5 a clover (2).
- **Speed full with 10 s left** (`speedFullLeftS` 10, was 50 s): finishing all ten levels in time is the speed.

Ink (1.5×), the par margin (25 %), no live levels and the still pot are unchanged. The deal was rebuilt
(`bun scripts/ink-big-deal.ts --rev=15 --level=easy`: the first 60 candidates kept, none dropped; `--check` re-proves
every witness at exactly 200 through the server replay of the level).

Before → after on Easy (`bun scripts/ink-levels-bands.ts easy --human`; before on the first 16 dealt seeds, after on the
first 16 and on all 60):

| Skill | Before (16) | After (16) | After (60) |
| --- | --- | --- | --- |
| Weak | 83.6 (0 at 175+) | 111.5 (0) | 103.8 (0) |
| Average | 126.7 (0 of 16) | 164.0 (7 of 16, 44 %) | 162.9 (29 of 60, 48 %; median 173) |
| Good | 162.4 (2) | 181.1 (13) | 184.3 (52) |
| Great | 181.8 (14) | 195.5 (16) | 194.2 (60) |
| Near-perfect | 193.5 (16; 5 at 200) | 199.3 (16; 14) | 198.7 (60; 47) |
| Elite | 196.9 (16; 8 at 200) | 199.8 (16; 14) | 199.7 (60; 52) |
| Elite, human limits | 196.9 | 199.8 | 199.7 |

Easy stays well clear of Normal at every skill (Normal's average 90.8, Good 131.8, elite 190.8). On 40 fresh candidate
seeds during tuning, the pot's width set the average's star share most: 100 px 28–38 %, 110 px 45 %.

Expert seeds to play (deal index, seed, the human-limited elite's score): #10 1339482591 (193), #0 1655421732 (186), #11
830227958 (182), #3 1911792321 (170), #4 735923524 (152, among the hardest).

## inkRev 15 (15 Nov 2026): the pot moves, fewer and bigger birds, a sunset

Rooms deal `inkRev 15` (`INK_REV_HILLS`, `inkBridgeHillsGame`), the Strategy overhaul's stamp, from its own proved deal
(`src/lib/duel/inkHillsDeal.server.ts`, `bun scripts/ink-big-deal.ts --rev=15 [--check]`: 100 seeds, none of the first
100 candidates dropped; witnesses `scripts/fixtures/ink-hills-deal-witness.json.gz`, each exactly 200 through the
server replay). inkRev 14's rules, sizes and parts (`INK_V15_STD` is `INK_V13_STD`'s parts) with:

- **The pot and its hill move between levels.** Each run's seed orders four placements (`INK_V15_POT_PLANS`: lower,
  higher, further from the spout, closer to it; `inkV15PotPlan`) and repeats them, so each is used two or three times
  and never twice running; the layout puts the pot there (`placePot`) before the level is built, and every level is
  built and proved exactly as before (drawable within its ink, its bonus line, two clovers, its ink par). The pot's rim
  now ranges over about 440–620 px (inkRev 14: about 530–600). The hill's crest follows the pot as it always did.
- **Fewer, bigger birds.** Each bird box is 14 px thick (`INK_V15_BIRD_H_FP`; inkRev 14: 10) and the inkRev 13 extra
  birds are gone; the art draws a bird every 36 px or so filling its box exactly, each on its own wing beat.
- **Display (inkRev 15 only):** the sky turns from day to sunset over the ten levels (`inkSunset`, the level alone, so
  the same for everyone), in the world and in the scene round it; the pot is a rendered cast-iron pot of gold (every
  revision).

`pinInkPreHills(true)` deals inkRev 14 from its own deal for the checks written for it.

## inkRev 14 (3 Nov 2026): a bigger coin, clovers and birds

Rooms deal **`inkRev 14`** (`INK_REV_BIG`, one above inkRev 13) since 3 Nov 2026, from a proved deal. Joe's audit on an
iPhone 11 (414×896): the birds, the coin and the clover were too small to read. Everything else is inkRev 13's (its
section below): the same rules, features, counts and parts.

**What changed (inkRev 14 only).** The coin's radius 7 → **10 px** (`INK_V14_BALL_R`), the clover's pickup radius
9 → **12 px** (`INK_V14_SHAMROCK_R`), the birds 6.5 → **10 px** thick (`INK_V14_BIRD_H_FP`; their boxes' widths are drawn
one bird every 24 px, was 18). These are collision sizes, so this is a gameplay stamp: the art is drawn to them exactly
(the coin and clover painters scaled to their circles, the flocks to their boxes; ink-v14-check proves every drawn
pixel within 2 px of the bounds and the bounds filled). The live levels' no-draw ring is the coin's diameter (20 px).
Each inkRev 14 level carries its sizes (`ballR`, `cloverR`), and the sim plays and builds with them (`withSizes` /
`withLevelSizes` in `src/lib/arcade/inkBridge.ts`: the radii are module values set for a level's tick or a build and put
back after; older levels carry none, so every older stamp plays, builds and scores exactly as before: ink-v14-check
replays inkRev 13 runs and inkRev 10–13 level digests recorded on main, `scripts/fixtures/ink-v14-legacy.json.gz`).

**Every level is built and proved with the bigger sizes**: generation's own proofs (each level drawable as a phone draws
it and holding for a hand, the coin never potting unaided, the cloud and clover bonus lines proved, the live levels'
hand-drawn strokes potting, also 5 ticks late) run with the 10 px coin and the 10 px birds. Bird counts stay inkRev 13's.

**The deal** (`src/lib/duel/inkBigDeal.server.ts`, `INK_BIG_DEAL`, built by `bun scripts/ink-big-deal.ts [--check]`):
100 seeds, each with every level's proof passing (two clovers, four clouds, two live levels, every ink par at least its
proved line's ink) and the oracle's perfect run (`scripts/ink-x200-oracle.ts`) replaying through the server to exactly
200, every part at its maximum; witnesses in `scripts/fixtures/ink-big-deal-witness.json.gz`. **0 of the first 100
candidates dropped** (100 kept). Rooms deal `inkBigDealSeed(arcadeSeed())`; `pinInkPreBig(true)` deals inkRev 13 on any
seed for the checks written for it (`pinInkPreClover` still deals inkRev 12).

## The parts (sum 200, inkRev 13's exactly: `INK_V14_STD`)

| Part | Max | How it counts |
| --- | ---: | --- |
| Levels (core) | 120 | 12 a level potted, 10 levels (a fixed maximum): `stdLine(120, levels, 10)`. |
| Ink par | 30 | 3 a level potted within its par, a straight line to 0 at twice par. |
| Trick shots | 20 | 5 each of 4. |
| Clovers | 10 | 5 each of 2. |
| Speed | 20 | Only with all ten levels potted: full with 50 s left, 0 at the buzzer. |

Core target: full at all 10 levels (a fixed maximum). No "full at" figure was retuned.

## Skill bands, before (inkRev 13) → after (inkRev 14)

`bun scripts/arcade-skill-bands.ts inkbridge --rev=now --levels=all --seeds=30 [--from=10000]` (paired seeds, every run
through the server replay; before = inkRev 13's table below):

| Level | Target | Tuning seeds 0–29 | Fresh seeds 10000–10029 |
| --- | --- | --- | --- |
| Weak | 30–60 | 58 → 58 (30–78) | 56 → 59 (30–76) |
| Average | about 90 | 89 → 88 (57–107) | 88 → 83 (58–105) |
| Good | 120–140 | 121 → 125 (107–149) | 119 → 122 (86–143) |
| Great | about 160 | 163 → 158 (137–174) | 162 → 159 (122–172) |
| Near-perfect | about 175 | 180 → 182 (167–191) | 181 → 183 (170–195) |
| Elite | 185–195 | 188 → 191 (179–198) | 195 → 193 (175–198) |
| Flawless | 200 | 200 → 200 (199–200) | 200 → 200 (196–200) |

The bigger sizes barely move the bands (the levels are re-proved with them, so a level is no harder to draw, only easier
to see). Every target is met but near-perfect, 7–8 above "about 175" as on inkRev 13; moving points from the core lowers
elite as much (inkRev 13's fit), so the parts are kept. The skill-band flawless bot dips to 196 on a few fresh seeds (a
moving-pot release it misjudges by a tick); the deal's guarantee is the oracle's 200 on every entry.

## Display (every revision; no hitbox or sim change)

- The HUD is the shared HUD pills (`src/lib/arcade/hudPill.renderer.ts`): **Level 3 / 10** top left (the main count),
  then **Ink 18 · par 54** (the ink this level has taken, then its par; red over par) on inkRev 13 and 14, or **Misses
  1 / 3** on older revisions, and the ink left as a rainbow bar in a pill (**Left**). A second row only on live levels:
  a gold **LIVE** pill (it was a DOM tag over the same spot) and **Line limit** once the first line reaches its cap.
- **DROP AGAIN** shows only while a drop is under way (the only time it does anything: it ends that drop as a miss).
  Undo, Reset and Release are unchanged; the row keeps its 48 px height.
- The help quotes the new readout. The intro demo stays stopped until one is recorded on inkRev 14
  (`introDemo.functions.ts`).

## Proofs

ink-v14-check (~75 s; `CHECKS_FULL=1` replays all 100 deal witnesses, ~4 min): the deal and pins, LIVE_BANDS and the
spec, legacy replay and digests, the sizes in the sim and the art, every level's proofs on deal and fresh seeds, the deal's
perfect runs at 200 with every part full, the rules, recorded inkRev 14 runs (`scripts/fixtures/ink-v14-runs.json.gz`) and
the replay-runs entry, scoring floors and room identity. arcade-standard-check's entry plays the oracle on three deal seeds.
arcade-self-replay-check: `ink/big` appended at the end.

---

Rooms dealt **`inkRev 13`** from Nov 2026 until inkRev 14 (its section is at the end). Until then rooms dealt **`inkRev 12`**. Play is inkRev 11's exactly (Joe's phone notes, 27 Oct 2026: no wind, two silver coins a
level, the pickups spread out): an inkRev 12 state is inkRev 11's plus `std: 1`, which is outside the checkpoint
checksum, so an inkRev 11 input log replays tick for tick on inkRev 12. Only the score changed. inkRev 11 and every
older stamp replay and score exactly as before (ink-v11-check, ink-x200-check and the legacy checks).

Code: `INK_REV_STD`, `INK_STD`, `inkStdScore`, `INK_V12_BAND_CURVE`, `inkBridgeStdGame` at the end of
`src/lib/arcade/inkBridge.ts`, on the shared `src/lib/arcade/arcadeStandard.ts`.

## The parts (sum 200)

| Part | Max | How it counts |
| --- | ---: | --- |
| Levels (core) | 140 | 14 a level potted, 10 levels (a fixed maximum): `stdLine(140, levels, 10)`. |
| Speed | 10 | Only with all ten levels potted: full with 45 s (2,700 ticks) or more left, 0 with 0 s left, a straight line between (`stdSpeed`, floored). |
| Ink stars | 20 | 2.5 each of 8 (one on each of levels 1–8): `floor(20 × stars ÷ 8)`. |
| Trick shots | 12 | 3 each of 4 (the four cloud levels): `floor(12 × tricks ÷ 4)`. |
| Shamrock | 10 | The run's one shamrock. |
| Silver coins | 8 | 0.5 each of 16 (two on each of levels 1–8): `floor(8 × silver ÷ 16)`. |
| All-ten bonus | 0 | None. |

Core 140 + features 60 = 200. No mistake costs points (a failed drop uses one of the three tries, as before; three end
the run). A run with no input scores 0; any input scores at least 1 (`stdTotal`). The skill-pay curve
(`INK_V11_SKILL_PAY`) and the band curve are gone for this revision; every part is a straight line or a fixed share.

## Item counts, confirmed against the sim

inkRev 11 deals, on every seed (generation keeps a level only when every feature is placed and proved, so the counts
never vary; ink-v11-check proves them on its sample seeds): 8 ink stars (`INK_BONUS_LEVELS` = levels 1–8), 4 trick
shots (`INK_CLOUD_LEVELS`), 1 shamrock, and **16 silver coins** (`INK_V11_SILVER_PER_LEVEL` 2 × 8 levels; 24 was
inkRev 10's three a level). So the brief's 0.5 each of 16 applies as written; no adjustment was needed. Pickups count
only once the coin carrying them is potted (unchanged), so taking a feature never costs a level.

## Core target

The core has a fixed maximum (10 levels), so it is full at 10 levels; no near-perfect measurement was needed to set
it. For the help and bands the core curve is `INK_V12_BAND_CURVE = bandCurve([0, 10], [0, 140])` (one unit a level),
and the help's good run (100 points) is 8 levels. For the record, the Near-perfect bots' median is 10 levels (21 of
30 finish).

## Perfect run

The x200 oracle (`scripts/ink-x200-oracle.ts`), played on inkRev 12 and scored through the server's encode + replay,
pots all ten levels on their proved bonus lines with more than 45 s left and takes every ink star, trick shot, silver
coin and the shamrock: 200 on seed indices 0, 7 and 141 (arcade-standard-check), plus a built state with every
counter full. The skill-band tool's flawless level scores 200 on all 30 seeds.

## Skill bands after (inkRev 12)

`bun scripts/arcade-skill-bands.ts inkbridge --rev=now --levels=all --seeds=30 --jobs=1` (the bots' own `fixes`
setting; no bot changed: they read the state's rev 11 and play exactly as on inkRev 11):

| Level | Median | p10–p90 | Levels potted (median) | Finished |
| --- | ---: | --- | ---: | ---: |
| Weak | 28 | 14–59 | 2 | 0 / 30 |
| Average | 31 | 14–56 | 2 | 0 / 30 |
| Good | 52 | 28–115 | 3.5 | 0 / 30 |
| Great | 96 | 55–161 | 6 | 8 / 30 |
| Near-perfect | 178 | 120–192 | 10 | 21 / 30 |
| Elite | 190 | 152–200 | 10 | 26 / 30 |
| Flawless | 200 | 200–200 | 10 | 30 / 30 |

The medians rise at every level, with clear gaps at the top (178 → 190 → 200). Weak and average sit close together
(both bots usually pot two levels on these seeds), as they did on inkRev 11.

## Other changes

- Rooms deal inkRev 12 (`generateInkBridge`), LIVE_BANDS lists it with `INK_V12_BAND_CURVE` (strictRev 8 kept),
  practice's definition generates it, the server replay (`replayInkBridgeRun`) maps 12 to its own run.
- `inkX`, `inkSilverPerLevel`, `inkWindLevels` and `buildLevels` treat 12 as 11 (the world height, input ranges, live
  levels and art read the puzzle's stamp).
- Help: the SCORE text states every part with its maximum and that they total 200; the intro line names them.
- Reveal: the band parts are `stdBandParts` (`"7 / 10 levels → 98"`, then e.g. `"Speed 4 · Ink stars 15 · Silver
  coins 3 +22"`); no skill words.
- Intro demos: a demo recorded on inkRev 11 or 12 plays (the play and HUD are the same).
- Older checks that pinned "rooms deal inkRev 11" now compare `playRevOf("inkbridge", dealt)` with 11 (`LIFT_REVS`
  maps 12 → 11 in `scripts/scoring-targets-revs.ts`); arcade-tuning-c-check's pinned good-run wording moved to the new
  help ("pots 8 levels"); room identity is measured on the dealt stamp (12).
- arcade-self-replay-check: `ink/std` appended at the end.

## Left for the coordinator

`scripts/fixtures/replay-runs.json` needs a stored inkRev 12 run (replay-check reports "no stored run on the revision
rooms stamp today" until then) and `practiceStamps.data.ts` needs `inkRev=12`.

# inkRev 13 (Nov 2026): clovers, ink par, more birds

Joe's brief: remove the ink stars and silver coins; keep an occasional clover (the shamrock art), placed off the easiest
line and worth a small fixed amount; a new feature, ink par, paid for potting a level within the level's par; more birds
now the screen is clearer; rebalance to 200 and the skill-band targets. Rooms deal **`inkRev 13`** (`INK_REV_CLOVER`,
one above inkRev 12). inkRev 12 and every older stamp build, replay and score exactly as before (ink-v13-check replays
inkRev 12 runs and inkRev 10–12 level digests recorded on main; ink-v11-check and ink-x200-check pass unchanged in what
they prove). Code: the end of `src/lib/arcade/inkBridge.ts` (`INK_V13_STD`, `inkV13Score`, `inkBridgeCloverGame`) and
`buildLevelsRev10` with `INK_SPEC_13`.

## What changed in play (inkRev 13 only)

- **No ink stars, no silver coins, no wind.** The levels are inkRev 11's world (674 tall, the same gravity, clouds,
  moving pots and live levels).
- **Two clovers a run** (`INK_V13_CLOVERS`), on two seeded levels of 1–8 (the first is inkRev 11's shamrock level, the
  second drawn after it). A clover sits where inkRev 11 put the level's ink star: the point of the level's proved bonus
  line farthest from the easy route (at least 52 px off it on a plain level, `INK_V11_STAR_OFF_ROUTE`; the top of the
  bounce, at least 40 px off, on a cloud level), so it is proved exactly as a star was (`staticProof`, the same pickup
  circle). It counts once the coin is potted, as before.
- **More birds** (`INK_V13_EXTRA_BIRDS` = 0, 1, 1, 2, 2, 2, 2, 2, 1, 1 by level): the warm-up level keeps its count, the
  others gain one or two (live levels one), and a level is never thinned to fewer than one more than its base count while
  layouts are tried. Measured on 20 seeds: 37.2 birds a run on inkRev 12, 55.8 on inkRev 13 (per level 3.0, 4.0, 5.0,
  5.4, 5.3, 6.3, 6.2, 7.0, 6.8, 6.9). All from the seed, the same for everyone.
- **Ink par** on every level (`InkLevel.inkPar`, px): the ink of the line the level's proof plays (the bonus line on a
  cloud or clover level, else the easy line, whichever is longer; on a live level the pre-release line plus the
  hand-drawn live stroke), drawn as a phone draws it, plus `INK_V13_PAR_MARGIN_PCT` (10 %), never more than the level's
  ink (it never comes to that: the par is at most 1.1 × inkRev 10's ink, the budget 1.25 ×). The HUD shows it beside the ink meter as **"Ink 84 / par 90"** (red once over par; it takes the fail dots' place).
  A potted level earns ink-par credit per mille (`inkParCredit`): 1000 within par, a straight line down to 0 at twice
  par. Undo gives ink back, so only the potted attempt's ink counts.
- **A quarter more ink** on every level (`inkBudgetFor`: inkRev 10's ink × 5 / 4; live levels' shared supply likewise),
  so every ink par sits inside the level's ink and a wasteful line can go over it (with inkRev 12's ink, a bonus line's
  par plus its margin often reached the whole budget). Levels are still proved within inkRev 10's ink.
- **A failed drop never ends the run** (it clears the lines and costs time; the clock ends the run). inkRev 12 ended
  the run at three failed drops; with more birds the weaker players would have stopped after two levels.
- **The 0-undrawable guarantee holds**: generation keeps a layout only when its proofs pass (every level's easy line
  holds for a hand and the coin never pots unaided; a cloud or clover level's bonus line pots, bounces, takes the
  clover; a live level's hand-drawn stroke pots, also 5 ticks late). ink-v13-check proves it on five tuning and fresh
  seeds; a sweep of 160 seeds (0–119, 10000–10039) found no level failing and every run with exactly 2 clovers and 4
  cloud levels.
- Trick shots are kept as they were (the brief did not mention them): a pot after bouncing off one of the run's four
  clouds.

## The parts (sum 200)

| Part | Max | How it counts |
| --- | ---: | --- |
| Levels (core) | 120 | 12 a level potted, 10 levels (a fixed maximum): `stdLine(120, levels, 10)`. |
| Ink par | 30 | 3 a level potted within its par: `stdLine(30, credit, 10 000)` over the per-mille credit. |
| Trick shots | 20 | 5 each of 4. |
| Clovers | 10 | 5 each of 2 (a small fixed amount). |
| Speed | 20 | Only with all ten levels potted: full with 50 s left, 0 at the buzzer, a straight line between. |

Core 120 + features 80 = 200. Nothing costs points. No input scores 0; any input at least 1. Earning a feature never
costs core (features count only on a potted level). LIVE_BANDS lists inkRev 13 with `INK_V13_BAND_CURVE` (12 a
level), as inkRev 12 was listed (the help reads the band curve and `stdFeaturesHelp`); the help says "A good run (100 points) pots 9 levels". Intro line: "Levels 120; little ink 30,
tricks 20, clovers 10. All 10 levels quickly: up to 200." (83 characters; intro lines avoid the word "par",
intro-score-text-check).

The maximums were fitted on the bots' runs (`bun scripts/ink-v13-bands.ts`, which re-scores saved rows with `--fit`):
moving points from the core to speed and trick shots lowers the near-perfect median but lowers the elite one as much
(the near-perfect and elite bots differ mainly in one clover and ten seconds), so 120 / 30 / 20 / 10 / 20 with speed
full at 50 s is the closest to the targets that keeps elite in 185–195.

## Perfect run

The oracle (`scripts/ink-x200-oracle.ts`, rev 13 branch) draws each level's proved line (the bonus line on a cloud or
clover level, else the easy line) and the live levels' hand-drawn strokes, all within par: 200 through the server replay
on every seed tried (12 tuning seeds in the tool, five in ink-v13-check, three in arcade-standard-check). The skill-band
tool's flawless bot plays the same proved lines on inkRev 13 (a flawless player's knowledge): median 200 on both seed sets, lowest 197 (a moving-pot release moment it misjudges by a tick or two).

## Bots

`scripts/arcade-skill-bands/bots/inkbridge.ts`, on inkRev 13 only: a level's bonus line is tried where it takes
something (a cloud's trick shot or a clover), whatever the fails so far (they no longer end the run); a pot line within
the HUD's ink par (planned length at most 95 % of par) counts for `PAR_CARE` more when the player picks a line (weak 0,
average 0.5, good 1, great 1.5, near 2, elite 2.5 wobbles); the flawless player draws the level's proved lines.

## Skill bands, before → after

`bun scripts/arcade-skill-bands.ts inkbridge --rev=now --levels=all --seeds=30` (paired seeds, every run through the
server replay; before = inkRev 12 on main, after = inkRev 13):

| Level | Target | Tuning seeds 0–29 | Fresh seeds 10000–10029 | Levels potted (after) |
| --- | --- | --- | --- | --- |
| Weak | 30–60 | 28 → 58 (28–75) | 28 → 56 (28–74) | 4 |
| Average | about 90 | 31 → 89 (58–122) | 43 → 88 (71–105) | 6 |
| Good | 120–140 | 52 → 121 (89–157) | 56 → 119 (72–150) | 8 |
| Great | about 160 | 110 → 163 (136–175) | 118 → 162 (143–171) | 10 |
| Near-perfect | about 175 | 179 → 180 (172–193) | 178 → 181 (169–195) | 10 |
| Elite | 185–195 | 190 → 188 (179–200) | 193 → 195 (187–200) | 10 |
| Flawless | 200 | 200 → 200 | 200 → 200 | 10 |

Every target is met but two, narrowly: near-perfect sits about 5–6 above "about 175" (180–181), and good on the fresh
seeds is 119 (one under 120). The gap from near-perfect to elite is 8 on the tuning seeds and 14 on the fresh ones.
Finished runs (all ten levels): good 8 / 30 and 5 / 30, great 24 / 30 and 26 / 30, near-perfect 29 / 30 on both.

## Left for the coordinator

`scripts/fixtures/pending-replay-run-inkbridge.json` is one inkRev 13 run for `scripts/fixtures/replay-runs.json`
(replay-check reports "no stored run on the revision rooms stamp today" until it is appended), and
`practiceStamps.data.ts` needs `inkRev=13`. The intro demo stays stopped until one is recorded on inkRev 13.

## D6 levels (27 Nov 2026)

Measured with the ladder tool (`scripts/d6-ladder.ts`: the average player, and the realistic elite held to HUMAN_LIMITS,
on 96 room deals a level). The figures are a report, not a target: a person playtests the levels and Joe tunes them in
a later scoring session (Joe, 27 Nov 2026). What the checks prove is that every deal at every level can be completed.

- **Normal stamp:** inkRev 16 (inkRev 15's world at every level; Normal's ink par full at nine levels' worth, speed with 40 s left).
- **The lever:** the pot's width: 110 / 64 (Normal) / 48 / 42 px (unchanged; a narrower Expert pot moved the average player by 2 points only).
- **Average player, Easy / Normal / Hard / Expert:** 169.1 / 88.5 / 76.8 / 68.6.
- **The elite at 200:** 88 / 35 / 29 / 23 %.

Every older stamp, and every level round dealt before D6 (the era pin `d6PreLevels`), replays and scores exactly as
before. The level settings live in the sim and are mirrored in `src/lib/levels/gameLevels.ts`; D6's checks
(`d6-normal-stamps-check`, `d6-cards-levels-check`, `d6-sports-levels-check`, `d6-strategy-levels-check`) prove the
deals, the proofs and the mirror.
