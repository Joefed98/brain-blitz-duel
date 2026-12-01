# Graphics mock-ups: handover for the parked 2.5D upgrade (lane G, 30 Nov 2026)

Joe's decision (30 Nov 2026): the gallery answered the question. The 2.5D (pre-rendered 3D, composited) upgrade is **parked
for a later stage**, to be picked up by a fresh session working from these mock-ups. `claude/graphics-mockups` stays as the
reference. **No PR.** Nothing here touched the app, a game's rules, scoring or stamps, and no check was changed.

The gallery (private artifact, notes per game): https://claude.ai/artifact/WqpCfdxenFiK578FBgrfRy. Its source is
`docs/graphics-mockups/gallery.html` with the pictures in `renders/`. `README.md` explains the method. This file is what a
fresh session needs to start.

## Status in one page (parked, 1 Dec 2026)

**What is approved**
- The gallery as the answer to Joe's question. It is finished and is the reference; no further mock-up work is approved.
- Parking the 2.5D upgrade for a later stage, to be picked up by a fresh session from this branch (no PR).
- **Cue Ball is the first candidate** when it resumes. It has no characters, so a better background is the whole upgrade. Its balls
  must stay as crisp as today's drawn ones.

**What is still to do (nothing is started in the app)**
1. Cue Ball: turn the mock-up into production art (table plate, floor, 16 balls, shade / shine / shadow layers, cue, chalk,
   pocket-drop strip; about 25 images, +0.3 to 0.5 MB). Fix the weak spots listed below (cue too faint, cushions flat, less felt
   nap than today, seam under the table on desktop). Check the numbers at phone size against today's labels before anything else.
2. Decide whether anything beyond Cue Ball is worth doing. Top Bins is modest without new players; Curl Champ's house spotlight is
   good but its crowd is worse than today's; Home Run and Pinball are not worth doing as they stand.
3. The "FIFA feel" needs **players and animation, not just backgrounds**. If the upgrade goes past Cue Ball, plan the character
   poses and frame sequences first (wall, keeper, Captain, batter, pitcher, fielders, curlers) and the backgrounds second.
4. Nothing here has been measured on a phone. Joe does all device testing.

**Where the files are** (all on the branch `claude/graphics-mockups`, nothing outside these two folders)
- `docs/graphics-mockups/gallery.html`: the published gallery's source (artifact: https://claude.ai/artifact/WqpCfdxenFiK578FBgrfRy).
- `docs/graphics-mockups/renders/`: the 20 before and after pictures as WebP (about 1.7 MB in all).
- `docs/graphics-mockups/README.md`: the method in short. This file: the detail below.
- `scripts/graphics-mockups/`: every script (`*_prep.py`, `*_state.ts`, `*_scene.py`, `compose_*.py` / `hr_compose.py`, `export.py`,
  `build_gallery.py`, `gallery_text.json`, `capture_wait.ts`, `example_seeds.ts`). The renderer copies under
  `scripts/graphics-mockups/.gen/` are git-ignored and are rebuilt by the `*_prep.py` scripts.
- Raw Blender renders and the working textures were kept outside the repo (scratch space, not durable). Re-render from the scripts;
  the table below says how.

## The main lesson

**The "FIFA" feel comes from players and animation, not backgrounds.** Every background I rendered (tables, ice, stadiums,
nets) looked fine or better, but in every mock-up the characters, HUD and effects were still today's flat art, and that is what
the eye reads first. Where there are no characters (Cue Ball) a better background is a real gain. Where today's backgrounds are
already rendered (Curl Champ, Home Run, Top Bins's crowd) the gain shrinks, and the flat players now look pasted on. A
future stage should budget character poses and animation first, backgrounds second.

## The planning chat's read

- **Cue Ball is the first candidate.** No characters, so the background is the whole upgrade. Its balls must stay as crisp as
  today's drawn ones (in the mock-up they read well at phone size but are softer than the drawn labels).
- **Top Bins is modest without new players.** The 3D net and the navy and gold arena are the best single pieces, but the
  wall, keeper and Captain stay flat art, and the camera changes every kick.
- **Curl Champ:** the spotlight on the house is good. The crowd is worse than today's.
- **Home Run and Pinball are not worth doing as they stand.**

## Per game

Counts and sizes are estimates for a real build (the mock-up pictures themselves are 34 to 180 KB each as WebP, because they are
composites, not production sprites).

### Cue Ball (first candidate)
- **Tried:** top-down orthographic render of the table in the game's own world px (390 × 740, ball radius 9.5 drawn): mahogany
  rails with pearl diamond sights, brass pocket rings, deep baize, steel-and-ivory cue, 16 numbered balls with a clear coat
  (number textures made in code, one patch per side). Computer layout is the same render turned 90° with the ball yaw
  compensated so numbers stay upright, as the game does (`numberTurn`).
- **Worked:** positions line up exactly (the ball places are the screenshot's own); numbers are readable; the wood and brass
  read as premium; light pool and vignette calm the room.
- **Didn't:** the cue is thin and faint; cushions read as flat strips; the felt has less visible nap than today's; the
  parquet strip under the table on desktop is today's, darkened, and a seam is visible. Today's table is already a Blender
  render (`public/sports/pool/table.webp`, 100 KB), so the visible jump is lighting and finish, not flat to 3D.
- **Effort:** 2 to 3 days. **Images:** about 25 (table plate, floor, 16 balls, shade / shine / shadow layers, cue, chalk,
  pocket-drop strip). **Download:** +0.3 to 0.5 MB over today's 112 KB of pool art.
- **Animation needed:** ball spin (slide the number patch across a shaded ball, or 8-frame spin strips), pocket drop,
  cue strike (already moves today).

### Top Bins
- **Tried:** the game's own camera (`fkCamera` / `fkProject`, 2.2 m up, focal 800 px, plus the stage's 1.4× zoom about the horizon, so
  an effective focal of 1120 and the horizon at row 190). Blender renders a navy and gold arena (seated crowd as code-made
  textures on swept tiers, gold JOULZ ad ribbon, roof, floodlights), the pitch with chalk lines, and a wireframe 3D goal net.
  The app's own goal frame, wall, keeper, Captain, ball and HUD sit on top.
- **Worked:** the net, frame, wall and stands line up exactly; the darker arena and richer pitch are the most striking result
  after Cue Ball.
- **Didn't / risk:** the camera heading and spot change every kick (`fkCamera(k)`), so one fixed plate per kick does not work. A
  real build needs a panorama strip that slides with the heading, a pitch tile set, and a net rendered at about 5 angles (or a
  better shaded net drawn in code). The kick ring and arc around the ball are faint in the mock-up.
- **Effort:** 1.5 to 2 weeks. **Images:** about 35. **Download:** +1.2 to 2.0 MB.
- **Animation needed:** net bulge, keeper dive (about 12 frames), wall jump, Captain run-up and strike (about 16 frames).

### Curl Champ
- **Tried:** curlRev 4's pinhole camera (664 cm up, horizon 163 px above the world, focal 3204 px, focal and shifts set in
  Blender). A dark seated crowd, gold JOULZ ribbon board, cyan rail lights, neighbouring sheets, textured ice (house, hog lines),
  3D granite stones with gold handles. The Captain is **today's** rendered sprite (`public/sports/curling/slide.webp`) placed by
  the game's own `curlCaptainPlace`.
- **Worked:** the spotlight on the house keeps it clear and looks good; stones, house, hog line and power bar land exactly
  (the red stones are the intro-example deal's, checked against the screenshot).
- **Didn't:** the crowd is worse than today's (the capsule fans read as bowling pins; today's pastel crowd is crisp and
  cheerful); the ice is greyer and softer than today's bright sheet; glossy reflections smeared the far boards over the house, so
  they had to be turned right down. Today's stands and stones are already Blender renders (`public/sports/curling/`, 156 KB).
- **Effort:** 5 to 7 days. **Images:** about 40. **Download:** +1.0 to 1.6 MB (the wide computer plate is the big item).
- **Animation needed:** thrower slide and release (exist today), two sweepers with brooms, stone rotation strips, crowd loops.

### Home Run (not worth doing as it stands)
- **Tried:** the game's real camera (16 ft behind the plate, 9 ft up, focal 832 px, horizon row 163) rendered *unwarped*, then the
  game's own view warp (`hvY` / `hvSX`) applied in numpy so everything lands where the game draws it. Night stadium, floodlights,
  mound, plate and boxes, sign plates at the game's own rectangles, radar board backing.
- **Worked:** the warp reproduces the layout; plate, mound, fielders and signs line up.
- **Didn't:** the field is flat and dull, the crowd is mush at 4 px a fan, the bowl shows a visible vertical seam at the edges on
  desktop, and today's art is richer. The flat players look pasted on. The game's field is a fan mapping (x depends on
  spray, not on depth), so no physical field matches the fielders exactly.
- **Effort:** about 2 weeks, nearly all character animation. **Images:** about 60. **Download:** +1.5 to 2.5 MB.

### Pinball (not worth doing as it stands)
- **Tried:** top-down orthographic table built from the sim's own geometry (`P4_SEGS` as steel rails, bumpers, slings,
  ramp paths, lock, lane posts), navy lacquer with gold inlay, glass ramps. The app's own inserts, targets, spinner, flippers, ball
  and HUD on top (CRT effect off).
- **Worked:** the geometry matches exactly (what is drawn is what collides).
- **Didn't:** it is calmer and dull next to today's neon; the pixel-font HUD and inserts sit oddly; it breaks the Retro group's
  deliberate pixel and CRT look, which is a style decision, not just a task.
- **Effort:** about 1 week. **Images:** about 30. **Download:** +0.5 to 0.9 MB.

## Performance worries on mid-range phones

Nothing here was measured on a phone (Joe does all device testing).
- **Memory:** the wide computer plates are the largest decoded images (about 2000 × 1500 px = 12 MB decoded each). Phones need
  their own smaller plates, and the app's battery work (`canvasRatio`, DPR cap of 2) already limits the canvas, not images.
- **Download:** the extra download figures above are the real cost; the offline worker (`src/lib/offline/`) keeps media, so the
  first-time cost is paid once, but the offline pack size grows with it (`~16 MB stored` today).
- **Per-frame cost:** static plates plus small sprites are cheap, like today's cached layers. Per-kick or per-pitch re-rendering,
  rotating sprites in real time, and large alpha-blended overlays would be the risk. Do not draw wide plates every frame.
- **Characters:** pre-rendered frame sequences multiply the image count and the download. Budget them first.
- **Readability:** darker crowds and ice lowered contrast in Curl Champ; check every game at phone size on a mid-range device.

## How to re-render

Blender is the `bpy` Python module (5.3.0, Cycles on the CPU, OpenImageDenoise), in a venv outside the repo. Renders take about 3
to 12 minutes a picture on 4 cores.

    python -m venv <dir>/venv && <dir>/venv/bin/pip install bpy==5.3.0 numpy pillow
    bun scripts/graphics-mockups/example_seeds.ts pool curling homerun freekick pinball   # each game's intro-example deal
    # today's screenshots (375x667 and 1366x768; PLAY_WAIT waits longer before the play frame, e.g. past Cue Ball's set banner)
    PLAY_WAIT=6000 bun scripts/graphics-mockups/capture_wait.ts <games> --sizes=375x667,1366x768 --phases=play --out=<dir> --tag=today --dpr=2

| Game | Prep and state (Node, the app's own renderer on a patched copy) | Blender scene | Compose |
| --- | --- | --- | --- |
| Cue Ball | `pool_state.ts` (positions were read off the screenshot into `state_today.json`) | `pool_scene.py` | `compose_pool.py` |
| Curl Champ | `curl_prep.py`, `curl_state.ts <dir> 1355872214` | `curl_scene.py` (`--wide`, `--left` for the computer frame) | `compose_curl.py` |
| Home Run | `hr_prep.py`, `hr_state.ts <dir> 244618821 18` | `hr_scene.py` (`--x0 --x1 --span` for the wide frame) | `hr_compose.py` (applies the view warp) |
| Top Bins | `fk_prep.py`, `fk_state.ts <dir> 1066963397 90` | `fk_scene.py` | `compose_two.py <dir> freekick` |
| Pinball | `pin_prep.py`, `pin_state.ts <dir> 860288843 60` | `pin_scene.py` | `compose_two.py <dir> pinball` |

Then `export.py <workdir> <games>` writes the WebP files and `build_gallery.py` rebuilds the three later gallery sections from
`gallery_text.json`.

Notes for the next session:
- The `*_prep.py` scripts write patched copies of the renderers into `scripts/graphics-mockups/.gen/` (git-ignored). They are mock-up
  tooling; `src/` was never edited. Re-run them after the renderers change.
- Each mock-up's render and compose geometry is hard-wired to today's layout (slot rectangles, world box offsets, side-card
  rectangles for the computer layout). A layout change means re-measuring `play` rects from the capture tool's `report-*.json`.
- Intro-example seeds are from `scripts/shots/examples.ts`. Cue Ball's ball places were read from the screenshot, so keep using that
  frame (or take the positions from the sim state) if you re-render it.
- Never run the mock-up tools in a tree where checks are running; take any "before" shots in a separate worktree (Joe's rule).
