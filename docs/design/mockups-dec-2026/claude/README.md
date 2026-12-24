# Claude mockups, December 2026

Pictures only: nothing in `src/` reads this folder. No picture is AI-generated.

## Captain Joulz, the reference

**Every session uses `captain-joulz/review-fix/`.** Black armour plates over a black suit, a glowing gold chest bolt, a gold cape with a black bolt on the back, and a broad, smooth-domed helmet: a deep, glowing cyan visor, three round vents on each cheek, a small cyan bolt on the forehead and a smooth neck seal.

- `captain-joulz-3d-sheet.png`: the 3D master, for every 3D game. Real armour, cloth and glass that take the scene's own light, with no ink line. `source/captain3d.ts` is the whole look: put his group in a scene and the scene lights him. Each picture is a transparent PNG in `3d/`.
- `captain-joulz-2d-sheet.png`: the same man drawn in flat shapes and ink lines, for the 2D games, on the 3D model's own proportions, with separate fingers and shaped boots. Each picture is a transparent PNG in `2d/`.
- The cape is one length and one width in every pose on both sheets: 1.22 long and 0.43 to each side at the hem, where he stands 2 tall (`CAPE` in `source/human.py`).
- `small-*.png` in both folders is his phone picture, saved at four times the size at which he stands 70 px.

Older and replaced: `captain-joulz/final/`, `captain-joulz/captain-joulz-sheet.png`, `captain-joulz/poses/` and everything in `captain-joulz/pick/`.

## The design review's fixes

`action/<id>/review-fix/` is current for all four games: start, mid-play, win and loss at both phone sizes, one sheet (`<id>-sheet.jpg`), and mid-play beside the picture it replaces (`mid-current-beside-new.jpg`).

- **Roofbound** (`flip`): he stands in the cave's own light with his weight on the stone. He is a third smaller and lower, so the next three gates open above his head. The roof is solid blocks cut like the floor's. Everything that hurts is part of the cave and the hottest thing in it: black obsidian spikes with red-hot edges and tips, and open molten lava. The walls are broad, dull stone, the safe path is dark cooled rock and the side rivers have skinned over, so nothing else burns. `magenta/` keeps the mid-play it replaced.
- **Moon Climb** (`ricochet`): the full cape hangs from both shoulders while he clings to the wall.
- **Grappler** (`swing`): the corrected Captain.
- **Night Shift** (`nightshift`): the window beams and floor cracks are gone, so the only lit floor is floor where he is caught. The Captain has a thin cyan edge.

## Moon Climb, Grappler and Night Shift, in 2D (before the review)

Joe picked 2D for all three. `action/<id>/round-final/` has the start, mid-play, and the win and loss in three key frames each, at both phone sizes, with one sheet: `<id>-sheet.jpg`. The scenes, the Captain, the guards and the pterodactyl are all drawn flat. These replace the same screens in `action/<id>/`. The other play moments there (a hit, a fall, the chase, being spotted) are not redrawn in 2D.

## Action games, the first sets

Roofbound is accepted and stays 3D. All four sets below are replaced by the ones above.

One sheet a game: `action/<id>/<id>-sheet.jpg`. Every screen on it is also saved at 2x as `<screen>-390x844.jpg` and `<screen>-375x667.jpg`. The play area is everything below the shared 52 px header: 390 × 792 px and 375 × 615 px.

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
- `captain-joulz/source/`, the 3D master: `model3d.py` turns a pose into a .glb with its own soft shadows, `captain3d.ts` gives it its materials, `studio3d.mjs` draws the sheet's pictures from `pictures3d.mjs`'s list, and `sheet_final.mjs` lays out the sheet.
- `captain-joulz/source/`, the 2D master: `drawn2d.py` takes clean outlines from the 3D model, one set a pose, `captain2d.js` and `top2d.js` fill them as flat shapes, `skeleton.py` says where his hands and boots fall, and `draw2d.mjs` saves the pictures and lays out the sheet.
- `helmets_soldier.py` (`s2`) is the final helmet. `helmet2d.js` and `soldier2d.js` are the earlier drawing of it, and `helmet_final.py` is the one Joe turned down.
- `captain-joulz/source/render_ab.py` and `sheet_soldier.mjs` made the sheet of three helmets he picked from.
- `action/round-final/source/`: the flat 2D screens (`draw.mjs`, then `compose.py` puts them under the header and `sheet_sets.mjs` lays out the sheets). The level data comes from the first sets. `round-final/*-2d-or-3d.jpg` are the pictures Joe picked from.
- `action/flip/source/runner3d.ts` stands the 3D master in the cave with his contact shadow, and `lava.py <out> roof` builds the roof, the walls and the obsidian. A shot with `mask: true` draws what kills in white and the rest in black. `action/round-final/source/beside.mjs` makes the before-and-after pictures.
- `action/header.mjs` photographs the app's own header. Only its state is set: time left, place on the line, score.
- `action/source/sheet.mjs` lays out the sheets.
