# One Match on the arcade scoring standard (`oneMatchRev` 1)

**One Match** (`onematch`, Logic, new 27 Dec 2026) is built from the pitch and mockup Joe chose on PR 1003. Five boards of
bombs, one burning match each: find the one bomb whose chain clears the board, drag the match to it and let go.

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
| Match left | 40 | on each clean board, floor(8 × ticks left ÷ half the match), at most 8: full with half the match left |

- **A run that blows nothing scores 0**, whatever was pressed (the standard's "any input is at least 1" gives way here).
- **A win is 150 or more**; anything less is a loss, cause "short".

## Rules (the sim, `src/lib/arcade/onematch.ts`)

- 60 ticks a second, integers only, no clock and no `Math.random`. The boards are dealt on the server (`onematchDeal.ts`) and stored.
- **Input** (k 7) is a place on the board in 1/32 of a square and what the thumb did there: 1 the match held, 0 let go, 2 a tap.
  Let go over a bomb lights it; let go anywhere else lights nothing and the match burns on. A tap turns the loose bomb a quarter
  turn clockwise. The match's head draws 62 px ahead of the thumb.
- **The chain:** a bomb blasts along each of its arms to the first bomb still standing. That bomb goes one beat (15 ticks) later,
  a slow fuse three beats later. A bomb that has gone is a gap, so later blasts fly on through it.
- A match burns for 17 s at every level. A chain is at most 20 beats, then the board rests 45 ticks. The longest run fits the
  round's 117 s clock.

## Levels: more to read, never a faster match

| Level | Board | Bombs | New here | Gaps the chain must cross | A blind match blows at most |
|---|---|---|---|---|---|
| Easy | 4 × 4 | 6 to 10 | arms and chains | 0 | 60% |
| Normal | 5 × 5 | 9 to 13 | gaps: the order bombs go in matters | 1 | 48% |
| Hard | 5 × 6 | 11 to 15 | a loose bomb that must be turned | 2 | 42% |
| Expert | 5 × 7 | 13 to 18 | and two slow fuses the answer depends on | 3 | 40% |

Every board has exactly one winning bomb (with one way round for the loose one), at least two near misses (65% of the board or
more) and, above Easy, no quick trick: lighting the one bomb no arm points at does not clear it.

What a player earns, from onematch-check (24 deals a level): a guess 42 to 65 points; the quick trick 145 on Easy and 73, 46 and 38
above it; reading every board 200.

## Proof

- `onematch-200-check`: every room deal at every level reaches 200 through `gradeAnswer`, from the public boards alone.
- `onematch-check`: the rules, the levels, the picture against the board within 2 px, what a guess earns.
- `arcade-standard-check` (`scripts/arcade-standard/onematch.ts`), `arcade-self-replay-check` (`onematch/<level>`).

## Look

`src/lib/arcade/onematch.renderer.ts` draws over pictures rendered in Blender (`scripts/onematch-art/render.py`, packed by
`scripts/new-games-art.ts` into `public/onematch/`). The camera is the pictures' own (`onematchView.ts`), and the thumb is read back
through it. The performance box is the matchbox (`src/puzzles/onematchBox.tsx`).
