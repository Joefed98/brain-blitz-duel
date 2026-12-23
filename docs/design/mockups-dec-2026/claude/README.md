# Claude mockups, December 2026

Pictures only: nothing in `src/` reads this folder. No picture is AI-generated.

## Captain Joulz, final

**The reference for every session is `captain-joulz/final/`.** Black armour plates over a black suit, a glowing gold chest bolt, a gold cape with a black bolt on the back, and a broad, smooth-domed helmet: a deep, glowing cyan visor, three round vents on each cheek, a small cyan bolt on the forehead and a smooth neck seal.

- `captain-joulz-3d-sheet.png`: the 3D model, for Roofbound and any 3D game. Front, three-quarter, side, back, 15 poses, the run frame by frame, and 70 px on a dark and a light game. Each picture is a transparent PNG in `3d/`.
- `captain-joulz-2d-sheet.png`: the same man drawn in flat shapes and ink lines, for the 2D games, with his views from straight above for Night Shift. Each picture is a transparent PNG in `2d/`.
- `small-*.png` in both folders is his drawing for the phone, with bolder lines and a wider lit edge, saved at four times the size at which he stands 70 px.

Older and replaced: `captain-joulz/captain-joulz-sheet.png`, `captain-joulz/poses/` and everything in `captain-joulz/pick/` (the helmets Joe chose between).

## Moon Climb, Grappler and Night Shift, in 2D

Joe picked 2D for all three. `action/<id>/round-final/` has the start, mid-play, and the win and loss in three key frames each, at both phone sizes, with one sheet: `<id>-sheet.jpg`. The scenes, the Captain, the guards and the pterodactyl are all drawn flat. These replace the same screens in `action/<id>/`. The other play moments there (a hit, a fall, the chase, being spotted) are not redrawn in 2D.

## Action games, the first sets

Roofbound is accepted and stays 3D, so `action/flip/` is current, with the final Captain in every picture. For the other three, the sets below are replaced by the 2D ones above, and still show earlier helmets.

One sheet a game: `action/<id>/<id>-sheet.jpg`. Every screen on it is also saved at 2x as `<screen>-390x844.jpg` and `<screen>-375x667.jpg`. Roofbound's movement strips, crash, win and loss still have its earlier cave colours (orange-tipped spikes, a warm far end). The play area is everything below the shared 52 px header: 390 × 792 px and 375 × 615 px.

| Game | Folder | Changed from today, and why |
|---|---|---|
| Roofbound | `flip` | Lava lights the cave and the runner is far bigger. Spikes are red, the safe way through is lit cool and the richer way gold, and the four rocks differ at a glance, so the route reads at speed. |
| Moon Climb | `ricochet` | Lit stone, ice, moss and vines you can tell apart, because the surface decides the next jump. The pagodas sit back in mist. |
| Grappler | `swing` | A quiet, deep jungle behind the play, so the Captain, his bending vine and the next two catches stand out. |
| Night Shift | `nightshift` | The bank is dark, so light means danger: every lit tile is a tile where he is caught, in one beam colour. |

The labelled number pills are gone from all four.

## How they are made

- `captain-joulz/source/`: the Captain is modelled once in code and drawn flat with ink lines through Blender. `human.py` is the man in armour, `helmets.py` his helmet and `helmets_gold.py` the two gold-visor ones (`render_ab.py`, `sheet_gold.mjs`); `render.py` draws the poses and `sheet.mjs` lays out the sheet. `game_sprites.py` draws the extra poses and the guards for the 2D games.
- `action/flip/source/`: the cave is modelled in Blender and each frame is drawn by the repo's own three.js engine (`shots.mjs`, `render.mjs`, `lava3d.ts`). The courses are ones the built game deals (branch `claude/gameplay-batch-dec22`, flipRev 16). The crash, movement strips, win and loss are drawn by `finishes3d.ts`, the same scene with the earlier cave colours (`SCENE=finishes3d.ts node render.mjs …`).
- `action/<id>/source/scene.js` for the other three: plain Canvas 2D, the tools today's renderers use, on the small kit in `action/source/` (`node source/draw.mjs <id> <sprites> <out>`). `swing/source/ptero.py` models the pterodactyl.
- `captain-joulz/source/captain2d.js` and `top2d.js` draw the 2D Captain as flat shapes in code, on joint positions `skeleton.py` takes from the 3D poses. `draw2d.mjs` saves his pictures and lays out his sheet. `helmets_soldier.py` (`s2`) is the final helmet on the 3D model, `helmet2d.js` and `soldier2d.js` the same helmet and the three-quarter figure drawn over the 3D pictures, and `sheet_final.mjs` lays out the 3D sheet. `helmet_final.py` is the one Joe turned down.
- `captain-joulz/source/render_ab.py` and `sheet_soldier.mjs` made the sheet of three helmets he picked from.
- `action/round-final/source/`: the flat 2D screens (`draw.mjs`, then `compose.py` puts them under the header and `sheet_sets.mjs` lays out the sheets). The level data comes from the first sets. `round-final/*-2d-or-3d.jpg` are the pictures Joe picked from.
- `action/header.mjs` photographs the app's own header. Only its state is set: time left, place on the line, score.
- `action/source/sheet.mjs` lays out the sheets.
