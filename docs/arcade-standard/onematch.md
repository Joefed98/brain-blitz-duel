# One Match on the arcade scoring standard (`oneMatchRev` 2)

**One Match** (`onematch`, Logic, new 27 Dec 2026) is built from the pitch and mockup Joe chose on PR 1003. Five boards of
bombs, one burning match each. Choose the bomb whose chain clears the board. Tap to trace its first hits, then tap again to light it, or drag the match straight to a bomb.

The name has not been searched; it is for Joe's adviser.

## Which standard

The match burns while the player thinks, and the header counts bombs as they go, so there is no solution to finish and time:
it is on the **arcade scoring standard** like Landing Lights and Minefield (other real-time games in puzzle categories). It runs
on the arcade play screen (`arcadeRun: true`) with the sim, replay and checkpoints of every arcade game.

## The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Blown (core) | 120 | straight line: floor(120 × bombs blown ÷ the bombs of all five boards) |
| Clean sweeps | 40 | 8 for each board with nothing left standing |
| Match left | 40 | floor(8 × total credited ticks ÷ the level cap). Only clears count. Cap each clear separately before adding the ticks |

The four caps are 780, 720, 660 and 600 ticks left on the match. The marks are at 4, 5, 6 and 7 seconds spent. Five Normal clears with 9 seconds left each earn 30 time points. With 12 left each they earn 40. Going faster than the mark on one cannot pay off an error on another.

- **A run that blows nothing scores 0**, whatever was pressed (the standard's "any input is at least 1" gives way here).
- **A win is 150 or more**; anything less is a loss, cause "short".

## Rules (the sim, `src/lib/arcade/onematch.ts`)

- 60 ticks a second, integers only, no clock and no `Math.random`. The boards are dealt on the server (`onematchDeal.ts`) and stored.
- **Input** uses kind 7. Coordinates are in units of 1/32 of a square. Action 1 holds the match, 0 releases it and 2 taps. The release lights the bomb under the pointer. An unambiguous near miss can snap to the rim of a bomb. Empty wood cancels. The stored coordinates include this adjustment.
- A tap on a fixed bomb shows the first hit on each arm. A second tap on that bomb lights it. Tapping the gold turntable turns it a quarter turn clockwise. Drag to light it. Arrows trace, R turns, Enter or Space lights or advances, Esc cancels.
- A blast hits the first bomb still standing on each arm. A plain fuse takes one beat, a slow fuse three. A later blast passes through the gap a spent bomb leaves. Each beat takes 11 ticks. A match burns for 17 seconds at every level.
- While a chain plays, action 2 at (-128, -128) advances directly. It cannot change the chosen start, remaining match or result. Without a tap, a clear rests 28 ticks, a miss 76. An unused match rests 45. The longest chain is 20 beats. Even five maximum burns followed by five maximum reviews fit inside 117 seconds.
- On a miss, a cross marks the source of a missing arm or the bomb that stopped a blast. The dotted line ends at a survivor. The answer view shows each winning orientation and starting bomb together.

### Old rounds

Revision 1 keeps the 62 px lead on drags, taps only to turn, 15 ticks per beat, a 45-tick rest and no advance action. It gives full time credit at half a match and rounds down on each board. The cache includes the stamp. A stored run always uses its own boards.

## Levels: more to read, never a faster match

| Level | Board | Bombs | New here | Gaps the chain must cross | A blind match blows at most |
|---|---|---|---|---|---|
| Easy | 4 × 4 | 6 to 10 | arms and chains | 0 | 60% |
| Normal | 5 × 5 | 9 to 13 | gaps: the order bombs go in matters | 1 | 48% |
| Hard | 5 × 6 | 11 to 15 | a loose bomb that must be turned | 2 | 42% |
| Expert | 5 × 7 | 13 to 18 | and two slow fuses the answer depends on | 3 | 40% |

Every board has exactly one winning bomb (with one way round for the loose one) and at least two near misses (65% of the board or
more). No quick trick finds it, except on Easy's first two boards, which teach the chain: lighting the one bomb no arm points at
does not clear the board, and neither does lighting the one with the most arms (its average over a level's boards is held down too).

**Expert's slow fuses decide the board.** On every one, a player who reads the two slow fuses as plain ones finds another bomb, or
another way round for the loose one, that seems to clear it, and it does not. Boards like that are too rare to look for while a
round is dealt, so they come from a bank found offline (`scripts/onematch-bank.ts`): 100 boards for each of the five places, each in
four mirrored forms, in `src/lib/duel/onematchBank.server.ts`, which only the server reads.

**Match left times the thinking.** The match stops the moment it is let go, so a long chain costs nothing.

**The answer is not on the phone.** What is stored and sent is the bombs alone, with no winner marked; the results work it out after
the round.

What a player earns in the 24-deal sample from `onematch-check`. Parentheses give the best result.

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Reads every board | 200 | 200 | 200 | 200 |
| Lights the bomb with the most arms (best) | 63 (119) | 43 (85) | 47 (89) | 35 (83) |
| Lights the most arms that nothing points at (best) | 98 (131) | 46 (72) | 46 (84) | 31 (67) |
| Lights any bomb | 65 | 53 | 40 | 40 |

## Proof

- `onematch-200-check`: every room deal at every level reaches 200 through `gradeAnswer`, from the public boards alone.
- `onematch-check`: the rules, the levels, the picture against the board within 2 px, what a guess earns.
- `arcade-standard-check` (`scripts/arcade-standard/onematch.ts`), `arcade-self-replay-check` (`onematch/<level>`).

## Look

`src/lib/arcade/onematch.renderer.ts` draws over pictures rendered in Blender (`scripts/onematch-art/render.py`, packed by
`scripts/new-games-art.ts` into `public/onematch/`). Joe's setting for it (27 Dec 2026) is dark wood
and ember orange, like a struck match: a charred bench with embers in its seams, a tray of two inlaid woods. The camera is the pictures' own (`onematchView.ts`), and the thumb is read back
through it. The performance box is the matchbox (`src/puzzles/onematchBox.tsx`).
