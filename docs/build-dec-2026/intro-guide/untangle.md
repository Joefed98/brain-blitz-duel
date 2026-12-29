# Untangle (`untangle`)

Pattern · 75 s clock, 60 s on Easy, 90 s on Hard, 120 s on Expert · Easy, Normal, Hard, Expert · written for `untangleRev` 2 and the signed December look

## 1. How to play

**Goal:** Move the beads until no two threads cross.

**Intro line:** Drag a bead; its threads follow.

**Controls**
- Drag a bead and its threads follow. Or tap a bead, then tap where it goes.
- Crossed threads are red. Clear threads are white.
- Undo gives the last move back. Reset gives them all back.

**Score well**
- Look for one bead that undoes several crossings, and move that first.
- Use few moves. Par on the screen is the fewest.
- Steel beads can't move. Work the others round them.
- A bead goes back if it lands on another, or if a thread would run through a bead. That costs no move.

**Scoring:** Finish 150. Speed up to 30, all of it by 30 s on Normal. Moves up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for the crossings gone from the board you leave.

**Levels**
- Easy: 6 beads, none fixed.
- Normal: 9 beads, 1 steel.
- Hard: 12 beads, 2 steel.
- Expert: 16 beads, 3 steel.

**On a computer:** Drag with the mouse, Z to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/untangleText.ts`, read by `instructions.ts`)

1. Out of date: Help line "From Normal up": a pinned bead is a steel ring with a dark middle. No pin is drawn.
   - Old: "From Normal up some beads are pinned (steel, with a pin head): they cannot move."
   - New: "From Normal up some beads are fixed (steel, with a dark middle): they cannot move."
2. Help line: missing, what red means.
   - Old: none
   - New: "Red threads cross another thread. The crossings left are counted above the board."

**Checked against:** `src/lib/duel/untangle.ts`, `untangleLevels.ts`, `standard/untangleRules.ts`; the look branch's `src/puzzles/untangle.tsx` and `UntangleSilk.tsx`.

## 2. Intro demo

A new fixed example of Normal's size (9 beads, 1 steel, 3 moves), about 17 s, then loops. Today's five-bead example is solved by one drag, so it can't show every stage.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Drag | A thumb drags a bead out of the middle. Its threads follow, red ones turn white and the crossing count drops | Drag a bead, threads follow | 4 |
| 2. Steel | A thumb tries to drag the steel bead. It shakes and stays | Steel beads can't move | 3 |
| 3. Refused | A bead is dropped on top of another. It goes back and the top line says "Beads can’t stack" | Beads can't sit on beads | 4 |
| 4. Clear | Two more drags remove the last crossings. On letting go, every thread turns green | No crossings, you're done | 6 |

Hard and Expert add: nothing new to learn. On Easy leave stage 2 out.

**Needs:** a new recording on `untangleRev` 2, in one take, and the new fixed example above. There is no bundled demo today.

## 3. Rules page lines (`docs/gameplay/games/untangle.md`)

None.

## For Joe

Nothing.
