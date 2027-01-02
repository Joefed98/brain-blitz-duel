# Bring It Down on the arcade scoring standard (`bringdownRev` 1)

**Retired on 31 Dec 2026** (Joe, `docs/roster-moves-dec26.md` section 8), with nine others: in `RETIRED_TYPES`, so nothing new deals it. Its code, art,
sounds and this page stay for a possible return after a rework; its stored rounds replay and score as before, and its checks stay.

**Bring It Down** (`bringdown`, Strategy, new 27 Dec 2026) comes from Joe's idea rounds (pitch `docs/design/new-games-dec26/` on #986,
mockup on #1005). A concrete city at dusk from above, teal shade turning to peach, one block at a time: topple a tower into the next, then swipe each rocking tower on before
it settles, until the whole block is down with a single charge. **Strategy is a proposal for Joe**, and the name has not been searched
(for Joe's adviser). **Practice only for now** (Joe, 27 Dec 2026).

## The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Towers (core) | 110 | straight line: floor(110 × towers down ÷ the level's towers) |
| One charge | 50 | for each of the five blocks: 10 when one charge takes it whole, 3 when two do |
| Homes safe | 20 | with over six in ten towers down: 20 less 5 for each home hit |
| Speed | 20 | with every tower down: full inside the level's par, nothing at 75 s |

No touch scores 0; any touch at least 1. The finish is a win when every tower of all five blocks is down.

## Rules (the sim, `src/lib/arcade/bringdown.ts`)

- A fixed 390 × 700 world seen from 620 px up, 60 ticks a second, 75 s, whole numbers only.
- **Input** is one drag (k 7), read as a swipe after 24 px; a finger held down can run from tower to tower.
- **A charge** topples a standing tower along the swipe. It cannot be planted while anything rocks or falls.
- **A rocking tower** (hit by a falling one) leans round in a circle inside a ring that runs out. Swipe it and it falls that way without
  a charge. Swiped **with its lean** it reaches 28 % further. Left until the ring is out it settles and wants a new charge.
- **The gap.** A block with one is two groups of towers, with one road near its middle between them that no plain fall crosses, whatever
  its direction: only a boosted fall over that gap joins the groups on one charge. Dashes on the ground show how far a boosted fall
  reaches, with an arc at its end.
- **The fork** (Hard and Expert): one fall that rocks two towers, two branches to keep alive at once. Working both saves 8 to 9 s, which
  the par rewards; one after the other is still possible. **Steel towers** go only with their lean; against it they ring.
- **Homes** (green) must not be under a falling tower. The last tower of a block comes down by itself, always clear of homes, so doing nothing never hits one.

## Levels

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Towers in the five blocks | 30 | 43 | 50 | 54 |
| Charges a block | 3 | 2 | 2 | 2 |
| Ring (s) / a turn of the lean (s) | 2.6 / 1.3 | 2.0 / 1.2 | 1.8 / 1.1 | 1.6 / 1.0 |
| Counts as with the lean, within | 44° | 42° | 38° | 34° |
| Homes | 2 | 4 | 8 | 8 |
| Steel towers (up to) | 0 | 0 | 4 | 8 |
| Blocks with a gap | 2 | 4 | 5 | 5 |
| Blocks with a fork | 0 | 0 | 4 | 4 |
| Speed par (s) | 42 | 48 | 50 | 52 |

## The deal and the proof

Each block is laid out from the seed as two groups joined by one long fall, homes clear of the way through, the towers then stored in a
mixed order; the way is never shown. `scripts/bringdown-solve.ts` searches each block completely: **no block with a gap goes on one charge
without a boosted fall**, every fork can be worked both ways, and no last tower reaches a home in any of 256 directions. 200 seeds a level (`src/lib/duel/bringdownDeal.server.ts`), a round takes [round seed % 200], each kept only if the
scripted player (`scripts/bringdown-player.ts`) scores exactly 200 through the server's own replay: five blocks, five charges, no home
hit, inside the par. **bringdown-check proves all 800 again** on every run. One Expert seed was left out while building.

Medians over 24 seeds. "Nearest" is the lazy hand from Codex's review: it swipes each rocking tower at whatever stands nearest and never
waits for the lean. It takes 173, 127, 125 and 127 now (it took 181, 173, 141 and 136 before the gaps moved to the middle).

| | Random | Beginner | Nearest | Good | Great |
|---|---|---|---|---|---|
| Easy | 119 | 166 | 173 | 183 | 200 |
| Normal | 51 | 112 | 127 | 138 | 200 |
| Hard | 50 | 108 | 125 | 137 | 200 |
| Expert | 44 | 102 | 127 | 135 | 200 |

## Rev 2 (30 Dec 2026): the kinder swipe, and a city at dusk

New rounds are dealt on `bringdownRev` 2: the same 800 seeds, cities, reaches, rings, levels and parts. Only the way a swipe is read
changed. A stored revision 1 round steps, replays and scores exactly as before (every function without a revision is revision 1;
`scripts/fixtures/bringdown-rev1.json` holds 16 runs recorded on the tree before the change).

| | Revision 1 | Revision 2 |
|---|---|---|
| A swipe before its tower is hit | refused | kept up to 12 ticks and used the moment it is hit, for no charge |
| A charge swiped as the last tower lands | refused | kept up to 12 ticks and planted when it is down, if nothing rocks |
| A fall that would meet nothing | as swiped | turned the least it takes, up to 8 degrees, onto a tower; never onto a home it was clear of. One that meets a tower is left exactly as swiped |
| With the lean | read to the tick | 3 ticks either side, only for steel or where the plain fall meets nothing and the long one does |
| A finger that has rested on a tower over 0.43 s | its swipe is lost unless it is quicker than about 12 px a tick | goes at any pace; the swipe's start follows the finger only while it is still (5 ticks) |
| The end of the ring | settles | can be caught 3 ticks more, 12 by a finger already on the tower |

A plain fall still crosses no gap, turned or not. Means over 16 seeds: nearest 175, 131, 123, 121; good 179, 144, 141, 141; great 200.

**The proof.** `scripts/bringdown-polish-check.ts` proves all 800 seeds at 200 on revision 2 through the server's replay, and each rule
above beside revision 1.

**The picture (both revisions, display only).** The street is softened and a stop darker, still teal to peach; rubble goes cold; roofs
catch the light. Round a rocking tower (or one a finger rests on before a charge) a pool of light shows how far it falls and a
broken circle how far with the lean; a roof it can reach is ringed in gold, or has four gold corners where only the lean gets there.
A hit flashes and jolts the tower, a landing throws dust along its length and shakes the street by its size (not with reduced
motion), the count rises off each tower and grows at the top, and a dead chain says why: "Hit nothing", "Too late", "Home hit",
"Steel: swipe with its lean".

## Bounds

A standing tower's foot and roof, and a fallen tower's far end, are drawn within 2 px of the sim's (bringdown-check). Fire, dust and
shadow are light, not towers.
