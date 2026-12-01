# Game tile mock-ups (1 Dec 2026)

Mock-ups only: no app code. Brief: six game tiles in a new look, three versions each: Today (the app's tile), A (restyled in the Design System, flat) and B (rendered, dimensional, like the approved Blender card arts and frames). The earlier small-motif gallery is parked in `../game-icon-mockups/`.

Games: Box Six (`sudoku`), Gridlock (`unblock`), Eagle Eye (`symscan`), Minefield (`minesweeper`), Pull! (`clayshoot`), Breaker (`breaker`).

## Status
- [x] Shared layout per game (`tiles.py`: one set of shapes drives A and B so the compositions match)
- [x] A drawn (`render_a.py` -> `a/*.svg`)
- [x] B rendered in Blender (`render_b.py` -> `b/*.png`, Cycles 160 samples, 416 px; needs `pip install bpy` in a venv outside the repo)
- [x] Gallery (`build_gallery.py` + `gallery.css` -> `gallery.html`, `webp/` holds the A and B images it embeds); published as an Artifact
- Recommendation: B (rendered); caution: at 36-44 px both new versions lose the category-colour border, so draw objects larger and keep a hint of category colour.
- Not done: the other 77 tiles, real game renderers behind the shapes, the intro and share-card tiles.

## Update 1 Dec 2026 (format of 28 Nov, "Joulz - FantaZ comparison notes")
The planning chat corrected the brief: tiles carry the game's name. New format on four tiles (Box Six, Breaker, Cue Ball, Free Cell):
a Blender-rendered hero object (no text in the image), the name as live text in Archivo wide and heavy (capitals, bottom left), the category colour as the border, the motif in a dark chip top left.
- [x] Heroes rendered: `tiles2.py` (layout), `render_b2.py` -> `b2/*.png` (Box Six digits from the real Archivo; Free Cell uses the approved card faces in `public/cards-board/cards.webp`, 8 x 7 atlas)
- [x] Gallery rebuilt: `build_gallery2.py` + `gallery.css` + `gallery.js` -> `gallery.html` (same Artifact link), `webp/b2-*.webp`; Today shown beside the new format at 208 px, as a set (128 px), Games shelf (160), Practice row (44), results row (36), dark and light
- Rule shown: name and motif at 100 px and up; below that, object only, drawn about 30 % larger (rows print the name beside the tile)
- The first gallery (Today / A / B on six games) is kept as `gallery_v1.html`; its scripts are `render_a.py`, `render_b.py`, `build_gallery.py`
- Not done: the other tiles, intro and share-card tiles, the motif set for all games, the live-name CSS in the app (mock-up only: no app code)
