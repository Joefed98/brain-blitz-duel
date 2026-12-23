# Claude mockups, December 2026

Pictures only: nothing in `src/` reads this folder. No picture is AI-generated.

## Waiting for Joe's pick

- **2D or 3D**, one picture a game: `action/round-final/moon-climb-2d-or-3d.jpg`, `grappler-2d-or-3d.jpg`, `night-shift-2d-or-3d.jpg`. The same mid-play moment twice at 390 × 844: today's flat view redrawn on the left, the current mockup on the right. Roofbound is accepted and stays 3D.
- **Helmet**: `captain-joulz/pick/gold-visor-1-or-2.png`. Two gold-visor helmets on the same body, 1 broad and heavy, 2 sleek.

## Captain Joulz

The body, suit and cape are final. **The helmet is not**: wait for the pick above before using him in new work. The sheet and poses below still have the pilot helmet.

- `captain-joulz/captain-joulz-sheet.png`: the master sheet. Turnaround, 15 poses, the run cycle, 70 px on a dark and a light game, colours. Pilot helmet with a crest ridge, a wraparound cyan visor and a breathing mask; black armour over a black suit; glowing gold chest bolt; gold cape with a black bolt on the back.
- `captain-joulz/poses/`: each picture as a transparent PNG, for other mockups. `small-*.png` is his drawing for the phone, saved at four times the size at which he stands 70 px.

## Action games

One sheet a game: `action/<id>/<id>-sheet.jpg`. Every screen on it is also saved at 2x as `<screen>-390x844.jpg` and `<screen>-375x667.jpg`. The start and mid-play screens have the Captain with the pilot helmet. The other play moments, Roofbound's movement strips, and the wins and losses still show the earlier one, and Roofbound's still have its earlier cave colours. The play area is everything below the shared 52 px header: 390 × 792 px and 375 × 615 px.

| Game | Folder | Changed from today, and why |
|---|---|---|
| Roofbound | `flip` | Lava lights the cave and the runner is far bigger. Spikes are red, the safe way through is lit cool and the richer way gold, and the four rocks differ at a glance, so the route reads at speed. |
| Moon Climb | `ricochet` | Lit stone, ice, moss and vines you can tell apart, because the surface decides the next jump. The pagodas sit back in mist. |
| Grappler | `swing` | A quiet, deep jungle behind the play, so the Captain, his bending vine and the next two catches stand out. |
| Night Shift | `nightshift` | The bank is dark, so light means danger: every lit tile is a tile where he is caught, in one beam colour. |

The labelled number pills are gone from all four.

## How they are made

- `captain-joulz/source/`: the Captain is modelled once in code and drawn flat with ink lines through Blender. `human.py` is the man in armour, `helmets.py` his helmet and `helmets_gold.py` the two gold-visor ones (`render_ab.py`, `sheet_gold.mjs`); `render.py` draws the poses and `sheet.mjs` lays out the sheet. `game_sprites.py` draws the extra poses and the guards for the 2D games.
- `action/flip/source/`: the cave is modelled in Blender and each frame is drawn by the repo's own three.js engine (`shots.mjs`, `render.mjs`, `lava3d.ts`). The courses are ones the built game deals (branch `claude/gameplay-batch-dec22`, flipRev 16).
- `action/<id>/source/scene.js` for the other three: plain Canvas 2D, the tools today's renderers use, on the small kit in `action/source/` (`node source/draw.mjs <id> <sprites> <out>`). `swing/source/ptero.py` models the pterodactyl.
- `action/round-final/source/`: the flat 2D pictures, on the same kit and the same level data as the screens beside them.
- `action/header.mjs` photographs the app's own header. Only its state is set: time left, place on the line, score.
- `action/source/sheet.mjs` lays out the sheets.
