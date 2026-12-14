# Action redesign gallery (mockups only)

**Signed off by Joe, 14 Dec 2026.** All six Action games are approved as the build reference: Orbit, Grappler and
Moon Climb as round 3 (`round-3/`), High Rise as round 2 (`round-2/05-high-rise.html`, with the bigger topple), and
Iron Wall and Roofbound as round 5 (`round-5/`: the town back to the horizon and the lowered panel; the lit Captain),
with Iron Wall's and Roofbound's finishes as round 4 (`round-4/07-finishes.html`). The stamps each round lists are
still owed when these are built.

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

## Round 4 (`round-4/`)

Joe's verdict on round 3: Orbit, Grappler and Moon Climb are signed off as round 3 (High Rise as round 2). Round 4 is
Iron Wall and Roofbound only, everything else exactly as round 3. Same sheet format: today on the left, round 4 beside
it at 390 × 844 and 375 × 667. Open `round-4/index.html`. The pages reuse round 3's frame and art and add
`round-4/assets/`: `iron4.js` (the subtle weak spot, the town), `roof4.js` (round 3's cave with the close camera) and
`fin4.js` (the two games' finishes).

| Page | What it shows |
| --- | --- |
| `02-iron-wall.html` | Round 3's tanks, lanes (three at Normal, four from Hard), horizon and home turret, with three changes. The weak spot in play is a small ember slot with a thin warm outline on its own rectangle's exact edge (white when the crosshair is on it), no bloom or brackets; the 3× close-up keeps round 3's art. The roadside is a ruined town: rows of shelled houses (gable and flat roofs, roof holes with rafters, shell holes, scorch, fires, smoke), compound walls, six side streets running off, rubble heaps at the corners, all outside the road and inside today's scenery band. SHELLS is round 2's small gold shells |
| `05-roofbound.html` | Round 3's cave, lava and lighting with the camera brought in: on the corridor's axis, 1.6 off his wall (his head about 1.0), just behind him. His boots sit at 90 % of the height on every phone and the vanishing point at 30 %, so he is large and low with the corridor ahead filling the frame above. The camera rolls with him (no lag); mid-move he lifts and tilts. Frames: floor spikes and a lava pool coming down the corridor; the pool beside him on the side wall after he moves; spikes on a side wall coming at him |
| `07-finishes.html` | Iron Wall's win (the last heavy takes a shell in its weak spot and burns as the battle smoke over the town clears) and loss (the heavy's shell cracks the parapet, shake and a red edge), and Roofbound's win (the camera stops at the corridor's mouth over the lava cavern; he runs out onto the ledge and turns under the lit exit, arms up) and loss (he runs into a lava pool and sinks), each ending on RUN BANKED, at 390 × 844 and 375 × 667 |

Pictures: `bun scripts/shots/action-redesign-gallery.ts --round=4` writes them to `screenshots/action-redesign/round-4/`
(run `--only=index` last). Roofbound's crust islands on the lava pools now lie in the pool's own plane (close up, round
3's screen ellipses read as holes).

### What would need a new stamp (round 4)

- Nothing new. Every round-4 change is display only: Iron Wall's weak-spot mark is drawn on the sim's own rectangle,
  the town sits in today's scenery band off the road, and the shells are the panel's look; Roofbound's camera and the
  Captain's size on screen leave his place in the run, his hit box and the hazards' timing alone (hazards reach him
  exactly where he is drawn).
- Still owed from round 2: Roofbound's corridor and four walls (a new flipRev, side swipes, proved courses and bands);
  Iron Wall needs none. The signed-off games keep their round-2 notes (Orbit's SET CHECKPOINT removal, Grappler's no
  dark runs, Moon Climb's vines, High Rise's gold on any landing).

## Round 5 (`round-5/`)

Joe's verdict on round 4: Orbit, Grappler, Moon Climb and High Rise stay signed off; two games get small fixes,
everything else exactly as round 4 (round 4's finishes stand). Open `round-5/index.html`. New files in
`round-5/assets/`: `iron5.js` (the far town, added to round 4's house list) and `cap5.js` (`AR.captainBackLit`).

| Page | What it shows |
| --- | --- |
| `02-iron-wall.html` | The ruined town carried on up both sides of the road past the last tank's depth (1,240) to about 9,000, filling the middle distance that was empty sand: each far row reaches the screen's edge, the plots grow a little with distance so the rows keep their rhythm, and the blocks draw smaller and hazier (towards the sand colour) towards the horizon. Every block's nearest wall stays at least 232 px out (the road's half width is 192), as today's scenery band. SHELLS and RELOAD sit lower: 16 px above the home bar's 34 px on 390 × 844, 16 px above the bottom on 375 × 667. Normal and Hard sheets |
| `05-roofbound.html` | Captain Joulz from behind in his real lit look from the approved art (`public/art/captain-joulz-*.svg`): obsidian suit with metal sheen and gold piping, gold shoulder rings, collar and belt, polished gold boots and gloves, the gold cape with a sheen band, notched hem and embossed bolt, the ridged helmet with the cyan visor glowing at both sides and a gold neck guard, and a warm rim light from the lava below and either side. The same jointed figure, size, anchor and run cycle as round 4. Sheets for run and lava on a side wall, and a close-up of round 4's Captain beside round 5's |

Pictures: `bun scripts/shots/action-redesign-gallery.ts --round=5` writes them to `screenshots/action-redesign/round-5/`
(run `--only=index` last).

### What would need a new stamp (round 5)

- Nothing new: both changes are display only (the town is scenery off the road, the panel is the HUD's place, and the
  Captain is drawn on round 4's figure with his hit box and run unchanged). Roofbound's corridor and four walls still
  need their round-2 stamp.
