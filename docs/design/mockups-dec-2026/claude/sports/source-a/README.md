# Sports mockups, part A: how the pictures are made

Scene code and model scripts for Ringer (`alleyroll`), Puck Rush (`puckrush`), Swish (`bintoss`), Flightpath (`bullseye`) and Curl Champ (`curling`). It is mockup source, not game code: nothing in `src/` imports it. Cue Ball is not here; it is being finished separately. Part B's source is in its own `source/` folder.

- `blender/` builds the models, textures, baked light and reflection probes. `build.sh` runs it all; `bk.py` is the shared kit.
- `scenes/` draws each frame through the app's own engine (`src/lib/three/`). One file per game; `kit.ts` holds the shared light effects, the floor mirror and the lit outline.
- `shoot.ts` photographs the play area, `header.ts` the app's real header, `compose.py` joins them, `clear.ts` measures the gap between Flightpath's bow, arrow or quiver and the target with its stand (it fails if anything touches), and `sheet.ts` and `sheet3.ts` make the comparison sheets for rounds 2 and 3.

Play area: 390×792 px on a 390×844 phone and 375×615 px on a 375×667 phone. The scenes use two camera framings, one for each (`small`).

## Frames

Every game has `start`, `win1`–`win3` and `loss1`–`loss3`. All but Flightpath have `mid`; Flightpath has `near`, `middle` and `far` in its place, and `recap`. Curl Champ also has `sweep`.

- **Ringer:** round 1 throughout.
- **Puck Rush and Swish:** round 2 for `start` and `mid`.
- **Flightpath and Curl Champ:** round 3 for `start` and mid-play, round 2 for `sweep`. Their round 2 code is in this branch's history.
- Every win, loss and recap is round 1.

## Distances

- **Flightpath** stands the target at 104, 82 and 64 per cent, the near, middle and far sizes of the game's five-distance table (`BULLSEYE_V8_SCALES`). The current sim (`flight10.ts`) deals 18 m, and 22 m for Expert's last set.
- **Curl Champ** draws `start` and `mid` down the sim's own sheet: 28.35 m from the release line to the far tee (`curling.ts`). `arenalong.py` builds that hall. The other frames use the shorter `arena.py` hall, which only shows the far end.

## Rebuilding

Needs Python 3.13 with `bpy` 5.3, `numpy`, `scipy`, `Pillow` and `fonttools`, and the `makehuman/data` folder from the MakeHuman repository. Its base body is CC0; the curler and the crowd start from it. Nothing here is AI-generated. The built files are not committed.

```bash
WORK=<empty folder> MH_DATA=<makehuman/data> PYTHON=<python> docs/design/mockups-dec-2026/claude/sports/source-a/blender/build.sh
```

```bash
WORK=<folder> node_modules/.bin/vite --config docs/design/mockups-dec-2026/claude/sports/source-a/scenes/vite.config.mjs
```

```bash
WORK=<folder> bun docs/design/mockups-dec-2026/claude/sports/source-a/shoot.ts puck start,mid 390,375 2
```

The headers need the app itself on port 5190; then `header.ts` and `compose.py <out folder>`.

## Before any of this is built

- **Collisions.** Cups, balls, pucks and the striker are bigger than today's. Drawn art must sit within 2 px of what collides, so each game needs new physics sizes and a new version stamp.
- **Weight.** None of the scenes has been timed on a phone, and each needs a triangle budget first.
