# Bring It Down on the arcade scoring standard (`bringdownRev` 1)

**Bring It Down** (`bringdown`, Strategy, new 27 Dec 2026) comes from Joe's idea rounds (pitch `docs/design/new-games-dec26/` on #986,
mockup on #1005). A night city from above, one block at a time: topple a tower into the next, then swipe each rocking tower on before
it settles, until the whole block is down with a single charge. **Strategy is a proposal for Joe**, and the name has not been searched
(for Joe's adviser).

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
- **Lean-only roads** are too wide to cross without the lean. **Steel towers** go only with their lean; against it they ring.
- **Homes** (green) must not be under a falling tower. The last tower of a block comes down by itself, clear of homes when it can.

## Levels

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Towers in the five blocks | 30 | 43 | 50 | 54 |
| Charges a block | 3 | 3 | 2 | 2 |
| Ring (s) / a turn of the lean (s) | 2.6 / 1.3 | 2.0 / 1.2 | 1.8 / 1.1 | 1.6 / 1.0 |
| Counts as with the lean, within | 44° | 42° | 38° | 34° |
| Homes | 2 | 4 | 8 | 8 |
| Steel towers (up to) | 0 | 0 | 4 | 8 |
| Lean-only roads | 0 | 3 | 7 | 12 |
| Speed par (s) | 42 | 52 | 56 | 60 |

## The deal and the proof

Each block is laid out from the seed as one line through every tower, homes clear of it, the towers then stored in a mixed order; the
line is never shown. 200 seeds a level (`src/lib/duel/bringdownDeal.server.ts`), a room deals [room seed % 200], each kept only if the
scripted player (`scripts/bringdown-player.ts`) scores exactly 200 through the server's own replay: five blocks, five charges, no home
hit, inside the par. **bringdown-check proves all 800 again** on every run. None was left out while building.

| | Random | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | 121 | 172 | 186 | 200 |
| Normal | 99 | 144 | 176 | 200 |
| Hard | 50 | 114 | 155 | 200 |
| Expert | 48 | 109 | 146 | 200 |

## Bounds

A standing tower's foot and roof, and a fallen tower's far end, are drawn within 2 px of the sim's (bringdown-check). Fire, smoke and
shadow are light, not towers.
