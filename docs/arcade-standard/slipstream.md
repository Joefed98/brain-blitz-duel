# Slipstream (`slipstream`, `slipstreamRev` 4)

## Revision 4 · A race that pays for skill (2 Jan 2027, the difficulty pass)

Every strength finished three laps with over 20 s in hand and scored the same (`docs/arcade-difficulty-jan2027.md`). Revision 3
and older rounds replay exactly as before; `arcadePreDifficulty` deals revision 3.

- **Five laps on a 90 s clock** (`laps`, `run`; three laps and 75 s before).
- **Rivals spread out.** One rides at each step of `rLadder` from the level's cruise, and all of them go faster every lap
  (`lapUp`). The nearest wheel is usually the slowest, so sitting on it loses the race: sprint across to the next one.
- **The dive is the skill.** A dive at the gold arrows on a bend's exit is worth 40 to 56 more speed than before and gives back
  `diveE` energy. A dive at any other moment adds almost nothing. The gold window is `swoopPerfect` either side of the exit
  (1.6 m on Easy to 1.1 m on Expert) and the dim arrows reach 6 m at every level.
- **The score.** Distance pays up to 110 in a straight line, being over the line 40 more (150 for finishing), and the finish time
  50: all of it for crossing before the fastest rival, falling in a straight line to none at 90 s.

| Part                 |     Max | How it pays                                                                       |
| -------------------- | ------: | --------------------------------------------------------------------------------- |
| Race (core)          |     110 | your share of the five laps, in a straight line                                   |
| Over the line        |      40 | for finishing                                                                     |
| Finish time          |      50 | all of it for crossing before the fastest rival, in a straight line to none at 90 s |
| **Total**            | **200** | rivals beaten, drafting, slingshots, swoops and covers score nothing of their own |

### No skill, no score (2 Jan 2027, inside the same stamp)

On revision 3 one touch and then nothing scored 171 on Normal. Five laps, quicker rivals and pay by distance brought that to 99,
but sitting in the line and holding Sprint late still scored 106, so the distance now pays 110 (was 120) and the line 40 (was 30).
`bun scripts/arcade-difficulty/noSkill.ts slipstream` measures ten such rules beside the three players, and
`arcade-difficulty-check slipstream` holds the best of them at 100 or less on Normal. Medians over 20 deals:

| Level  | Best rule with no skill | Beginner | Good | Master |
| ------ | ----------------------: | -------: | ---: | -----: |
| Easy   |                     101 |      105 |  182 |    199 |
| Normal |                      97 |      102 |  167 |    199 |
| Hard   |                      91 |      100 |  160 |    192 |
| Expert |                      90 |       96 |  153 |    184 |

### Levels

Lengths are 1/256 m and speeds 1/256 m a tick; `SLIPSTREAM_LEVELS_V4` in `src/lib/arcade/slipstream.ts` is the source.

| Lever                            | Easy             | Normal           | Hard             | Expert           |
| -------------------------------- | ---------------- | ---------------- | ---------------- | ---------------- |
| Your cruise / sprint             | 50 / 90          | 48 / 92          | 46 / 94          | 45 / 94          |
| A wheel's extra speed            | 17               | 14               | 14               | 12               |
| Gold dive window (each side)     | 420              | 330              | 300              | 280              |
| Energy a gold dive gives back    | 280              | 400              | 420              | 420              |
| Rivals, slowest to fastest       | −5 to +11        | −6 to +12        | −7 to +12        | −9 to +13        |
| Time to cover an attack (ticks)  | 75               | 66               | 58               | 50               |

Each level deals from its own proved list (`src/lib/duel/slipstreamDealV4.server.ts`), whose fastest rival crosses between 70 and
76 s. `bun scripts/slipstream4-oracle.ts --check` rides every dealt seed to 200; `arcade-difficulty-check slipstream` does the
same through the server replay.

## Revision 3 · Diving from the top (stored rounds)

The race, energy, rivals and scoring stay on revision 2's rules. At the full height of 256 a downward swipe adds
a burst even away from the exit. From lower down only the existing timing windows earn a burst. The white chevrons
mean the rider has reached the top. They turn gold within the exit window.

- At the top outside the window the target speed rises by the level's swoop bonus plus 4 for 32 ticks.
- A good exit adds 8 to the usual bonus for the usual half duration.
- A perfect exit adds 12 for the full duration. Wheels ahead still block the lane.

All speeds are in 1/256 m per tick. `bun scripts/slipstream-v3-proof.ts` grades all 480 seeds and compares the same
dives on both revisions. Seven seeds use different plans from the existing list. The old proof file stays unchanged.
`slipstreamPreDive` deals revision 2 and `slipstreamPreAgreed` still deals revision 1.

## slipstreamRev 2: the agreed gameplay decisions (22 Dec 2026; stored rounds)

`docs/gameplay/games/slipstream.md`. The same race, gestures, five scripted rivals and dealt seeds as slipstreamRev 1, which
replays and scores exactly as before (sports-six-legacy-check, slipstream-check). The pin `slipstreamPreAgreed` deals it.

| Part        |     Max | How it pays                                                                             |
| ----------- | ------: | --------------------------------------------------------------------------------------- |
| Race (core) |     150 | 0 to 149 by distance until the line, 150 for finishing                                  |
| Finish time |      50 | all of it for crossing before the fastest rival, in a straight line to none 8 s after   |
| **Total**   | **200** | rivals beaten, drafting, slingshots, swoops and covers score nothing of their own       |

- **Ranking**: a later finish never scores more, so players rank by finish time, then by distance if unfinished. Two players
  at 200 are split by the room's own tie-break.
- **Energy**: Hard and Expert start with Normal's 600 (500 and 400 before). Trial values: `SLIPSTREAM_V2_TRIAL`.
- **The final sprint estimate**: the pill under the speed says how far your energy would carry a sprint ("SPRINT 60 M"). Once
  the line is within a full tank's reach, a mark on the energy bar shows what a sprint held from here would take, gold with
  "SPRINT TO THE LINE" once you have it. It counts a sprint in the open, on the inside lane, already up to speed.
- **The last-lap bell** rings as the leader starts lap 3, with DING and BELL LAP, as on slipstreamRev 1.
- **The deal**: slipstreamRev 1's 120 seeds a level, each with a stored proof plan at 200 through the server replay
  (`scripts/slipstream-witness-v2.ts`, `slipstream-v2-check`).

**What Normal's energy changed: next to nothing.** The elite bot under the human input limits, the same deals, races won
outright (all five beaten):

| Level  | slipstreamRev 1, first 12 | slipstreamRev 2, first 12 | slipstreamRev 1, all 120 | slipstreamRev 2, all 120 |
| ------ | ------------------------: | ------------------------: | -----------------------: | -----------------------: |
| Hard   |                      1/12 |                      1/12 |                   25/120 |                   25/120 |
| Expert |                      0/12 |                      0/12 |                    7/120 |                    7/120 |

Everyone fills the tank to its 1,000 limit in the pack: after 3.4 s at 600, 4.2 s at Hard's old 500 and 5 s at Expert's old
400. So where you start is forgotten well before the finish: no Hard race ended on a different tick, and 5 of 120 at Expert
did. To move the win rate, the levers are the rivals' final kicks (`rKick`, `rKickM`), the size of the tank or the cost of a
sprint.

**Does drafting still decide the race? Yes.** The same riders on the same deals with the slipstream saving and giving nothing
(`slipstream-bands --rev=2 --limits --nodraft`) win outright 13/120 on Easy (108 with drafting), and 0/120 on Normal (68),
Hard (25) and Expert (7). The elite's median score falls from 200 / 200 / 196 / 189 to 187 / 166 / 155 / 150.

Shared human drafting waits for the live server, as the decision page says.

## slipstreamRev 1

Short-track cycling on the deterministic arcade engine, born on the arcade scoring standard. The first half (13 Dec
2026) built the sim, the deal and the 2D chase view unregistered; the second half (18 Dec 2026) added the gestures of
Joe's signed gallery (#725 round 3: the swoop, the cover and Sprint A), registered the game in the Sports group, and
drew it in 3D on the shared engine with the 2D view as the fallback (see "The second half" below). `slipstreamRev` 1
was never dealt before the second half, so its changes are part of rev 1.

Files: sim `src/lib/arcade/slipstream.ts`, art `src/lib/arcade/slipstream.renderer.ts`, the chase view
`src/lib/arcade/slipstreamView.ts` and the camera maths `src/lib/arcade/chaseCam.ts` (shared, identical with Downhill's), round plumbing
`src/lib/duel/slipstream.ts` (puzzle shape, `slipstreamDealOf`, encode / decode / `replaySlipstreamRun`), deal
`src/lib/duel/slipstreamDeal.server.ts` and `src/lib/duel/slipstream.server.ts` (`generateSlipstream`), stage
`src/puzzles/slipstream.tsx` (`slipstreamPuzzleParts`), riders and oracle `scripts/slipstream-oracle.ts`, deal builder
`scripts/slipstream-deal.ts`, bots `scripts/slipstream-bots.ts`, bands tool `scripts/slipstream-bands.ts`, check
`scripts/slipstream-check.ts`, arcade-standard entry `scripts/arcade-standard/slipstream.ts`, HUD
`src/lib/arcade/slipstreamHud.renderer.ts`, 3D view `src/lib/three/games/slipstream3d*.ts` (three-slipstream-check), screenshots
`scripts/shots/slipstream-shots.ts` + `slipstream-harness.tsx` + `slipstream-harness-server.ts`.

## The rules as built

- **The race**: three laps of a 250 m board track (750 m), two lanes, you and five rivals. 75 s clock (4,500 ticks);
  the fastest rival finishes in about 46–56 s depending on the level and the seed.
- **The start**: the rivals in a line ahead of you, 2 m apart, all in the inside lane, rolling.
- **Riding**: you cruise (58 = 13.6 m/s) or hold Sprint (84 = 19.7 m/s); speeds change by 1 a tick (2 a tick easing off).
  The outside lane is the longer way round: there your speed counts 247/256 along the track (about 3.5 % less).
  A lane change takes 16 ticks.
- **The wheel**: you can't ride through a rival in your lane. Close up behind one and you sit on their wheel (0.4 m
  back) at their speed until you swing out.
- **The slipstream**: within the level's reach (4 m on Normal) behind a rival in your lane you are in their slipstream:
  cruising there **recovers** energy (2 a tick on Normal) and lets you follow 8 faster than your cruise; sprinting there
  costs 1 a tick instead of 3.
- **Energy**: 0–1,000; you start with 600 on Normal. Sprinting in the open costs 3 a tick (a full tank is about 5.5 s
  of sprint); an empty tank can't sprint.
- **Slingshots**: passing a rival within 2 s of riding in their slipstream, once per rival.
- **The finish**: crossing the line beats every rival still out; at the buzzer you beat only those behind you.

### The chase camera (display only; 13 Dec 2026)

Joe: "the camera behind your bike in the pack, the rivals ahead in their lanes, the slipstream shown as a visible
draft, the track curving ahead". The renderer draws the race in true 3D the way Apex draws its chase view (canvas, no
package): `chaseCam.ts` is a pinhole camera with a look-at point, a roll and near-plane clipping; `slipstreamView.ts`
lays the 250 m board track out in metres (two straights, two banked bends, the two lanes) and puts the camera 3 m
behind your bike and 3.8 m up, looking 21 m down the track, leaning with the banking. It reads the state alone and
feeds nothing back: the sim, the replay and the deal are unchanged.

What it draws: an indoor velodrome (a dark roof with rows of lamps, the infield, the blue band and the boards in
alternate shades, the measuring, sprinters' and stayers' lines and the lane dashes, the start/finish line, the fence,
the stands and the wall lamps, floodlight glow), the track banking and curving away ahead; each rival on their bike in
their lane (pedalling, number on the back), sorted far to near with you among them; a visible draft behind every rival
(streaks of air flowing back over the slipstream's reach, bright when you're in it); speed streaks at the sides while
you sprint; a slim 46 px HUD strip (points, place, lap, km/h, an energy bar) and one status line under it ("IN #3'S
SLIPSTREAM · RECOVERING", "SPRINTING", "NO ENERGY"). The play screen draws the same view on past the world's edges (`slipstreamAmbient`), so it fills the whole
screen with no strip or seam (it overlaps the world by 4 units, so the resampled edge of the world's canvas shows no
line at 375 wide); the stills, reveal and intro draw the world alone.

### Can a player see far enough? (the readability check)

What a rider must see: a rival ahead in their lane (to tuck into a slipstream, which reaches 3–4 m) and a rival's
change of pace (a kick or a slow-down) in time to answer it. Measured over the whole lap, you in either lane and a
rival in either lane (`slipstreamSees`): a rival in your lane is on the screen from right in front of your wheel, and
any rival is on the screen up to at least 49.8 m ahead (the worst place is the bend, you outside, the rival inside).
The fastest closing speed on the track is your sprint against the slowest rival's cruise (6.3–7.5 m/s): the 0.4 s a
person needs (0.25 s to react, 0.15 s to move) covers 2.5–3.0 m of it, and the 49.8 m reach is 6.6–7.9 s of it.

The bots and the oracle now see only what the camera shows (`cameraView` in `scripts/slipstream-oracle.ts`: a rival
off the screen, behind you or out of the picture's sides, is not seen; `SS_SEE_ALL=1` for the old view). Building it
showed a flaw in the first half's bots: a bot that saw the others a reaction time late placed them where they were then,
not that gap ahead of where it is now, so every late look misjudged the gaps. That is fixed (the late picture's gaps are
kept), and the before / after figures below are all on the fixed bots.

### Controls (the phone; every control a gesture since the second half, no buttons)

- **Sprint (Sprint A)**: press and hold anywhere in the lower half; after 5 ticks with no swipe the sprint goes on, and
  lifting the finger stops it. Kind 10 (`a` = sprint, `b` = lane), sent only on ticks where either changes.
- **Swipes** (kind 11, `a` 1 left / 2 right / 3 up / 4 down, logged on their tick): left or right changes lane (and
  covers an attack, below); up in a bend climbs the banking; down dives (the swoop).
- **Keys** (a computer): hold Space or ↑ to sprint; ← → change lane, W climbs, S dives.

The first half's SPRINT and SWING OUT buttons (kind 10 only) were never dealt and are gone.

## The rivals (the same for everyone)

The rivals' whole race is worked out at init from the seed and the level alone (`slipstreamRivals`, cached): each has a
strength (a speed offset), a run of cruising stretches (150–300 ticks on Normal, each a seeded speed), occasional
attacks in the outside lane (3 in 16 stretches on Normal, from 4 s in), and a final kick (a seeded speed from a seeded
distance out, 110–200 m on Normal, swinging out if someone is close ahead). They ride round each other (a rival held on
a slower rider's wheel for 0.75 s swings out and passes) but **never see the player**: slipstream-check proves two
players riding differently meet the identical rivals, untouched. Live racing (other players' bikes, drawn from their
stored runs, display only) comes later; the note is in the stage.

## Scoring (slipstreamRev 1, the arcade standard, 200)

| Part | Max | How |
|---|---|---|
| Rivals beaten (core) | 100 | 20 for each of the 5 you finish ahead of |
| Slipstream | 40 | a straight line of the seconds in a rival's slipstream, full at 20 s |
| Slingshots | 30 | 6 for each rival passed straight out of their slipstream |
| Speed | 30 | a finished race: full at the fastest rival's time, none 8 s after it |

No input scores 0; any run that played scores at least 1 (`stdFinal`).

## Levels (plain data, `SLIPSTREAM_LEVELS` in the sim; speeds in 1/256 m a tick, 60 ≈ 14 m/s)

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Your sprint | 86 | 84 | 84 | 84 |
| Slipstream bonus | 10 | 8 | 7 | 6 |
| Slipstream reach | 4 m | 4 m | 3.5 m | 3 m |
| Energy at the start | 700 | 600 | 500 | 400 |
| Recovery in a slipstream | 3 | 2 | 2 | 2 |
| Rivals' cruise | 54–59 | 56–61 | 56–62 | 57–62 |
| Rivals' strength | −3…+1 | −2…+2 | −1…+2 | 0…+2 |
| Attacks (of 16 stretches) | 2 | 3 | 4 | 5 |
| Rivals' kick | 66–72 | **69–75** (was 70–76) | 70–76 | 71–76 |
| Kick from (m out) | 120–200 | **110–200** (was 150–250) | 160–260 | 170–270 |
| Cover window (ticks after an attack) | 75 | 66 | 58 | 50 |
| Cover reach (m to the attacker) | 14 | 12 | 10 | 9 |
| Swoop: perfect dive (m from the bend's exit) | 3 | 2.5 | 2 | 1.75 |
| Swoop: a burst at all (m from the exit) | 8 | 7 | 6 | 5 |
| Swoop burst (ticks / extra speed) | 120 / 12 | 105 / 11 | 90 / 10 | 80 / 9 |
| Riding high (speed lost) | 2 | 2 | 2 | 2 |

The last six rows are the second half's (18 Dec 2026); `src/lib/levels/gameLevels.ts` mirrors the whole table as plain
data, and its lever picture is the cover window.

On every level your sprint in the outside lane is faster than any rival's kick, so a pass is always possible
(slipstream-check section 7). A deal stores `level` only off Normal.

## The deal, the oracle and the drop rate

`scripts/slipstream-oracle.ts` is a rider with a race plan of a few numbers (when to start moving up, the energy to jump
out of a wheel or bridge to one, the farthest gap to bridge, whether to hold a wheel that speeds up, whether to tuck in
after a pass, and how far out to go all out). It never leads mid-race (it jumps a wheel only to land in the next one).
The oracle tries a grid of 768 plans on the seed, then nudges the best one, and keeps the best; its inputs are phone
inputs.

`scripts/slipstream-deal.ts` keeps only seeds on which the oracle's log, encoded as the phone encodes it (checkpoints
included), scores exactly 200 through `replaySlipstreamRun`: 120 seeds a level, salted per level, rebuilt byte for byte
with `--check` (proved on this branch).

| Level | Seeds kept | Candidates tried | Dropped | Drop rate |
| --- | --- | --- | --- | --- |
| Easy | 120 | 125 | 5 | 4 % |
| Normal | 120 | 124 | 4 | 3 % |
| Hard | 120 | 130 | 10 | 8 % |
| Expert | 120 | 154 | 34 | 22 % |

Rebuilt on 13 Dec 2026 with the camera-limited oracle and the eased Normal (the first half's: 4 / 6 / 10 / 35 dropped).

## The bots' figures (figures only; nothing was tuned toward them but the one Normal change Joe asked for)

`bun scripts/slipstream-bands.ts --seeds=120 [--limits]`: the bots of `scripts/slipstream-bots.ts` on each level's 120
deal seeds, scored through the server replay. They ride the oracle's rider with a plan of their own: weak and average
sit in the line and never move up mid-race (weak ones don't hold a wheel that speeds up), good ones move up from the
second lap, great and better from the first, and the final jump is judged more closely the better they are; they see
the others a reaction time late and only what the camera shows, think only every so often, and now and then let go of
Sprint. Flawless is the oracle. Every bot finished every race.

**After** (13 Dec 2026: the eased Normal, the camera-limited and fixed bots, the rebuilt deal). Medians, weak →
flawless, then how many of the 120 races each beat all five rivals:

| Level | Human limits: medians | Beat all five | No limits: medians | Beat all five |
| --- | --- | --- | --- | --- |
| Easy | 144 / 151 / 188 / 190 / 191 / 189 / 200 | 12 / 20 / 67 / 89 / 88 / 103 / 120 | 144 / 150 / 194 / 193 / 193 / 194 / 200 | 13 / 15 / 72 / 85 / 85 / 98 / 120 |
| Normal | 112 / 119 / 158 / 177 / 179 / 187 / 200 | 1 / 0 / 15 / 48 / 58 / **62** / 120 | 107 / 119 / 155 / 178 / 188 / 188 / 200 | 0 / 2 / 18 / 48 / 65 / 72 / 120 |
| Hard | 81 / 105 / 132 / 156 / 158 / 169 / 200 | 0 / 2 / 3 / 6 / 18 / 26 / 120 | 78 / 102 / 137 / 159 / 172 / 173 / 200 | 1 / 0 / 9 / 13 / 23 / 28 / 120 |
| Expert | 72 / 84 / 112 / 130 / 130 / 137 / 200 | 0 / 0 / 0 / 0 / 1 / 4 / 120 | 70 / 84 / 118 / 137 / 146 / 153 / 200 | 0 / 1 / 0 / 2 / 2 / 6 / 120 |

**Before** (the first half's levels, on the same fixed, camera-limited bots):

| Level | Human limits: medians | Beat all five | No limits: medians | Beat all five |
| --- | --- | --- | --- | --- |
| Easy | 144 / 152 / 188 / 190 / 191 / 188 / 200 | 13 / 21 / 68 / 89 / 88 / 103 / 120 | 144 / 150 / 194 / 193 / 193 / 194 / 200 | 14 / 16 / 72 / 85 / 85 / 98 / 120 |
| Normal | 90 / 106 / 144 / 171 / 172 / 171 / 200 | 0 / 0 / 7 / 26 / 32 / 38 / 117 | 85 / 104 / 147 / 164 / 173 / 173 / 200 | 0 / 1 / 7 / 19 / 31 / 36 / 117 |
| Hard | 81 / 105 / 131 / 156 / 156 / 169 / 200 | 0 / 2 / 3 / 6 / 18 / 26 / 118 | 78 / 101 / 136 / 159 / 172 / 173 / 200 | 1 / 0 / 8 / 13 / 23 / 28 / 118 |
| Expert | 71 / 84 / 112 / 130 / 130 / 137 / 200 | 0 / 0 / 0 / 0 / 2 / 4 / 114 | 70 / 82 / 115 / 143 / 148 / 153 / 200 | 0 / 1 / 0 / 2 / 2 / 6 / 114 |

What it shows:
- **Winning outright on Normal**: the elite bot under the human limits beats all five in 62 of 120 races (52 %), up
  from 38 (32 %); Great and Near-perfect win about two races in five. Hard (26 of 120) and Expert (4 of 120) are unchanged.
- **Each level harder than the one before** for the weak and average bots under the limits: medians 144 / 151 (Easy),
  112 / 119 (Normal), 81 / 105 (Hard), 72 / 84 (Expert). Before the easing Normal's weak and average bots (90 / 106) sat
  level with Hard's (81 / 105).
- **The camera**: with `SS_SEE_ALL=1` (every rival seen wherever they are) the figures barely move: on the first half's levels
  under the limits, Normal's medians were 89 / 111 / 145 / 165 / 170 / 170 seeing all against 90 / 106 / 144 / 171 /
  172 / 171 with the camera, and the elite bot beat all five 31 times against 38; on the eased levels Normal's
  elite bot beats all five 58 times seeing all against 62 with the camera (Hard 13 against 26, Expert 3 against 4).
  The camera hides nothing a rider needs.
- The first half's figures (12 seeds, the old bots that misjudged gaps when seeing late) topped out at 4 of 5 for every
  bot; they are superseded by these.

## The second half (18 Dec 2026)

- **The swoop** (Joe's gallery: "Swoop off the banking"). In a bend a swipe up climbs the banking (8 of 256 a tick, so
  0.5 s to the top, 6.1 m up from the inner edge). High on the banking you ride the longer way round (the outside
  lane's 247/256), a little slower (the level's `highCost`), above the lanes: never held on a wheel and in no
  slipstream. A swipe down dives back to your lane; the burst comes from how close to the bend's exit you dive: within
  `swoopPerfect` a PERFECT SWOOP (`swoopV` faster for `swoopTicks`), within `swoopGood` half as long, otherwise nothing
  (TOO EARLY / TOO LATE). Gold chevrons on the banking at each exit mark the window, brightest on the perfect stretch.
  A pass within 2 s of a swoop's burst is a slingshot (once a rival).
- **The cover** ("Cover the attack"). Every rival's attack and final kick is in the rivals' script (`attacks`: rival,
  tick, lane), the same for everyone. Inside the level's window after it starts, with him close ahead (`coverReach`),
  a sideways swipe to his side puts you ON HIS WHEEL: you close into his slipstream and sit there at his speed while
  he attacks (spending the slipstream's energy rate), until he stops attacking, leaves your lane or your energy runs
  out. A swipe the other way, or outside the window, is only a lane change; each attack is covered once. A gold ring
  behind his wheel closes as the window runs out.
- **The bell lap**: as the leader starts the last lap the bell rings and the screens read BELL LAP (display only).
- **No new part**: the swoop and the cover pay through Rivals beaten, Slipstream, Slingshots and Speed (200 in all).
- **Hints**: each gesture's hint (with the finger drawn) shows the first time it is needed in the round.
- The oracle plans swoops and covers (and the sprint's release), and the deal was rebuilt on the second half's rules:
  every dealt seed at every level is proved at exactly 200 through `replaySlipstreamRun` (slipstream-check at full
  depth); the drop-rate table and the bots' figures above are the first half's until the rebuilt figures replace them.

## Open questions for Joe

1. **Winning outright** (answered 13 Dec 2026): hard but reachable. Normal's rivals' final kicks were eased once (see
   the levels); the elite bot under the human limits now wins about half of Normal races. No further tuning.
2. **Levels for the bots**: they now step down cleanly for the weak and average bots; Easy and Normal still sit close
   for the strongest bots.
3. **Speed** is full at the fastest rival's time and zero 8 s after it (zero at the buzzer would have given almost
   every finisher most of it, since the race takes about 50 s of the 75 s clock). Right window?
4. **Slingshots** count once per rival, from any pass made within 2 s of riding in that rival's slipstream (an early
   version used up a rival's slingshot when the rival dropped back past you; fixed).
5. Rivals ride round each other (a rider stuck behind a slower one for 0.75 s swings out), so the field spreads out;
   they never react to you.
6. **The banked bends**: riders lean with the banking and the camera rolls a third of it, so on a bend the riders
   look steeply tilted (see the end picture). Real, but worth a look on your phone; `SV_CAM_ROLL` is display only.
7. Sounds (second half): library stand-ins in every slot until Joe's recordings (`docs/sound-cues/slipstream.md`).

## What the second half changed (done 18 Dec 2026; the first half's list, kept as the record)

- `src/lib/duel/types.ts`: `"slipstream"` in `PuzzleType` and `SlipstreamPuzzleData` (from `src/lib/duel/slipstream.ts`)
  in the puzzle-data union.
- `src/lib/duel/registry.ts`: an entry from `slipstreamPuzzleParts` (`src/puzzles/slipstream.tsx`), `desktop: "tall"`,
  the arcade flags; then `bun scripts/game-catalogue.ts`.
- `src/lib/duel/gameNames.ts`: `slipstream: "Slipstream"`.
- `src/lib/duel/generate.server.ts`: a `slipstream` branch calling
  `generateSlipstream(gameSeed("slipstream", ctx), level)`.
- `src/lib/duel/arcade.server.ts`: list `slipstream` with the games whose seed comes from their own proved deal.
- `src/lib/duel/grade.ts`: a `slipstream` case: `slipstreamDealOf(puzzle)`, `replaySlipstreamRun(seed, answer, level)`,
  score from `parts`, `extra` with `slipstreamRev`, `level`, place, rivals beaten, slipstream time, slingshots and
  `flagged` when the replay refuses it.
- `src/lib/duel/desktopModes.ts`: `slipstream: "tall"`.
- `src/lib/arcade/liveBands.ts`: a `born: true` entry with `std: SLIPSTREAM_STD_SPEC`.
- `src/lib/arcade/standard/index.ts`: `SLIPSTREAM_STD_SPEC` and `slipstreamStdParts`.
- `scripts/arcade-standard-check.ts`: `slipstream` in `STANDARD_ROSTER`; move
  `scripts/arcade-standard/new-dec-2026/slipstream.ts` up into `scripts/arcade-standard/` (imports one level
  shallower); slipstream-check's section 8 then drops.
- `src/lib/duel/arcadeGroups.ts`: `slipstream` in the Sports group.
- `src/lib/levels/gameLevels.ts`: `slipstream` with each level's plain line, and a lever picture in
  `src/lib/levels/pictures/`.
- `src/lib/duel/roundMax.ts`: `slipstream` at 200.
- `src/lib/duel/instructions.ts` / `introScore.ts`: help and intro SCORE lines if not read from the definition
  (intro-score-text-check; the intro line must fit its 90 characters).
- `src/lib/duel/practiceStamps.data.ts`: `bun scripts/practice-stamps.ts`.
- `src/lib/fx/manifest.ts` and `src/lib/fx/gameSounds.ts`: slots `slipstream.pass`, `slipstream.slingshot`,
  `slipstream.draftIn`, `slipstream.passedBy`, `slipstream.empty`, `slipstream.lap`, `slipstream.finish`,
  `slipstream.wind` (loop by speed) and `music_slipstream`, an observer reading `pops`;
  `docs/sound-cues/` lines.
- Haptics: `success` on a slingshot and a win, `impact` on an empty tank, through the listed call sites (haptics-check's
  `CALL_SITES`).
- `src/lib/gameIdentity/games.data.ts`, `src/lib/words/moments.ts`, `docs/design/game-motifs/motifs.py` then
  `bun scripts/game-motifs-build.ts`: motif, family, finish, moment name, feel line.
- Tile and poster: a scene in `scripts/shots/tile-scenes/` (drawn with `drawSlipstream`), `tile-scenes.ts slipstream`,
  the poster run, `bun scripts/reveal-palette.ts`.
- `src/lib/games/moods.ts`: a mood.
- `src/lib/arcade/arenaScene.renderer.ts` / `arenaFills.renderer.ts`: `slipstreamScene` (exported) in the fill list; the
  stage already passes `slipstreamAmbient` (the view past the world's edges, as Apex's), so arcade-fill-check should
  pass it as it passes Apex.
- `src/lib/arcade/chaseCam.ts` is added identically by Downhill's PR: whichever merges second takes the other's copy
  (the files are byte-identical).
- Live racing (later): other players' bikes drawn from stored runs (as Apex's `raceGhosts.ts`), display only.
- `.github/ci/shards.ts`: `slipstream-check` in a fast shard (about 15 s quick).
- Checks that count or read every game: category-pool-check, room-settings-check (legacy digest), practice-switch-check,
  round-max-check, tile-scenes-check, tile-frame-check ("Slipstream" is a 10-letter word, so it needs a
  `TILE_NAME_BREAKS` line), game-motifs-check, game-identity-check, sound-manifest-check,
  intro-score-text-check, game-catalogue-check, arcade-play-check (baseline), and the bottom-clearance, arcade-fill and
  arcade-room-practice parts that list games.
- `CLAUDE.md`: the counts at the top and a line for Slipstream.
- Intro demo: stills only until one is recorded on `slipstreamRev 1`.
