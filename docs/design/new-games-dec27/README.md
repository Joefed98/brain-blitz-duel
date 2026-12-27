# One Bolt and Hit Me: the art's source (27 Dec 2026)

`source/` holds the Blender scenes (`bolt_scene.py`, `hitme_scene.py`, shared `parts.py` and `lib.py`, run by `bake.py`) and the flat art
(`art2d.js`, `bake-2d.cjs`). `pack.py <folder of baked PNGs>` writes the webp sheets in `public/action/onebolt/` and
`public/action/hitme/`; then run `bun scripts/action-art.ts`. Where each picture sits in its sheet is written out in
`onebolt.renderer.ts` and `hitme.renderer.ts`.

Pitches and mockups: One Bolt on PR 1005, Hit Me on PR 986. Built sheets beside them: `docs/design/build-sheets-dec-2026/onebolt/` and
`hitme/`.
