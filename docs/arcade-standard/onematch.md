# One Match on the arcade scoring standard (`oneMatchRev` 1 to 3)

**One Match** (`onematch`, Logic, new 27 Dec 2026) is built from the pitch and mockup Joe chose on PR 1003. Five boards of
bombs, one burning match each: find the one bomb whose chain clears the board, drag the match to it and let go.

Practice only at first; dealt in rooms, the Daily, tournaments and Ranked since 1 Jan 2027 (`docs/rated/roster-jan1.md`). No stamp changed.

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

What a player earns, from onematch-check (24 deals a level):

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Reads every board | 200 | 200 | 200 | 200 |
| Lights the bomb with the most arms (best) | 63 (119) | 43 (85) | 47 (89) | 35 (77) |
| Lights the most arms that nothing points at (best) | 98 (131) | 46 (72) | 46 (84) | 30 (56) |
| Lights any bomb | 65 | 53 | 40 | 40 |

## Rev 2 (30 Dec 2026): the forgiving hand

The boards, the chain, the parts and their lines are rev 1's. What changed is the hand, because one hasty touch cost a whole board:

- **The flame has to catch.** A bomb lights when the match is let go only if the flame has rested on it for 6 ticks; a ring closes
  round the bomb while it does. Let go sooner and nothing is lit: the match is kept and "Hold it on the bomb" is said.
- **Sliding off cancels**, but not a thumb that rolls as it lifts: a bomb that had caught is still lit if the match is let go within
  6 ticks of leaving it and within 40 units (1¼ squares) of its middle.
- **Beside a bomb means that bomb:** a place on an empty square within 24 units of a bomb's middle counts as the bomb, for the match and for the
  tap on the loose one. A place on a bomb's own square always means that bomb.
- **A board left with bombs standing stays up 70 ticks, not 45**, so what was left can be seen. The longest run is 115.8 s, still inside the 117 s clock.
- On the screen (`src/puzzles/onematch.tsx`): the match is picked up after 14 px of travel (9 before) or by a press held 30 ticks.

Rounds with no stamp or stamp 1 replay and score as they did (`scripts/fixtures/onematch-rev1.json`).

## Proof

- `onematch-polish-check`: rev 1 against its recorded runs, each rule above, rev 2 dealt and reaching 200.

- `onematch-200-check`: every room deal at every level reaches 200 through `gradeAnswer`, from the public boards alone.
- `onematch-check`: the rules, the levels, the picture against the board within 2 px, what a guess earns.
- `arcade-standard-check` (`scripts/arcade-standard/onematch.ts`), `arcade-self-replay-check` (`onematch/<level>`).

## Look

`src/lib/arcade/onematch.renderer.ts` draws over pictures rendered in Blender (`scripts/onematch-art/render.py`, packed by
`scripts/new-games-art.ts` into `public/onematch/`). Joe's setting for it (27 Dec 2026) is dark wood
and ember orange, like a struck match: a charred bench with embers in its seams, a tray of two inlaid woods. The camera is the pictures' own (`onematchView.ts`), and the thumb is read back
through it. Since 30 Dec 2026 (every round, old or new: the picture never touches the sim) the squares are lamplit, each bomb has a warm rim and
big brass points for its arms, and the bomb under the flame shows where its own first blasts go and no further. The chain counts
itself up, the last bomb of a clean board lands hardest, and a chain that falls short dims the board but for the bombs left standing,
with its last blasts drawn on to where they went. The five trays under the board say how many of each board's bombs went. The performance box is the matchbox (`src/puzzles/onematchBox.tsx`).

## Rev 3 (2 Jan 2027): the level pace

Rooms deal `oneMatchRev` 3: rev 2 with one number a level changed, so each level is a step a good player feels. The boards, the chain, the hand, the parts and their lines are as they were.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| A match burns for (`ONE_MATCH_PACE_BURN`; 17 s everywhere before) | 17 s | 14 s | 15 s | 14 s |

Rounds on stamps 1 and 2, or none, keep 17 s and replay as they did (`onematch-polish-check`, `level-pace-legacy-check`, `replay-check`). Measured in `docs/design/difficulty/puzzle-levels-jan-2027.md`.
