# Gold Rush (`goldrush`), a Retro game

Rooms deal **`goldrushRev` 4**, the deep dig at the signed size, since 2 Jan 2027 (the gameplay record,
`docs/gameplay/games/goldrush.md`). `goldrushRev` 3 and 2 (the same sim on their own numbers) and `goldrushRev` 1 (a separate sim)
are below: their stored rounds replay and score exactly as before, drawn at their own sizes.

## `goldrushRev` 4: the signed size, and levels that differ (2 Jan 2027)

Joe: "bring the digger and what it digs up to the signed size", and the difficulty pass (`docs/arcade-difficulty-jan2027.md`), in one
stamp. Everything not listed here is `goldrushRev` 3's. Numbers: `GOLDRUSH4_LEVELS`, `GOLDRUSH4_RULES`, `GR4_*` in
`src/lib/arcade/goldrush2.ts`. Art `drawDigger4` and `objectArt(…, whole)`. Deal `goldrushDealV4.server.ts` (`scripts/goldrush4-deal.ts`).
Pin `arcadePreDifficulty` deals `goldrushRev` 3.

**Size.** One dot of the picture is 1.97 px at 390 wide and 1.89 px at 375; a cell is 22 dots (43 and 42 px).

| CSS px at 390x844 (375x667) | Signed | `goldrushRev` 3 | `goldrushRev` 4 |
| --- | --- | --- | --- |
| Digger, tail to drill tip, driving across | 108 (104) | 47 (45) at rest | 108 (104) |
| Digger, driving up or down | 102 (98) without its load | 47 (45) at rest | 102 (98) |
| Width of the drill and the body | 53 (51) | 41 (40) | 53 (51) |
| Green ore | 53 x 45 (51 x 44) | 45 x 39 (43 x 38) | 53 x 45 (51 x 44) |
| Blue crystal | 55 x 55 (53 x 53) | 47 x 47 (45 x 45) | 55 x 55 (53 x 53) |
| Pink geode | 63 x 53 (61 x 51) | 47 x 39 (45 x 38) | 63 x 53 (61 x 51) |
| Gold nugget | 75 x 63 (72 x 61) | 47 x 41 (45 x 40) | 75 x 63 (72 x 61) |
| Crate | 63 x 63 (61 x 61) | 45 x 45 (43 x 43) | 63 x 63 (61 x 61) |
| Rock | one cell | one cell | one cell |

**What touches grew with it**, each within a dot (2 px) of what is drawn (`gr4Body`, `GR4_FIND_HALF`; arcade-standard-check):

- The body is 33 dots long across the screen (28 up or down) and 26 wide, its tail a dot over the cell it stands in. The drill is 22 (24) more,
  as wide as the body at its root and a point at its tip. It is always out ahead. Against rock, bedrock or the edge it slides back
  into the collar and the body gives way, so nothing ever stands in a rock.
- **Any part of the digger picks up a find it touches**, so the drill takes one two cells ahead and a tunnel empties the finds beside it. A
  find in the ground leaves earth behind it, so a rock over it is not loosened until that earth is dug. One that has fallen leaves the
  tunnel open.
- **A rock landing on any part of the digger destroys it**, the drill included. **A blast damages it** if its square reaches any part, so
  back off three cells when the drill points at the charge. Crossing by 2 dots or less is a graze and counts for nothing.

**The levels.** On `goldrushRev` 3 every level held the same 56 in its top half, so a beginner scored about 30 and a good player about 90 at
every level. Finds are now worth 5, 10, 15 and 25 and lie by level, everything else as it was:

| Level | Loose finds worth 5 / 10 / 15 / 25 | Value in the top half |
| --- | --- | --- |
| Easy | 12 / 8 / 5 / 4 | 140 |
| Normal | 9 / 8 / 5 / 4 | 125 |
| Hard | 7 / 6 / 5 / 5 | 95 |
| Expert | 4 / 5 / 6 / 6 | 70 |

**The deal and the proof.** 120 new seeds a level, each proved by the oracle to bank exactly 200 through the server's replay with at least
6 s left, both on the pad and at a swipe's pace (`arcade-difficulty-check goldrush --full`, `goldrush-swipe-check`).

## `goldrushRev` 3: the deep dig (23 Dec 2026)

How deep to go is the decision: the cave goes a long way down, the finds are few and far apart, the rich ones lie deep, and
each layer of ground is slower to dig than the one above. Everything not listed here is `goldrushRev` 2's, below: moving,
TNT, falls, damage, recovery, crates, the depot, 90 seconds, the input format, one point a point banked, up to 200.

Files: the numbers are `GOLDRUSH3_LEVELS` and `GOLDRUSH3_RULES` in `src/lib/arcade/goldrush2.ts`, the one place to tune them
(then rebuild the deal and `src/lib/levels/goldrushLevels.data.ts`). Deal `src/lib/duel/goldrushDealV3.server.ts` (built by
`scripts/goldrush3-deal.ts`), oracle `scripts/goldrush2-oracle.ts` with `rev` 3, check `scripts/goldrush3-check.ts`, stand-in
player `scripts/goldrush3-standin.ts`. The era pin `goldrushPreDeep` deals revision 2 for older checks.

| Level | Rows | Loose gems worth 2 / 6 / 15 / 30 | Rocks + resting on a gem | Open routes | Walled pockets (double walled) | TNT + crates |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 60 | 7 / 7 / 6 / 4 | 16 + 0 | 3 | 1 (0) | 5 + 3 × 2 |
| Normal | 80 | 7 / 7 / 6 / 4 | 36 + 5 | 2 | 2 (0) | 3 + 3 × 1 |
| Hard | 90 | 7 / 7 / 6 / 3 | 54 + 7 | 1 | 3 (1) | 3 + 3 × 1 |
| Expert | 100 | 7 / 7 / 6 / 3 | 72 + 9 | 1 | 3 (1) | 2 + 3 × 1 |

- **Layers.** Four, a quarter of the depth each. A tile digs in 12, 18, 28 and 40 ticks, top to bottom; a tunnel takes 6
  everywhere. Loose gems of each value lie in their own layer.
- **Spacing.** A loose gem is placed 5, 6, 8 and 8 tiles (across plus down) from every other, by layer, a tile less at a time
  where there is no room (never under 4 on a dealt cave). A pocket holds two worth 30, side by side, from 55 % down.
- **Open routes** end between 15 % and 35 % of the way down.
- **The top half** holds 56 on every cave: the first two gem counts times their values.
- **What is shown.** "Depth 43 of 80"; four kinds of earth (a colour and a mark each) with a line where harder ground
  starts; a gauge in its own strip down the right edge with the layers and the digger, and nothing of what is in the cave.
  The hero is a digger with a spiral drill, drawn plainly within 2 px of its cell until the look is built.

**The deal and the proof.** 120 seeds a level, none of the candidates dropped. The oracle's log on every one banks exactly 200
through `replayGoldrush3Run` and the server's grader, unflagged, with at least 6 s left (goldrush3-check, every run).
The slowest finishes at 57.3 s (Easy), 69.1 s (Normal), 77.5 s (Hard) and 82.9 s (Expert).

### The controls (23 Dec 2026)

Input mapping only: the sim, the replay and the stamp are goldrushRev 3's, and the log holds the same inputs whichever way
it was played (kind 10, `a` 0 to 7). Mapping `src/lib/arcade/goldrushSwipe.ts`, stage `src/puzzles/goldrush2.tsx`.

- **A flick anywhere** on the play area, once the finger has gone 18 px (`GR2_FLICK_PX`, Trial), sends its direction;
  lifting sends the release. Lifted within 150 ms it is one tile, in a tunnel or any layer. Kept down, the digger goes on.
- **A hold ends** when the finger lifts or the digger is blocked by rock, bedrock or the edge; going on takes a new flick,
  so a held finger never drives on by itself once a rock falls away. A finger that wanders never turns the digger.
- **TNT** is bottom right with a dot a charge (hollow: used), **Recover** small at the bottom left, both over the mine.
  Three rows of bedrock are drawn under the last row so a short phone's buttons never cover the bottom of the cave.
- **The four-way pad** is a switch in Settings → Game controls, off by default, kept on the device, in its band under the
  mine. Keys are unchanged.

**The proof at a swipe's pace** (goldrush-swipe-check, every run): the oracle plays by flicks, directions at least 150 ms
apart, the finger down 50 ms before it lifts and up 50 ms before the next flick. 120 of 120 dealt caves a level bank exactly
200 through the server replay with at least 6 s left; the slowest finish at 58.4 s (Easy), 71.6 s (Normal), 77.2 s (Hard)
and 83.7 s (Expert).

**How deep pays.** `bun scripts/goldrush3-standin.ts 40` measures a stand-in player that sees only the screen, waits before
every choice (0.3 s quick, 0.67 s slow), uses no TNT and turns back at a set depth. Mean score on the first 40 dealt caves:

| Turning back at | 25 % | 40 % | 55 % | 70 % | 85 % | The bottom |
| --- | --- | --- | --- | --- | --- | --- |
| Easy, quick | 15 | 38 | 72 | 126 | 180 | 200 |
| Easy, slow | 15 | 39 | 73 | 128 | 184 | 200 |
| Normal, quick | 14 | 38 | 71 | 120 | 171 | 185 |
| Normal, slow | 14 | 39 | 70 | 119 | 160 | 179 |
| Hard, quick | 14 | 38 | 69 | 112 | 131 | 151 |
| Hard, slow | 15 | 37 | 68 | 109 | 117 | 102 |
| Expert, quick | 13 | 34 | 66 | 108 | 147 | 103 |
| Expert, slow | 13 | 33 | 59 | 96 | 106 | 85 |

## `goldrushRev` 2: the surface depot (22 Dec 2026)

Dealt on this branch for a day, before `goldrushRev` 3; the era pin `goldrushPreDeep` still deals it.

Bring the most valuable haul back to the depot before time runs out. One cave under a surface depot, 90 seconds; only
banked value scores.

Files: sim `src/lib/arcade/goldrush2.ts` (every Trial value is a named constant at its top), plain art
`src/lib/arcade/goldrush2.renderer.ts`, stage `src/puzzles/goldrush2.tsx`, round plumbing `src/lib/duel/goldrush2.ts`,
deal `src/lib/duel/goldrushDealV2.server.ts` (built by `scripts/goldrush2-deal.ts`), oracle `scripts/goldrush2-oracle.ts`,
check `scripts/goldrush2-check.ts`. The era pin `goldrushPreDepot` (`dealEra.ts`) deals revision 1 for older checks.

- **Moving.** Four ways, whole tiles. A tap moves one tile; held, the vehicle keeps moving and digs. A press during a
  move is the queued turn. Digging a tile takes 12 ticks, a tunnel 6, and tunnels stay. Rock and bedrock stop it.
- **Gems** are worth 1, 3, 5 and 10, in four bands of depth. They go aboard unbanked. Arriving at the depot banks the
  load and repairs the vehicle. There is no limit on the load.
- **TNT** goes down at the vehicle's own tile: a 3 s fuse, then the square one tile each way. Every charge in reach goes
  off with it. Soil and rock go; bedrock, gems and crates stay.
- **Falls.** A rock, gem or crate with nothing under it shakes for 33 ticks, then falls a tile every 6. A falling rock
  destroys the vehicle; a falling gem or crate is collected on contact, keeps its value, stacks, and can end up under
  rocks. The vehicle holds up a rock resting on it.
- **Damage.** One blast damages the vehicle (25 % slower until repaired), a second destroys it; two charges going off
  together are two blasts. Destroyed, or after emergency recovery (held 2 s): the load is lost, the bank kept, 3 s until it is
  back at the depot, and no TNT is given back.
- **Supply crates** hold more TNT, once each.
- **The end.** 200 banked ends the run. At the buzzer whatever is aboard is lost.
- **The order of a tick**, the same on the phone and the server: input, recovery, respawn, move and pickups, fuses and
  blasts, falls (bottom row first), the depot, the clock.

**Input**: kind 10, `a` = 0 release, 1 up, 2 right, 3 down, 4 left, 5 TNT, 6 recovery pressed, 7 recovery let go.

| Level | Rows | Gems worth 1 / 3 / 5 / 10 | Rocks (resting on a gem) | Open routes | Walled pockets (double walled) | TNT + crates |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 28 | 14 / 18 / 16 / 14 | 10 (0) | 5 | 1 (0) | 5 + 3 × 2 |
| Normal | 30 | 12 / 16 / 16 / 10 | 22 (8) | 3 | 3 (0) | 3 + 3 × 1 |
| Hard | 32 | 10 / 14 / 14 / 6 | 32 (12) | 2 | 5 (2) | 3 + 3 × 1 |
| Expert | 34 | 10 / 14 / 14 / 6 | 42 (16) | 1 | 6 (3) | 2 + 3 × 1 |

Each pocket holds two more gems worth 10. A double-walled one has bedrock over and under it, so only its ends can be
blasted, a wall at a time or with charges that chain.

**Scoring**: Banked 200, a point for a point of value. No points for digging, TNT, depth or surviving.

**The deal and the proof.** 120 seeds a level; the oracle's log on every one banks exactly 200 through
`replayGoldrush2Run`, unflagged, with at least 6 s left (goldrush2-check, every run). The slowest finishes at 39.8 s
(Easy), 44.8 s (Normal), 52.6 s (Hard) and 59.1 s (Expert).

**Shallow loops and recovery** (the page's open detail): on every dealt cave checked the top half holds under 100, so
shallow loops cannot reach 200; recovery banks nothing, so it only saves time with an empty vehicle.

## `goldrushRev` 1 (Dec 2026)


Dig down through three seeded caves for gems, under falling rocks and patrolling beetles, by the light of a lamp that
runs down, and climb out with the pack. Built to the signed round-3 mockup (#752, `docs/mockups/new-games-dec-2026/`,
design page `games/goldrush.md`): Retro pixel art, lamp light, Prop × 2 and TNT × 1. Born on the arcade scoring
standard at revision 1, on the deterministic arcade engine (60 ticks a second, whole-cell grid moves, the seeded PRNG in
the deal only, no floats or clock in the sim).

Files: sim `src/lib/arcade/goldrush.ts`, art `src/lib/arcade/goldrush.renderer.ts`, round plumbing
`src/lib/duel/goldrush.ts` (`goldrushDealOf`, encode / decode, `replayGoldrushRun`), deal
`src/lib/duel/goldrushDeal.server.ts` (built by `scripts/goldrush-deal.ts`) and `src/lib/duel/goldrush.server.ts`
(`generateGoldrush`), stage `src/puzzles/goldrush.tsx`, oracle `scripts/goldrush-oracle.ts`, check
`scripts/goldrush-check.ts`, arcade-standard entry `scripts/arcade-standard/goldrush.ts`, levels
`src/lib/levels/goldrushLevels.data.ts` and the Games page picture `src/lib/levels/pictures/retro-action/goldrush.tsx`.

## The rules as built

- **The cave** is a grid of 10 px cells (Normal 12 × 18): dirt, rock, gem, an open tunnel, the bedrock bottom row with
  the chamber (the ladder, three open cells and the hatch; the last depth has no hatch). The digger starts in the top
  row under the shaft. Every cave is cut round a winding route from the shaft to the chamber door that holds every gem;
  rocks only sit over dirt the route never digs and beetle tunnels cross it at most once, so the route proves every gem
  can be had with no tool (the deal's oracle walks it through the real sim).
- **Moving**: up, right, down, left. Into dirt or a gem is a dig (9 ticks), into an open cell a walk (7 ticks). A held
  direction repeats; a release stops. A gem goes into the pack at its depth's value (4, 6, 9).
- **Rocks**: a rock with nothing under it shakes for 33 ticks (LOOSE), then falls a cell every 6 ticks until something
  holds it. It lands on the digger: crushed, the run ends. The digger standing under a rock holds it up.
- **Prop** (× 2 a depth): armed, it goes in as the digger steps off a cell with a rock over it, and holds the rock for
  good. **TNT** (× 1 a depth): armed, the next move blasts the 3 × 3 ahead (dirt, rocks, props, beetles; gems and the
  chamber stay) instead of moving.
- **Beetles** walk their tunnels back and forth (Expert: one walks a ring). A touch costs a life and 1.5 s of grace;
  a falling rock or a blast kills one. Three lives.
- **The chamber** opens once the depth's quota is in the pack (all its gems but one). In an open chamber: **Exit** (or
  walk onto the ladder) climbs out with the pack; **Deeper** (or walk onto the hatch) goes down with the pack kept, a
  fresh lamp and fresh tools.
- **The lamp** runs down every tick (Normal 25, 24, 23 s a depth); out, the run ends in the dark. The round's clock is
  90 s (5,400 ticks).
- A pack is only banked by climbing out: a run that ends below scores no gems.

### Input format

One kind, 10 (`ARCADE_INPUT_BUTTON`), `a` = 0 release, 1 up, 2 right, 3 down, 4 left, 5 arm / disarm the prop, 6 arm /
disarm the TNT, 7 take the exit, 8 take the hatch. The phone sends an event on the tick it changes (swipe on the cave,
the d-pad's held key, the tool cards, the Exit / Deeper cards, or arrows / WASD, P, T, E, R on a keyboard); the server
replays the log through the same step. Checkpoints every 300 ticks (tick, pack, ended, checksum) catch a desync.

## Levels

| Level | Cave | Gems a depth | Rocks | Beetles | Lamp a depth (s) | Escape par lamp |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 10 × 14 | 6 | 8 | 0 | 22, 21, 20 | 5 s |
| Normal | 12 × 18 | 8 | 14 | 2 | 25, 24, 23 | 6 s |
| Hard | 12 × 22 | 10 | 22 | 3 | 27, 26, 25 | 6 s |
| Expert | 12 × 26 | 12 | 30 | 4 (one on a ring) | 30, 28, 26 | 6 s |

## Scoring (the arcade standard: parts sum to exactly 200)

| Part | Max | Measure |
| --- | --- | --- |
| Gems out | 120 | Banked gem value on a straight line, full at every gem of all three depths |
| Escape | 40 | Out by the ladder: the lamp left, full at the level's par lamp (`stdSpeedInt`) |
| Lives | 25 | Lives left past the first, on a straight line (3 lives: full) |
| Depth | 15 | Depths reached, on a straight line (all three: full) |

A run with no input scores 0; any played run at least 1. The pack counts only once out (a crushed or dark run scores
its depth and nothing for the gems).

## The deal and the proof

Each level deals from its own list of 120 seeds (`goldrushDeal.server.ts`): `generateGoldrush(roomSeed, level)` picks
one by the room seed, so every player in a room digs the same caves; Normal stores no `level`. Every listed seed was
played by the oracle (the witness route, every gem, holding where a beetle walks, Exit at the last chamber) and its log
replayed by `replayGoldrushRun`: **all 480 score exactly 200, unflagged** (goldrush-check, every run).

## Sheets and differences from the signed mockup

The built game's frames are in `screenshots/new-games-dec-2026/goldrush/built/` beside the mockup's
(`screenshots/new-games-dec-2026/goldrush/` on #752), at 375 × 667 and 390 × 844, named as the mockup's (start,
play-a, play-b, hard, win, loss, reveal, easy, normal, expert) plus `breakdown`, with one side-by-side sheet a size
(`goldrush-compare-375x667.png`, `goldrush-compare-390x844.png`: the mockup on top, the build under it). They are the
real practice page, played through the dev audit hook by `scripts/shots/goldrush-shots.ts`: the oracle's log for the
deal the page was given, stopped at the second depth's open chamber (play-b), cut into a crush with the prop armed as
the rock shakes (play-a) or with the TNT armed while digging (hard).

**Joe's review of #771 (19 Dec 2026), the six asks, now built:**

1. *The live cave runs to the controls.* The world is 390 × 610, the arena box of a 390 × 844 screen, so there the
   cave fills it edge to edge and down to the control band; no bedrock band.
2. *Lamp-lit cave.* Warm orange soil in the upper strata, a stronger and wider lamp pool and cone round the digger,
   the cave cooling to violet and slate deeper down.
3. *Plenty of gold.* **Scenery, not score**: about one dealt dirt cell in six shows gold ore half-sunk in the dirt
   (`goldrushOreSpot`; display only, it digs away with its cell in gold crumbs and counts for nothing). The gems stay the
   level's own (8 at Normal): at the first depth bright nuggets with a warm halo and a glint, deeper down cyan gems.
4. *Exit or Deeper.* At the open chamber: the in-world EXIT ("Bank n gems now / safe: they score") and DEEPER
   ("Depth n: gems ×1.5 / more rocks, pack at risk") cards with OR, the Exit and Deeper keys in place of the tools, and
   the pad's left key green, right key amber.
5. *Tags.* LOOSE over a shaking rock, BOOM over a TNT blast, OUT over the digger on the win.
6. *Finishes.* The mockup's slim pill: a green tick, "Out with 24 gems", "three depths, no life lost" and the score in
   gold; a red cross, "Crushed", "pack of n lost" and the score.

**What still differs** (compared at both sizes):

1. **375 × 667 (and other screens wider for their height).** One world at its own aspect on every phone (the arcade
   play-screen rule in `src/lib/arcade/AGENTS.md`; rooms must show every player the same cave), so the world that
   fills 390 × 844 is narrower on a 375 × 667 box (about 281 px wide, 439 tall): the cave's dark rock walls
   (`goldrushScene`) run beside it, and the level pill takes a second row. The mockup draws a 360 px cave at 375 and a
   610 px tall one at 390, which no single world can be. On an iPhone home-screen app (390 × 563 box) the world is
   360 px wide with 15 px of rock either side.
2. **Header.** The mockup draws the shared header of #760 (its ring is the lamp). #760 is not on `main`, so the stage
   has `main`'s header (the round clock as a bar under it, the score right), and the lamp is an 8-segment meter with
   its seconds beside the hearts.
3. **Reveal.** The mockup's reveal is #760's option B (score top, an info row, the whole cave lit with the route in
   gold). On `main` practice shows its results screen and breakdown; the lit map (`goldrushRevealArt`) is built and
   comes into the reveal when #760 lands.
4. **The world's frame.** The mockup's cave sits in a rounded card inset 8 px with a rim (cyan on the win, red on the
   loss); the built world runs to the screen's edges with no card or rim.
5. **The surface.** The mockup's dusk has a headframe with its wheel, a winch hut and a hanging lamp over the shaft;
   the built dusk has the sun, the ridges and pines only.
6. **Ore and gems.** The scenery ore is smaller and flatter than the mockup's nuggets (so a gem never looks like ore).
7. **The chamber.** The built chamber is the bottom row (ladder, three open cells, hatch); the mockup's sits as a side
   room with an arrow from each card to its door.
8. **Frames.** The loss is a crush at whichever depth the shot found a rock to walk under (depth 2 at 375 × 667,
   depth 1 at 390 × 844); the level frames are a few seconds into each level's own deal; the start frame has no ghost
   thumb and reach ring (the mockup's annotation).
