# Claude mockups, December 2026

Pictures only: nothing in `src/` reads this folder. No picture is AI-generated.

## Captain Joulz, waiting for Joe's pick of helmet

- `captain-joulz/captain-joulz-a1-or-a2.png`: two helmets on the body Joe approved. A1, the soldier: one large visor with a faint face behind it, a separate jaw guard, cheek vents. A2, the pilot: a crest ridge, a wraparound visor, a breathing mask. Both have a ribbed neck seal. Other sessions: wait for the pick before drawing him.
- `captain-joulz/pick/`: each picture as a transparent PNG (`a1-*`, `a2-*`; `small-*` is four times the 70 px size).
- `captain-joulz/captain-joulz-a-or-b.png`: the round before. Joe picked A, the closed helmet, and its body.

## Captain Joulz, the earlier black version (still in the four games)

- `captain-joulz/captain-joulz-sheet.png`: turnaround, 15 poses, the run cycle, 70 px on a dark and a light game, colours. Black armour, glowing visor and chest bolt, gold cape with a black bolt on the back.
- `captain-joulz/poses/`: each picture as a transparent PNG, for other mockups. `small-*.png` is his drawing for the phone, saved at four times the size at which he stands 70 px.

## Action games

One sheet a game: `action/<id>/<id>-sheet.jpg`. Every screen on it is also saved at 2x as `<screen>-390x844.jpg` and `<screen>-375x667.jpg`. The play area is everything below the shared 52 px header: 390 × 792 px and 375 × 615 px.

| Game | Folder | Changed from today, and why |
|---|---|---|
| Roofbound | `flip` | Lava lights the cave through its cracks, each landing wall has its own colour and the runner is far bigger, so the next gates read at speed. |
| Moon Climb | `ricochet` | Lit stone, ice, moss and vines you can tell apart, because the surface decides the next jump. The pagodas sit back in mist. |
| Grappler | `swing` | A quiet, deep jungle behind the play, so the Captain, his bending vine and the next two catches stand out. |
| Night Shift | `nightshift` | The bank is dark, so light means danger: every lit tile is a tile where he is caught, in one beam colour. |

The labelled number pills are gone from all four.

## How they are made

- `captain-joulz/source/`: the Captain is modelled once in code and drawn flat with ink lines through Blender. `human.py` is the man in armour, `helmets.py` his two helmets; `render_ab.py` draws them and `sheet_ab.mjs` and `sheet_a12.mjs` lay out the sheets. `game_sprites.py` draws the extra poses and the guards for the 2D games.
- `action/flip/source/`: the cave is modelled in Blender and each frame is drawn by the repo's own three.js engine (`shots.mjs`, `render.mjs`, `lava3d.ts`). The course is one the built game deals (branch `claude/gameplay-batch-dec22`, flipRev 16).
- `action/<id>/source/scene.js` for the other three: plain Canvas 2D, the tools today's renderers use, on the small kit in `action/source/` (`node source/draw.mjs <id> <sprites> <out>`). `swing/source/ptero.py` models the pterodactyl.
- `action/header.mjs` photographs the app's own header. Only its state is set: time left, place on the line, score.
- `action/source/sheet.mjs` lays out the sheets.
