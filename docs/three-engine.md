# The 3D engine (14 Dec 2026)

One shared way to draw arcade games in 3D, agreed with Joe on 14 Dec 2026. Blender makes the models, materials and
lighting; three.js draws them live in the browser, so cameras can move. **Display only**: the sims stay 2D, integer and
deterministic (CLAUDE.md rule 1). The 3D view reads the sim's state and never writes to it; the input log, the pointer
mapping, the score and the timings are the same whether the 3D view or the 2D renderer draws. No stamp changed.

Pilot: **Tilt** on today's stamp (tiltRev 13, Normal and its levels), behind a switch that is **off by default**.

## How it fits together

| Part | File | What it does |
| --- | --- | --- |
| Switch | `src/config/threeConfig.ts` | `THREE_ENGINE_GAMES`, empty. Its own file so the first screen's chunks are unchanged. |
| Gate (light) | `src/lib/three/gate.ts` | Whether a game's 3D view draws; loads the view (and three.js) by dynamic import. No three.js import. |
| Contract (light) | `src/lib/three/view.ts` | `ThreeView` / `ThreeViewModule`: what a game's 3D module exports. |
| Projection (light) | `src/lib/three/projection.ts` | The camera's matrices, `project` (scene → screen px) and `unproject` (screen px → scene point on a plane, the exact inverse, as Iron Wall's `bastionView.ts`). Pure arithmetic; the host copies these into three.js. |
| Camera rigs (light) | `src/lib/three/rig.ts` | `fixedRig`, `followRig`, `chaseRig`, `leanRig`, eased with `rigMemory`. |
| Host | `src/lib/three/host.ts` | The WebGL renderer on the stage's canvas, the camera from `projection.ts`, context-lost handling, the software tier. |
| Lighting | `src/lib/three/lighting.ts` | Presets `lamp`, `studio`, `sunset`, `night` (environment + key + fill), and `liteMaterials` for software GL. |
| Loader | `src/lib/three/loader.ts` | One GLTFLoader, each .glb once a visit; props by name, quantized attributes made float at load. No decoder downloads. |
| Stage hook | `src/components/puzzles/useArenaThreeView.ts` | ArcadeCanvasStage's `view3d` prop: a second canvas under the 2D one, the fallbacks. |
| Pilot view | `src/lib/three/games/tilt3d.ts` | Tilt in 3D; placement from `tilt3dLayout.ts` (three-free, the bounds check's source). |
| Blender pipeline | `scripts/three-art/common.py`, `scripts/three-art/tilt.py` | Models → `public/3d/<game>/<game>.glb` and `src/lib/three/games/<game>3d.data.ts` (URL with content hash, bytes, each prop's bounds). |

The arcade stage (`ArcadeCanvasStage`) keeps its sim loop, input log and pointer mapping exactly as they are. With the
view up, each frame it calls `view.draw(state, size, canvasRatio(), time)` (the world on the 3D canvas), clears its own
2D canvas and calls `view.overlay(ctx, state, size)` (Tilt: the HUD pills, the success layer's words and edges, the
finish plaque, through `drawTiltOverlay` in `tiltArt.renderer.ts`). Frames come from the stage's own `arenaFrame` loop.

### Turning it on

- For everyone: add the game id to `THREE_ENGINE_GAMES`.
- On one device (Joe's phone testing, no release): `localStorage.setItem("duelz-3d:v1", "tilt")`; remove the key to go back.
- Checks: `window.__DUELZ_3D__ = ["tilt"]` before the page loads (never set by the app).

### When the 2D renderer draws instead

Every frame the stage asks `threeConditionsHold()`; the view also goes away on any throw or a lost context:

- the switch is off (then nothing 3D is loaded at all);
- reduced motion; Battery saver; the low-end step-down (`arcadeReducedEffects()`, `lib/fx/lowEnd.ts`);
- no WebGL 2, a view that fails to build, a lost context (the rest of the visit draws 2D);
- an older Tilt stamp (only tiltRev 13 has the 3D look).

### Software GL

Headless Chromium (and a few broken drivers) run WebGL in software (SwiftShader, llvmpipe): every pixel is shaded on
the CPU. The host asks a throwaway canvas for the renderer's name before it makes its own context and, on software
GL, draws the **light tier**: Lambert materials in place of the lit ones (`liteMaterials`), no antialiasing, no shadow
map (blob shadows instead) and a drawing buffer at 0.7 of the pixel ratio (`SOFTWARE_RATIO`). A phone's GPU gets the
**full tier**: antialiasing, soft PCF shadows from the key light (`applyLighting`'s `shadow`), physical materials.
Pictures are always of the full tier: `window.__DUELZ_3D_FULL__` asks for it on software GL (dev builds only;
`scripts/shots/three-tilt-shots.ts` and `capture.ts --3d` set it, `arcade-perf.ts --3d-full` measures it).

## Loading

three.js and a game's models load only with that game's 3D chunk: `THREE_VIEWS` in `gate.ts` is a dynamic import, and
only a game whose 3D is wanted calls it. RoundIntro calls `preloadThreeView(type)` beside the art and sound preloads, so
rooms and practice fetch it during the intro. The light modules (gate, view, projection, rig, layout, the stage hook)
never import three.js; three-tilt-check proves it, and that three.js is imported only under `src/lib/three/`.

`bun scripts/perf-budget.ts` on the build (main → this branch):

| Screen | Files | Raw | Gzip |
| --- | --- | --- | --- |
| First screen (/) | 135 → 135 | 2,314 KB → 2,314 KB (+124 B) | 584 KB → 584 KB (+36 B) |
| Room screen, before a game | 329 → 331 | +4.0 KB | +2.7 KB |
| Practice list, before a game | 304 → 306 | +3.9 KB | +2.7 KB |

The first screen's 124 bytes are file names in Vite's preload map inside `index.js` (the new `gate` chunk's name), not
code. The room and practice screens add the `gate` chunk (2.8 KB) and the stage hook. Loaded only with Tilt's 3D on:
the `tilt3d` chunk (three.js and the view, 640 KB raw, 160 KB gzip) and `public/3d/tilt/tilt.glb` (82,272 bytes).

## The Blender pipeline

Blender as a Python module from PyPI, in a venv outside the project, as `scripts/word-art` and
`scripts/orbit-planets-blender.py` do:

```bash
python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
<dir>/bpyvenv/bin/python scripts/three-art/tilt.py          # writes the .glb and the data file
<dir>/bpyvenv/bin/python scripts/three-art/tilt.py --check  # rebuilds and compares byte for byte
```

Each prop is modelled in its own unit frame and sized to the sim at run time, so one file serves every maze. The
exporter writes glTF with WebP textures; `common.py` then compresses the meshes with **KHR_mesh_quantization** (int16
positions, int8 normals, uint16 texture coordinates), which three.js reads natively, and writes triangles in one
canonical order (Blender's exporter can order the same triangles differently from run to run). The walnut face is
painted in numpy with fixed seeds (a Cycles bake's float noise made `--check` differ). bpy 5.3.1's wheel has no Draco
or meshopt encoder, so neither is used (both would also need a decoder download).

Tilt's file: 82,272 bytes (the 512 × 512 walnut WebP is about 20 KB of it; 8 props: disc, ring, wall, ice, pit, marble,
cup, key).

## Rules the pilot keeps, and how they're proved

**three-tilt-check** (~5 s, no browser):

1. Projection: `unproject(project(p)) = p` (2,000 points, heights 0–16, the 20° lean, rolls ±1.6°); a top-down pose with no lean draws
   the ground 1:1 like the 2D world; three.js's camera, set from `projection.ts`, projects identically.
2. Bounds (rule 3): every colliding piece (walls, shut gates with their keyhole plates, pits, keys, ice, marbles) of
   60 deals' mazes (Normal and each level), turned five ways and tipped both ways and level, projected through the 20°
   camera, drawn within 2 CSS px of its collision bound (a prism the piece's drawn height tall) projected the same way
   at 375 and 390 px (1,136,400 pieces; worst: walls 1.83, gates 1.81, keys 1.70, ice 1.40, marbles 1.04, pits 0.00).
   The manifest's prop bounds are re-read from the .glb. Walls and gates are 2.6 world px wide (the 2D strips are 3):
   at Easy's zoom a 3 px strip reached 2.05 CSS px.
   Sizes (Joe, 14 Dec 2026): the marble, the key and the cup are drawn at least the 2D renderer's size on screen at
   every place, turn and tip (120,384 measured; smallest drawn ÷ 2D: marble 1.018, key 1.005, cup 1.013). The marble is
   drawn 6 % over the sim's radius, the key 10 % over the 2D key's length and the cup's lip 5 % past the 2D cup's ring,
   since the far side of a leaned disc draws ~3 % small.
3. Observe only (rule 1): 60 recorded runs replay through the server with the real 3D view drawing ~45,000 states; no
   state changes and every score, tick, state and flag equals `replayTiltRun`'s.
4. The switch is off, Tilt is the only 3D game, the light modules never import three.js, and the stage asks for the 3D
   view on tiltRev 13 only.

**three-tilt-browser-check** (headless Chromium, ~4 min):

1. The intro example played by the oracle's input log (the dev audit hook) ends on the identical sim state with 3D on
   and off, byte for byte the server's replay (200).
2. Taps: the same drags queue identical payloads and world points with 3D on and off. Tilt's input is a horizontal drag
   measured on the screen, so it keeps the arena-box mapping unchanged; `unproject` is there for games whose taps aim at
   drawn objects.
3. Switch off: no 3D canvas, three.js and tilt.glb never requested.
4. Reduced motion, Battery saver, no WebGL and a lost context each draw the 2D renderer.

## The pilot's look

The Strategy gallery's signed-off Tilt (#714), made to read as 3D in Joe's look round (14 Dec 2026, 12:45):

- **Camera**: fixed on the disc's centre, leaned 20° back from straight down (`TILT_LEAN_DEG`; Joe asked 15–25°), no
  roll. The disc is fitted to the world's width at the 2D fill zoom, shrunk only as far as the perspective needs.
- **The board tips** with the turn: up to 6° about the screen's vertical (`TILT_TIP_MAX_DEG`), eased over ~0.18 s,
  toward the side it is turning down (display only; the bounds and sizes checks cover every tip).
- **Wood**: today's 2D walnut image (`/strategy/tilt-disc.webp`) on the lit face, with a colour multiplier
  (`DISC_TINT`) that takes back the lamp's warm light, so the face reads the 2D colour: at the same spot of the same
  frame 2D (93, 47, 22), 3D within a few levels. The lacquer shine is the 2D renderer's own gloss image, screen-fixed
  over the face, plus a clear coat.
- **Walls** 10 tall in warm brass under a bright gold top, **shut gates** 14 tall in their key's gold with dark bands and
  a keyhole plate standing on top in the gate's own plane (never wider than the bar), all casting **soft shadows** from
  the lamp (upper left) on the face.
- **Glass marbles**: a deep-coloured body under a mirror clear coat reflecting the room (RoomEnvironment) and the lamp.
- **Cups** are recessed: the disc is cut by a stencil over the bowl's opening, the bowl sinks below the face, its glass
  deepened in the marble's colour round a dark well floor, a brass lip round it; a marble home sits in it.
- **Keys** the 2D key's size with its warm glow on the face; **clearer ice** (faint, the walnut showing through); pits
  cut through the disc, and on a fall the marble rolls to the pit's centre and sinks out of sight, then comes back at
  its start over the sim's own hold.
- Antialiasing on (full tier).

Not in 3D yet: the 2D knock nudge, the finished maze's spin-away, the quick-star ring and the edge arrows.

### Same tick, same deal (the Par question)

The first round's pictures showed Par 16 s in 2D and Par 14 s in 3D. Both were the same deal (the practice intro
example); the 3D frame was simply taken about two seconds of sim time later, because the capture took its "play" frame
on wall-clock time and the 3D page loads more first. The gold lock bar was there too, but a 2.6-px bar in the walls'
own gold under a near-overhead camera read as one more wall. Pictures now come from
`bun scripts/shots/three-tilt-shots.ts`, which steps Playwright's virtual clock frame by frame to an exact sim tick
(240 by default) with one recorded input log (`scripts/fixtures/three-tilt-shots-input.json`), so 2D and 3D show the
same state; and the gate stands 14 tall in its key's gold with its keyhole plate.

Pictures (375 × 667 and 390 × 844, 2D beside 3D at tick 240, the contact sheet, and a frame strip of a turn, the marble
rolling and the drop): `screenshots/three-engine-dec-2026/`.

## Frame rate

`bun scripts/arcade-perf.ts tilt [--3d | --3d-full] [--effects=full] --rates=1,4 --size=390x844` (headless Chromium,
software GL, DPR 1), on the session's container: see the PR for the figures. `--3d-full` measures the full tier
(antialiasing, shadows, physical materials) shaded on the CPU, a worst case no phone runs. A phone's GPU draws the full tier; only Joe's device
testing can say what it does there.

## Adding a game

1. `scripts/three-art/<game>.py` on `common.py` (props in unit frames, `write_outputs`), run it and `--check`.
2. `src/lib/three/games/<game>3d.ts` exporting `threeView` (a `ThreeViewModule`), placement in a three-free layout module.
3. One line in `THREE_VIEWS` (gate.ts) and `view3d` on the game's stage (gated on the stamp it was made for).
4. A `three-<game>-check` (projection, bounds from the layout and the .glb's bounds, observe-only replays) and its
   browser half.
