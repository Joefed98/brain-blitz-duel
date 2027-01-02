# Circuit Duel (`circuit`, `circuitRev` 3)

## circuitRev 3 (1 Jan 2027): gold terminals, the split and the loop

The reworked game: the prototype Joe played and passed (`docs/design/mockups-dec-2026/circuit-prototype/`) and the agreed
design (`docs/build-dec-2026/races-final-dec31.md`), rebuilt on the arcade engine. 75 seconds, a 6 × 8 board, three sparks.

| Part | Max | How (Normal; Easy, Hard, Expert) |
|---|---|---|
| Fresh wire (core) | 50 | a straight line, full at 100 (90, 110, 120). A fresh tile counts 1; with Overdrive held 2, then 3 after two tiles of it, then 4 after five |
| Loops | 90 | a straight line, full at 108 (96, 114, 114). A tile on a loop counts 1, a tile inside it 2 |
| Gold terminals | 40 | 5 each, full at 8. Run through counts 1, inside a loop counts 2 |
| Sparks left | 20 | a straight line of the three sparks; nothing if the last burns out |

- **Rules** (`src/lib/arcade/circuit3.ts`): a tap turns a tile; a tap on a crossing the pulse is coming to (up to a second
  and a half ahead) splits it there. The halves run 6% faster with each tile. When they meet, or one runs into the other's
  wire, the loop closes: every tile of it is laid afresh and the pulse waits where they met, its arrow turned by a tap.
  Lose either half and the loop goes with it, for one spark; the other runs on. Three gold terminals are always on the
  board, dealt again in the same order for everybody. A tile beside the edge or a dead square always has a way on.
- **The score on screen only rises** (2 Jan 2027; `circuitShownScore`, display only). The points for sparks left are settled at
  the buzzer, so they join the shown score there. They used to count from the first second, so each lost spark made the score
  fall. The stored score is the same as ever, and the last figure shown is exactly it (circuit3-check, 10).
- **Levels**, one place: `CIRCUIT_LEVELS_V3` in `circuitLevels.ts`. Every level has three sparks (Easy had four).
- **The deal**: 500 seeds a level (`circuit3Deal.server.ts`), each proved at exactly 200 through the server replay by a run
  that never taps twice within 150 ms (`scripts/circuit3-deal.ts`; the runs are in
  `scripts/fixtures/circuit3-deal-witness.json.gz` and circuit3-check replays all 2,000). Dropped: 50 Easy, 169 Normal, 500
  Hard, 815 Expert. **Change a rule or a level's number and run it again.**
- **Older rounds**: circuitRev 1 and 2 are in `circuit.ts` as they were; their rounds replay and score the same (frozen runs
  from the code before this change: `joulz-rev1-lib.ts`, `circuit-rev2-record.ts`).

Made-up players (`scripts/circuit3-bots.ts`), 40 dealt boards a level, low tenth / middle / high tenth. They are guesses at
people: read the gaps.

| Level | Beginner | Good | Master |
|---|---|---|---|
| Easy | 69 / **87** / 107 | 142 / **165** / 180 | 188 / **200** / 200 |
| Normal | 63 / **87** / 100 | 133 / **156** / 183 | 167 / **188** / 200 |
| Hard | 28 / **68** / 86 | 122 / **148** / 168 | 152 / **193** / 200 |
| Expert | 30 / **51** / 76 | 132 / **150** / 164 | 159 / **185** / 200 |

What the loop is worth, the middle of 24 dealt boards:

| Level | Good, no loops | Good, small loops only | Good | Master, no loops | Master |
|---|---|---|---|---|---|
| Easy | 110 | 136 | 163 | 110 | 200 |
| Normal | 110 | 130 | 162 | 110 | 186 |
| Hard | 103 | 129 | 149 | 110 | 193 |
| Expert | 103 | 121 | 153 | 110 | 186 |

- **The screen** (`circuit3.renderer.ts`, `circuit3Look.ts`): the signed December look. Overdrive is a rail beside the board,
  the board's full height and touchable out to the screen's edge, on the right or the left (`circuitRail.ts`, remembered on
  the phone; the arrows at its foot until the first pulse starts). Lit dots on it are the tiles ready ahead. A loop that is
  ready is washed in gold with its count. The word over a loop is what it counts, never points.
- **Sounds**: `circuit.gold`, `.armed`, `.split`, `.loop` (library sounds stand in until there are files).
- **Tile and poster** (1 Jan 2027): photographed again from this game, a pulse split round a gold terminal (`photoSpecs.ts`).
- Checks: circuit3-check (this stamp), circuit2-check, circuit-check. Pictures: `bun scripts/shots/circuit-shots.ts`.

# circuitRev 2

## circuitRev 2 (22 Dec 2026): Overdrive earns nothing itself

The agreed gameplay changes (`docs/gameplay/games/circuit.md`). The board, the pulse, the tiles, the burn-outs and the
75 s run are circuitRev 1's, unchanged; only what they score differs, so one log leaves the same board on either stamp
(circuit2-check proves it).

| Part | Max | How |
|---|---|---|
| Fresh wire (core) | 150 | a straight line of fresh tiles, full at the level's target |
| Best streak | 30 | a straight line of the longest run of fresh tiles, full at 24 |
| Sparks retained | 20 | 20 with no burn-out, 10 after one, 0 after two |

- **Overdrive** still runs the pulse 1.9 times as fast, and that is all it does: the 30 points it had are now Fresh wire's.
  Tapping it on for a tile's last moment gains nothing. The reveal still shows the boosted stretches, as a choice of pace.
- **Trial values, one place**: `CIRCUIT_LEVELS_V2` in `src/lib/arcade/circuitLevels.ts` (speeds, countdowns, sparks, tile
  mix, how long used wire stays, the fresh target). They start as circuitRev 1's figures, in their own table.
- **200 on every deal**: the 150 seeds a level are kept, and every one is proved again through the server replay by a player
  held to human hands (`scripts/circuit2-lib.ts`): no two turns within 150 ms, Overdrive on the other thumb and never
  changed twice within a third of a second, eight tiles of planning, nothing it hasn't seen. (circuitRev 1's oracle could
  turn a tile every tick.) Even with turns a quarter of a second apart, 447 of the 450 Easy, Normal and Hard runs reach it.
- Bot medians, 24 deals a level (weak / average / good / great / near-perfect / flawless): Easy 58 / 128 / 190 / 200 / 200 /
  200, Normal 19 / 83 / 175 / 190 / 200 / 200, Hard 18 / 69 / 120 / 180 / 200 / 200, Expert 3 / 32 / 80 / 142 / 180 / 200.
- Not built: rival burn-outs during play and both boards on the room TV (the page calls the TV view optional).
- Checks: circuit2-check (this stamp), circuit-check (the shared rules and circuitRev 1).

The rest of this page is circuitRev 1's record.

# circuitRev 1

A new Joulz arcade game, December 2026, built from Joe's prototype `prototypes/joulz-dec-2026/4-circuit-duel.html`.
This is the first half: the game is written, proved and measured, and **not registered** (nothing in the app imports it;
rooms don't deal it). The second half registers it.

## Round 2 (13 Dec 2026, after Joe saw the pictures)

- **Wire run full at 120 on Normal** (was 95), and every level scaled the same way, each round-1 figure × 120 ÷ 95
  rounded to the nearest: Easy 80 → **101**, Hard 110 → **139**, Expert 125 → **158** (`CIRCUIT_LEVELS[*].coreFull`).
  Nothing else changed: rim corners, Easy's fourth spark and Overdrive tiles capped at 30 are kept. The stamp stays
  `circuitRev 1`: the game has never been dealt, so there is no older round to keep.
- **The deal re-proved** at the new figures: the oracle still takes every seed to exactly 200 through the server replay,
  **0 dropped of 150 at every level** (the file is byte for byte the same seeds; `bun scripts/circuit-deal.ts --check`
  passes). The oracle's fresh tiles (Easy about 104, Normal 125, Hard 148, Expert 171) sit above every new figure.
- **The reveal is a picture of the run** (below), in place of round 1's text list.
- The bands re-measured (the table below is round 2's).

## Look (second half, 18 Dec 2026)

The look Joe signed off on 14 Dec 2026 (`docs/mockups/joulz-games-gallery/circuit/`, rounds 2 and 3; draft PR #701's
gallery), built into the app. **Display only:** no sim, rule, timing, scoring, deal or input-log change; the stamp stays
`circuitRev 1`. Files: `src/lib/arcade/circuit.renderer.ts`, `src/puzzles/circuit.tsx` (stage, reveal, run picture),
`scripts/shots/circuit-shots.ts` and `circuit-harness.tsx` (screenshots; a tool, not a check).

- **The world fills the screen.** The stage draws at its canvas's own size and fills the arena slot (`portraitFill`,
  `renderAtCanvasSize`): the slim HUD (58 / 48 px), the 6 × 8 board full width (8 px margins) from 4 px under the HUD to
  14 px over the strip, then the slim OVERDRIVE strip (52 / 44 px) at the foot (`ctLayout`; "tall" from a 700 px
  canvas). **Taller tiles:** the width sets a tile's width and the spare height goes into its height (62.3 × 77.8 on
  390 × 844 under a 52 px header and a 34 px home bar; 59.8 × 61.6 on 375 × 667), at most 1.4 × as tall as wide (a
  desktop's tall slot centres the board); a canvas wider than tall keeps square tiles and centres the board. Taps map to
  tiles through the same layout as the drawing (`ctCellAt`, the canvas size noted on the stage's view each draw), and
  the strip's touch area is laid over the strip as drawn (a ResizeObserver on the arena box, `ctLayout(...).od`). The
  input log is unchanged: k1 still carries a column and row, k2 the strip's state.
- **Copper wire on raised panels.** Each tile is a raised dark panel (2 px in from its tile's edge, the bounds rule)
  with a copper wire set into a groove: dim copper until the pulse has run through it, then glowing gold and lighting
  its panel, cooling to amber as its fuse runs down (a corner fuse ring, red in the last 30 %), a white flash as a new
  tile is laid; copper terminal plates flush on the middle of each edge a wire meets; a cross bridges. One wire geometry
  (`wireLines`, the gallery's round 3): each end exactly on an edge's midpoint, a corner a quarter ellipse round the tile
  corner its ends share, butt (flat) ends, so no wire is drawn past its tile, at any tile shape. The pulse rides the same
  curve (`ctPulsePoint`). A spark where two live tiles join; gold corner brackets on the tile ahead, a dashed light over
  the two after it and a red ring where the route would burn out; the source a gold socket with its countdown ring; the
  pulse a white-hot spark with live arcs (bigger and whiter in overdrive, the tray's frame lit gold).
- **One big HUD figure:** fresh tiles (38 / 31 px), the sparks as bolts (a lost one cracks red), the streak small.
  **No banners over play:** a burn-out is its tile (red flare, cracks, sparks, smoke), a small BURNT OUT by it and a thin
  red edge; juice words only (+1, STREAK 16). The old top progress bar is gone (the header's ring is the clock).
- **The OVERDRIVE strip:** one row, a bolt and HOLD FOR OVERDRIVE on the left, the speed (tiles/s) on the right, a
  segmented speed meter along its foot; held it is gold metal with crackle (OVERDRIVE 1.9×). Its words shrink to fit,
  never cut.
- **The finishes** play in the world on the presentation clock (`finishPlaqueAge`) while the stage holds the submit
  (`circuitEndHoldMs`, 3.0 s: the finish 1.5 s, RUN BANKED in by 1.72 s, then 1.5 s to read). Every beat lands inside
  the arena's 2 s before an ended loop parks to a frame a second (`PARK_AFTER_MS`, `lib/battery.ts`).
  - **WIN, still live at the buzzer (the calm option, 04b/05b):** the pulse held white-hot with rings, the light running
    back along the live wire (`livePath`, read from the state), the tray's frame lit, STILL LIVE (20 px) on a dark pill
    with a gold edge, above or below the pulse, whichever covers less of the live wire; then (0.7 s) every wire turns
    gold from the pulse outwards with sparks at every join, the big figure grows, the strip turns gold: CIRCUIT HELD ·
    75 s live · no burn-outs. The bolts option (04a/05a) was dropped and is not built.
  - **LOSS, the last spark burnt out:** the tile blows (a burst, cracks, sparks, smoke), LAST SPARK by it, a red edge
    (`#FF5A6E`) and a red-lit tray; then the power dies across the board from that tile, wire by wire to ash with a few
    embers, the word becomes CIRCUIT DEAD and the strip goes dark: NO POWER · the last spark burnt out.
  - Then **RUN BANKED** on the canvas (#712's card, as The Storm draws it): fresh tiles, best streak, overdrive tiles,
    sparks kept and the score over the dimmed board; red-framed on a loss. Reduced motion shows the banked still.
- **The reveal's run picture** (`CircuitRunView`, the arcade reveal's `RunPicture` and the game's own `Reveal`): four
  number cards (fresh tiles the main one, in gold), the board as large as the reveal's column allows (full width, shrunk
  by any overflow, never under 220 px) in the same panels and copper with the run lit over it in order (fresh gold,
  overdrive white-hot, loops cyan), a small chevron for the way it ran in tiles it crossed once, sources numbered 1, 2, 3
  on the edge (a 14-unit margin so no socket is cut), each burn-out a red tile with a cross, sparks at the joins still
  live at the end and the pulse where a live run ended; then the key (Source, Fresh wire, and Overdrive, Loop, Burn-out
  where the run has them). The game's own `Reveal` adds the four parts underneath where the column is at least 640 px
  tall (folded away on 375 × 667 so nothing scrolls).
- Glows are canvas blur, left off under reduced effects (`arcadeReducedEffects`); flicker, arcs and embers are hashes of
  the tick or the finish's age, never `Math.random`; the PCB backdrop is a cached device layer.

**Pictures:** `bun scripts/shots/circuit-shots.ts [--out=…] [--only=…] [--scale=1]` plays the gallery's runs (Normal,
deal `CIRCUIT_DEALS.normal[11]`: the great bot's, still live, and the average bot's, three burn-outs) on a paused fake
clock to exact ticks (start 120, overdrive 300, live 2,400, burn-out 866), then the finishes' beats; the bot's overdrive
presses go through the strip's own touch area, and the tool replays the submitted answer and prints its score beside the
server's run of the same log (198 and 38: the run on screen is the run scored).

## The reveal

(Round 2's description; the look above supersedes its picture's details.)

`CircuitRunPicture` (`src/puzzles/circuit.tsx`, shaped for `PuzzleDefinition.RunPicture`; exported in
`circuitPuzzleParts.RunPicture` for the second half to register) and the game's own `Reveal` draw the same thing:

- four big numbers, one row: **Fresh tiles**, **Best streak**, **Overdrive tiles**, **Sparks kept** (left of the total);
- the final board as the stage draws it, quiet, with the run lit on it: every tile the pulse ran, along the wire it took
  (fresh wire gold, overdrive stretches a hotter near-white gold with a white core, loops over used wire cyan), each
  source it was released from a gold orb on the edge, and each burn-out a red tile with a cross at its cell (an arrow out
  of the board for an edge burn-out);
- a small key (only the marks the run has), and in the game's own `Reveal` the score's four parts small underneath.

The trace is the stored run replayed tick by tick through the real sim (`circuitTraceOf`, `src/lib/duel/circuitTrace.ts`,
on `replayCircuitRun`'s observer); the picture is `paintCircuitRun` in the renderer. Display only: nothing is graded.
The `Reveal` sizes the board to the space the numbers, key and parts leave, so nothing scrolls on a 375 × 667 phone.
circuit-check section 9 proves the trace counts exactly what the sim counted (fresh, overdrive, loops, burn-outs,
sources) and that the picture paints.

Files: sim `src/lib/arcade/circuit.ts`, art `src/lib/arcade/circuit.renderer.ts`, round plumbing
`src/lib/duel/circuit.ts`, deal `src/lib/duel/circuit.server.ts` and `src/lib/duel/circuitDeal.server.ts`, stage,
reveal and intro example `src/puzzles/circuit.tsx`; oracle `scripts/circuit-oracle.ts`, deal builder
`scripts/circuit-deal.ts`, bots `scripts/circuit-bots.ts`, bands `scripts/circuit-bands.ts`, check
`scripts/circuit-check.ts`, arcade-standard entry `scripts/arcade-standard/joulz/circuit.ts`, review pictures
`bun scripts/shots/circuit-shots.ts` (`screenshots/joulz-games-dec-2026/circuit/<moment>-<w>x<h>.png`: the gallery's
moments, see "Look" above), reveal trace `src/lib/duel/circuitTrace.ts`.

## The rules

- A 6 × 8 board of wire tiles: straights, corners and crosses. Every tile on the board's rim is a corner (see "Changes
  from the prototype"); inside, the level's mix (Normal 36 % straights, 50 % corners, 14 % crosses, the prototype's).
- A source sits on the board's edge and counts down (Normal 2.6 s). Then a live pulse runs into the tile on its side
  and on through the wires, one tile at a time. A cross runs it straight through.
- Tap a tile to turn it 90° clockwise. The tile the pulse is in can't be turned (its way out was fixed as it entered);
  the tile it is heading into is outlined in gold, and the next two tiles of its route are drawn faintly.
- Into a tile with no wire on the side it comes in by, or off the board's edge, the pulse **burns out**: a spark is
  lost, the streak ends, and after a short wait (Normal 2.0 s) the next source counts down somewhere on the edge.
  The last spark burning out ends the run (Normal has three).
- Wire the pulse has used glows, fades and is replaced with a fresh tile a set time after the pulse **first** ran
  through it (Normal 4 s; a loop back over it doesn't keep it alive). The tile the pulse is in, or is heading into,
  waits.
- The pulse speeds up over the round on a straight line (Normal 1.0 tiles a second to 2.0 at the buzzer). Holding
  **OVERDRIVE** runs it 1.9× as fast.
- 75 seconds (4,500 ticks); the round's clock is 78 s (`CIRCUIT_TIME_MS`, the run and 3 s more).

Everything is the same for every player in a room, whatever they do: the first board, every replacement tile and every
source come from the seed alone. Cell (x, y)'s k-th tile (k = 0 the first board's, then each replacement) is a hash of
(seed, x, y, k) and the k-th source a hash of (seed, k), so two players who burn the same cell get the same new tile
there, at whatever tick they burn it. Nothing is drawn from a shared stream in play order.

Integer maths only: the pulse's way through a tile is 0…65,536, advanced each tick by the level's speed in milli-tiles
a second (`floor(milli × 65,536 ÷ 60,000)`), overdrive × 19 ÷ 10.

## Inputs

One input a tick, the phone's log:

| Kind | Meaning | a | b |
|---|---|---|---|
| 1 | turn a tile | column 0–5 | row 0–7 |
| 2 | overdrive | 1 held, 0 let go | 0 |

On the phone a tap on a tile turns it; the OVERDRIVE bar under the board has its own touch area, so one thumb holds it
while the other taps tiles. The bar's wanted state is sent by the stage's tick whenever the sim's differs (so a lost
lift never leaves overdrive stuck). On a computer: arrows move a key cursor over the board, Space turns its tile, Shift
(or O) holds overdrive.

## Levels

Plain data in the sim (`CIRCUIT_LEVELS`), carried in the state from init. The deal stores `level` only off Normal.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Speed, start → buzzer (tiles a second) | 0.85 → 1.6 | 1.0 → 2.0 | 1.2 → 2.4 | 1.4 → 2.8 |
| First countdown | 3.5 s | 2.6 s | 2.1 s | 1.6 s |
| Countdown after a burn-out | 2.5 s | 2.0 s | 1.75 s | 1.5 s |
| Sparks | 4 | 3 | 3 | 3 |
| Inner mix: straight / corner / cross | 30 / 50 / 20 | 36 / 50 / 14 | 40 / 50 / 10 | 44 / 50 / 6 |
| Used wire replaced after | 5 s | 4 s | 3.5 s | 3 s |
| Wire run full at (fresh tiles) | 101 | 120 | 139 | 158 |

## Scoring (the arcade standard, 200 in all)

| Part | Max | How |
|---|---|---|
| Wire run (core) | 120 | fresh tiles the pulse ran through, on a straight line, full at the level's figure (Normal 120; Easy 101, Hard 139, Expert 158) |
| Overdrive tiles | 30 | 1 for each fresh tile run in overdrive, up to 30 |
| Best streak | 30 | the longest run of fresh tiles without a burn-out, on a straight line, full at 24 (a loop over used wire neither builds nor breaks it) |
| Sparks kept | 20 | 20 with no burn-out, 10 after one, none after two |

Any run that played scores at least 1; a run with no input scores 0 (`stdScore`). Exports `CIRCUIT_STD_SPEC` and
`circuitStdParts`.

## The deal and the oracle

Rooms (once registered) deal a seed from the level's proved list, `CIRCUIT_DEALS[level][room seed % 150]`
(`circuitDealSeed`). `bun scripts/circuit-deal.ts` hashes candidate seeds from each level's own stream and keeps a seed
only when the oracle's log, encoded as the phone sends it (claimed score and checkpoints), scores exactly 200 through
`replayCircuitRun`. `--check` rebuilds the file and compares it byte for byte (about 3 minutes).

**Drop rate: 0 of 150 at every level** (easy, normal, hard, expert all 150 kept of the first 150 tried), at round 2's
figures as at round 1's.

The oracle (`scripts/circuit-oracle.ts`) sees the board and plans the route ahead, 10 tiles deep: a depth-first search
over each tile's turns with the exact tick the pulse enters every tile (stepping the speed tick by tick), the turns
fitting before it (one input a tick), loops back over tiles already on the route, and tiles that will be replaced
before the pulse gets there planned as the seed's next tile for that cell. It prefers the longest surviving route, then
fresh tiles early, then the fewest turns, and turns the first tile on it that isn't right yet. It holds overdrive until
the Overdrive part is full (and a few more), then lets go. It never burns out on any dealt seed. Oracle fresh tiles: Easy
about 104, Normal 125, Hard 148, Expert 171, each above its level's full-at figure (101 / 120 / 139 / 158).

## The bots' figures

`bun scripts/circuit-bands.ts --seeds=24` (round 2): every skill level's bot at every game level on 24 dealt seeds, each run
encoded as the phone sends it and scored by the server replay (none flagged). min / p25 / median / p75 / max, then
medians of fresh tiles and burn-outs. A report only: nothing was tuned to it.

| Level | Skill | min / p25 / median / p75 / max | fresh | burns |
|---|---|---|---|---|
| Easy | Weak | 14 / 39 / 49 / 58 / 75 | 29 | 4 |
| Easy | Average | 66 / 88 / 108 / 116 / 126 | 66 | 4 |
| Easy | Good | 163 / 166 / 179 / 182 / 196 | 93 | 1 |
| Easy | Great | 181 / 190 / 197 / 198 / 200 | 99 | 0 |
| Easy | Near-perfect | 186 / 197 / 198 / 200 / 200 | 100 | 0 |
| Easy | Elite | 188 / 200 / 200 / 200 / 200 | 102 | 0 |
| Easy | Flawless | 200 / 200 / 200 / 200 / 200 | 104 | 0 |
| Normal | Weak | 5 / 11 / 17 / 28 / 56 | 9 | 3 |
| Normal | Average | 33 / 64 / 73 / 88 / 103 | 44 | 3 |
| Normal | Good | 90 / 148 / 163 / 171 / 184 | 103 | 3 |
| Normal | Great | 174 / 185 / 189 / 198 / 200 | 118 | 1 |
| Normal | Near-perfect | 186 / 198 / 200 / 200 / 200 | 120 | 0 |
| Normal | Elite | 190 / 200 / 200 / 200 / 200 | 122 | 0 |
| Normal | Flawless | 200 / 200 / 200 / 200 / 200 | 125 | 0 |
| Hard | Weak | 2 / 10 / 16 / 21 / 49 | 11 | 3 |
| Hard | Average | 20 / 43 / 61 / 67 / 83 | 37 | 3 |
| Hard | Good | 56 / 123 / 132 / 143 / 158 | 84 | 3 |
| Hard | Great | 133 / 171 / 177 / 188 / 200 | 134 | 2 |
| Hard | Near-perfect | 176 / 190 / 200 / 200 / 200 | 142 | 0 |
| Hard | Elite | 190 / 200 / 200 / 200 / 200 | 144 | 0 |
| Hard | Flawless | 200 / 200 / 200 / 200 / 200 | 148 | 0 |
| Expert | Weak | 0 / 1 / 3 / 10 / 22 | 3 | 3 |
| Expert | Average | 1 / 17 / 28 / 35 / 51 | 18 | 3 |
| Expert | Good | 5 / 65 / 92 / 106 / 142 | 53 | 3 |
| Expert | Great | 121 / 148 / 170 / 174 / 200 | 145 | 3 |
| Expert | Near-perfect | 148 / 180 / 190 / 200 / 200 | 161 | 1 |
| Expert | Elite | 180 / 190 / 200 / 200 / 200 | 165 | 0 |
| Expert | Flawless | 200 / 200 / 200 / 200 / 200 | 171 | 0 |

Round 1's medians (Wire run full at 80 / 95 / 110 / 125) for comparison, weak → flawless: Easy 58 / 129 / 190 / 200 /
200 / 200 / 200; Normal 19 / 84 / 180 / 190 / 200 / 200 / 200; Hard 19 / 70 / 151 / 180 / 200 / 200 / 200; Expert 3 /
32 / 102 / 180 / 190 / 200 / 200. The higher figure pulls weak to great down (Normal good 180 → 163, great 190 → 189,
the near-perfect bot's median now exactly at the full figure), as the arcade standard's core usually sits.

The bots (`scripts/circuit-bots.ts`, on the skill-band `Human` under the human limits): a player plans the route a few
tiles ahead with the oracle's planner (weak 2 tiles, average 3, good 4, great 5, near-perfect 6, elite 7), allowing
for their own slower taps, but can't know which tile will replace a used one (their plan ends there); each tap is a
gesture of its own (weak about 420 ms, elite 165 ms, never under 150 ms); a new tile on the route takes a moment's
thought (a base 450 ms, scaled by the level); a slip taps the tile beside the one meant; a new source is reacted to.
Good players and better hold overdrive while the route at overdrive speed survives their look-ahead. Flawless is the
oracle. The Expert weak bot's 0 is a run in which it never tapped (no input scores 0). The bots read the pulse's exact
timing, which no person can, so their upper levels are surely kinder than real players will be.

## Changes from the prototype, and why

- **The board's rim is always corners.** With the prototype's mix, a straight or a cross on the rim facing outward
  sends a pulse straight off the board, and with the first engine hash whole columns of straights formed "death
  corridors": the oracle burnt out on many seeds whatever it did. A corner always has a way on, so every burn-out is a
  turn not made in time, never a board that can't be wired, and every seed tried was provable. Inside the rim the mix is
  the prototype's at Normal.
- **A better-mixed hash** (`ctHash`: the cards' FNV hash with murmur3's finaliser), so neighbouring cells don't look
  alike.
- **Scoring on the arcade standard** instead of the prototype's points (10 a fresh tile, doubled in overdrive, × 1.5
  every 8 in a streak, +2 a loop): four parts to exactly 200. Loops earn nothing (they still don't break a streak), so a
  player can't farm a small loop for points; the streak multiplier became the Best streak part; overdrive's double
  points became the Overdrive tiles part (capped, so holding it longer than needed earns nothing more).
- **Sparks kept** is a new part, so burning out costs points beyond the lost wire.
- **Levels** (the prototype had one): Normal keeps the prototype's speed (1.0 + 0.013 t tiles a second), countdowns (2.6
  s, 2.0 s), fade (4 s), three sparks and mix.
- **Route preview** (the README's idea): the next two tiles of the route are drawn faintly, a red mark where it would
  burn out.
- Integer timing on 60 ticks a second in place of the prototype's float seconds.

## Open questions for Joe

1. **Wire run full at 120 on Normal** (round 2, your call; 101 / 139 / 158 on the other levels by the same × 120 ÷ 95).
   The near-perfect bot's median is now exactly at it; good and great players no longer fill it.
2. **Rim corners** change the prototype's feel at the edges (no outward straights). Happy with that?
3. **Easy's fourth spark**: kept as the brief suggested.
4. **Overdrive tiles capped at 30**: overdrive past that pays nothing but speed. Should holding it longer earn more
   (a bigger part)?
5. The game's category (a new Joulz category, or an existing arcade group) and its colour.
