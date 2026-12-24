# Sports part A's signed looks: how the pictures are made

Flightpath, Swish, Ringer and Puck Rush are drawn from pieces cut out of the signed mock-ups' own 3D scenes, so the app's
picture is the signed picture's own light, materials and models. Nothing here is imported by the app.

- `mock-layers.patch` goes on the mock-up source, `docs/design/mockups-dec-2026/claude/sports/source-a/` of branch
  `claude/sports-mockups-a` (commit e2da3161), copied to a folder outside this repository. It adds `cut.ts` and
  `scenes/layers.ts` (one part of a scene drawn alone: its colour, its alpha, its shadow) and a cutter per game.
- `<game>.json` says which cut goes where on a sheet; `pack.py` packs them into `public/sports/<folder>/*.webp` and writes
  the sheet's map, `src/lib/arcade/<look>.data.ts`. The generated files are committed; the models, cuts and renders are not.
- `preview.tsx` shows a game's performance box on a running dev page, for the comparison sheets.

Rebuild: build the models (the mock-up source's `blender/build.sh`), start its scene server (`scenes/vite.config.mjs`), run
`bun cut.ts <scene> <frame> <W>x<H> <dpr> <out folder> [query]`, then `python pack.py <game>.json <cut folder> <repo>`.

Swish only: export `swishprops.py` with `export_vertex_color="ACTIVE"` in `blender/bk.py`, or the paper comes out dark (its
shading is in vertex colours).

Ringer only: `blender/ringerapp.py` is the signed cabinet at the sim's own sizes (132 of its px to a unit); it also writes
`ringerapp.json`, whose bulbs and lamps are copied into `src/lib/arcade/ringerLookPlan.data.ts`. Run `blender/lmfix.py` on
`ringerapp-lm.png` and `ringerapp-ring-lm.png`. Cut `plate` and `kit` at 620x900 and `tops` at 200x200, all at 2 dpr.

Puck Rush only: `blender/puckapp.py` is the signed table with its goal at the sim's own width and no lamps in the hood (the
app lights as many as the level asks for). Run `blender/lmfix.py` on `puckapp-lm.png`. Cut `plate` at 440x832 with
`&cam=stick` and at 400x640 with `&cam=reveal`, and `kit` at 390x792, all at 4 dpr; the pieces are taken through the game's own cameras,
whose numbers `scenes/puckapp.ts` copies from `src/lib/arcade/puckrushView.ts`.

Licences: every model, texture and light is made by the mock-up's own Blender scripts, and nothing is AI-generated. Outside
data, by game: Flightpath, none but the app's own Archivo typeface (SIL Open Font Licence 1.1);
Swish, the same; Ringer, the same; Puck Rush, none (its pictures carry no words).
