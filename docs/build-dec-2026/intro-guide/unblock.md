# Gridlock (`unblock`)

Pattern · 60 s clock, 70 s on Hard, 75 s on Expert · Easy, Normal, Hard, Expert · written for `unblockRev` 6 and the signed December look

## 1. How to play

**Goal:** Get every glowing car to its gate at the same time.

**Intro line:** Slide the cars. Match each colour to its gate.

**Controls**
- Drag a car along its own line. Cars can't turn or pass through each other.
- Each glowing car goes to the gate striped in its colour.
- Undo gives the last move back. Reset gives them all back.

**Score well**
- A car at its gate can still be moved. The round ends only when all of them are home together.
- Don't rush the gold car home. It can block the way for the next one.
- One slide is one move, however far it goes. Make each one long enough.
- Use few moves. Par on the screen is the fewest.

**Scoring:** Finish 150. Speed up to 30, all of it by 40 s on Normal. Moves up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for how much closer you got.

**Levels**
- Easy: 6 × 6, the gold car alone.
- Normal: 7 × 7, two glowing cars whose paths cross.
- Hard: 7 × 8, two to bring home. One can be a long lorry.
- Expert: 7 × 9, three to bring home.

**On a computer:** Drag with the mouse, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 2: the signs are gone. Colour matches a car to its gate.
   - Old: "Match the signs: each marked car has a gate with its own sign."
   - New: "Match the colours: each glowing car has a gate striped in its colour."
2. Out of date: Score, speed: it gives Normal's time at every level.
   - Old: "Speed: finish within 40 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 40 s for all of it, falling to 0 at the buzzer (Hard 28 s, Expert 38 s), up to 30."
3. Goal: "glowing" is what the player sees.
   - Old: "Bring every marked car to its gate at the same time."
   - New: "Get every glowing car to its gate at the same time."
4. Intro line: adds the colours.
   - Old: none
   - New: "Slide the cars. Match each colour to its gate."

The intro picture's caption in `src/puzzles/unblock.tsx` is out of date too. It says "Bring every marked car to the gate with its own sign, all at the same time." It should say "Bring every glowing car to the gate in its colour, all at the same time."

**Checked against:** `src/lib/duel/` rules, deals and scorer for `unblockRev` 6; the look branch's `src/puzzles/unblock.tsx` and `GridlockLot.tsx`.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Slide | A thumb drags one car up its line, then another across, and a gap opens | Drag a car along its line | 4 |
| 2. Colours | The gold car and its gold gate glow together, then the second car and its gate | Each colour has its own gate | 3 |
| 3. In the way | The gold car slides home first. The second car is stopped by it, so the gold car is pulled back | Home first can block the next | 5 |
| 4. Together | Cut to the end: the second car slides home, then the gold car, and both gates open | Finish with all of them home | 5 |

Hard and Expert add: a long lorry and a third car. Neither needs a stage of its own.

**Needs:** a new recording on `unblockRev` 6, played in clips, because the Normal example takes 12 moves at best. Record a wrong first try for stage 3. The paired glow in stage 2 is drawn over the demo only. Today's bundled demo has the right stamp and the old screen with signs.

## 3. Rules page lines (`docs/gameplay/games/unblock.md`)

1. Add: gates are matched by colour in the signed look.
   - Old: "**Agreed** · Match each gate to a vehicle by symbol and outline. Show the number lined up to rivals. At the reveal, show the shortest joint sequence."
   - New: "**Agreed** · Match each gate to a vehicle by colour: the vehicle glows and its gate is striped in the same colour. No signs are drawn. Show the number lined up to rivals. At the reveal, show the shortest joint sequence."

## For Joe

Nothing.
