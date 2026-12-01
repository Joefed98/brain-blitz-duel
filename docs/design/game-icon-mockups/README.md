# Game icon mock-ups

Twelve games drawn in two styles for Joe to judge before all 83 motifs are drawn. Mock-ups only: no app code.

- `svg/A/*.svg` line style (2 px stroke, round caps and joins), `svg/B/*.svg` solid style. 24 px grid, `currentColor`, with the family's `--category-*` colour set as `color`.
- `icons.py` holds the drawings (one `A` and one `B` per game); `python3 build.py` rewrites `svg/`.
- `build_gallery.py` writes `gallery.html` (a page fragment, published as an Artifact): each icon at 16, 20 and 24 px on dark and light, the set side by side, the 52 px live header (docs/design/header-build on claude/frame-2a-pr6-header) and a standings row.

Games: Word (Nucleus, Interlock), Number (Exact, Ballpark), Speed (Ascend, Pull!), Attention (Eagle Eye, Mixed Signals), Pattern (Pipeline, Gridlock), Logic (Box Six, Minefield). Families are the six puzzle families; Pull!, Mixed Signals and Minefield are the arcade-style games filed under them. The arcade groups' colours are not in this batch.
