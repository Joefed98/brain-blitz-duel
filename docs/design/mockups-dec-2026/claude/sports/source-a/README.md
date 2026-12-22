# Sports mockups, part A: how the pictures are made

Scene code and model scripts for Ringer (`alleyroll`), Puck Rush (`puckrush`), Swish (`bintoss`), Flightpath (`bullseye`) and Curl Champ (`curling`). It is mockup source, not game code: nothing in `src/` imports it. Cue Ball is not here; it is being finished separately. Part B's source is in its own `source/` folder.

- `blender/` builds the models, textures, baked light and reflection probes. `build.sh` runs it all; `bk.py` is the shared kit.
- `scenes/` draws each frame through the app's own engine (`src/lib/three/`). One file per game; `kit.ts` holds the shared light effects, the floor mirror and the lit outline.
- `shoot.ts` photographs the play area, `header.ts` the app's real header, `compose.py` joins them, and `sheet.ts` makes the round 1 and round 2 sheet.

Play area: 390×792 px on a 390×844 phone and 375×615 px on a 375×667 phone. The scenes use two camera framings, one for each (`small`).

## Frames

Every game has `start`, `mid`, `win1`–`win3` and `loss1`–`loss3`. Flightpath also has `recap` and Curl Champ has `sweep`. The signed look is round 2 for `start`, `mid` and `sweep`, and round 1 for everything else. Ringer is round 1 throughout.

## Rebuilding

Needs Python 3.13 with `bpy` 5.3, `numpy`, `scipy`, `Pillow` and `fonttools`, and the `makehuman/data` folder from the MakeHuman repository. Its base body is CC0; the curler and the crowd start from it. Nothing here is AI-generated. The built files are not committed.

```bash
WORK=<empty folder> MH_DATA=<makehuman/data> PYTHON=<python> docs/design/mockups-dec-2026/claude/sports/source-a/blender/build.sh
```

```bash
WORK=<folder> node_modules/.bin/vite --config docs/design/mockups-dec-2026/claude/sports/source-a/scenes/vite.config.mjs
```

```bash
WORK=<folder> bun docs/design/mockups-dec-2026/claude/sports/source-a/shoot.ts puck all 390,375 2
```

The headers need the app itself on port 5190; then `header.ts` and `compose.py <out folder>`.

## Before any of this is built

- **Collisions.** Cups, balls, pucks and the striker are bigger than today's. Drawn art must sit within 2 px of what collides, so each game needs new physics sizes and a new version stamp.
- **Weight.** None of the scenes has been timed on a phone, and each needs a triangle budget first.
