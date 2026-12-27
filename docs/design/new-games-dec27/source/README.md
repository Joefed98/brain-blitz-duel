# One Bolt and Hit Me: the art's source (27 Dec 2026)

This folder holds the Blender scenes (`bolt_scene.py`, `hitme_scene.py`, shared `parts.py` and `lib.py`, run by `bake.py`) and the flat art
(`art2d.js`, `bake-2d.cjs`). `pack.py <folder of baked PNGs>` writes the webp sheets in `public/action/onebolt/` and
`public/action/hitme/`; then run `bun scripts/action-art.ts`. Where each picture sits in its sheet is written out in
`onebolt.renderer.ts` and `hitme.renderer.ts`.

## The looks (Joe, 27 Dec 2026)

Every new game has its own setting, so no two look alike; these two leave the mockups' navy.

- **One Bolt**: steel-grey robot halls and electric yellow. Riveted plate under one lamp, yellow lamps in the seams, black rubber posts with
  a hazard band, clear glass domes. A robot is red until it is wired, then yellow. A lost hall's lamps go red.
- **Hit Me**: deep green card-table felt and gold. Four felt lanes with brass inlay between them, a mahogany rail, ships that throw a shadow
  on the cloth. A lost table goes deep red.

The tile, the finishes and the performance box use the same materials. The glow round the intro demo is the app's own category colour.

Pitches and mockups: One Bolt on PR 1005, Hit Me on PR 986. Built sheets beside them: `docs/design/build-sheets-dec-2026/onebolt/` and
`hitme/`.
