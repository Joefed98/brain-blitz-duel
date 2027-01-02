# Iron Wall (id `bastion`) on the arcade scoring standard (bastionRev 2, 1 Nov 2026; bastionRev 3, 3 Nov 2026)

## bastionRev 10 (break it open, then shoot the gap, 2 Jan 2027)

Rooms deal **`bastionRev 10`** (`BASTION_REV_ARMOUR`, `VALLEY_V10`, `VALLEY_LEVELS_V10`). Joe: "Iron Wall's weak spots are hard to understand." They were
also hardly worth it: a good player who never thought about them was at 200 on Easy and Normal. The valley, the roads, the gun, the clock and the
score's two parts are bastionRev 8's.

- **Opening a tank is the way to beat it.** A Medium has 9 armour and a Heavy 18 (3 and 6 before). A shell on closed armour takes 1. A shell through a
  part already broken takes 3 (2 before). Opened first, a Medium falls to four shells and a Heavy to seven; hull shots alone take nine and eighteen.
- **On screen:** the tracks stand in blue corners and the turret in orange ones on every Medium and Heavy. A broken part turns to a gold frame with
  ×3 on it. The plates over a tank are its armour, a plate for every shell through a gap.
- **In words:** until the first part breaks, the nearest tank is captioned "Break the cannon / or the tracks / to open it up"; then "It's open! Shoot the gap ×3" for the first
  two. The crosshair says what a shell sent now would do ("Tracks: stops it", "Cannon: silences it", "Gap: 3 armour", "Hull: 1 armour"), and each
  landing says what it did ("TRACKS CUT, it can't move", "CANNON OUT, it can't fire", "−3 ARMOUR").
- **Each level has its own waves.** Easy has more Mediums and a second Heavy; Hard and Expert end on a last wave that can be cleared before the
  buzzer. The pace is 76, 78, 86 and 92 per cent (74, 86, 94, 100 before), since each tank now takes longer to beat.
- **A hit on the base costs less:** a Medium's shot 5 and a Heavy's 10 (8 and 16), a tank at the wall 10, 14 or 22 (20, 25, 40), so a beginner
  lasts long enough to learn it.
- **The pin** `arcadePreDifficulty` deals bastionRev 9 as before.

**How it plays** (`bun scripts/arcade-difficulty.ts bastion`, 20 room deals a level, medians):

| | Beginner | Good | Master |
|---|---|---|---|
| Easy | 190 → 84 | 200 → 178 | 200 → 200 |
| Normal | 92 → 62 | 200 → 146 | 200 → 198 |
| Hard | 61 → 31 | 190 → 128 | 200 → 190 |
| Expert | 38 → 34 | 150 → 120 | 200 → 190 |

**The proof.** 120 seeds a level, built by `bun scripts/bastion-armour-deal.ts` with their winning logs in `scripts/fixtures/bastion10-deal-witness.json.gz`, each at exactly 200
through the server (`arcade-difficulty-check`). Before and after, at both phone sizes: `docs/arcade-difficulty-jan2027/bastion-before-after-375.jpg` and `-390.jpg`.

## bastionRev 9 (weak spots you can read, 30 Dec 2026)

Rooms dealt **`bastionRev 9`** (`BASTION_REV_PARTS`, `VALLEY_PARTS`). Joe: "I cannot read where a tank's weak spots are." The valley, the waves,
the shells and the score are bastionRev 8's.

- **The part is named before you fire:** the crosshair says CANNON, HULL or TRACKS for what a shell sent now would hit, by the sim's own flight
  and the tank's own road, and that part lights up (picture only, `valleyAimed`).
- **A broken part is a weak spot:** it glows, and a shell through it takes 2 armour, not 1.
- **Far tanks are larger,** in the sim and the picture alike, so what is drawn is still what is hit.
- **An early shot is kept** for 14 ticks and goes as soon as the gun is ready.
- **Armour pips** over a tank show what is left; the three part names stay on screen until the second hit.
- **Kinder than bastionRev 8** by its own scripted hands (median score, bastionRev 8 then 9): Normal average 156 and 166, good 193 and 200;
  Hard average 123 and 133, good 163 and 192; Expert average 69 and 99, good 128 and 154.

**The proof.** 120 seeds a level, built by `bun scripts/bastion-parts-deal.ts` with their winning logs in `scripts/fixtures/bastion9-deal-witness.json.gz`; every one is replayed through the server at exactly 200 by `action-feel-check`, and rounds on the stamps before replay to the same
run string, score and end state (`action-feel-legacy-check`). The pin `actionPreFeel` deals bastionRev 8 as before.

## bastionRev 8: River Valley (22 Dec 2026)

Joe's agreed gameplay of 21 December 2026 (`docs/gameplay/games/bastion.md`), **stage 1**: tracks, turret and hull, and the
precision reload, on one River Valley map with a bend, a bridge and a junction. The other three battlefields are stage 2.
Rooms deal **`bastionRev 8`** (`BASTION_REV_VALLEY`, `bastionValleyGameFor(level)`, `src/lib/arcade/bastionValley.ts`). Every
older stamp plays and scores exactly as before (action-gameplay-legacy-check).

**The rules.** 60 seconds, five waves, five shells, a base of 100 health.

| Shell on | Does | Leaves |
|---|---|---|
| Tracks | stops the tank for good | its cannon still fires |
| Turret (Medium, Heavy) | silences the cannon for good | it still drives to the wall |
| Hull, or a part already broken | one point of armour | everything, until it is destroyed |

- Only armour scores, and never more than a tank has. A Scout has no cannon, so its turret counts as hull.
- A shell takes 0.3 to 0.5 s to land, on whatever is there by then; where tanks overlap it strikes the nearer one.
- A cannon charges in sight before each shot (a ring over the tank). A shot costs the base 8 (Medium) or 16 (Heavy); a
  tank through the wall costs 20, 25 or 40.
- **The roads.** The bridge and the hillside road share a first stretch and part at the junction; the hillside climbs, the
  west road is the short way in, and Expert adds a road that crosses the others. Tanks turn side-on through bends.
- **A stopped tank holds the column behind it.** After 4 s the column finds another way: back to the junction and round by
  the hillside if it can, off the road past the wreck if not. bastion-valley-check proves that stopping the first tank on
  the bridge in every wave never holds an attack.
- **The reload** is 2 s, or 1 s with a tap in the green. A missed tap is the normal reload; there is no jam.
- **The end.** The base falling, the last tank destroyed, or 60 s (shells still in the air land first). In one tick shells
  land, then cannons fire, then tanks breach.
- Gone: drones, jams, weak spots, Overcharge.

**The score** (`BASTION_STD_SPEC_V8`): **Armour 150**, its share of the whole force's armour, and **Base health 50**, the share
left, only if the base stands through all five waves.

**Trial numbers** (for Joe's tuning) are `VALLEY`, `VALLEY_KINDS` and `VALLEY_LEVELS`:

| Level | Tanks (last wave) | Armour | Heavies | Roads | Pace | Green zone | Cannon's warning |
|---|---|---|---|---|---|---|---|
| Easy | 15 (3) | 30 | 1 | 2 | 74 % | 340 ms | 3.5 s |
| Normal | 21 (6) | 49 | 2 | 3 | 86 % | 220 ms | 3 s |
| Hard | 27 (7) | 61 | 4 | 3 | 94 % | 160 ms | 2.7 s |
| Expert | 32 (9) | 73 | 5 | 4 | 100 % | 120 ms | 2.5 s |

**On screen** (drawn plainly in 2D, for the later look pass; there is no 3D view on this stamp yet): a tank's three areas are
painted on the rectangles that are hit, cut tracks show brown and still, a silenced turret wears a cross, and an arrow
marks a tank turning for another way. A hill raises the aim but never hides a tank: crests that do are for stage 2.

**The deal.** `src/lib/duel/bastionDealV8.server.ts` (`bun scripts/bastion-valley-deal.ts`): 150 seeds a level, each taken to
exactly 200 through the server's grade by a run that sees a tank for a third of a second before shooting at it and never
fires twice within 0.45 s. Deal pin `bastionPreValley` deals bastionRev 7.

**Do the targets matter?** `bun scripts/bastion-valley-bands.ts --seeds=16`, medians, choosing targets against the same hands
shooting hulls only (runs in which the base fell):

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Weak | 168 / 165 | 67 (5) / 76 (12) | 50 (11) / 54 (16) | 28 (16) / 30 (16) |
| Average | 200 / 200 | 143 / 149 (1) | 121 / 90 (11) | 74 (4) / 57 (16) |
| Good | 200 / 200 | 190 / 196 | 158 / 144 (3) | 124 (1) / 96 (15) |
| Great | 200 / 200 | 200 / 200 | 197 / 192 | 169 / 147 (2) |
| Elite | 200 / 200 | 200 / 200 | 200 / 200 | 200 / 192 |

Stopping and silencing pay from Hard up, and on Normal keep the base standing; on Easy the armour alone is enough.

## bastionRev 7 (tanks larger, the Action redesign review, 18 Dec 2026; size redrawn in review round 2, 19 Dec 2026)

Rooms, practice, rated play and the Daily deal **`bastionRev 7`** (`BASTION_REV_BIG`, LIVE_BANDS), from Joe's review of
#762: "far tanks bigger, so they read at a glance (keep the bounds rule)". It is bastionRev 6's game at every level, on
the same plans, waves, Overcharge window, parts and lines, with one change: every tank's **size** (hull, turret, weak
spot and its offsets) is drawn and collides on `bastionSize256(s) = ⌊358·s·(512 − s) / 65536⌋` instead of the perspective
scale `s`: growing all the way to the wall, 1.4× there, 2.15× at the mockup's lead-tank depth (s 117: a medium hull
77 px wide, the mockup's 95), 2.3× from 600 units out (Joe's round 2: "tanks clearly bigger, the mockup's lead tank size
at the same depth"). Round 1's curve, `s + ⌊(256 − s)·s / 384⌋` (256 at the wall), was never dealt: the stamp was redrawn
on its unmerged branch, so no stored round has it. Near the wall a tank on the four-lane road (Hard, Expert; lanes 96 px
apart) can overlap its neighbour's; a shot takes the nearest, as for tanks at different depths. A tank's lane, depth and
ground line never move. The art draws on the same rectangles (bastion-big-check: within
2 px), so a far tank is easier to hit by exactly as much as it is easier to see. States add `big: 1`; `rev` stays 5.

- **Deal:** the same proved seeds (`BASTION_DEAL_V5`, 150 a level): the paced oracle (held to the human limits) takes
  every one to exactly 200 at its level on bastionRev 7 through the server replay (bastion-big-check, all 600).
- **Older rounds:** bastionRev 6 and every earlier stamp replay exactly as before: 48 bastionRev 6 runs recorded on main
  before the stamp (`scripts/fixtures/bastion-big-legacy.json.gz`, `scripts/bastion-big-legacy-record.ts`) replay to
  the same log, score, parts, final state and checkpoints. Deal pin **`bastionPreBig`** deals bastionRev 6 as before.
- **Checks:** bastion-big-check; arcade-self-replay-check's `bastion/v7-*` entries (appended last).
- **Look (display only, Joe's review round 2):** bastionRev 7's play and finish draw the signed mockup's sandstone brick
  wall from the wall line to the bottom of the screen (pillars either side, no navy panel), the gun mounted at the
  bottom (pivot 195, 700; barrel 118, so its muzzle sits 18 px above the wall line), and SHELLS (five brass cartridges
  and the count) and RELOAD (Ready or the seconds left, the bar, its green zone and needle) as two pills on the wall, the
  hint and the one-time tip above them on dark chips. Older stamps keep the parapet, the panel and the gun on the parapet.
  Input is unchanged: a tap anywhere is the fast-reload tap, a swipe down the early reload.

## bastionRev 6 (Overcharge, stage 12 O3, 4 Dec 2026)

Rooms, practice, rated play and the Daily deal **`bastionRev 6`** (`BASTION_REV_OC`), Joe's rule for Overcharge (a new stamp
per game, older rounds replay exactly, no score-band tuning). It is bastionRev 5's game exactly at every level (the same plans, waves, lanes, drones and reload rules), on exactly the proved seed bastionRev 5 dealt, with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every hit point of armour destroyed inside the window counts twice towards Armour (`ocExtra`; the core's straight line takes the hit points + those, still full at each level's `hpFull` and capped at 110, and the total at 200). Weak spots, fast reloads, drones and Base intact are as before. The state's own `rev` stays 5. The reveal's line reads "52 of 57 hit points · 27 of 30 tanks (8 more in Overcharge)".
- **Built** by the shared wrapper `withOvercharge(game, units)` (`src/lib/arcade/overcharge.ts`, O1's): bastionRev 5's game at the level, plus the window on the state and the hit points destroyed inside it counted once more.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`. The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, folded into the checkpoint checksum last, so every older stamp's checksums are
  unchanged. The pin `bastionPreOvercharge` deals bastionRev 5 (at every level) as before.
- **Intro demo:** a demo recorded on bastionRev 5 or 6 (Normal; a bastionRev 4 Normal demo still plays) plays; re-recording comes in the final pass.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o3-check proves it.

## Levels (D5, 23 Nov 2026): bastionRev 5, the ladder

The polish plan's difficulty session D5 (docs/polish-plan-final/difficulty-spec.md "### Iron Wall"; Joe approved the
fourth lane on 20 and 23 Nov 2026 and the Normal refit on 23 Nov 2026). **Every level deals bastionRev 5**
(`BASTION_REV_LADDER`, `BT5_LEVELS` in `bastionTank.ts`, frozen under the stamp; the deal stamps `level` off Normal).
The lever is **the tanks in each wave**, with a fourth lane to carry them from Hard. Stored bastionRev 4 rounds (Easy,
Normal, Hard) and the bastionRev 3 rounds dealt as Expert before replay and score exactly as before
(bastion-ladder-check section 1: 144 runs recorded before the change, `scripts/fixtures/bastion-rev5-legacy.json.gz`).
Checks written for bastionRev 4 pin `bastionPreLadder` (`pinBastionPreLadder(true)`): rev 4 at Easy, Normal and Hard and
rev 3 at Expert, on any seed, exactly as rooms dealt them.

- **Normal is bastionRev 4's Normal game exactly** (the same plan, waves, drones and rules; every recorded rev-4 Normal
  log plays tick for tick to the same state), with one scoring refit (Joe's rule of 23 Nov 2026: each feature's full
  line at about what the realistic elite takes on three runs in four): **Weak spots full at 28 hits** (was 30; the elite's
  first quartile on Normal is 27, and 27 put the elite at 200 on 68 % of runs, over the 40–60 % aim, so 28). The
  checkpoint carries the stamp, so a bastionRev 4 client's log on a bastionRev 5 puzzle is flagged.
- **The four-lane road** (Hard and Expert): four 96 px lanes at the wall (`BT5_LANE_X` −144, −48, 48, 144; a 94 px heavy
  fits each inside the road's 192 px half width, 2 px from the next lane's), carried as lane ids 3–6 (`BT5_LANE0`), so
  every rectangle helper, the planner and the bots keep their signatures and the three-lane ids 0–2 are untouched. The
  plan (`bastionPlanV5`, its own stream of the seed) never puts two tanks running in one lane and uses every lane. Art:
  the same backdrop with the road split into four lanes (`paintFourLaneBackdrop`: a worn tyre lane either side of each
  lane's centre, three dashed dividers, its own cached layer `bastion-set:<setting>:4`), the panel's cracks spread over
  the four lanes (`BT5_CRACK_X`), the reveal's slots narrowed for nine tanks a wave; tanks are painted by the same
  `paintTank` on their rectangles (within 2 px, bastion-ladder-check section 8) and drawn through the same view
  (`bastionView.ts`), whose exact inverse the stage sends (every drawn pixel of a four-lane tank maps to the matching side
  of its rectangle). Every older stamp's frame draws pixel for pixel as before (`scripts/fixtures/bastion-ladder-art.json`,
  recorded on the renderer before the change). No input mapping assumes three lanes (the aim is a point; desktop keys
  are the mouse, R and Space).
- **Parts** (exactly 200 at every level, `BASTION_STD_SPEC_V5`): rev 4's Armour 110, Weak spots 30, Fast reloads 20, Drones
  30 and Base intact 10, each on a straight line to its level's own full line (decision 12, per-level scoring lines; set
  from the realistic elite's runs: the core where its first quartile needs it, each feature at about its first quartile).
- **Proof**: every level deals only seeds on which the **paced oracle** (`scripts/bastion-ladder-oracle.ts`: the flawless
  planner held to Joe's human limits, a tank or drone noticed 0.25 s after it appears and the crosshair 0.15 s more to
  reach it, the same after a tap or a reload swipe) scores exactly 200 through the server replay. The lists are
  `src/lib/duel/bastionDealV5.server.ts` (150 seeds a level from the skill-band room seeds; Easy, Normal, Hard and Expert
  all 150 of the first 150 tried), built by `bun scripts/bastion-ladder-deal.ts [--check]` (byte for byte).

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Lanes | 3 | 3 | **4** | **4** |
| **Tanks a wave** (in all; heavies) | **4** (20; 1) | 6 (30; 5) | **8** (40; 10) | **9** (45; 12) |
| Wave shapes (scouts / mediums / heavies) | 4/0/0, 3/1/0, 2/2/0, 2/2/0, 1/2/1 | rev 4's plan | 5/3/0, 4/3/1, 3/3/2, 2/3/3, 1/3/4 | 5/3/1, 4/3/2, 3/3/3, 2/4/3, 1/5/3 |
| Wave pace, % of each type's speed | 32 36 41 56 74 | 36 41 46 64 82 | 40 46 51 66 84 | 56 56 56 70 88 |
| Green zone (‰; ms) | 160 (320) | 80 (160) | 60 (120) | 45 (90) |
| Weak spot open, ticks of 90; size | 88; 260 % | 84; 240 % | 66; 120 % | 60; 100 % |
| Base hits that end the run | 5 | 4 | 3 | 3 |
| Drones: speed (px a tick); size | 1; 200 % | 1; 120 % | 3; 100 % | 4; 100 % |
| Hit points in the run | 30 | 57 | 85 | 99 |
| Armour full at (hit points) | 30 (all) | 57 (all) | 80 | 87 |
| Weak spots full at (hits) | 17 | **28** | 13 | 11 |
| Fast reloads full at | 10 | 10 | 10 | 10 |
| Drones full at | 3 | 3 | 1 | 1 |
| Base intact full with (hits taken) | 0 | 0 | 1 | 2 |

Tuned against the spec's proposal (Joe: "tune the numbers until the ladder test passes"): Easy's Weak spots line from 20
to 17 (at 20 the elite reached 200 on 27 % of Easy runs, below Normal); Hard's last two waves eased from 73 / 95 % to 66
/ 84 % and Expert's from 80 / 104 % to 70 / 88 % (at the proposed paces the human-limited elite held the base on 36 % of
Expert runs and no line could bring it to a fifth at 200; Expert stays at or above Hard on every wave, so no level up
is an aid).

### Measured (the D5 ladder, 96 deals a level; the skill-band bots under the human limits, graded by the server)

`bun scripts/d5-ladder-record.ts bastion --deals=96` (`scripts/fixtures/d5-ladder-bastion.json.gz`), before (bastionRev 4
at Easy, Normal and Hard, bastionRev 3 at Expert, any seed) and after (bastionRev 5 from the proved lists):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Average player, before | 172.6 | 156.0 | 101.8 | 87.9 |
| Average player, after | 175.5 | 151.5 | 111.0 | 86.4 |
| Realistic elite (mean), before | 197.9 | 196.1 | 161.7 | 146.0 |
| Realistic elite (mean), after | 199.8 | 197.0 | 190.7 | 179.9 |
| Elite at 200, before | 17 % | 17 % | 0 % | 0 % |
| Elite at 200, after | **93 %** | **55 %** | **43 %** | **28 %** |
| Base held (elite / average), after | 100 / 100 % | 100 / 91 % | 92 / 20 % | 65 / 0 % |

Joe's ladder test passes on the table (bastion-ladder-check section 7): the average player steps down 24, 41 and 25
points, every level's average is above 15, and the elite reaches 200 strictly less often each level up, on Expert on
28 % of runs. The guides the ladder test leaves to judgement: the average's Hard (111) and Expert (86) sit above the
spec's 55–75 and 25–45, and the elite's means above 150–175 and 120–150, because the per-level lines that let the best
players reach 200 also lift every score below them (the average player's armour and weak spots fill more of a lower
line); the elite's share at 200 is what the ladder reads.

## bastionRev 4: levels (15 Nov 2026, the difficulty levels; docs/design/difficulty/README.md)

Joe found Iron Wall much too hard. With his approval (15 Nov 2026: "Iron Wall's today game becomes Expert; Normal and
Hard are new, gentler games", an exception to the framework's "Normal stays today's game" rule for Iron Wall only):

- **Expert is bastionRev 3's game exactly**: the Expert deal is a `bastionRev: 3` puzzle stamped `level: "expert"`, so
  it plays, replays and grades on rev 3's untouched sim (bastion-levels-check grades 40 recorded rev-3 runs with the
  Expert stamp and without, identically).
- **Easy, Normal and Hard are bastionRev 4** (`BASTION_REV_LEVELS`, dealt in rooms; rated play and the Daily take
  Normal). The puzzle's `level` (none = Normal) picks the level's numbers, `BT4_LEVELS` in `bastionTank.ts`, frozen under
  the stamp. The registry entry (`GAME_LEVELS.bastion`) names the stamp each level deals. Rev 4 is rev 3's plan, drones,
  rules and parts with these levers:

| Lever | Expert (rev 3) | Hard | Normal | Easy |
| --- | --- | --- | --- | --- |
| Wave pace, % of each type's speed | 44 50 56 80 104 | 40 46 51 73 95 | 36 41 46 64 82 | 32 36 41 56 74 |
| Green zone (‰ of the sweep; ms) | 45 (90) | 60 (120) | 80 (160) | 160 (320) |
| Weak spot open, ticks of 90 | 60 | 66 | 84 | 88 |
| Weak spot size (of 14 × 14 at the wall) | 100 % | 120 % | 240 % | 260 % |
| Base hits that end the run | 3 | 3 | 4 | 5 |
| Heavy tanks (the first in spawn order; the rest are mediums) | 8 | 8 | 5 | 2 |
| Hit points in the run (Armour's 110 is a share of these) | 63 | 63 | 57 | 51 |
| Drone speed, px a tick (crossing) | 4 (1.8 s) | 3 (2.4 s) | 1 (7.3 s) | 1 (7.3 s) |
| Drone size (of 24 × 10) | 100 % | 100 % | 120 % | 200 % |

  The weak-spot size and the drones' speed and size are levers beyond Joe's list (decisions for Joe): without them the
  60 points of weak spots and drones stay at Expert's precision on every level, and no human-limited player gets near
  Normal's target. Every level keeps the 60 s run (63 s clock); the run is 30 tanks in rev 3's lanes, spawns, speed
  changes and weak-spot phases (`bastionPlanFor`), the drones rev 3's paths (`bastionDronesFor`). Weak spots and drones
  are drawn on their rectangles (`paintTank`'s `weakPct`, `paintDrone`'s `sizePct`: the 100 % drone scaled about its
  centre); the HUD's BASE and the reveal's base plates read the level's base.
- **Parts** (exactly 200 at every level, `BASTION_STD_SPEC_V4`): Armour 110 (the level's hit points on a straight
  line), Weak spots 30, Fast reloads 20, Drones 30 (10 each), Base intact 10 (all of it unhurt, half with one hit, of the
  level's base). Challenge goals are unchanged (the same parts and maximums).
- **Proof**: the oracle scores exactly 200 on every tuning (0–59) and fresh (10000–10199) seed at every level through
  `gradeAnswer` on the dealt puzzle (bastion-levels-check); arcade-standard-check's entry is Normal's, with Easy and Hard
  in its extra section. Checks written for rev 3 pin `bastionPreLevels` (`pinBastionPreLevels(true)`).
- **Weak spots drawn inside the tank** (16 Nov 2026, Joe: "draw the bigger weak spots inside the tank's outline on
  every level, keeping the bigger hit area"; display only, no stamp): the hit square is unchanged (120 / 240 / 260 % of
  14 × 14); the vent drawn for it is the biggest whole disc inside both the hit square and the tank's silhouette
  (`bastionVent`, the fits kept in `BT_VENT_FITS` and recomputed by bastion-levels-check), its glow clipped to the
  silhouette (`paintWeakSpot`, `bastionTankSilhouette`). Hard's 120 % vent fits on its square on every tank; on Normal
  and Easy the scout's fills its hull, the medium's and heavy's (radius 11.4 to 12.25 px at the wall) are smaller than their
  33 to 36 px hit squares (half-side 16.5 to 18) and sit a few px inward, the rest of the square still hitting round them. This is an exception to
  the arcade bounds rule (art within 2 px of the collision bounds) asked for by Joe. Expert (rev 3) and rev 2 draw pixel
  for pixel as before. Before / after sheet: `docs/design/pages-review/action/bastion/weak-spots-before-after.webp`.

### Measured (15 Nov 2026; 60 room seeds a level, the skill-band bots under human limits)

The bots play with **human limits** (`BASTION_HUMAN_LIMITS` in `scripts/arcade-skill-bands/bots/bastion.ts`, on with the
skill-band tool's `fixes`, so the level tool and the band tool use them and every older check keeps its bots): a new
tank noticed no sooner than 0.25 s, 0.15 s to move onto the next target, aim no better than 5 px sd (the crosshair
floats above the thumb), a lead misjudged by 25 % sd, the reload needle timed to 30 ms sd; a tank within 5 s of the
wall whose weak spot can't be hit now takes a hull shot, and even a top player aims at the hull now and then (weak-spot
aim at most 95 %). Without the limits the elite bot scores 191 on Expert (rev 3), which is not what a person plays.

Average score (finished = the base still standing at the end; star = runs at 175+):

| Bot | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Weak | 106 (50/60 finish) | 74 (14/60) | 41 (0/60) | 33 (0/60) |
| Average | 172 (26/60 star) | 153 (4/60 star) | 104 (19/60 finish) | 89 (2/60 finish) |
| Good | 194 | 186 | 155 | 146 |
| Great | 198 | 195 | 161 | 147 |
| Near-perfect | 198 | 197 | 161 | 147 |
| Elite | 198 | 197 | 162 (58/60 finish) | 146 (51/60 finish) |
| Flawless (oracle) | 200 | 200 | 200 | 200 |

`bun scripts/level-tune.ts bastion --level=all --seeds=30` (the shared tool as on main at de3bec96, checkpoints every
300 ticks, which is Iron Wall's own `BT2_CHECKPOINT_INTERVAL`; no `--human-limits` option: the limits are the bastion
bot's own, above, applied through `fixes`; graded by the server on real deals):
Easy elite 197.8, Normal 197.6, Hard 161.4, Expert 144.3 (finished 100 / 100 / 100 / 77 %). The steps show most below
the top: an average player moves from 89 (Expert) to 104 (Hard), 153 (Normal) and 172 (Easy, a star in 43 % of runs).
"Well" on Expert: the human-limited elite player averages 146, finishes (base standing) in 85 % of runs and scores
160–172 on its best boards.

## The Action overhaul (15 Nov 2026, phase 2 step 4; display and sound only, no stamp)

From Joe's review (`docs/design/game-reviews/action.md`). Play, deal and scoring are unchanged on every revision
(bastion-overhaul-check replays the stored rev 2 and rev 3 runs to the same scores).

- **The setting changes with the battle** (`src/lib/arcade/bastionLook.ts`, the same for every player, from the round
  clock): waves 1–2 a clear evening (slate sky paling to the horizon, a low sun, two ridges of peaks), waves 3–4 a
  dusty desert (amber haze, rolling sand hills, no skyline ruins), wave 5 a battle-smoke storm (a red-orange sky, smoke
  columns over fires on the skyline). Each setting cross-fades into the next over 1.5 s from its wave's start
  (`bastionSettingMix`, `BT_SETTING_FADE` 90 ticks); the play screen's scenery beyond the world repaints once per
  setting (`sceneKey`). Only the backdrop changes: road, lanes, tanks, crosshair and panel keep their colours, every
  haze sits behind the tanks, and the far tanks' fog takes the setting's tint.
- **Far tanks read at the horizon**: past 620 px from the wall (`BT_FAR_MARK_Z`) a tank gets a thin pale outline on its
  hull and turret edges (fading in over 200 px, inside the 2 px bounds rule) and a type badge over its health pips (S
  Scout, M Medium, H Heavy; 16 × 15 view px, the letter 11 px, a ring in the type's colour; `paintTankBadge`, drawn in
  view pixels so it never shrinks).
- **The panel**: navy with a champagne-gold rule and gold SHELLS / RELOAD labels at 13 px; the hint line 13 px.
- **The reload tip**: the first time the magazine runs dry, and only if the run's first reload was that one, the panel
  shows "Tip: swipe down to reload early" in gold for that reload (`bastionSwipeHint`, from the sim's own counters, so
  replays draw it the same); never again in the run.
- **Materials** (the materials pass, same day; display only, drawn in code and cached per setting, no shipped images):
  asphalt road (aggregate, worn tyre lanes, tar seams, worn solid edges and dashes, sand on the shoulders in the dust),
  sand grain and ripples, sunlit peak faces and dune ridges, storm smoke with volume and a plume off every burning wreck,
  painted-metal tanks (lit top plane and front edge, track links, a lit turret dome with a specular glint, a ground
  shadow no wider than the hull; all inside the tank's rectangles), a gunmetal barrel on a cast mount, a concrete
  parapet with a lit coping, glass shell capsules and a recessed reload gauge with a steel needle. No glow edges, no
  glare over the HUD or the panel's numbers.
- **Intro**: the still is the game's own art (the dealt stamp: bastionRev 3, then bastionRev 4 at Normal since the levels; seed 7, 10.7 s in, `ArtStill`).
- **Sounds**: new slots waiting for files (`docs/sound-cues/action-elevenlabs.md`): weak-spot ting, shells snapping in,
  jam grind, debris, near miss (a shell on open ground within a tank-length of a hull, `bastionNearMiss`), panel crack,
  WALL HELD, the tip, and the desert wind and storm-fire ambience beds.
- The crosshair floats **120 px** above the thumb (`FINGER_LIFT` in `src/puzzles/bastion.tsx`; the review read an
  older 100 px note).

### Stage 2: effects and the answer reveal (15 Nov 2026; display and sound only, no stamp)

Every effect observes the sim (its counters, cooldown, reload fields and the last second's landings) and never writes
to it; a replay draws and sounds it the same. Rules and timings in `bastionLook.ts`, art in `bastionTank.renderer.ts`.

- **Firing**: the barrel alone kicks 3 px back along its line for 80 ms (`bastionKick`, from the fire cooldown; the
  mount, world and arena never move, and no kick under reduced motion) and a crisp four-point muzzle star shows for 3
  ticks (`bastionFlashAge`), no glow. Sound `bastion.cannon`.
- **A shell in flight**: a brass tracer with a short trail, and its shadow sliding over the road from the wall to the very
  point it will land on, darker as it closes (`bastionShellShadow`); none for a shot into the sky.
- **A hit**: sparks off the armour (14 ticks) and a dent pressed into the hull's upper plates for each hit point lost
  (`paintDents`, at fixed places for that tank, inside its rectangles); the tank's white hit wash is now at most a third.
- **A weak-spot hit**: the vent flashes gold every time (a disc, then a ring opening out; 14 ticks), on top of
  `bastion.weak` the higher `bastion.weakTing`.
- **A kill**: a burst of flame petals, armour chunks in the tank's livery flung out and falling (none under reduced
  motion; half under reduced effects), the smoke, and "+n" rising off it, 20 px (n the tank's armour on the Armour line,
  `bastionKillPoints`: 2, 3 or 7 on Iron Wall; gold on a weak-spot kill). Sounds `bastion.kill`, `bastion.debris`.
- **A near miss** (a ground landing within a tank-length of a hull, `bastionNearMiss`, decided once per landing): a
  bigger, dustier puff and CLOSE rising, 14 px. Sound `bastion.nearMiss`.
- **A fast reload**: the needle turns green with a thin ring; as the reload ends the five shells snap in one by one, 4
  ticks apart, a click each (`bastionSnapLit`, `bastion.shellIn` played per shell, a step higher each), while the green
  needle fades at the half-way mark. The sim's magazine is already full: the next shot is taken at once.
- **A jam**: the needle turns red and shakes for 18 ticks (no shake under reduced motion). Sounds `bastion.jam`,
  `bastion.jamGrind`.
- **A base hit**: the heavy `bastion.baseHit`, the impact haptic, the red edge flash, and a crack across the bottom
  panel's glass from where that tank came through (`bastionCrackPath`, starting 126 / 236 / 336 px by lane, clear of the
  labels; it flashes white as it splits and stays all run). Sound `bastion.panelCrack`.
- **The end card**: the stage holds its submit 1.8 s (`bastionEndHoldMs`; the finished run is the draft meanwhile); the
  field dims, the five waves tally one by one 150 ms apart (WAVE n, a pip for each of its tanks: orange destroyed, red
  reached the wall, dark not stopped; "4 / 5"; `bastion.tally` a step higher each), then WALL HELD in gold
  (`bastion.wallHeld`) or BASE DOWN in red. The tally comes from the art's memory of the run (`observeRun`, a ledger of
  each tank's fate, `bastionLedgerStep`); a lone frame of a finished run shows its total only. Reduced motion: the whole
  card at once.
- **The answer reveal** (the shared `RunPicture` hook, drawn by ArcadeReveal under the score and breakdown in place of the stat tiles;
  `Reveal` draws the same): four big numbers with plain labels (armour knocked out of 63, weak-spot hits, fast
  reloads, drones down), then the run in one picture (`paintBastionSummary`): each wave's tanks in the order they rolled
  on, drawn by the game's own art (in colour with their dents: destroyed; faded: not stopped; on a red plate: reached
  the wall), a gold dot under a tank for each weak-spot hit on it, the wave's kills big on the right; then the drones and
  the base's three blocks, cracked for each hit, and a two-line key. It comes from the stored log replayed tick by tick
  through the real sim (`bastionTankLedger`, `src/lib/duel/bastionLedger.ts`), whose end is the server replay's; the score
  shown is the stored one.
- **No edge glow**: Iron Wall is on the shared edgeless list (`ACTION_EDGELESS_GAMES`); the effects above, drawn by its own
  renderer from the sim's landings and reload fields, replace the success layer's edge frame (the red miss pulse stays).
- Review frames: `bun scripts/shots/bastion-fx-shots.ts [--out=<dir>]`. bastion-overhaul-check sections 9 and 10.

### Levels (stage 3, with the difficulty framework; not built yet)

Joe finds today's game much too hard: **today's game becomes Expert**. The levers, each a new stamp with its own
oracle proof of 200 (`scripts/bastion-oracle.ts` on every level's seeds):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Wave pace (`BT3_WAVE_PACE` and the early waves' paces) | much slower | slower | a little slower than today | today (bastionRev 3) |
| Green zone (`BT3_ZONE_W`) | very wide | wide | wider than today | 45 ‰ (90 ms) |
| Weak spots open (of every 90 ticks) | most of the time | longer than today | slightly longer | 60 |
| Base hits allowed (`BT2_BASE`) | 5 | 4 | 3 | 3 |
| Heavy tanks | few | fewer | today's | today's |

Every level keeps the 60 s clock (under the 120 s rule), the grace (a run never ends on the first base hit) and Normal
for rated rooms.

**Challenges and the star after stage 3.** Stage 1 leaves play unchanged, so Iron Wall's four Classic challenges
(Drone strike: all three drones; Hold the wall: the base untouched; Quick hands: ten fast reloads; Weak at the knees:
30 weak-spot hits) and the 175 star were re-checked against today's game and stand as they are (practice-goals-check;
the Near-perfect median is 180 on bastionRev 3, so a strong player can earn the star). Stage 3's Normal will be easier
than today (today becomes Expert), so every challenge and the star are re-checked then against the new Normal, and any
that must change get new text and number together (`bun scripts/challenge-catalogue-doc.ts`).

## The view (3 Nov 2026, the Action polish; display and input mapping only, no stamp)

Joe's audit: about half the screen was sky, so the tanks, pips and weak spots were small and far. The view
(`src/lib/arcade/bastionView.ts`) draws the sim's perspective with less sky: the horizon 60 px higher on the screen (190
for 250; the brief said "lower the horizon", meaning less sky) and every depth scale s drawn as s^P (P = 350 / 410), so the
wall line and everything below it (the gun, the wall, the panel) stay put, the road's edges stay straight into the new
vanishing point, and each depth is drawn at a uniform scale s^(P − 1): 1 at the wall, about 1.11 mid-field and 1.27 where
the tanks roll on. Each tank is drawn as its own collision rectangles under the warp's affine at its centre (that scale and
the warp's shear there), within 2 px of the exact warp everywhere on it; impacts and shells follow the same map, the drones
move up with the sky. The stage keeps the crosshair in view pixels and sends its exact inverse (`btWorldX`, `btWorldY`), so
the shell lands where the crosshair is drawn. iron-wall-view-check proves the inverse (to 1e-6 px) and that every drawn tank
pixel more than 2 px from its edge maps to the matching side of its rectangle (about 100,000 pixels over every kind, lane
and depth).

The permanent hint line ("Drag to aim · lift to fire · swipe down to reload early") is gone from the play screen (the intro
says it); the reload's own words ("Tap while the needle is in the green", "Fast reload!", "Jammed!") still show. The HUD is
the Action HUD's chips (WAVE and DRONES left, BASE right).


Shown as **Iron Wall** since 3 Nov 2026 (display name only, `gameNames.ts`; the id `bastion` and every stored round,
best and history stay; "Bastion" was dropped as a trademark risk). Rooms deal **bastionRev 3**
(section "bastionRev 3: Iron Wall" below); rev 2 and the original unstamped Bastion replay and score exactly as before.

## bastionRev 3: Iron Wall (3 Nov 2026)

Joe found wave 5 too hard and his scores too low on his phone. Rev 3 keeps rev 2's plan exactly (the same 30 tanks,
lanes, spawn moments, speed changes and vent phases from the seed) and changes, on the new stamp only:

- **Waves 4 and 5 eased:** pace 80 % and 104 % of each type's speed (rev 2: 100 % and 134 %), wave 5 the most
  (−22 % against −20 %); waves 1–3 unchanged (`BT3_WAVE_PACE`, `bastionWavePace`).
- **Fast reload:** the green zone 45 ‰ of the sweep (90 ms; rev 2 30 ‰, 60 ms), still ending before half time
  (`BT3_ZONE_W`, `bastionZoneW`).
- **Drones** (the new obstacle and skill feature, `bastionDrones`): three a run, each crossing the sky once on a fixed
  seeded path from its own stream of the seed (so the tank plan is untouched): its moment inside its window
  (13–17 s, 27–31 s, 48–52 s: ticks 780 / 1620 / 2880 + up to 240), the side it enters from and its height at each end
  (100–190 px, well above the horizon at 250), flying straight at 4 px a tick (across in 110 ticks, 1.8 s). Small: a
  24 × 10 rectangle (`bastionDroneRect`), drawn exactly on it (`paintDrone`). A shell into the sky lands 30 ticks later
  (0.5 s), so it must be led about 120 px. A shell landing on its rectangle downs it (`drones`, `droneMask`, an impact
  with `r` 5). Drones never touch the base. A cleared field ends the run only once the last drone has gone.
- **Parts (exactly 200):**

| Part | Max | How |
|---|---:|---|
| Armour (core) | 110 | straight line: floor(110 × hit points destroyed ÷ 63) |
| Weak spots | 30 | 1 for each weak-spot hit, up to 30 |
| Fast reloads | 20 | 2 for each fast reload, up to 10 |
| Drones | 30 | 10 for each of the 3 drones shot down |
| Base intact | 10 | 10 with 3 of 3 left at the end, 5 with 2 of 3, else 0 (0 once it fell) |

  No input scores 0; any input at least 1. **Core target:** all 63 hit points (every tank). Rev 3's checksum adds the
  drones (rev 2's is unchanged).
- Display (every revision): the crosshair floats **120 px** above the thumb (100 on 3 Nov 2026, 120 since the shared screens batch; was 60; input mapping only), scenery along
  the lane edges and the horizon (rocks, broken walls, scrub, steel tank traps, two burnt-out wrecks, ruins on the
  skyline; all at least 200 px out from the centre at scale 1, outside the road's 192 px edge, so nothing covers a lane
  or a shot; `BT_SCENERY`); a Drones pill between Wave and Base on rev 3; flak puffs for sky misses; the drone's fall.
  New tile: a heavy tank with its glowing weak spot seen through the crosshair at dusk.
- **Proof of 200:** the oracle (`scripts/bastion-oracle.ts`, rev 3: fires at each drone where it will be as the shell
  lands, unless a tank is close to the wall) scores 200 with all three drones on every tuning (0–59) and fresh
  (10000–10199) seed through the server replay (bastion-check) and on every seed tried while tuning (1,260 in all).
- **Bots:** rev 2's levels unchanged; each tries a drone `droneTries` times (weak and average once, good and great
  twice, near-perfect and elite three times), leading it from its motion with the level's judgement and aim.

### Skill bands before → after

`bun scripts/arcade-skill-bands.ts bastion --rev=now --levels=all` (200 fresh seeds `--from=10000`, 60 tuning seeds):

| Seeds | | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| fresh 10000–10199 | rev 2 (before) | 37 | 79 | 140 | 160 | 179 | 191 | 200 |
| fresh 10000–10199 | rev 3 (after) | 33 | 88 | 146 | 161 | 180 | 192 | 200 |
| tuning 0–59 | rev 2 (before) | 37 | 82 | 133 | 156 | 176 | 191 | 200 |
| tuning 0–59 | rev 3 (after) | 33 | 87 | 146 | 161 | 181 | 192 | 200 |

Against the targets (weak 30–60, average ~90, good 120–140, great ~160, near-perfect ~175, elite 185–195, flawless
200): average comes up to the target (79 → 88: easing waves 4–5 means an average player no longer always loses the base
in wave 4), great, elite and flawless land; good sits 6 above its range and near-perfect 5 above. Why: with the easier
waves a good player now clears nearly the whole field, so good's core is almost full; the drones (good downs about
4 in 10) and the weak spots are what separate good from great. Tried while tuning (paired runs on the same 200 fresh seeds): paces 84/100 to 92/112, drones 3 or 4 px a tick, 28 × 12 or 24 × 10, and
part splits from Armour 90–125; every mix that brought good under 140 put average under 85 and weak under 30, so I
kept average on target and the gaps clear (weak → average 55, → good 58, → great 15, → near 19, → elite 12, → flawless 8).


Bastion is back in rooms as a new game under its old id: a first-person tank-defence shooter in the arcade's **Action**
group (`src/lib/duel/arcadeGroups.ts`), born on the standard at `bastionRev` 2. The original Bastion (a turret firing at
falling shapes) was retired to practice in October 2026 and never carried a stamp; its stored rounds (unstamped) replay
and score exactly as before through the untouched `src/lib/arcade/bastion.ts` (proved by bastion-check against 40 runs
recorded on main 9486004). Keeping the id keeps every stored round, practice best and the room history pointing at the
same game; the stamp decides which sim plays.

- Sim `src/lib/arcade/bastionTank.ts`, art `bastionTank.renderer.ts`, stage and reveal `src/puzzles/bastion.tsx`
  (`TankStage`), replay `replayBastionTankRun` (`src/lib/duel/bastion.ts`), deal `generateBastion` (any seed).
- 60 s run, 63 s round clock (`BASTION_TIME_MS`, unchanged). World 390 × 720.

## The game

- First person from a gun turret behind a wall at dusk, looking down a road's three lanes that meet on the horizon
  (the look follows Joe's mockups, bastion-mockup.png and bastion-controls.png: slate sky, jagged peaks, earth field).
- **Tanks only.** Scout 1 hit, Medium 2, Heavy 4; orange health pips over each. Each has a round orange **weak spot** (a
  vent on a 14 × 14 square at scale 1), placed by type (a scout's low on the glacis, a medium's on the left of the hull,
  a heavy's at the turret ring) and moving with it: a hit on it does **double damage** while it is **exposed**. Each
  vent is open 60 ticks of every 90 (a seeded phase per tank) and drawn dark while shut; a shell on a shut vent is a
  plain hull hit.
- **Five waves** on a fixed seeded schedule, identical for everyone in a room: every seed deals the same 30 tanks
  (63 hit points; 38 weak-spot chances: one a scout or medium, two a heavy) in the same wave shapes
  (scouts / mediums / heavies: 4/1/0, 3/2/0, 3/1/1, 2/2/3, 1/3/4: the last two bigger); the seed picks each tank's
  lane (never the previous tank's), its moment in the wave's 5 s window and its order, the depth at which it speeds up
  ×3/2 or slows ×2/3 (every tank does once) and its vent's phase. Waves start at 1, 11, 21, 31 and 41 s; the first three
  roll in gently and the last two press hard (pace 44, 50, 56, 100, 134 % of each type's speed; a scout crosses the
  full field in about 7.8 s at 100 %). Tanks in one lane keep their distance.
- A tank that reaches the wall hits the base. The base takes 3 hits; losing all 3 ends the run early, score kept.
- Everything is integer maths: depth in 1/256 units, the perspective scale `256·K/(K+z)` (K 320) from one integer
  division, and every collision rectangle (`bastionTankRects`: hull, turret, weak spot) is exactly what the renderer
  draws (bastion-check records the renderer's drawing and finds every point within 2 px).

## Controls (one thumb)

- **Drag anywhere to aim.** The crosshair floats 120 world px above the finger (60 until 3 Nov 2026, then 100, 120 since the shared screens batch). Slow, small drags move it less than the
  finger (a gain from 0.45 to 1 by finger speed) for fine aim. Recorded as `k = 7` aim events.
- **Lift to fire** (`k = 1`, carrying the crosshair's point). A shell lands 18–30 ticks later (0.3–0.5 s, longer the
  higher on the screen it is aimed), on the front-most tank whose hull or turret covers the point at landing; so a
  moving tank must be led. A shot every 15 ticks at most.
- **5 shells.** Empty, it reloads by itself in 2 s. **Swipe down** (70 px, mostly vertical, under 0.42 s) to reload early
  (`k = 2`; the crosshair goes back where it was).
- **Fast reload:** during a reload a needle sweeps a bar with a green zone (seeded per reload, 250–450 ‰ of the sweep,
  30 ‰ wide: 60 ms). A tap (`k = 3`) with the needle in it finishes the reload at half time (1 s); outside it, the gun
  jams for 0.5 s more. One tap a reload.
- **Computer:** the mouse aims (the crosshair on the pointer; ArcadeCanvasStage's new `hover`), click fires, R reloads,
  Space is the fast-reload tap. The computer layout plays it upright at full height with the dusk carried out to the
  sides (`tall`, `bastionScene`).

## Score (exactly 200)

| Part | Max | How |
|---|---:|---|
| Armour (core) | 140 | straight line: floor(140 × hit points destroyed ÷ 63) |
| Weak spots | 30 | 1 for each weak-spot hit, up to 30 |
| Fast reloads | 20 | 2 for each fast reload, up to 10 |
| Base intact | 10 | 10 with 3 of 3 left at the end, 5 with 2 of 3, else 0 (0 once it fell) |

No input scores 0; any input at least 1. The **core target** is the whole field: all 63 hit points (every tank).

## Proof of 200

The oracle (`scripts/bastion-oracle.ts`) looks 31 ticks ahead through a copy of the run (the tanks' moves and the
shells already flying are fixed), finds for each tank the flight whose landing point is its weak spot while that vent is open, fires at the
tank nearest the wall still owed damage, reloads early whenever the field is quiet and taps the needle in the green.
It scores 200 (every part at its maximum) on every tuning seed (0–59) and fresh seed (10000–10199) through the server
replay (bastion-check), and on every seed tried while tuning (1,000 in all: 0–599, 10000–10199 and two spans of 100
near 2^31).

## Skill bands

`bun scripts/arcade-skill-bands.ts bastion --rev=now --levels=all` (bots `scripts/arcade-skill-bands/bots/bastion.ts`:
the oracle's planner with each level's reaction, lead judgement, aim, patience and fast-reload timing; weaker levels aim
at the hull more, reload only when empty and sometimes forget the tap; the perfect level is the oracle).

| Seeds | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---:|---:|---:|---:|---:|---:|---:|
| tuning 0–59 | 37 | 82 | 133 | 156 | 176 | 191 | 200 |
| fresh 10000–10199 | 37 | 79 | 140 | 160 | 179 | 191 | 200 |

Before the follow-up (the first version of rev 2, never dealt: 29 tanks, waves at pace 68–116, vents always open, an
80 ms green zone, 18 × 11 weak spots) fresh seeds gave 26 / 97 / 175 / 178 / 181 / 187 / 200: the top four bunched and
"good" cleared the field. The follow-up (1 Nov 2026) added the pressure Joe asked for, all on the fixed seeded
schedule: bigger and much faster waves 4–5 (2/2/3 and 1/3/4 at 100 % and 134 %, gentler waves 1–3), a speed change on
every tank, weak spots exposed 60 of every 90 ticks, a 60 ms green zone and the round 14 × 14 vent. Now only strong
play destroys everything: good players lose part of waves 4–5 (and often the base), great ones most of the weak spots,
near-perfect ones a few; elite runs are 9 below flawless.

Against Joe's targets (weak ~30, average ~90, good 120–140, great ~160, near-perfect ~175, elite 185–195, flawless 200):
everything lands but average, about 80, because an average player nearly always loses the base early in wave 4 (three
base hits end the run); easing wave 4 lifts average but squeezes great and elite together, so I kept the gap at the top.

## Checks

- bastion-check (~10 s): the original Bastion's legacy runs, the deal, the plan, the rules, the parts, the oracle at 200
  on 260 seeds through the server and gradeAnswer, rising bands, art on its rectangles.
- arcade-standard-check's entry `scripts/arcade-standard/bastion.ts` (rev 3 since 3 Nov 2026); arcade-self-replay-check's
  `bastion/v2` and `bastion/v3` entries (each appended); replay-check (one run per stamp appended to
  `scripts/fixtures/replay-runs.json`).
- bastion-check's section 9 (rev 3): 48 rev-2 runs recorded on main 63261010 (`scripts/fixtures/bastion-rev2-legacy.json`,
  `scripts/bastion-rev2-legacy-record.ts`) replay and grade as before; the paces, the zone, the drones' rules, the parts,
  the oracle at 200 on 260 seeds, rising bands, the drone on its rectangle and the scenery off the road.

## Sound and haptics

Own slots `bastion.cannon`, `.dry`, `.reload`, `.fastReload`, `.jam`, `.loaded`, `.hit`, `.weak`, `.kill`, `.miss`,
`.baseHit`, `.wave`, and on rev 3 `.droneDown` (`arc_retro_explode` until recorded), each on a shared fallback until a
recording is set (`docs/sound-cues/arcade.md`); `bastion.drone`, a quiet loop while a drone is in the sky, silent until it
has a file (`docs/sound-cues/arcade-effects.md`); the bed `music_bastion`, on Wavefront's track until its own is set.
Haptics: the base hit (`impact`) and the shared arcade buzzer only (no new haptic call).
