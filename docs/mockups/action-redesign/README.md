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
