# Game tile mock-ups (1 Dec 2026)

Mock-ups only: no app code. Brief: six game tiles in a new look, three versions each: Today (the app's tile), A (restyled in the Design System, flat) and B (rendered, dimensional, like the approved Blender card arts and frames). The earlier small-motif gallery is parked in `../game-icon-mockups/`.

Games: Box Six (`sudoku`), Gridlock (`unblock`), Eagle Eye (`symscan`), Minefield (`minesweeper`), Pull! (`clayshoot`), Breaker (`breaker`).

## Status
- [x] Shared layout per game (`tiles.py`: one set of shapes drives A and B so the compositions match)
- [x] A drawn (`render_a.py` -> `a/*.svg`)
- [ ] B rendered in Blender (`render_b.py` -> `b/*.png`; needs `pip install bpy` in a venv outside the repo)
- [ ] Gallery (`build_gallery.py` -> `gallery.html`, published as an Artifact)
