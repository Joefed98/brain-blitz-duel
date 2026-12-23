# Sports mockups, part A: how the pictures are made

Scene code and model scripts for Ringer (`alleyroll`), Puck Rush (`puckrush`), Swish (`bintoss`), Flightpath (`bullseye`) and Curl Champ (`curling`). It is mockup source, not game code: nothing in `src/` imports it. Cue Ball is not here; it is being finished separately. Part B's source is in its own `source/` folder, except Top Bins (`freekick`): round 4 of it is drawn from `topbins/` here, which started as a copy of part B's code.

- `blender/` builds the models, textures, baked light and reflection probes. `build.sh` runs it all; `bk.py` is the shared kit. `curler.py` makes the curler in all five poses, with Top Bins' body, shoe and cloth toolkit; `curl.py` makes the crowd and the stone.
- `scenes/` draws each frame through the app's own engine (`src/lib/three/`). One file per game; `kit.ts` holds the shared light effects, the floor mirror, the lit outline and the soft background.
- `shoot.ts` photographs the play area, `header.ts` the app's real header, `compose.py` joins them, `clear.ts` measures the gap between Flightpath's bow, arrow or quiver and the target with its stand (it fails if anything touches), and `sheet.ts`, `sheet3.ts`, `sheet4.ts` and `sheet5.ts` make the comparison sheets for rounds 2, 3 and 4 and the review fixes. `sheet4.ts` also makes the motion strips.
- `topbins/` holds the players, the scene and its own `shoot.ts`. `tailor.py` cuts the shirts, shorts and jackets that the cloth simulation then drapes.

Play area: 390×792 px on a 390×844 phone and 375×615 px on a 375×667 phone. The scenes use two camera framings, one for each (`small`).

## Frames

Every game has `start`, `win1`–`win3` and `loss1`–`loss3`. All but Flightpath have `mid`; Flightpath has `near`, `middle` and `far` in its place, and `recap`. Curl Champ also has `aim` and `sweep`. Swish, Curl Champ and Top Bins have `m1`–`m4`, the motion strip.

The latest picture of each frame:

- **Review fixes** (`review-fix/`): Ringer `mid`, Flightpath `near`, `middle` and `far`, Curl Champ `aim`, `mid` and `sweep`, Top Bins `mid`. In that one the kicker is still the round 4 model; `players.py` now gives them the new cut too.
- **Ringer:** round 1 for the rest.
- **Puck Rush:** round 2 for `start` and `mid`.
- **Flightpath:** round 3 for `start`.
- **Swish and Top Bins:** round 4 for the rest.
- **Curl Champ:** round 4 for the rest.
- Every other win, loss and recap is round 1. Earlier code is in this branch's history. The code here has moved on with the review fixes, so a frame that was not redrawn (a win, a loss, a `start`) would now come out with the new curler, bow, trees, sign and wall in it.

## Distances

- **Flightpath** stands the target at 104, 82 and 64 per cent, the near, middle and far sizes of the game's five-distance table (`BULLSEYE_V8_SCALES`). The current sim (`flight10.ts`) deals 18 m, and 22 m for Expert's last set.
- **Curl Champ** draws `start`, `mid` and the strip down the sim's own sheet: 28.35 m from the release line to the far tee (`curling.ts`). `arenalong.py` builds that hall. The other frames use the shorter `arena.py` hall, which only shows the far end. `aim` stands 11.3 m short of the tee, 5.85 m up. The release line is out of that view, so the start position is set on a rail of light repeated at the near edge.

## Rebuilding

Needs Python 3.13 with `bpy` 5.3, `numpy`, `scipy`, `Pillow` and `fonttools`, and the `makehuman/data` folder from the MakeHuman repository. Its base body is CC0; the people start from it. Nothing here is AI-generated. The built files are not committed.

```bash
WORK=<empty folder> MH_DATA=<makehuman/data> TEXDIR=<folder> PYTHON=<python> docs/design/mockups-dec-2026/claude/sports/source-a/blender/build.sh
```

```bash
WORK=<folder> node_modules/.bin/vite --config docs/design/mockups-dec-2026/claude/sports/source-a/scenes/vite.config.mjs
```

```bash
WORK=<folder> bun docs/design/mockups-dec-2026/claude/sports/source-a/shoot.ts puck start,mid 390,375 2
```

Top Bins has its own models and its own server. `TEXDIR` is a scratch folder.

```bash
MH_DATA=<makehuman/data> TEXDIR=<folder> <python> docs/design/mockups-dec-2026/claude/sports/source-a/topbins/blender/players.py <models folder>
```

```bash
MODELS=<models folder> bun docs/design/mockups-dec-2026/claude/sports/source-a/topbins/shoot.ts freekick all --size=390x844,375x667 --out=<folder>/out
```

The headers need the app itself on port 5190; then `header.ts` and `compose.py <out folder>`.

## Before any of this is built

- **Collisions.** Cups, balls, pucks and the striker are bigger than today's. Drawn art must sit within 2 px of what collides, so each game needs new physics sizes and a new version stamp.
- **Top Bins' goal** is drawn 6.0 × 2.9 m, taller and narrower than a real 7.32 × 2.44 m one, so it fills a phone. The ball, wall and keeper are drawn to match. The sim's own sizes would have to follow.
- **Swish's room** is new: the bin stands on a raised level further away, so the throw's arc, the bounces and the objects' places all need setting again.
- **Motion.** The strips are stills. They set the order of beats and the camera, not timings.
- **Weight.** None of the scenes has been timed on a phone, and each needs a triangle budget first.
