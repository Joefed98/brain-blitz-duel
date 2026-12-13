# Action redesign gallery (mockups only)

Mockups of the agreed redesign of the six Action arcade games. Nothing here is built into the app: open
`index.html` in a browser (it works from `file://`, nothing loads from the network). Each page draws its scenes live
at 375 × 667 and 390 × 844 with the real tokens and Archivo; Reduce Motion shows a still.

| Page | What it shows |
| --- | --- |
| `01-orbit.html` | Chase camera behind and above the rocket, lit turning planets, the course ahead, no SET CHECKPOINT, an instant-read fuel bar |
| `02-iron-wall.html` | First person from the wall, tanks up the road, crosshair above the thumb, glowing weak spots |
| `03-grappler.html` | Zoomed-in jungle, camera that holds until a landing, glowing vines, sliding vines on a track, big streak |
| `04-moon-climb.html` | Vines (grab, slide, climb), real-looking ice, walls to the edges, the ninja inside its hit box |
| `05-high-rise.html` | NEXT in a slim row above the play, gold on any landing with a perfect bonus |
| `06-roofbound.html` | A: today's cave upgraded (the pick). B: a 3D cave runner behind Captain Joulz |
| `07-finishes.html` | Win and loss finishes for all six, each ending on RUN BANKED |

Shared drawing lives in `assets/` (`kit.js` phone frame and clock, `captain.js` Captain Joulz, one file per game,
`finishes.js`). `window.__freeze(t)` draws every phone at time t.

Check and pictures: `NODE_PATH=<global node_modules> bun scripts/shots/action-redesign-gallery.ts [--check]
[--only=<page>]` loads every page in headless Chromium and fails on a console or page error, any network request,
text under 10 px or cut with "…", or a player object under 8 % of the width; without `--check` it writes the
pictures to `screenshots/action-redesign/` (`<page>--<phone id>--<moment>.webp` and `<page>--page.webp`).

## What would need a new stamp

- **Orbit**: removing SET CHECKPOINT (the checkpoint input and its respawn rule). The 3D camera, turning planets and
  fuel bar are display only, but the course must still read fairly in perspective (re-measure the bands).
- **Grappler**: no dark runs (`swingDarkFrom` / `swingHookLit` change which hooks can be grabbed); the zoom shows less of
  the course ahead, so the stretch plan and bands want re-measuring.
- **Moon Climb**: vines in place of moss (grab, slide, climb is new movement), and the ice's rule if it changes.
- **High Rise**: gold counting on any landing with a perfect bonus (today gold counts only when perfect).
- **Roofbound B**: a new view of the course (lanes, depth timing): a new flipRev, deal and bands. A is display only.
- **Iron Wall**: display only, unless the hit rectangles must match the face-on tank art (then a new stamp).
- The finishes are display only (the stage holds the submit while one plays, as today's end cards do).

## Round 2 (`round-2/`)

Joe's review of round 1 set a new rule for every gallery: start from today's game and upgrade it, with fundamental
changes only where agreed. Every round-2 page shows today's capture (`docs/design/game-reviews/img/action/<game>-mid.webp`)
beside the upgraded phone, at 375 × 667 and 390 × 844. Open `round-2/index.html`. The pages reuse round 1's
`assets/` (kit, captain, tokens) and add their own in `round-2/assets/` (`orbit2.js` with `planetMaps.js`, today's
planet maps as data URLs; `iron2.js`; `grappler2.js`; `rise2.js`; `roof2.js`; `fin2.js`; `r2.js` / `r2.css` for the
today-beside-upgrade rows).

| Page | What it shows |
| --- | --- |
| `01-orbit.html` | Round 1's solar-system backdrop; today's lit, turning planets upgraded (lit spheres from today's maps, axial tilt, rim light, atmosphere); a real chase camera behind and above the rocket; a smaller fuel bar; no SET CHECKPOINT |
| `02-iron-wall.html` | Today's desert road with detailed, lit 3D tanks (tracks and road wheels, hull plates, faceted turret, weathering and camo), track dust, exhaust, smoke columns, muzzle flash and strikes; first person from the wall |
| `03-grappler.html` | Round 1's bigger hero and full-height world in today's dark jungle (layered trunks, hanging roots, mist, lanterns, fireflies); the camera holds until he lands |
| `04-moon-climb.html` | As round 1: today's look with climbable vines and reworked ice |
| `05-high-rise.html` | Today's tall tapering tower over the night city, the crane's light cone, NEXT in a slim row above, gold on any landing |
| `06-roofbound.html` | Direction B: the 3D cave corridor, moving between floor, right wall, roof and left wall; lit rock, lava glow, fog, sparks |
| `07-finishes.html` | An in-world win and loss for every game, then RUN BANKED: Orbit and Moon Climb as round 1, Iron Wall and High Rise in their round-2 art, a new Grappler finish-deck win, Roofbound's corridor win (out onto a ledge over a lava cavern facing the lit exit) and loss (sinking into a lava pool) with no white-out |

Pictures: `bun scripts/shots/action-redesign-gallery.ts --round=2` writes them to `screenshots/action-redesign/round-2/`
(run `--only=index` last, after the thumbnails exist).

### What would need a new stamp (round 2)

- **Orbit**: removing SET CHECKPOINT. The chase camera, planets and fuel bar are display only; re-measure the bands
  with the course seen in perspective.
- **Iron Wall**: display only, unless the hit rectangles must follow the new 3D tank models (then a new stamp).
- **Grappler**: no dark runs (which hooks can be grabbed); the closer camera shows less of the course ahead, so
  re-measure the stretch plan and bands. The dark jungle and the camera's hold are display only.
- **Moon Climb**: vines in place of moss (grab, slide and climb are new movement) and the ice's rule if it changes.
- **High Rise**: gold counting on any landing that covers it, with a perfect bonus (today only a perfect gold counts).
  The slim row, closer camera and city are display only.
- **Roofbound**: the corridor and moving between four walls are new play: a new flipRev with its own course,
  hazards on every wall, side swipes as a new input, proved courses and new score bands.
- The finishes are display only.
