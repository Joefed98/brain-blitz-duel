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

## Bounds

A standing tower's foot and roof, and a fallen tower's far end, are drawn within 2 px of the sim's (bringdown-check). Fire, dust and
shadow are light, not towers.
