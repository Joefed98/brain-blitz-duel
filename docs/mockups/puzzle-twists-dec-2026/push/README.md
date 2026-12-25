# Heave · Pressure-plate crate

**Verdict: strong.** Pushing the gold crate straight onto a mark is a perfectly good push, and it can lose the board. The crate has to work first and go home last.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`pushRev 4`):
- A 9 × 9 brick warehouse with 5 crates and 5 marks.
- One gilded crate has its own gold mark, worth 10 points if it ends there.
- Undo costs a move.

**The upgrade** keeps the warehouse, the bricks, the wooden crates with steel corners, the gilded crate and the worker.
- **New pieces:** a steel plate on the floor, and a steel shutter in a wall with a red lamp (shut) or a green lamp (open).
- The marks are drawn as today's diamond plates.

## The rule

- While the **gold crate** sits on the plate, the shutter square is open floor. Off the plate, the shutter is a wall.
- The gold crate must still end on a mark, like every crate. Any mark will do; it no longer has a gold mark of its own.
- **The shutter can't close on something.** Pushing the gold crate off the plate is refused while the worker or a crate stands in the shutter, just as a push into a wall is refused.
- Moves are counted as today: pushes still on the board, plus Undos (each +1 move), plus the pushes a Reset took off.

**Cut:** the standalone gold-crate bonus (10 points). It paid for one fixed mark and changed no decision; the plate gives the gold crate a real job instead.

**Kept:** Undo costs a move.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: while the gold crate sits on the steel plate, the shutter in the middle wall stays open. Off the plate, it shuts. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: park the gold crate first, then send a crate through the open shutter. The right side has three marks and only two crates. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: the gold crate straight onto the nearest mark. A good push, but the shutter never opens and the right side stays a crate short. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every crate home, the gold crate last, leaving the plate as the final push. Undo still costs a move. The edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. Reset gives the board back but keeps the moves, and time ran out with the shutter shut. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the fewest-pushes line, with the plate and shutter shown open only while the gold crate sat on it. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

The example warehouse is drawn by hand to show the idea. It is not a dealt or solved board.
- The middle wall splits it in two, and the shutter is the only way through.
- The right side has three marks and two crates, so at least one crate must cross while the plate is held.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 3 crates. The shutter guards one mark, so one crate crosses. |
| Normal | 5 crates and one plate. The far side is a crate short, so the plate must be held while a crate is ferried through, and the gold crate leaves it last. |
| Hard | 6 crates. The gold crate must leave the plate mid-solve and come back, so the shutter is opened twice. |
| Expert | 7 crates. **New:** a second plate that any crate opens, with its own shutter. The player chooses which crate parks there and for how long. |

## Scoring (new stamp `pushRev 5`, puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 45 s) + **par moves 20**: full at the proven minimum, 0 at twice it. Moves include Undos and banked Reset pushes, as today.
- **Unfinished:** (24 per crate homed beyond the dealt ones + up to 2 each early) × today's waste factor, capped at 130.
- **Older stamps:** `pushRev` 3 and 4 replay and score exactly as today, gold bonus included.

## Solver and proof

The shutter's state is a function of the crate positions (is the gold crate on the plate?). So the search state is the same as today's, and only the wall test changes.

- The bank search (`depth4/pushD4Bank`) and `drawPushLevel` run with the state-dependent wall, which gives the exact minimum.
- A board is kept only if:
  - it has **no solution with the shutter always shut** (the plate is needed);
  - every minimum solution's final push of the gold crate leaves the plate (it goes home last);
  - a solution reaches 200.

## Multiplayer

- **Seed and moves only:** the seed picks the board from the bank; the answer is today's push log, which the server replays with the shutter rule.
- **Rival progress at a glance:** crates home (0 to 5). The race strip can also light the rival's dot cyan while their shutter is open, which says they have parked the plate crate.
- **The first 20 seconds:** parking the gold crate takes the first 4 to 8 pushes, and the first crate is usually home inside 20 s.
