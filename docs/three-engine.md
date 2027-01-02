# The 3D engine (14 Dec 2026)

One shared way to draw arcade games in 3D, agreed with Joe on 14 Dec 2026. Blender makes the models, materials and
lighting; three.js draws them live in the browser, so cameras can move. **Display only**: the sims stay 2D, integer and
deterministic (CLAUDE.md rule 1). The 3D view reads the sim's state and never writes to it; the input log, the pointer
mapping, the score and the timings are the same whether the 3D view or the 2D renderer draws. No stamp changed.

Pilot: **Tilt** on today's stamp (tiltRev 13, Normal and its levels), behind a switch, on for everyone since 24 Dec 2026.

## How it fits together

| Part | File | What it does |
| --- | --- | --- |
| Switch | `src/config/threeConfig.ts` | `THREE_ENGINE_GAMES`: the games drawn in 3D for everyone. Its own file so the first screen's chunks are unchanged. |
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

- For everyone: add the game id to `THREE_ENGINE_GAMES`. Since 24 Dec 2026 (Joe) it lists Tilt, Crazy Golf, Cue Ball,
  Downhill, Top Bins, Apex and Slipstream: the views that draw the signed December look. Add a game only when its view does.
- For one visit, by link (Joe's phone test, round 3): open the app with `?3d=tilt` (e.g. `/practice?game=tilt&3d=tilt`);
  it is kept in session storage for that visit (`duelz-3d-url:v1`) and `?3d=off` clears it. A development build always
  honours it; a production build only for the games in `THREE_URL_FLAG_GAMES` (`src/config/threeConfig.ts`, empty, so
  the live app ignores the flag; three-tilt-check proves both). See "Trying it on a phone" below.
- On one device (no release): `localStorage.setItem("duelz-3d:v1", "tilt")`; remove the key to go back.
- Checks: `window.__DUELZ_3D__ = ["tilt"]` before the page loads (never set by the app).

### When the 2D renderer draws instead

Every frame the stage asks `threeConditionsHold()`; the view also goes away on any throw or a lost context:

- the switch is off (then nothing 3D is loaded at all);
- reduced motion; Battery saver; the low-end step-down (`arcadeReducedEffects()`, `lib/fx/lowEnd.ts`);
- no WebGL 2, a view that fails to build, a lost context (the rest of the visit draws 2D);
- a picture the phone can't draw though WebGL works (30 Dec 2026): a shader it can't build (three.js only logs that, so the
  arena stood empty), or, for a view made with `mustPaint`, a second frame that is one flat colour. That game draws 2D for the
  rest of the visit (`markGameUndrawable`);
- Crazy Golf's shaders not ready within 8 s (`host.compile`: 47 of them, compiled beside the page instead of freezing it for
  seconds as the round opened), or, once playing, a phone that can only draw it a few times a second (`leave3dIfSlow`): that
  round stays on the flat course;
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

1. Projection: `unproject(project(p)) = p` (2,000 points, heights 0–16, the default lean, rolls ±1.6°); a top-down pose with no lean draws
   the ground 1:1 like the 2D world; three.js's camera, set from `projection.ts`, projects identically.
2. Bounds (rule 3): every colliding piece (walls, shut gates with their keyhole plates, pits, keys, ice, marbles) of
   60 deals' mazes (Normal and each level), turned five ways and tipped ±12° and level, projected through each camera
   (leaned 35°, Joe's pick of 14 Dec 2026), drawn within 2 CSS px of its collision bound (a prism
   the piece's drawn height tall) projected the same way at 375 and 390 px (3,409,200 pieces; worst: walls 1.90, gates
   1.87, marbles 1.79, ice 1.44, keys 1.26, pits 0.00; round 4, at 35° with the pit lips: walls 1.88, gates 1.85,
   marbles 1.78, keys 1.74, ice 1.42, pits 1.40). A wall or gate must also cover the whole edge it stands on (its
   footprint against the collision footprint; a gate's keyhole plate is narrower by design). The manifest's prop bounds
   are re-read from the .glb. Walls and gates are 2.6 world px wide at Easy's zoom (the largest) and thicker on smaller
   mazes, up to 3.4 (`wallWidthFor`): the same drawn thickness on screen.
   Sizes (Joe, 14 Dec 2026): the marble, the key and the cup are drawn at least the 2D renderer's size on screen at
   every place, turn and tip (120,384 measured since round 4, at the one camera; before, at three cameras: 361,152; smallest drawn ÷ 2D: marble 1.010, key
   1.006, cup 1.044; round 4: marble 1.024, key 1.011, cup 1.055). The marble is drawn 10 % over the sim's radius and the cup's lip 12 % past the 2D cup's ring (the
   far side of a leaned, tipped disc draws small); keys stand raised to face the camera (`keyBasis`), so they keep the
   2D key's length (8 % over) at any lean.
3. Observe only (rule 1): 60 recorded runs replay through the server with the real 3D view drawing ~45,000 states; no
   state changes and every score, tick, state and flag equals `replayTiltRun`'s.
4. The switch is off, the URL flag is honoured in development builds only, Tilt is the only 3D game, the light modules
   never import three.js, and the stage asks for the 3D view on tiltRev 13 only.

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

Round 3 (Joe, 14 Dec 2026: "still reads as shaded 2D, not a 3D table"):

- **Camera**: fixed on the disc's centre, leaned 35° back from straight down (`TILT_LEAN_DEG`; round 2 had 20°), no
  roll. Joe chose 35° in round 4 (15:44); the 25° and 45° options and their angle sheet are gone. The disc and its rim are fitted to the world's width at the 2D
  fill zoom, shrunk only as far as the perspective and the tip need.
- **The board tips** with the turn: up to 12° about the screen's vertical (`TILT_TIP_MAX_DEG`; round 2 had 6°), eased
  over ~0.18 s, toward the side it is turning down; its rim's brass side and its real shadow on the table move with it
  (display only; the bounds and sizes checks cover every tip).
- **The rim** is a raised brass ring (a lathe per maze, `rimGeometry`): 8 px proud of the face, 10 px wide, a rounded
  flat top carrying the 48 dial notches, and its side running down the board's 9 px thickness.
- **The table** fills the bands above and below the disc: the 2D walnut table's painter, mirrored out to 3.2 worlds
  across, sunk 44 px under the face, with the lamp's soft pool in its vertex colours (a warm glow round the board
  falling off to deep shade; one layer, which software GL pays for per pixel) and, on the full tier, the board's real shadow from the lamp (a shadow catcher; the light tier keeps a
  soft blob).
- **Wood**: today's 2D walnut image (`/strategy/tilt-disc.webp`) on the lit face, with a colour multiplier
  (`DISC_TINT`) that takes back the lamp's warm light, so the face reads the 2D colour: at the same spot of the same
  frame 2D (93, 47, 22), 3D within a few levels. The lacquer shine is the 2D renderer's own gloss image, screen-fixed
  over the face, plus a clear coat.
- **Walls** 15 tall in warm brass under a bright gold top, 2.6–3.4 wide by maze, **shut gates** 18 tall in their key's gold with dark bands and
  a keyhole plate standing on top in the gate's own plane (never wider than the bar), all casting **soft shadows** from
  the lamp (upper left) on the face.
- **Glass marbles**: a deep-coloured body under a mirror clear coat reflecting the room (RoomEnvironment) and the lamp.
- **Cups** are recessed: the disc is cut by a stencil over the bowl's opening, the bowl sinks below the face, its glass
  deepened in the marble's colour round a dark well floor, a brass lip round it; a marble home sits in it.
- **Keys** the 2D key's size, raised to face the camera, in bright saturated gold (round 4: metal with the key's own gold
  glowing through, no soft glow on the face) inside a near-black edge, the key's own shape drawn behind it 4 % longer,
  thicker and at the full width while the gold is drawn at 70 % of it (`keyOutline`, `keyGoldWidth`), so the outline
  stays inside the key's bound; **clearer ice** (faint, the walnut showing through); **pits** read at a glance like the
  2D black squares (round 4): a clearly black hole (`tilt.py`'s pit material near black, the hole 1 px inside the catch
  square) 30 px deep through the disc, with a lit brass lip round it, 1.2 px wide outside the square and 1.4 px proud of the face, inside
  the 2 px rule (`pitLipPieces`, in three-tilt-check's bounds); on a fall the marble rolls to the pit's centre and sinks out of sight over the first 40 % of
  the sim's own fall hold, then grows back in at its start for the rest of it (timed on the sim's ticks, so a picture
  at a given tick shows the same moment as the 2D renderer).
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

## Trying it on a phone

One way, nothing live touched: the laptop's development server over the home Wi-Fi, from WSL2 Ubuntu (the setup in
`docs/local-deploy.md`, Windows steps 1–5). The link's `?3d=tilt` turns the 3D view on for that visit only; production
builds ignore it.

1. In the Ubuntu window, get this branch beside the deploy clone (once; the deploy clone `~/joulz` stays on main):
   `git -C ~/joulz fetch origin claude/three-engine-dec-2026 && git -C ~/joulz worktree add ~/joulz-3d FETCH_HEAD`
2. Start it: `bash ~/joulz-3d/scripts/phone-test-3d.sh`. It installs the packages (bun.lock restored exactly), prints
   the Windows commands with this laptop's addresses filled in, and runs the server on port 8080 until Ctrl+C.
3. Paste the commands it prints into Windows PowerShell opened as administrator, one at a time (they let the phone reach
   Ubuntu's server through Windows, and the last one prints the laptop's Wi-Fi address).
4. On the phone, on the same Wi-Fi, with Low Power Mode, Reduce Motion and the app's Battery saver off, open
   `http://<the Wi-Fi address>:8080/practice?game=tilt&3d=tilt` and tap Ready.
5. Afterwards: Ctrl+C in Ubuntu, then the two removal commands the script printed, in the administrator PowerShell.

Later runs, if the branch moved: `git -C ~/joulz-3d fetch origin claude/three-engine-dec-2026 && git -C ~/joulz-3d checkout --detach FETCH_HEAD`, then step 2. A development build is a little slower than
the live one (unminified, with its dev tools), so a smooth phone here is smooth live.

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

## Apex (the Sports redesign, Dec 2026)

`src/lib/three/games/racing3d.ts` (view) on `racing3dLayout.ts` (three-free): the gallery's chase-camera circuit built
from the sim's own track. The sim's curvature laid out flat does not close and crosses itself, so the 3D lap is a
closed layout (Joe, review of #763; display only): the sim's corners kept, the straights bent to close the lap, and no
two parts of it within each other's tyre walls (`racing3dCircuits.data.ts`, written by
`scripts/racing-3d-circuits.ts`, one entry for every track a racingRev 5 deal races on). The road, the kerb band and
the tyre walls are ribbons at exactly the sim's lanes from that centre line (each level's own), drawn in 24-segment
chunks round the car; the rest of the lap is a far layer (three meshes a 48-node piece) where no chunk stands; the
ground reaches half way to the next part (the whole infield) with a curtain hanging from its edge. No .glb: the car, the boards, the gantry and the grandstands are built in code from the gallery's
`apexScene.js`. The stage's `view3dFill` lays the 3D canvas (and the view's own HUD canvas) over the play screen from
the world's slot to the screen's foot, full width; the world box, its 2D canvas and the joystick are unchanged.
Supports racingRev 5 only. Proved by **three-racing-check** (~14 s): the ribbons on the lanes, the ground, the closed
lap (0 crossings, the corners' turns kept) and the far layer, the bounds through the
chase camera at 375 and 390 px, observe-only replays (oracle and time-out runs on every circuit and level, with the
finishes drawn), the steering schemes' events inside `RACING_INPUT_RANGES`, and the switch. Details:
`docs/sports-build/racing.md`.
## Top Bins and Home Run (comebacks build 2, 18 Dec 2026)

Both are built in code from the signed galleries' scenes (draft #754), with no .glb. The shared parts are in
`games/sports3dKit.ts`: the capsule figure rig and its poses, the glow sprites and the canvas textures.
- **Top Bins** (`freekick3d.ts`) draws through the sim's own camera (`fk8Camera`), so every piece is measured in the 2D
  view's px.
- **Home Run** (`homerun3d.ts`) uses the gallery's camera. Its ball and zone come from the sim's ball and zone through
  the 2D camera at the pitch's depth, so their sizes keep the sim's ratio.

In both, the 2D renderer draws the overlay pass (`fk8Layer.overlay`, `hr7Layer.overlay`) over the 3D scene. One check,
`three-sports-check`, proves the bounds rule and observe-only for both.
## The Action and Strategy redesign build (18 Dec 2026)

Three more views on the same engine, each off until it is listed in `THREE_ENGINE_GAMES` (the 2D renderer draws
otherwise, and on any fault): `THREE_VIEWS` order is tilt, bomb, gravity, clayshoot, orbit, bastion.

- **Orbit** (`games/orbit3d.ts`, orbitRev 19 on): the gallery's chase camera behind and above the rocket
  (`CameraPose.centreDown` in `projection.ts` aims the camera below the screen's centre), lit turning planets on their
  sim circles, the course ahead; its HUD and the in-world finishes are drawn by `orbit3dHud.renderer.ts` on the 2D layer.
  three-orbit-check proves the camera, bounds and observe-only replays. Joe's review round 2 (19 Dec 2026): the camera
  sits closer and steeper (`ORBIT3D_PITCH` 0.72, `ORBIT3D_BACK` 160, `ORBIT3D_HIGH` 180, `ORBIT3D_LEAD` 20) so the
  planets draw larger and the course climbs the screen with no empty top third, and the rocket model draws 1.2× its
  old size (`ORBIT3D_ROCKET_SCALE`, still within 2 px of its hit circle); the sim's radii are unchanged.
- **Iron Wall** (`games/bastion3d.ts`, bastionRev 5 on): first person from the wall, the town to the horizon, the road's
  tanks on the sim's lanes and depths; the gallery's finish (`ironBrushes.fin4`) and RUN BANKED inside the 1.8 s hold.
  iron-wall-view-check and the bastion checks cover the view's inputs; the view only observes the sim. On bastionRev 7
  (Joe's review round 2 of #762) play and the finish draw the mockup's brick wall to the bottom and the gun mounted there
  (`paintBastionBrick`, `paintBastionBigGun`, passed to the finish brush as its `near` wall), and the view reports its
  finish dim (`ThreeView.finishShade`), which the stage applies to the scenery canvas beyond the world box, so the brick
  below the box dims with the world under RUN BANKED.
- **Tilt tiltRev 14** (`games/tilt3d.ts`): the pilot's table, the camera at 21° (`TILT_LEAN_CAMERA_DEG`) and the board
  leaning up to 6.5° with the pad (`TILT_LEAN_TABLE_DEG`, eased 120 ms; display only, the sim's pull is the pad's lean).
  three-tilt-check covers it with tiltRev 13.

Screens of all three beside their signed mockups: `screenshots/action-build-dec-2026/` (README lists every difference).
Shooting tip: the dev server reloads the page when a source file changes, so edit nothing under `src/` while a shot
tool runs (a reload mid-run lands the shot on the game's intro page).

### The bleed past a narrow world box (Joe's review of #762, 18 Dec 2026)

On a phone narrower than a world's aspect (375 × 667) the 2D renderer fills the play screen's sides with its scene
painter; a 3D view now does the same with its own world. The stage (`ArcadeCanvasStage` `bleedThree`) widens the 3D
canvas to the play screen's sides and writes the widths on it (`data-bleed-l`, `data-bleed-r`, CSS px); the host
(`host.ts` `render`) sizes the drawing buffer that much wider and scales and shifts the projection's x so the world box
keeps exactly its own pixels (`x' = (W ÷ full)·x + ((W + 2·left) ÷ full − 1)·w`). Nothing else moves: the 2D canvas,
the pointer mapping and the overlay stay on the world box, and a view's `at` (projection.ts) is unchanged. Never with a
desktop layout (`[data-layout]`) or a turned arena. Once the run is over, two side strips over the bleed copy the 2D
layer's edge columns as gradients (`mirrorEdges` in `ArcadeCanvasStage.tsx`), so the finish's dim and any gallery
backdrop the overlay paints over the world box carry on to the screen's sides without a seam. A view may also use the room: Tilt's leaned disc grows to the screen's width there.

## Swerve, the space race (31 Dec 2026)

`games/swerverace3d.ts` (swerveRev 6 and 7; the 2D race draws otherwise, and in Battery saver). Built in code, no .glb.
- **The camera is the sim's.** The stick is read on the screen the player sees, so the camera's place and turn are in the sim's state
  (`ax`, `f`, `u` in `swerveRace.ts`), whole numbers like the rest. `svrSee` (`swerveRace.renderer.ts`) only adds what cannot change play:
  a lean with a roll, a little pull-back with speed, a shake after a hit. It also shows the sim's ticks on an even clock a little behind
  the newest one, so an uneven frame never reaches the picture.
- **Rocks are what is hit.** Each is a ball with flat faces cut from it (`SVR_CUTS`); the sim's hit test, the 3D geometry and the 2D
  outline read the same faces. The ship is built on `SVR_SHIP`, which is on `SVR_HULL`. swerve-race-check measures both within 2 px.
- **What stands in the way is thinned, and what will be hit turns red** (swerveRev 7, `swerveRace.sight.ts`): each rock instance carries two
  numbers of its own (`how`: how much of it shows, how red), eased on the phone's clock. A thinned rock is drawn through a fixed grain, so
  nothing has to be sorted, and keeps its rim.
- Rocks are instanced by shape, the dust and the way's lights are points, and the overlay (the way done, the speed, the two thumbs, the
  ring) is the 2D renderer's `drawSvrOverlay`.
