# Tessellate (`blockparty`)

Pattern · 60 s clock, 70 s on Hard and Expert · Easy, Normal, Hard, Expert · written for `blockRev` 5 and the signed December look

## 1. How to play

**Goal:** Fill every free square with the pieces.

**Intro line:** Drag to fit. Tap to turn, double-tap to flip.

**Controls**
- Drag a piece onto the board by any of its squares.
- Tap a piece in the tray to turn it, or double-tap to flip it. Turn and Flip buttons appear beside it.
- Tap a piece on the board to send it back to the tray.

**Score well**
- Place the pieces with studs and sockets first. A stud goes in a socket of the same shape.
- A stud or socket can face an empty square for now. It can't face a peg, the edge or a plain side.
- A clash shows before you let go. Drop it there and you lose 5 points.
- Taking pieces back is free, so try a fit.

**Scoring:** Finish 150. Speed up to 30, all of it by 40 s on Normal. Clean fit 20, less 5 for each drop that clashes. Not finished: up to 100 for squares covered and up to 30 for studs in sockets.

**Levels**
- Easy: 5 × 5, 4 pieces and 1 join.
- Normal: 7 × 7, 9 pieces and 2 joins.
- Hard: 8 × 8, 10 pieces. Two joins link three pieces in a chain.
- Expert: 8 × 8, 11 pieces and 4 joins of two shapes.

**On a computer:** Drag with the mouse, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Score, speed: it gives only Normal's time at every level.
   - Old: "Speed: finish within 40 s for all of it, falling to 0 at the buzzer (on Normal; every level has its own time), up to 30."
   - New: "Speed: finish within 40 s for all of it, falling to 0 at the buzzer (Hard 35 s, Expert 37 s), up to 30."
2. Help line: missing, the buttons and the quick way back to the tray.
   - Old: none
   - New: "Turn and Flip buttons appear beside a piece you tap in the tray. Tap a piece on the board to send it back."
3. Intro line: starts with the drag.
   - Old: "Tap to turn. Double-tap to flip."
   - New: "Drag to fit. Tap to turn, double-tap to flip."

**Checked against:** the `blockRev` 5 rules, deals and scorer in `src/lib/duel/`; the look branch's Tessellate stage and `tessellateLook.tsx`. The game has Reset and no Undo.

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Drag | A thumb drags a plain piece from the tray into a corner of the board, and it drops in | Drag pieces onto the board | 3 |
| 2. Turn | A thumb taps a tray piece: it turns, with Turn and Flip beside it. It is then dragged into place | Tap to turn, double-tap to flip | 5 |
| 3. Clash | A piece with a stud is held against a plain side and the clash shows. The thumb moves off without dropping | A clash shows before you drop | 4 |
| 4. Join | The piece goes where its stud meets the socket of the same shape, and the join lights | Match stud to socket | 3 |
| 5. Fill | Cut to the last piece: it drops in and the board is full | Fill every square | 3 |

Hard and Expert add: nothing new to learn, only more joins.

**Needs:** a new recording on `blockRev` 5, played in clips. Today's bundled demo has the right stamp and the old screen, and shows no clash.

## 3. Rules page lines (`docs/gameplay/games/blockparty.md`)

1. Levels, Hard: missing, its longer clock.
   - Old: "| **Trial** | Hard | 8 × 8, ten pieces and a three-piece chain |"
   - New: "| **Trial** | Hard | 8 × 8, ten pieces and a three-piece chain, 70 s |"
2. Levels, Expert: missing, its longer clock.
   - Old: "| **Trial** | Expert | 8 × 8, eleven pieces and repeated connector types with equal numbers of studs and sockets |"
   - New: "| **Trial** | Expert | 8 × 8, eleven pieces and repeated connector types with equal numbers of studs and sockets, 70 s |"

## For Joe

Nothing.
