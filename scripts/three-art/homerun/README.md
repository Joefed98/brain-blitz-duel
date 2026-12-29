# Home Run's rendered art (homerunRev 9)

`public/sports/homerun-park/*.webp` and `src/lib/arcade/homerunPark.data.ts`, drawn by
`src/lib/arcade/homerunPark.renderer.ts`.

The pictures are the signed mockup's own 3D scene (branch `claude/sports-mockups-b-dec22`,
`docs/design/mockups-dec-2026/claude/sports/source/`), shot through the signed camera, which the renderer shares.
Everything below runs in a scratch folder outside the repo (`docs/three-engine.md`); nothing here is part of the build.

1. **Models**: `python3 cast.py <models folder> <name…>` with Blender as a Python module. It loads the mockup's
   `people.py` and adds the poses play needs between the signed ones. `MOCK_BLENDER` is the mockup's `blender` folder,
   `TEXDIR` a texture folder, `MH_DATA` MakeHuman's `data` folder. The fans (`fan0` to `fan3`) are `people.py`'s own. Run
   a few poses at a time, each group in a Blender of its own.
2. **Scene**: `python3 -I scene.py <source/scenes>` writes `homerunart.ts` beside the mockup's `homerun.ts`: the park with
   no scoreboard, or one person on a clear ground. In `kit.ts` the renderer needs `alpha: true` for the people. Serve that
   folder with Vite on port 5301, `three` resolved to the repo's own copy.
3. **Pictures**: `OUT=<png folder>/ node shoot.cjs all` (`jobs.json` holds each picture's shot).
4. **Pack**: `python3 pack.py <png folder>` crops them to WebP and writes their places.

**The follow-through** (`bat-wrap`, `bat-follow`): run `python3 tidy.py <models> <tidied models>` between steps 1 and 3 and
take the pictures from the tidied folder. In those two poses his arms bend so far that skin came through the sleeves; it makes the skin the shirt covers part of the shirt.

## Live models

The live park (`src/lib/three/games/homerun3dPark.ts`, homerunRev 9) draws the same scene on the phone.

- **`public/3d/homerun/homerun.glb`** (1.42 MB: seven batters, six pitchers, five fielders, three runners and four
  supporters): `SRC=<the tidied models> python3 live.py`. It cuts every person's triangles down, dyes their plain kit in the
  team's colours and packs the numbers small (`../slim.py`). It also writes `src/lib/three/games/homerun3d.data.ts`.
- Everything else (the ground, the stands, the city, the board, the shirts and the crowd's cards) is built or painted in
  the browser when the view starts, from the mockup's own scene code.

`intro.webp` is the round's intro still: a 390 px frame of the finished play screen (a pitch on its way), cropped to
352 × 400 and stored at 370 × 420.

Licences: the players' bodies are MakeHuman's base mesh and textures (CC0); their kit, the park, the crowd and the city
are the mockup scripts' own. No other outside data.
