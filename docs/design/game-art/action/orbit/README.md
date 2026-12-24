# Orbit's pictures (`public/action/orbit/`)

The signed look's own scene, worlds and craft, rendered in pieces for the 2D canvas. No outside data: every shape, texture
and colour comes from the mockup's scripts or the scripts here.

The mockup's source is on `claude/action-mockups-a-dec22` (commit `810bc8e0ef1b0a3f6ae66c4a607fe4e0ce715e14`),
`docs/design/mockups-dec-2026/claude/action/source/` (`orbit*.js`, `planets.js`, `kit.js`, `art/`). It is not copied here.

In a scratch folder outside the repo, with the mockup's `source/` checked out:

1. In `source/art`, with a Python holding bpy, numpy and Pillow: `python craft.py glb` (the craft) and `python planetmaps.py`
   (the worlds' maps, `source/assets/orbit/maps`).
2. `orb.html` and `orb.js` beside the mockup's files, served by its `serve.mjs`; then `node shoot.mjs "<query>" <name>.png` for
   - `sky` `mode=sky`; `wide` `mode=sky&x0=-900&x1=1290&y0=-60&y1=960&ss=0.7`
   - `disc` `mode=disc&n=600`; `cor` `mode=corona&n=512`; `hole` `mode=hole`
   - `craft` `mode=craft&cell=148&ink=3.4`; `rocks` `mode=rocks`; `bits` `mode=bits&cell=148`
3. `python pack.py <maps folder> <Iron Wall's blast pictures: ../bastion, step 4> <repo>/public/action/orbit`.

The worlds are lit on the phone from their maps (`src/lib/arcade/orbitArt.renderer.ts`, the mockup's `planets.js` shader in
plain code), so they turn. Everything is seeded: the same inputs give the same pictures.
