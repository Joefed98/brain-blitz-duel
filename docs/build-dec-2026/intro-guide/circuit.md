# Circuit Duel (`circuit`)

Joulz · 75 s clock · Easy, Normal, Hard, Expert · rewritten for `circuitRev` 3 (1 Jan 2027). The `circuitRev` 2 page is in
this file's history.

## 1. How to play

**Goal:** Wire the pulse through gold, split it and close loops.

**Intro line:** Tap a tile to turn it.

**Controls**
- Tap a tile to turn it a quarter. The tile the pulse is in is locked.
- Tap a ringed crossing to split the pulse there.
- Hold Overdrive, beside the board, to run faster.

**Score well**
- Bring the two halves of a split together and the loop closes: every tile on it counts, every tile inside counts twice.
- A gold wash means the loop is ready. The number is what it counts.
- Gold terminals count once run through, twice inside a loop.
- Fresh tiles count twice while Overdrive is held, then three times, then four.

**Scoring:** Loops 90, all of it at 108 tiles on Normal. Fresh wire 50, all of it at 100. Gold terminals 40, all of it at 8.
Sparks left 20, all of it with three.

**Levels**
- Easy: the slowest pulse, the longest countdowns, one dead square.
- Normal: two dead squares.
- Hard: a faster pulse, fewer crossings, three dead squares.
- Expert: the fastest pulse, the fewest crossings, four dead squares.

**On a computer:** the arrows pick a tile, Space taps it, hold Shift or O for Overdrive, or click.

## 2. Intro demo

A Normal deal. The thumb marks are drawn over the demo; play has none.

| Stage | What the demo does | What the player learns (caption) |
|---|---|---|
| 1. Turn | The first source counts down. Tiles are tapped round and the route joins | Tap a tile to turn it |
| 2. Overdrive | The way ahead is ready, a thumb holds the rail and the tiles count ×2, ×3, ×4 | Hold Overdrive on good wire |
| 3. Loop | A loop is washed in gold, the thumb taps its crossing and the pulse splits | Tap a crossing to split |
| 4. Close | The halves meet, every tile of the loop flashes gold and its count stands over it | Both halves meet: a loop |

Recorded by `scripts/staged-demos/games/circuit.ts`: the made-up good player of `scripts/circuit3-bots.ts` plays the example
through real touches.

## 3. Rules page lines (`docs/gameplay/games/circuit.md`)

None.
