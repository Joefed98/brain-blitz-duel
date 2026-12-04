# The studio and Captain Joulz on one rig (stage 12 A1)

Every piece rendered from stage 12 on is lit in one studio and every Captain picture comes from one rig
(`docs/stage12-game-identity/art-pass.md`, plan row A1).

| File | What it is |
|---|---|
| `scripts/identity-art/studio.py` | The locked studio: the rig (a large soft key from the top left, a cool rim strip from the right and behind, a warm low fill, a dark navy world seen only in reflections), the camera rule (orthographic over the app's own box; scenes a long lens), the material library (champagne gold and the other metals from the `--jz-metal-*` stops, navy enamel, black lacquer, satin, cut glass, light only where something is a light). Cycles CPU, fixed seed, samples and threads, OpenImageDenoise, AgX. |
| `scripts/identity-art/captain_rig.py` | Captain Joulz as one model posed from joints: the approved art made solid at its own proportions (each limb is the art's three strokes as three layers: navy satin, gold piping, a black-nickel welt). Poses: `ready`, `win`, `run` from `docs/art/source/captain-poses.json` (the joints the canvas Captain reads); `run-0`…`run-7`, `dance-0`…`dance-3`, `victory` from hero.renderer.ts's own heroRunPose, heroDancePose and heroVictoryPose. A skin is a materials table (`neon_skin()`). |
| `scripts/identity-art/celebrations.py` | The seven celebration scenes and the Neon Captain special edition, all on the rig. |
| `scripts/identity-art/render-manifest.json` | Every piece: group, builder, size, samples, approval state, where it is published. |
| `scripts/identity-art/render_all.py` | The one runner: `--only=<group>`, `--piece=<id>`, `--check` (renders again and compares with the masters). Writes `src/design/art/captainRig.data.ts`. |

Run with Blender as a Python module, in a venv outside the repo:

```bash
python3 -m venv ~/bpyvenv && ~/bpyvenv/bin/pip install bpy pillow numpy
```

```bash
~/bpyvenv/bin/python scripts/identity-art/render_all.py --only=captain
```

```bash
~/bpyvenv/bin/python scripts/identity-art/render_all.py --check
```

About 3 s a Captain frame and 15–30 s a celebration at the manifest's samples on four cores. `--check` compares
pixels, not bytes: Cycles on the CPU with a fixed seed and thread count moves about 0.3 % of channel values by one
level between runs (the denoiser and thread scheduling), so it allows at most two levels on at most 2 % of values.

## What this folder holds

The masters (WebP, quality 92): `ready`, `win` (the rig re-matched to the approved renders in
`public/identity/captain/`, which stay as they are: silhouette overlap 95.7 % and 96.7 %, captain-rig-check holds it at
93 % or more), the eight run frames (published as the sheet `public/identity/captain-rig/run.webp` for N3's Roofbound
runner), the four dance frames and the victory pose (references for the celebrations), and `neon-captain` (the special
edition, waiting for Joe's word before it is wired). `../celebrations/` holds the seven celebration masters.

## Replaces

The two Captains before it: the relief extruded from the SVG (`trophy_build.py build_captain`, whose two approved
renders stay published) and the slimmer 3D figure (`docs/design/cosmetics-redraws/blender/captain/captain.py`, still
behind Crazy Golf's sprites until N3 or a later pass re-renders them on the rig).
