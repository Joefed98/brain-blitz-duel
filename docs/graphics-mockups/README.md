# Graphics mock-ups: five sports games in pre-rendered 3D (lane G, Nov 2026)

Mock-ups only. Nothing here changes the app, a game's rules, scoring or stamps, and no check is touched. Everything
lives under `scripts/graphics-mockups/` and `docs/graphics-mockups/` on the branch `claude/graphics-mockups`.

- `gallery.html`: the private gallery (before and after, phone and computer, notes per game) published as an artifact.
- `renders/`: the composed pictures as WebP (phone at 750 × 1334, computer at 1600 wide).

## How each "after" is made

1. **Today** is a real screenshot of the app at 375 × 667 and 1366 × 768 (`scripts/graphics-mockups/capture_wait.ts`, a copy
   of `scripts/shots/capture.ts` that can wait longer before the play frame).
2. The **moment** is the game's own intro-example deal (`example_seeds.ts` prints each game's seed), so every ball, stone,
   fielder and kick is where it is today.
3. The app's own renderer is run in Node on a **patched copy** (`*_prep.py` writes it under `scripts/graphics-mockups/.gen/`,
   ignored by git) with the painted stadium, table or ice switched off. What is left (players, flippers, HUD, calls, lit inserts)
   is drawn on a transparent canvas, so every gameplay element stays exactly where and how big it is today.
4. **Blender** (the `bpy` Python module, Cycles on the CPU, a procedural studio, no image inputs beyond textures made in code)
   renders the table, lane or pitch and the backdrop from the game's own camera: Cue Ball and Pinball top-down orthographic in
   world px, Curl Champ's curlRev 4 pinhole (664 cm up, horizon 163 px above the world, focal 3204), Top Bins' `fkCamera` with the
   stage's 1.4× zoom, Home Run's camera (16 ft back, 9 ft up) followed by the game's own view warp (`hvY` / `hvSX`).
5. `compose_*.py` drops the render into today's screenshot where the game's arena slot is, puts the overlay on top and puts the
   screen's own side cards and controls back.

## Rebuild

    python -m venv <dir>/venv && <dir>/venv/bin/pip install bpy==5.3.0 numpy pillow
    bun scripts/graphics-mockups/example_seeds.ts pool curling homerun freekick pinball
    # per game: *_prep.py, *_state.ts, *_scene.py (Blender), compose_*.py, then export.py

Render times on 4 CPU cores: about 3 to 12 minutes a picture.
