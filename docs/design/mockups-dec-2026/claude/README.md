# Claude mockups, December 2026

Pictures only: nothing in `src/` reads this folder.

- `captain-joulz/captain-joulz-sheet.png`: the character master (turnaround, 15 poses, the run cycle, phone size, colours). `captain-joulz/poses/` holds each one as a transparent PNG, for other mockups to use.
- `action/flip/mid-play-390x844.png`: Roofbound, mid-play, at 2x. Play area 390 × 792 px, all of the screen below the 52 px shared header.

How they are made: `captain-joulz/source/` models him once in code (`captain.py`, `poses.py`, `props.py`) and draws him flat, with ink lines, through Blender (`cel.py`, `render.py`, `sheet.mjs`). `action/flip/source/` exports the same model and the cave from Blender (`cave.py`) and draws the frame with the repo's own three.js engine (`roof3d.ts`, `render.mjs`, `mid-play.json`). `action/header.mjs` photographs the app's own header. No picture is AI-generated.
