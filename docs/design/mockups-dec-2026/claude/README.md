# Claude mockups, December 2026

Pictures only: nothing in `src/` reads this folder. Round 2, after Joe's answer on the first Captain and the first Roofbound screen. Waiting for his yes on both.

- `captain-joulz/captain-joulz-sheet.png`: the character master, an armoured soldier about seven heads tall (turnaround, 15 poses, the run cycle, phone size, colours). `captain-joulz/poses/` holds each picture as a transparent PNG for other mockups to use once Joe has said yes. `small-*.png` is his drawing for the phone: bolder lines, fewer seams, saved at four times the size at which he stands 70 px.
- `action/flip/mid-play-390x844.png`: Roofbound in its lava cave, mid-play, at 2x. Play area 390 × 792 px, all of the screen below the 52 px shared header. The course is one the built game deals (branch `claude/gameplay-batch-dec22`, flipRev 16; seed and tick in `mid-play.json`). The runner is still round 1's Captain, standing in until the new sheet has its yes.

How they are made: `captain-joulz/source/` models him once in code (`hero.py` for the soldier, on `captain.py`'s frame; `poses.py`, `props.py`) and draws him flat, with ink lines, through Blender (`cel.py`, `render.py`, `sheet.mjs`). `action/flip/source/` models the cave in Blender (`lava.py`, with the dealt surfaces from `cave.py`) and draws the frame with the repo's own three.js engine (`lava3d.ts`, `render.mjs`, `mid-play.json`). `action/header.mjs` photographs the app's own header. No picture is AI-generated.
