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

## Round 3 (`round-3/`)

Joe's verdict on round 2: High Rise and Orbit's planets, space and HUD are signed off; five games get one more round.
Same rules: upgrade today's look, keep each game's palette, objects and identity, the category gradient always shows,
boards centred and filling the width, no figure shown twice. Every page is a picture sheet: today on the left, round 3
beside it at 390 × 844 and 375 × 667, in dark. Open `round-3/index.html`. The pages reuse round 1's and round 2's
assets and add `round-3/assets/`: `r3.js` / `r3.css` (the sheet, and the game frame's 60 px header with the timer ring
in the five timer colours and no number, the category dot and a thin category edge round the arena), `rocket3.js`,
`iron3.js`, `grap3.js`, `moon3.js`, `roof3.js`, and `today/` (Iron Wall's today frames).

| Page | What it shows |
| --- | --- |
| `01-orbit.html` | Round 2's planets, space and HUD (signed off) with the rocket redrawn: brushed metal, panel seams and rivets, copper fins, a gold nose cap, a lit window with a bezel, an engine bell with a hot throat and a shock-diamond exhaust, lit from the planets' own key light. In flight, in orbit and on a catch; a bounds panel lays it over today's sprite and its hit circle at 7× |
| `02-iron-wall.html` | Today's projection and lanes exactly: three at Normal, four from Hard (a sheet each); the ruined buildings and lane-edge scenery back at today's places; heavier, more detailed tanks (chevron tracks, skirts, reactive armour, wedge turret, weathering); each weak spot a glowing white-hot grille with gold corner brackets on its exact rectangle while exposed, a shutter when closed; a fuller home turret (thermal sleeve, muzzle brake, cupola with periscopes, smoke racks, bustle stowage). A panel shows the three tanks at 3× on their hit rectangles |
| `03-grappler.html` | The camera back at today's zoom (about one screen px per world px), so the map's size and each swing's length read again, with round 2's dark jungle art, lighting and full-height world at that scale; the camera still holds until he lands |
| `04-moon-climb.html` | Today's moon (the game's own pale cratered disc and cream halo) and today's Captain Joulz size (the 26 × 52 box, walls at today's 70 and 320); round 2's vines and ice kept. A panel shows him inside today's box |
| `05-roofbound.html` | Round 2's corridor with richer art (shaded basalt, lava gutters along the floor's corners, crusted pools with bubbles, stalactites, teal crystals that light the rock, bloom, deep fog, ember streaks, grain and vignette) and Captain Joulz drawn about 40 % larger, closer to the camera; round 2's Time pill dropped (the ring is the clock) |

High Rise stays as round 2 (`round-2/05-high-rise.html`, with the bigger topple in `round-2/07-finishes.html`).

TODAY: Iron Wall's frames are drawn by today's renderer (`bastionTankArtGameFor`, Normal and Hard, bundled with
`bun build` in a scratch folder, seed 12345 after 1,500 idle ticks; arena only, under a replica of today's header).
The other four use the 15 Nov captures in `docs/design/game-reviews/img/action/`: a fresh capture through the app was
not possible here (the dependency install is refused by the package proxy).

Pictures: `bun scripts/shots/action-redesign-gallery.ts --round=3` writes them to `screenshots/action-redesign/round-3/`
(`<page>--<sheet>--<moment>.webp`, `<page>--<id>-375.webp` and `<page>--detail-*.webp`; run `--only=index` last).
The 8 % object rule is waived for Grappler's and Moon Climb's heroes in round 3: they are at today's size by Joe's call
(about 4 % and 6.7 % of the width).

### What would need a new stamp (round 3)

- Nothing new. Every round-3 change is display only: Orbit's rocket is drawn on today's sprite outline (within the
  2 px bounds rule of hit circle 10); Iron Wall's tanks and weak spots are drawn on the sim's own rectangles at today's
  lanes and projection; Grappler's zoom is today's; Moon Climb's moon and hero size are today's; Roofbound's art and
  the Captain's closer drawing leave his place, hit box and the hazards' timing alone.
- Still owed from round 2: Orbit's SET CHECKPOINT removal, Grappler's no dark runs (at today's zoom the stretch plan
  and bands no longer need re-measuring for the camera), Moon Climb's vines, High Rise's gold on any landing, and
  Roofbound's corridor and four walls (a new flipRev, side swipes, proved courses and bands).
