# Vertigo's pictures (`public/action/vertigo/`)

The signed look's own scene, rendered in pieces for the 2D canvas. No outside data: every shape, texture and colour comes
from the mockup's scripts or the scripts here.

The mockup's source is on `claude/action-mockups-a-dec22` (commit `810bc8e0ef1b0a3f6ae66c4a607fe4e0ce715e14`),
`docs/design/mockups-dec-2026/claude/action/source/`. It is not copied here.

In a scratch folder outside the repo, with the mockup's `source/` checked out:

1. `ver.html` and `ver.js` beside the mockup's files, served by its `serve.mjs`.
2. `node shoot.mjs "<piece>" <raw folder>/<piece>.png` for each piece `pack.py` reads: `sky`, `range`, `valley`, `paving`,
   `gate`, `grille`, `isle0-0` to `isle3-1`, `slab`, `weak0`, `weak1`, `plat`, `ball`, `lawn`, `pine0`, `pine1`, `oak0`,
   `oak1`, `bush0`, `bush1`, `tuft0`, `kerb`.
3. `python pack.py <raw folder> <repo>/public/action/vertigo` (a Python holding numpy and Pillow).

Everything is seeded: the same inputs give the same pictures.
