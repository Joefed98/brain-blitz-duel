# Sports redesign gallery (mockups only, December 2026)

HTML mockups of new directions for four Sports games, each shown beside today's look. **Mockups only**: nothing under
`src/` or `supabase/` changes, no stamp is dealt, and this branch is never merged. Downhill and Slipstream are in their
own sessions and are not here.

Open `index.html` for the whole picture list side by side. Every other page is one phone screen. The 3D pages use
three.js 0.170 and the shared kit (`src/kit.js`), bundled and inlined into each page. Art and the Archivo font come from
`assets/` (copied from `public/`). Nothing loads from the network.

Pictures are in `screenshots/sports-gallery/` at 375×667 and 390×844 (2×). Frame strips (`*-strip.png`) show the
camera moves as five or six frames, with each frame's time printed under it. `*-0-today-*` is today's game, captured from
main (`bun scripts/shots/capture.ts racing curling minigolf pool --phases=play`).

The art standard for every page:

- a broadcast look, with lit stadium or course scenery out to the screen's edges;
- the player's object (car, stone, ball) big enough to read at a glance;
- no big banners over play (small juice words only);
- an in-world WIN finish and an in-world LOSS finish, each ending on a small RUN BANKED pill.

## Round 3 (Joe's verdict on round 2)

Apex is signed off. Cue Ball, Curl Champ and Crazy Golf get one more round, on the same rules: upgrade today's look,
don't replace it; fill the screen; no figure shown twice (the RUN BANKED pill no longer repeats the score, which the
header already shows); small juice words only. Pictures are in `screenshots/sports-gallery/round-3/`. Each game's
`<game>-sheet.png` (`src/sheet3.py`) puts TODAY on the left and the round-3 frames beside it at 390×844 on dark, then
one shot at 375×667.

| Game | What changed | Pictures |
|---|---|---|
| Apex (signed off) | The rain light on the loss, as agreed in round 1: a red lamp under the rear wing that blinks once the car stops on the run-off, with a glow on the car and the gravel. | `apex-sheet`, `apex-loss` |
| Cue Ball | Balls drawn 15 % bigger (draw only: at the play camera 1 cm is about 2.6 px, so the drawn ball reaches about 1.3 px past the sim's, inside the 2 px bounds rule; the sim's ball size is unchanged). A richer table: woven cloth with a nap and bump, figured mahogany rails with a clear coat and a brass inlay, pearl diamonds, lamp pools with soft shadows, a contact shadow under every ball, a rug and warm spill light round the table. The slow-motion win now reads as the last shot: the play view as it is struck, then a camera behind the shot's line holding the cue ball (its faint path), the 14's gold path and the pocket, then the slow-motion drop. | `cue-sheet`, `cue-upgrade`, `cue-win`, `cue-win-slowmo` (strip), `cue-loss` |
| Curl Champ | The controls in the play shot, laid out for the throw camera: the power bar down the right with its gold HOUSE zone and mark, In / Out / Throw along the bottom, a small house inset top left, a short dotted aim line. Captain Joulz rebuilt as a jointed figure with a cloth cape (simulated, pinned at the shoulders): it hangs and sways while he waits, streams and ripples as he slides, and settles as he glides to a stop; his pose crouches, lunges and follows through. Kept: the throw camera, the overhead house camera, the gold counting rings, the red "holds shot" rings. | `curl-sheet`, `curl-upgrade`, `curl-slide`, `curl-throw` (strip), `curl-win`, `curl-loss` |
| Crazy Golf | Joe's camera layout. The low strike view is the main view. A 44 px map button, top right under the stroke chip, is a live mini-map of the hole; tapped, the overhead plan opens across the whole width over a dimmed low view (the button turns to a cross; tap it again or outside to close). At the start of each hole the plan is shown on its own for 2 s, then shrinks into the button. The plan is now framed to fit the whole hole in any box (a camera high behind the tee), and the stray blue pond beside the hole is gone. Mid-hole the plan shows stroke 1's line and a pulsing ring on the ball. Kept: Putt / Chip, the aim preview to the first bounce, the evening light, the flag win and the stroke-limit loss. | `golf-sheet`, `golf-hole-start`, `golf-shrink`, `golf-start` (strip), `golf-aim`, `golf-map`, `golf-chip`, `golf-win`, `golf-loss` |

The stamp list below is unchanged: everything in round 3 is display or layout only.

## Round 2 (Joe's review of round 1)

The rule for every gallery: start from today's game and upgrade it, keeping each game's identity; fundamental changes
only where agreed (3D for these four is agreed). Round 2's pictures are in `screenshots/sports-gallery/round-2/` at
375×667 and 390×844: `<game>-compare-*` is today beside the upgrade (`src/compare.py` joins them), then each game's win
and loss. The round 1 sections below are kept as they were; their pages now show round 2.

| Game | What changed | Pictures |
|---|---|---|
| Apex | The chase camera a little higher, so the road ahead fills the lower third. The loss is framed close: the car stopped on the run-off, its red rain light blinking. The control schemes' explainer card over the sky is gone; each scheme shows a one-time hint on the first race, low on the screen. Kept: the grandstand and CHEQUERED win, the sector chip. | `apex-compare`, `apex-win`, `apex-loss`, `apex-loss-roll` (strip), `apex-tilt-hint` |
| Curl Champ | Captain Joulz slides out with the stone in the throw shot (black lacquer suit with gold piping, the gold cape, gold gloves and boots, the cyan visor), his hand on the handle and a broom out for balance; he lets go and glides to a stop as the camera eases in behind the stone. The crowd is drawn seat by seat from a seed for each stand (shirts, skin, hair, beanies, scarves, team blocks, raised arms, flags, phones, empty seats), with no repeated tile. Sweeping is taps on the ice ahead of the stone. Kept: the house view, the win and the loss. | `curl-compare`, `curl-throw` (strip), `curl-sweep-taps` (strip), `curl-win`, `curl-loss` |
| Crazy Golf | One evening light in every shot: the sun just above the horizon behind the course, a warm low key, a dusky violet fill, the lamps and bulbs on. Today's overhead plan of the whole hole is kept for planning the route, and the camera then drops to the low view for the strike. Today's Putt / Chip switch is kept and shown; with Chip chosen the aim preview draws the chip's arc (dots in the air, their shadows, a gold ring where it lands), with Putt the dots to the first bounce. Kept: the windmill, the power bar, the card and both finishes. | `golf-compare` (today's overhead beside the plan), `golf-plan-to-strike` (strip), `golf-aim`, `golf-chip`, `golf-roll` (strip), `golf-win`, `golf-loss` |
| Cue Ball | The table tilted about 30° from the player's end, so the 3D reads (17° read as flat). The slow-motion win is a replay camera behind and beside the ball's line, framing the ball and the pocket together, with a broadcast fill on the corner. Live three.js only; the Blender render is dropped. Kept: the rails, pockets and the STRIPES chip. | `cue-compare`, `cue-win`, `cue-win-slowmo` (strip), `cue-loss` |

### Needs a new stamp at build time

- **Curl Champ sweeping** (taps on the ice ahead of the stone carry it further and straighten its curl): **`curlRev 5`**
  (today's live stamp is `curlRev 4`). It changes the throw's physics and adds the taps to the run's input log; tap
  ticks replay exactly, so the server's replay stays the arbiter.
- **Crazy Golf par** moved to a strong human-limit player's score (the skill-band elite bot under `HUMAN_LIMITS`): a new
  `golfRev` above today's (`MINIGOLF_REV_D6` is 4), with the banks re-proved. It moves the par bonus and the par + 3
  stroke limit.
- **Cue Ball fouls** from −10 to −5 (`POOL_FOUL_PTS` is 10 today): **`poolRev 6`** (today's is `poolRev 5`), the bank
  re-proved and the help text changed.
- Apex's camera, controls hint and loss framing, Curl Champ's Captain and crowd, Crazy Golf's light, plan view and chip
  preview, and Cue Ball's tilt and win replay are display only: no stamp.

## 1. Apex

| Picture | What it shows |
|---|---|
| `apex-0-today` | Today, at the start lights. |
| `apex-1-race` | The 3D car on the chase camera, braking towards a corner. The coloured braking strip lies across the road where braking starts, level with the 50 board, and the 150/100/50 boards and red-ringed advisory speed sign stand on the outside. The gap-to-best chip ("SECTOR 2 −0.34", green when faster, red when slower) shows for 2.5 s after each sector line. Barriers, catch-fence posts, grandstands and a sunset sky are in view. |
| `apex-2-slide` | Mid-corner at the limit: the rear steps out and the tyres smoke. |
| `apex-2b-easy-line` | Easy only: the faint racing line (out, in, out). Normal, Hard and Expert never draw it. |
| `apex-3-chase` (strip) | The chase camera through the corner, 1 s apart. |
| `apex-4-win`, `apex-5-win-drone` (strip) | **Win.** Under the chequered flag the car slides past the line. A drone camera orbits from behind round to the front of the car as it stops, with "CHEQUERED!" as the juice word, FINISH and lap-gap chips, then RUN BANKED. |
| `apex-6-loss`, `apex-7-loss-roll` (strip) | **Loss (time out).** "TIME". The car lifts, rolls off the line and stops on the run-off by the barrier with its rain light flashing. The camera stops following and settles behind it, then RUN BANKED. |
| `apex-8-controls-joystick` | Controls, the default: today's one-thumb stick (a faint ring with the gold knob, kept below the car). |
| `apex-9-controls-tilt` | Controls, tilt: lean the phone to steer. A slim arc shows the lean, throttle is automatic, and holding anywhere brakes. |
| `apex-10-controls-thumbs` | Controls, two-thumb hold zones: hold the left half to steer left and the right half to steer right. Both together brake. The held zone lights gold. |

Pages: `apex.html?s=race|slide|easy|win|loss`, `apex-controls.html?c=joystick|tilt|thumbs`. Add `&t=<seconds>` to freeze a frame.

## 2. Curl Champ

| Picture | What it shows |
|---|---|
| `curl-0-today` | Today: the flat sheet with the power bar, In / Out and Throw. |
| `curl-1-throw` | The 3D throw camera, low behind the stone as it slides up the sheet, the arena's stands lit beyond the house. |
| `curl-2-house` | The cut to the overhead house view as the stone arrives. Stones that count are ringed gold as they settle ("COUNTING 1"). |
| `curl-3-throw-cut` (strip) | Release to rest: behind the stone, then the cut overhead at 4.2 s, then the gold ring. |
| `curl-4-sweep` | Sweeping on the throw camera (today's swipe): brooms ahead of the stone, the dry path dashed, the swept path gold, the CARRY chip counting the extra metres. |
| `curl-5-win`, `curl-6-win-lights` (strip) | **Win.** The house lights up under your counting stones, a gold pool under each, "SHOT!", "END 3 COUNTING", the score counting up, then RUN BANKED. |
| `curl-7-loss`, `curl-8-loss-dim` (strip) | **Loss.** Red rings glow round the reds holding shot, your stones go dim and grey, "RED HOLDS SHOT", then RUN BANKED. |
| `curl-9-sweep-swipe` (strip) | Sweeping style 1, the baseline: today's swipe across the stone. |
| `curl-10-sweep-taps` (strip) | Sweeping style 2: fast taps on the ice just ahead of the stone. Each tap leaves a small ripple; the tap rate sets the carry. |
| `curl-11-sweep-rhythm` (strip) | Sweeping style 3: hold, and tap on the beat of a rhythm meter. On the beat is "GOOD" and carries most. |
| `curl-12-sweep-thumbs` (strip) | Sweeping style 4: two thumbs alternating left, right, like two brushes. |

The four sweeping pages play the same throw on the same clock, so the strips compare frame for frame. Sweeping carries
the stone further and straightens its curl: **a new stamp at build time** (`curlRev 5`), since it changes the throw's
physics and the run's input log. Joe chose style 2 (taps ahead of the stone) in round 2; it was my pick
too: one thumb, readable, and the input is just tap ticks, which replay exactly.

Pages: `curl.html?s=play|throw|house|sweep|win|loss`, `curl-sweep-swipe|taps|rhythm|thumbs.html`.

## 3. Crazy Golf

| Picture | What it shows |
|---|---|
| `golf-0-today` | Today: the hole from straight above, Putt / Chip. |
| `golf-1-aim` | Aiming: a low camera behind the ball (turned halfway towards the fairway so the next prop is in view), the gold putter, the aim preview as dots on the felt to the **first bounce only** with a gold ring where it bounces, and the power meter on the right (green to red, the share as a number, a white tick at the last putt's power). |
| `golf-2-roll` | Rolling: the camera high behind the ball, the castle gate lit ahead, a soft halo round the ball so it reads from above. |
| `golf-3-camera-swing` (strip) | Aim, strike, then the camera swinging up from the low view to the high one and following the ball through the windmill and castle to the cup. Small juice words ("BANK!", "THROUGH!") sit on the props as the ball passes. |
| `golf-4-card` | The score card between holes: par and your strokes, birdies on gold, bogeys ringed red, to par, and HOLE 4. |
| `golf-5-win`, `golf-6-win-drop` (strip) | **Win.** The ball rolls in and drops, "IN!", the flag waves harder, "BIRDIE · 2", then RUN BANKED. |
| `golf-7-loss`, `golf-8-loss-grey` (strip) | **Loss.** Stroke 7 of 7 stops short; the ball greys out (matte, no halo), "STROKE LIMIT", then RUN BANKED. |

The hole is evening-lit: lamp posts, party bulbs, a red and white windmill whose sails sweep its doorway, a castle with
a gate, torches and blue roofs, a bunker and a dome, and neighbouring holes with striped tunnels and a pond to the
screen's edges.

**New stamp at build time:** each hole's par moves to what a strong player held to the human limits scores on it (the
skill-band elite bot under `HUMAN_LIMITS`), instead of today's best route + 1. It changes the par bonus and the stroke
limit (par + 3), so it needs a new `golfRev` and re-proved banks.

Pages: `golf.html?s=plan|aim|chip|play|card|win|loss`.

## 4. Cue Ball

| Picture | What it shows |
|---|---|
| `cue-0-today` | Today: the flat green table from straight above, the YOU'RE STRIPES banner over play, the wide power panel and spin ball. |
| `cue-1-tilt-aim` | The new direction: a slight tilt (about 17° from straight down) from the player's end of a nine-foot table under three lamps in a dark pool hall. Real cloth with a nap, polished mahogany rails with pearl sights, leather pockets with brass caps, clear-coated numbered balls catching the lamps, and a soft halo under the cue ball. The aim line runs **only to the first ball it hits**, ending in a ghost ball; no lines beyond it. Your set is a small chip (STRIPES and seven mini balls, potted ones faded) in place of today's banner, power is a slim bar and spin the ball beside it. |
| `cue-1b-flat-aim` | The same art from straight above, for comparison with today's flat view. |
| `cue-2-shot` (strip) | The 11 into the corner: the cue strikes, the cue ball meets the ghost ball, the 11 runs and drops ("POT!"), the cue ball rolls off at 90°. |
| `cue-3-foul` | A scratch: "FOUL · SCRATCH −5". |
| `cue-4-win`, `cue-5-win-slowmo` (strip) | **Win.** On the last stripe the camera drops behind its line, low over the cloth, and the ball rolls the last of the way and drops in slow motion (a small SLOW-MO tag), "CLEARED!", "RACK 7 OF 7", the score counting up, then RUN BANKED. |
| `cue-6-loss`, `cue-7-loss-dim` (strip) | **Loss (time out).** The balls you still had to pot go dim and matte, the rest of the table dims a little, "TIME · 2 LEFT", then RUN BANKED. |

**New stamp at build time:** fouls cost **−5** (today −10 on `poolRev` 3 to 5, the no-ball-touched foul included). It
changes the score, so it needs a new `poolRev` (6), the bank re-proved and the help text changed.

Pages: `cue.html?s=aim|shot|foul|win|loss`, add `&view=flat` for the flat camera.

## 5. Render vs live: Cue Ball and Curl Champ

The same moment two ways: Cue Ball's aim (the tilted table) and Curl Champ's throw (behind the stone at 2.4 s).

- **Live**: the three.js page as above; the camera can move (`*-live-orbit` strips circle the table and the stone).
- **Render**: the live page exports its scene at that moment as glTF with its camera (`src/exportScenes.mjs`), and
  `src/render_blender.py` renders it in Blender (Cycles, 96 samples, denoised, 2× the canvas) after swapping the
  real-time lights for area and spot lights and upgrading the materials the live version fakes (sheen on the cloth,
  a glossy coat on the ice and granite, lacquer on the balls and rails). The page then shows the render under the same
  HUD (`&render=1`), so the two compare pixel for pixel.

| | Cue Ball | Curl Champ |
|---|---|---|
| Render file size | 27 KB WebP at 780×1584 (23 KB at 750×1230) | 85 KB at 780×1584 (76 KB at 750×1230) |
| Render time (4 CPU cores) | 1.5 min a frame | 2.4 min a frame |
| Live download | about 195 KB gzipped a page; three.js is about 170 KB of it and is shared by every 3D game; textures drawn in code | the same, plus the 115 KB arena crowd image |
| Live load on the GPU | 62 draw calls, 28k triangles, three soft-shadow lamps | 51 draw calls, 12k triangles, one shadow map |
| iPhone 11 | render: an image, no GPU cost. Live: should hold 60 fps at 2× pixels (an estimate; Joe to confirm on the phone) | the same |
| What live loses | bounce light (the felt's green on the rails), soft contact shadows, the lamp reflected in every ball, the cloth's sheen | the crowd mirrored in the ice (a true mirror would cost a second pass of the scene each frame), the granite's soft studio highlights, light falling off along the sheet |
| What the render loses | one fixed camera: rolling balls, the win close-up and the dimmed loss each need their own frames or sprites | the throw camera travels with the stone: a 4 s clip (about 120 frames, several MB) or a fixed background with a flat stone sprite, losing the travelling camera and the cut to the house |

Pictures: `cue-8-render`, `cue-9-render-notes`, `cue-10-live-notes`, `cue-11-live-orbit` (strip);
`curl-13-render`, `curl-14-render-notes`, `curl-15-live-notes`, `curl-16-live-orbit` (strip). The live picture without
notes is `cue-1-tilt-aim` and `curl-1-throw`.

My pick for both: **live three.js with rendered layers where nothing moves** (the table and the arena baked in Blender
as images, as Cue Ball's table already is today), so the camera, balls and stones stay live and the static set gets
the render's light.

## Rebuilding

```bash
npm pack three@0.170.0 && mkdir -p /tmp/nm && tar xzf three-0.170.0.tgz && mv package /tmp/nm/three
```

```bash
THREE_NODE_PATH=/tmp/nm node docs/mockups/sports-gallery/src/build.mjs
```

```bash
node docs/mockups/sports-gallery/src/shoot.mjs
```

Round 3 only, then its sheets:

```bash
node docs/mockups/sports-gallery/src/shoot.mjs round-3
```

```bash
python3 docs/mockups/sports-gallery/src/sheet3.py
```

Round 2 only, then the side-by-side pictures:

```bash
node docs/mockups/sports-gallery/src/shoot.mjs round-2
```

```bash
python3 docs/mockups/sports-gallery/src/compare.py
```

Render vs live (Blender as a Python module, `pip install bpy pillow`, in a venv outside the repo):

```bash
node docs/mockups/sports-gallery/src/exportScenes.mjs /tmp/render-export
```

```bash
python docs/mockups/sports-gallery/src/render_blender.py /tmp/render-export docs/mockups/sports-gallery/assets
```

`shoot.mjs` serves the folder locally, opens every shot in headless Chromium (SwiftShader WebGL) at both sizes and
writes the PNGs. It fails on any console or page error, any text under 10 px, or any text cut with "…".
