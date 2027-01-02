# The Divide (`divide`, `divideRev` 3), a Joulz game

## divideRev 3 (1 Jan 2027): sparks, fire and cages

Agreed with Joe on 31 December 2026 (`docs/build-dec-2026/races-final-dec31.md`), played first as a rough prototype
(`docs/prototypes/divide-dec31/`), then built here as a real stamp. The field is divideRev 2's (20 × 34 open cells in a thin
rail); everything that happens in it is new. Files: sim `src/lib/arcade/divide3.ts`, levels `divide3Levels.ts`, picture
`divide3.renderer.ts` (on `divide2.renderer.ts`'s board and finishes), deal `src/lib/duel/divide3Deal.server.ts`.

**The rules**

- Swipe off your land and you lay a wire; reach your land again and the wire, with every pocket that holds no spark, is yours.
  **A wire that reaches a solid block is home too.** Blocks count for no land.
- **Fire.** A spark that touches the wire lights it there. It **smoulders first** (Normal 0.35 s), then runs along the wire
  towards you. Get home before it and the cut is yours; caught, you lose a life and go back to where you left your land.
- **Cages.** A spark shut in a small pocket (34 cells on Normal, 5 %) goes out for good, the pocket is yours and you are
  charged. A bigger pocket with a spark in it stays open.
- **Lightning.** Charged, your next swipe off your land cuts straight across in an instant, through blocks. It **cages in
  pockets three times as big as a wire can**, and never charges you again by itself.
- **Bouncers** (red) fly straight. **Hunters** (violet) turn towards an open wire. Both speed up as you claim more. A
  **patrol** runs along your land's edge.
- Three lives, 75 s. Three quarters of the open field wins there and then.
- **The thumb.** A turn asked for up to 50 ms after a cell's centre still counts there, a second turn can be asked for before
  the first is taken, and a swipe is read after 16 world px (about 12 px on a phone) without lifting the thumb.

**Scoring** (200 in all)

| Part | Max | How |
|---|---|---|
| Cuts (core) | 110 | a straight line of the cuts' units, full at 1,200; a cut is worth its percent of the field squared |
| Cages | 30 | 10 for each spark caged, up to three |
| Gold beacons | 30 | 10 each |
| Time | 20 | with the win: all of it by 40 s, none at the buzzer |
| Lives left | 10 | with the win: 5 for each life beyond the one you need |

**To note openly:** the standard asks for a core that is a straight line of what it measures. Here the line is straight in
*units*, and a unit is a cut's percent squared, because the design pays twice the land four times over. Two cuts of a quarter
of the board fill it; fifteen of 5 % pay about a third.

**Levels** (`DIVIDE_LEVELS_V3`)

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Bouncers and hunters | 3 and 1 | 4 and 2 | 5 and 3 | 6 and 4 |
| Spark speed, cells a second (at the target) | 5.0 (8.8) | 5.8 (11.0) | 6.5 (12.7) | 7.2 (14.4) |
| Smoulder, seconds | 0.43 | 0.35 | 0.30 | 0.27 |
| Fire, cells a second (you: 7) | 18 | 23 | 27 | 31 |
| Biggest cage, cells | 40 | 34 | 30 | 28 |
| Blocks at most | 3 | 4 | 4 | 5 |

**The computer players** (mean score through the server replay on the boards each level deals first: beginner and good over 120
boards, the rest over 40; `bun scripts/divide3-bots.ts`). They say how the rules pay, not how the game feels under a thumb.

| Level | Beginner | Good | Master | Master who never cages | Only shaves strips |
|---|---|---|---|---|---|
| Easy | 132 | 174 | 192 | 168 | 99 |
| Normal | 78 | 142 | 186 | 124 | 75 |
| Hard | 48 | 121 | 178 | 91 | 44 |
| Expert | 33 | 98 | 160 | 58 | 35 |

A master who never cages loses 24, 62, 87 and 102 points from Easy to Expert: caging is the skill.

**The deal.** 1,000 boards a level, each with its blocks, beacons and sparks in new places, none alike; the room's seed picks
one. Each has a run of 200 found by a player with human hands (never two swipes within 150 ms), kept in
`scripts/fixtures/divide3-deal-witness.json.gz` and replayed by the server's own code: 4,000 of 4,000 are exactly 200, none was
dropped (`bun scripts/divide3-deal.ts`; `bun scripts/divide3-check.ts --full`).

**Win and ties.** A win is three quarters claimed, whatever the score (older stamps: 150 or more). Level scores are settled by
the finish time, as in the other timed games; stored rounds keep their old rule.

**The stamps before.** divideRev 1 and 2 keep their own sim, grade, picture, clock (60 s) and help. Pin `dividePreCage` deals
2, `joulzPreDec22` deals 1. `scripts/divide-rev2-legacy.ts` holds 28 runs and 82 pictures frozen from the code before.

**Intro film, tile and poster:** the film is one board and one thumb, 16.2 s, five clips (`scripts/staged-demos/games/divide.ts`); players see
it once it is saved after a deploy (`docs/build-dec-2026/intro-guide/SAVE.md`), the still stands in until then. The tile and poster
are the same board's proving run at tick 636.

Checks: divide3-check (this stamp), divide2-check, divide-check.

The rest of this page is the older stamps' record.

# divideRev 2

## divideRev 2 (22 Dec 2026): only deep captures chain

The agreed gameplay change (`docs/gameplay/games/divide.md`). The sparks, the controls, the captures, the target percentages
and the five maximums are divideRev 1's; what joins the chain and the field itself differ.

- **The field** (Joe, 22 Dec 2026, before the stamp was dealt anywhere): the two rings of starting land became a thin rail and
  the open field grew into their place. `DIVIDE_GRID_V2` in `src/lib/arcade/divide.ts`:

| | divideRev 1 | divideRev 2 |
|---|---|---|
| Open cells | 16 × 30 = 480 | 20 × 34 = 680 (+42 %) |
| Starting land | two rings of 24 px cells | a rail 8 world px wide (`DIVIDE_RAIL`) |
| Field, world px | 480 × 816 | 496 × 832 |
| Canvas, world px | 480 × 816, the frame inside it | 496 × 832: the field itself, with no frame; the rail is the only edge |
| On a 390 px wide canvas | cells 18.7 × 19.0 px, land 37 px a side | cells 18.9 px square, rail 6.3 px a side, open area +42 % |
| Targets (Easy to Expert) | 264, 312, 346, 375 cells | 374, 442, 490, 531 cells |

  - The sim's lattice is 22 × 36: the rail is its outer ring, so leaving, returning and stopping on it follow the same rules as
    any land. From the rail's middle to the first cell's centre is 16 px, 4 ticks at the same speed; a cell is still 6 ticks.
  - You start on the rail in the middle of the bottom edge. Expert's edge patrol runs along the rail.
  - Each beacon sits wholly inside its own third of the open field (divideRev 1 could deal one a row over the line).
  - The HUD's pills sit small in the field's top corners, over the rail and the first open row; the depth and chain pills come
    just under them while they are up.
  - At home on the rail your spark is drawn small and whole against the board's edge. The patrol keeps its true place there, so
    its outer side runs off the edge.

| Part | Max | How |
|---|---|---|
| Territory (core) | 100 | a straight line of the land claimed, full at the level's target |
| Gold beacons | 40 | a share for each of the three |
| Clean captures | 25 | reach the target, less 10 for each cut |
| Deep capture chains | 20 | 5 for a ×2 deep capture, 10 for each at ×3, the last trimmed to 20 |
| Speed | 15 | full with the target reached by par, to 0 at the buzzer |

- **A deep capture** gets at least three cells clear of the land owned when it left **and** claims at least 34 cells (wire and
  pockets; 5 % of the field). `DIVIDE_DEEP` in `src/lib/arcade/divideLevels.ts` holds the three figures (depth, cells, window).
- **Two points the page left open, and what was built.** Depth counts corners: it is the larger of the rows and the columns to
  the nearest land, so neither running alongside your land nor rounding a corner of it counts as deep. A shallow capture
  leaves the chain and its timer exactly as they were: it neither ends the chain nor refreshes the six seconds.
- **What the player sees**, drawn plainly: three depth pips top left while the wire is out, "Deep" on the board as the third
  fills, the chain's seconds left top right (as before), and under a capture's gain "Deep: chain started", "Too shallow to
  chain" or "Deep, but under 5%".
- `DIVIDE_LEVELS_V2` starts as divideRev 1's table, on its own.
- **200 on every deal**: the 120 seeds a level are kept; all 480 were proved again on this rule and this field through the server replay by a
  player whose swipes are never closer than 160 ms (`scripts/divide2-lib.ts`). divide2-check re-proves a sample, or every one
  with `--full` (`--part=k/n` shares them out).
- **The page's Hard probes** (the first 12 deals, `scripts/divide-bots.ts --probes 12`; loop sizes scaled to the 680 cells):

| Bot | Median score | Chain filled | Target reached |
|---|---|---|---|
| Stays within two cells, rail only | 40 | 0 of 12 | 0 of 12 |
| Stays within two cells, any land | 160 | 0 of 12 | 7 of 12 |
| Darts exactly three out, rail only | 76 | 12 of 12 | 0 of 12 |
| Darts exactly three out, any land | 180 | 12 of 12 | 9 of 12 |
| Repeats captures just over the 5 % floor | 180 | 11 of 12 | 8 of 12 |

  So the rule stops shallow play filling the chain, but a player who darts out three cells and straight back still fills it.
- **Tuning note (23 December 2026).** Bot medians, 12 deals a level (weak / average / good / great / near-perfect / elite / flawless): Easy 190 / 190 / 170 / 180 / 165 / 195 / 195;
  Normal 180 / 190 / 175 / 190 / 190 / 200 / 200; Hard 180 / 138 / 62 / 180 / 190 / 200 / 200; Expert 77 / 60 / 48 / 122 / 180 / 200 / 200.
  The bigger field helps the weakest bot: its median went from 113 to 180 on Normal and from 76 to 180 on Hard (on the
  480-cell field before). Joe's decision: the land targets and spark speeds stay as they are, and Joe tunes them after
  playing on a phone.
- Checks: divide2-check (this stamp), divide-check (the shared rules and divideRev 1).

The rest of this page is divideRev 1's record.

# divideRev 1

Built to the signed round-4 mockup (gallery #752, `docs/mockups/new-games-dec-2026/games/divide.md` on
`claude/zen-faraday-p2h6ow`; Joe signed round 4 on 19 Dec 2026) on the deterministic arcade engine, born on the arcade
scoring standard. Solo targets: claim the level's share of the field and enclose its three gold beacons in 60 s
without letting a spark cut your wire.

Files: sim `src/lib/arcade/divide.ts`, levels `src/lib/arcade/divideLevels.ts` (plain data), 2D art
`src/lib/arcade/divide.renderer.ts`, 3D view `src/lib/three/games/divide3d.ts` (behind the per-game switch), round
plumbing `src/lib/duel/divide.ts` (`divideDealOf`, encode / decode, `replayDivideRun`, `divideRunSummary`), deal
`src/lib/duel/divideDeal.server.ts` and `src/lib/duel/divide.server.ts` (`generateDivide`), stage and reveal
`src/puzzles/divide.tsx`, level picture `src/lib/levels/pictures/retro-action/divide.tsx`, oracle `scripts/divide-oracle.ts`,
deal builder `scripts/divide-deal.ts`, bots `scripts/divide-bots.ts`, check `scripts/divide-check.ts`, arcade-standard
entry `scripts/arcade-standard/divide.ts`, screenshots `scripts/shots/divide-shots.ts` + `divide-harness.tsx`.

## The rules as built

- **The field** is 20 × 34 cells of 24 world px (480 × 816). The outer two rings are your starting land; the 16 × 30 inside
  (480 cells) is the open field every percentage is of.
- **The spark** starts on the bottom border, centred. Swipe (on the gold strip or the board; arrow keys on a desktop) to
  give it a heading; it moves one cell every 6 ticks (10 cells a second) and takes a turn on the next cell centre.
  - A tap stops it, **only on your own land** (it can't park on open ground).
  - Off your land it can't turn straight back or into its own wire: such a turn is refused and it keeps going.
  - It stops by itself at the field's edge.
- **The wire.** Leaving your land lays a wire behind the spark, exposed while it is out. A spark (hazard) within its
  radius plus the wire's (9 + 3 world px) of any part of the wire cuts it: a life lost, the wire wiped, the spark back
  where it left its land.
- **Closing a loop.** Back on your land at a cell centre, the wire becomes land, then every pocket of open ground that
  holds no live spark is claimed too. If no pocket holds a spark, the largest pocket stays open. (The design page's
  "the side without the hazards" rule.)
- **Lives and time.** 3 lives; the run ends when the last is lost, at the 60 s buzzer, or early once everything is earned
  (target, all three beacons and the chain's 20).
- **The chain.** A loop of 24 cells or more (5 % of the field) closed within 6 s of the last such loop raises the chain:
  ×2 scores 5 Chain points and ×3 (the cap) 10, up to 20. A cut breaks the chain. Loops under the floor never join it.
- **Beacons.** Three gold beacons, one in each third of the field, away from the loops' routes. Each counts once, when it
  becomes land.
- **The same field for everyone.** Every spark's route and beat and every beacon is dealt from the seed and the level
  alone (`dividePlan`); nothing aims at the player, and a spark's place is a pure function of the tick.

## Scoring (divideRev 1, the arcade standard, 200)

| Part | Max | How |
| --- | --- | --- |
| Land (core) | 100 | a straight line over the cells claimed, full at the level's target |
| Beacons | 40 | a share for each of the three beacons enclosed |
| Clean | 25 | reach the target, less 10 for each cut wire |
| Chain | 20 | 5 for a ×2 loop and 10 for a ×3 loop |
| Speed | 15 | full with the target reached by the level's par, to 0 at the buzzer |

Clean and Speed need the target. No input scores 0; any played run scores at least 1. One helper
(`src/lib/arcade/arcadeStandard.ts`), held by arcade-standard-check (`STANDARD_ROSTER`). (The design page's round-2 table,
Land 100 / Beacons 50 / Clean 30 / Speed 20, was replaced in round 3 by the five parts above, which Joe signed.)

## Levels (`DIVIDE_LEVELS`, plain data)

| Level | Sparks | Land target | Par |
| --- | --- | --- | --- |
| Easy | 1 slow spark on a loop | 55 % | 40 s |
| Normal | 2 sparks on loops | 65 % | 40 s |
| Hard | 3 sparks that bounce off the walls | 72 % | 42 s |
| Expert | 2 fast loops and 2 fast bouncers, plus an edge patrol round your starting ring for the last 15 s | 78 % | 45 s |

## The deal

120 seeds a level, each proved by the oracle (`scripts/divide-oracle.ts`) to score exactly 200 through the server's own
encode and replay. Seeds dropped while building: Easy 13, Normal 0, Hard 0, Expert 0. `bun scripts/divide-deal.ts --check`
re-proves every seed and that the file is what the script builds; divide-check re-proves a sample (every seed with
`CHECKS_FULL=1`).

## The bots (figures only; nothing was tuned toward them)

Medians over the first 12 dealt seeds a level, through the server replay (`bun scripts/divide-bots.ts`, 19 Dec 2026):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 190 | 180 | 175 | 155 | 160 | 200 | 200 |
| Normal | 113 | 143 | 116 | 180 | 190 | 200 | 200 |
| Hard | 76 | 115 | 88 | 135 | 180 | 200 | 200 |
| Expert | 98 | 70 | 40 | 123 | 180 | 200 | 200 |

The bands aren't monotonic on Easy and Expert. Weak bots take small, cautious bites, and on Easy one slow spark rarely
reaches them. Good bots take bigger loops and get cut more.

### Does the 5 % floor stop chain farming on Hard? (the design page's round-3 ask)

The first 12 dealt Hard seeds, through the server replay:

| Probe | What it does | Median score | Chain pts (median / max) | Runs with chain 20 | Cuts (mean) | Land % (median) | Target reached |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tiny loops | only loops under the floor (at most 20 cells) | 170 | 0 / 0 | 0/12 | 0.8 | 100 | 12/12 |
| Floor farmer | only loops just over the floor (24–32 cells), back to back | 180 | 20 / 20 | 12/12 | 0.9 | 75 | 10/12 |
| Edge farmer | floor loops (24–40 cells) off the starting border only, at most 4 deep | 109 | 20 / 20 | 10/12 | 1.2 | 51 | 1/12 |
| Edge hugger | never more than 2 cells off its land, off the starting border only | 68 | 20 / 20 | 10/12 | 0.9 | 35 | 0/12 |
| Hugger, any land | never more than 2 cells off its land, from any of its land | 180 | 20 / 20 | 11/12 | 2.2 | 74 | 9/12 |

- **The floor does stop sub-5 % farming.** Tiny loops never score a Chain point.
- **It does not stop farming at the floor.** Loops of 24–32 cells fill the chain on every Hard seed. Shallow bites that
  cut off spark-free pockets also cross the floor (the pocket counts as part of the loop), so even the huggers fill it.
- **The design page's stop rule** ("stop if the bots show a safe edge-hugging line reaches the target on Hard"):
  - A hugger working only off the starting border never reaches the target (0/12).
  - A hugger working off any of its land does reach it, 9/12. So does a tiny-loop player, 12/12: their bites wall off
    pockets with no spark in them, and those are claimed too.
  - For Joe; the signed rules are unchanged.

## Look

Built to round 4: smoked-glass bevelled tiles over faint blue circuitry, a raised brushed-gold slab for your land with
live pulses along its traces, and the molten claim front as the hero. The front is a white-hot core with lightning,
forked bolts back, cells flashing one by one and pre-charging cyan ahead, sweeping in 1.9 s. Also built:
- the lit hazard tracks;
- the wire's hatched "−n % if cut" stake;
- "Close!" near misses;
- the chain meter;
- the gold swipe strip with its compass;
- the bevelled gold frame (`divideRev` 1 only; `divideRev` 2 has no frame, its rail is the only edge);
- the in-world gold win (the gold slab runs hot and pulses, the frame lights; the open glass stays dark, as round 4 has it; then TARGET REACHED);
- the in-world red loss (the wire shatters, the board and frame drain to mauve, the open bevels glow red, the frame edges red, OUT OF LIVES);
- the #745 B reveal: the final board with every loop numbered, near misses ringed and cuts marked.

- **2D** (`divide.renderer.ts`) is the default. The glass, gold and bevel lights are cached plates per canvas size; the
  wire, front, sparks and HUD are drawn live.
- **3D** (`divide3d.ts`, `THREE_VIEWS.divide`) is off by default (`THREE_ENGINE_GAMES` is empty). It draws one
  instanced mesh of bevelled glass tiles and a gold slab revealed by the claimed-cell mask, lit by point lights for your
  spark (gold), each hazard (orange) and the wire (cyan). The 2D art draws the wire, front, sparks and HUD over it. The
  2D renderer stays the fallback.
- **Past the board** (`divideScene`, `ARENA_SCENE_GAMES`): the night and ghost circuitry run on past the board, with a
  warm glow under its foot and a gold or red tint once the run ends. The frame's lit edge and engraved line run on the
  top and sides only, so no 1 px line sits along the foot where the scene meets it (arcade-fill-check).
- **The bounds rule.** Cells are drawn on exactly the collision cells. A spark's hot core plus the wire's core sit within
  2 px of the hit radius at phone canvas sizes (divide-check part 8).

## Open questions for Joe

1. The chain farming and stop-rule findings above: raise the floor, count only the wire toward it, or leave it?
2. Joulz has no arcade group or colour yet. The Divide sits in **Action** for now (like The Storm), its effects world
   is `"space"`, and its music is `music_divide` (Charge & Bank's track, 27 Dec 2026).
3. The field keeps a fixed 20 × 34 grid of square cells. The stage fits the 480 × 816 world at one scale (the shared
   arena slot, as The Storm does). At 390 × 844 the board is 390 × 663, and at 375 × 667 it is about 313 × 533, with
   the board's night and ghost circuitry either side and below (`divideScene`). The mockup varies its row count with the phone and fills the width at both sizes; a
   room deals one field to every player, so it can't follow the phone.

## Mockup comparison (19 Dec 2026)

Sheets: `screenshots/joulz-games-dec-2026/divide/divide-sheet-375x667.png` and `divide-sheet-390x844.png` (2D: start,
play 1, play 2, win, loss, reveal, the four levels), `divide-sheet-3d-*.png` (3D forced on: start, play 1, play 2,
win, loss). Built frames are real runs (oracle and bot plays through the sim), so their figures differ from the
mockup's staged ones. The differences are listed in the PR.
