# Gridlock · Two cars to release

**Verdict: OK.** Today's opening slide (the blue car up, out of the gold car's row) becomes a wasted move: the blue car has its own gate in the bottom wall, and once the gold car sits in its exit the blue car is boxed in above it. The risk: on boards where the two lanes never meet, the second car is just more moves, so the deal must be picked for the clash.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`unblockRev 5`):
- A 7 × 7 car park in a grey steel frame, the gold car on row 3 and its exit gap on the right wall.
- Drag a car along its own line; Moves and Par above the lot; Undo gives the move back, Reset.
- The gold car glows; it parks in the exit to win.

**The upgrade** keeps the lot, the cars, the drag and the exit.
- **New:** one other car is marked: a ringed outline and a "2nd car" tag (here the blue car in the exit column).
- **New:** its gate, a gap with two posts in the bottom wall under its column, drawn like today's exit.
- **New:** the gold exit shows a red bar while it is shut and opens when both cars are in place.

## The rule

- The marked car must stand at its gate (its nose touching the gate's wall) at the same time as the gold car is at its exit.
- The gates open together: reaching either one alone ends nothing, and a car at its gate can still be moved away.
- A move is still one slide of one car any distance; par is the fewest moves for both goals together.
- Everything else is today's.

**Cut:** nothing. Gridlock's extra today is the par bonus, which counts moves (a planning measure), and Undo already gives the move back.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app (its practice deal answered from the built-in bank, since the database is unreachable here) | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: a second marked car, the blue car in the exit column, has its own gate in the bottom wall. The gold car’s exit opens only when both cars stand at their gates. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the blue car drops straight to its gate. One slide clears the gold car’s row and parks the blue car where it must finish. Par stays 21. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: the blue car slides up, today’s opening move. It clears the gold car’s row too, but parks on the wrong side: when the gold car reaches its exit it blocks the blue car’s way down, 3 moves over par. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: the blue car waits at its gate and the gold car reaches its exit in 21 moves, par. Both gates open together, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The player followed today’s route; the gold car reached its exit with the blue car boxed in above it, the gate stayed shut, and the clock ran out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the shortest line for both cars, with the blue car ringed at its gate and the gold car at its exit. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The pictured lot is today's intro example** (the built-in bank's board; practice deals it when Supabase is out of reach), played with real drags.
- Breadth-first search over its whole lot (17,720 positions) with both goals at once: the joint minimum is **21**, the same as today's par.
- Today's stored line opens with the blue car up: the joint distance stays 21 (a wasted slide), and played to the end it leaves the gold car in its exit with the blue car above it, **3 moves short**.
- A shortest joint line opens with the blue car down to its gate and then follows today's line almost exactly.
- **Not a dealt board:** on this lot the second car changes which line is right but not the par. A real deal would be kept only when the joint par is at least 3 above the gold car's alone (see Decisions).
- **For the screenshots only:** the dev server can't deal Gridlock in practice without the Supabase service key, so the frame script answers that one call with the same board `scripts/shots/examples.ts` builds. No baseline "today" capture exists for Gridlock for the same reason; frame 1 is today's board before any move.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 6 × 6 lot. The second car's gate is on the far side from the gold car's row, so the two goals never share a lane: the player learns that both must be in place. |
| Normal | 7 × 7 lot (pictured). The second car's lane crosses the gold car's row, so the order matters: park the wrong car first and it blocks the other. |
| Hard | 7 × 8 tall lot. The second car is a lorry (3 long), and the deal is kept only when the joint par is at least 4 above the gold car's alone. |
| Expert | 7 × 9 tall lot. **New:** a third marked car with its own gate, so three goals must line up at once. |

## Scoring (new stamp `unblockRev 6`, puzzle standard)

- **Today** (`unblockRev 5`) already splits 30 + 20: speed 30 (full by 40 s on Normal) and a par bonus of 20 (full at par, 0 at twice par). The split stays.
- **Finish:** 150 + speed up to 30 + **par 20**, where par is now the joint minimum (both cars in place). Undo gives the move back, as today.
- **Unfinished:** today's share credit (up to 120) + up to 10 early, at most 130; the share counts both cars' lanes.
- **Older stamps:** `unblockRev` 1 to 5 replay as today.

## Solver and proof

- The levels' bank builder (`scripts/unblock-levels-bank.ts`, `src/lib/duel/unblockLevelsBank.server.ts`) already proves each board's minimum by breadth-first search over the whole lot with `slideRange` / `applyMove` (`src/lib/duel/unblock.ts`); the goal test becomes "gold car at the exit **and** marked car at its gate" in place of `isSolved`.
- A board is kept if: the joint minimum is in the level's band; it is at least 3 (Hard 4) above the gold car's minimum alone; and the gold car's own shortest line, played as is, ends with the marked car shut out (so the clash is real).
- Gridlock accepts any route, so there is no single answer; the stored joint minimum is the par, as today. `scripts/pattern-overhaul-unblock-levels-check.ts` re-proves it.

## Multiplayer

- **Seed and moves only:** the seed deals the lot and the marked car; the answer is today's "car:position" move list, and `replayUnblock` checks both goals.
- **Rival progress at a glance:** two pips on the race strip, gold and the marked car's colour, each lit when that car is at its gate.
- **The first 20 seconds:** the opening slides clear lanes, as today; the marked car's first slide is usually the telling one.

## Decisions for Joe

1. **Do the cars wait at their gates, or drive out one at a time?** Recommend **wait, both at once**. When a car drives out it frees space, and the board gets easier: on this lot the joint minimum fell to 12 to 18 for most choices of second car.
2. **Deal rule: keep only boards where the joint par is at least 3 above the gold car's alone?** Recommend **yes**. Without it, many boards (this one included) have the same par as today.
3. **Expert's third marked car, or Expert as Hard on the 7 × 9 lot?** Recommend **the third car**, so Expert adds something new.
