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
