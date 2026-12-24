# Curl Champ's rendered art (curlRev 7)

`public/sports/curling-hall/*.webp` and `src/lib/arcade/curlingHall.data.ts`, drawn by
`src/lib/arcade/curlingHall.renderer.ts`.

The pictures are the signed mockup's own 3D scene (branch `claude/sports-mockups-a`,
`docs/design/mockups-dec-2026/claude/sports/source-a/`), shot through the game's own cameras (`curlingView.ts`).
Everything below runs in a scratch folder outside the repo (`docs/three-engine.md`); nothing here is part of the build.

1. **Models**: the mockup's Blender scripts (`source-a/blender/`: arena, crowd, stone, athlete, dress), run with Blender
   as a Python module. `WORK` is the output folder, `TEXDIR` its texture folder, `MH_DATA` MakeHuman's `data` folder. Run
   each of the athlete's poses in a Blender of its own: poses made in one run share their baked shading.
2. **Scene**: `python3 -I scene.py <source-a/scenes>` writes `curlart.ts`, the scene with the parts one at a time (the hall
   with no sheet, one hero on a clear ground, one stone without its handle). Serve that folder with Vite on port 5300,
   `three` resolved to the repo's own copy.
3. **Pictures**: `OUT=<png folder> node shoot.cjs all 2`.
4. **Pack**: `python3 pack.py <png folder>` crops them to WebP and writes the places.

`intro.webp` is the round's intro still: a 390 px frame of the finished play screen (the slide, two stones in the house),
cropped to 352 × 400 and stored at 370 × 420.

Licences: the hero's body is MakeHuman's base mesh and textures (CC0); his kit, the arena, the crowd and the stones are
the mockup scripts' own. No other outside data.
