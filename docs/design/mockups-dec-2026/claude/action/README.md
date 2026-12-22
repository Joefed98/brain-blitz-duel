# Action mockups, part A

Pictures only. No game code, check or fixture is touched by this folder.

| Game | First pictures (390 × 844, play area 390 × 792 px) |
| --- | --- |
| Iron Wall (`bastion`) | [`sheet-ab.png`](bastion/sheet-ab.png): the same mid-play moment as A (2D) and B (3D) |
| Orbit (`orbit`) | [`mid.png`](orbit/mid.png) |
| Swerve (`swerve`) | [`mid.png`](swerve/mid.png) |

High Rise and Vertigo, and every start, win and loss, follow after Joe's pick.

## How they are made

Every picture is a render: Blender models and light, laid out in a page and photographed. Nothing is AI-generated.

- **Iron Wall A**: one Blender render of the scene, turned into an inked, painted plate by `source/art/plate.py`; sky, smoke, dust, the cannon's charge, the reload ring and the aiming mark are drawn over it on a canvas.
- **Iron Wall B**: a frame from the repo's own engine (`src/lib/three/host.ts`, `projection.ts`) with the same models, textures baked from Blender.
- **Orbit, Swerve**: sprites rendered in Blender, drawn on a canvas.

`source/assets/` (73 MB of baked models and textures) is not committed. To rebuild it: `pip install bpy pillow scipy OpenEXR opencv-python-headless`, then run the scripts in `source/art/` (for Iron Wall: `foliage.py`, `valley.py`, `binaries.py`, `bastion.py bake <part…>`, `bastion.py passes`, `plate.py`; then `fx.py`, `orbit.py`, `planetmaps.py`, `swerve.py`). `node source/serve.mjs` serves the pages, `node source/shot.mjs <game> <frame>` photographs one and `node source/sheet.mjs` lays out a sheet.
