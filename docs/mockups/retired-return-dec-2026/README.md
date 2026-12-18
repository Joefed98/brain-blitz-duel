# Eight retired games come back: first galleries (18 Dec 2026)

Joe's decision of 18 Dec 2026: Ringer, Flightpath, Swish, Home Run, Top Bins, Turntable, Ball Tracker and Swerve return,
each redesigned. These are **first galleries only**: docs and pictures, no app code, no stamps, nothing registered or
taken out of `RETIRED_TYPES`. Every proposed score split still needs its 200-on-every-deal proof through the server replay
before a build is approved.

Each game has ten frames at **375 × 667** and **390 × 844** (start, two play moments, win finish, loss finish, reveal,
then Easy, Normal, Hard, Expert), a contact sheet at each size, an **8 s clip** of play (390 × 844, 30 fps) and a short
design page (rules, scoring parts summing to 200, the signature mechanic, Joe's eight points, risks).

Shared chrome in every frame: the Hybrid A header (#739: 52 px, 46 px whole-round ring with the game's motif, red digits
in the last 10 s, gold score, menu), the world filling the screen between header and controls, a controls bar that shows
the phone controls, in-world win and loss finishes, and the answer reveal in option B (#745: header, score strip on top
with Breakdown, the game's final world as the stage, Back, Challenge, Play again).

| Game | The idea | Sheets | Clip | Design |
| --- | --- | --- | --- | --- |
| **Ringer** (Sports, `alleyroll`) | 3D funfair skee-ball: curve the swipe for spin, speed lanes, a turning ring of cups, a called cup at ×2, banks off the backboard | [390](alleyroll/sheet-390x844.png), [375](alleyroll/sheet-375x667.png) | [8 s](alleyroll/clip.mp4) | [page](alleyroll/design.md) |
| **Flightpath** (Sports, `bullseye`) | becomes archery: draw for power against sway, hold your breath to steady, wind on flags, moving targets, a hoop before the boss | [390](bullseye/sheet-390x844.png), [375](bullseye/sheet-375x667.png) | [8 s](bullseye/clip.mp4) | [page](bullseye/design.md) |
| **Swish** (Sports, `bintoss`) | trick shots on the boardwalk: bank off valued items (glass ×2 cracks, rubber pad, desk fan), call your bank for more | [390](bintoss/sheet-390x844.png), [375](bintoss/sheet-375x667.png) | [8 s](bintoss/clip.mp4) | [page](bintoss/design.md) |
| **Home Run** (Sports, `homerun`) | read the seams and spin, swing or take, manage the count, place the ball into lit gaps between shifting fielders | [390](homerun/sheet-390x844.png), [375](homerun/sheet-375x667.png) | [8 s](homerun/clip.mp4) | [page](homerun/design.md) |
| **Top Bins** (Sports, `freekick`) | draw the shot (bend is curl, length is power), keeper reads your last kick, wall jumps, direct or square it to a runner | [390](freekick/sheet-390x844.png), [375](freekick/sheet-375x667.png) | [8 s](freekick/clip.mp4) | [page](freekick/design.md) |
| **Turntable** (Pattern puzzle, `rings`) | brass rings meshed like gears: a turn drives the neighbours the other way, pinions turn twice as far; par | [390](rings/sheet-390x844.png), [375](rings/sheet-375x667.png) | [8 s](rings/clip.mp4) | [page](rings/design.md) |
| **Ball Tracker** (Logic puzzle, `balltrack`) | flip-switches change the board after every marble: set the starts, press Go; par is fewest switch changes | [390](balltrack/sheet-390x844.png), [375](balltrack/sheet-375x667.png) | [8 s](balltrack/clip.mp4) | [page](balltrack/design.md) |
| **Swerve** (Action, `swerve`) | deep-space run: shoot teal-veined rocks open, big rocks split, dodge iron, near misses charge the Lance | [390](swerve/sheet-390x844.png), [375](swerve/sheet-375x667.png) | [8 s](swerve/clip.mp4) | [page](swerve/design.md) |

## Honest view, first round

- **Strong:** Swerve (its own look: gold chevron, teal-veined rocks, iron, Lance; clearly not Meteor or Wavefront), Home
  Run (seams and spin lens, count board, shift radar, lit gaps, spray-chart reveal), Swish (each throw a small physics
  set-up, the Call switch is clear, boardwalk kept) and Ringer (cabinet, turning ring and called cup read at a glance).
- **Middle:** Turntable (handsome brass gears, but small on the plate with empty space round them, inlays a little pale)
  and Flightpath (the draw, sway and breath read well; the meadow foreground is plain and the arrow in flight is small).
- **Still generic:** Top Bins (reads like most free-kick games: the goal is small and far, a lot of empty grass, a busy
  crowd) and Ball Tracker (clear and correct, but looks like a diagram more than a toy).

## Open points for Joe

- **Turntable rule:** a turn moves only the rings it touches; rings further along slip on clutches. If the whole train
  turned, as real gears do, the puzzle collapses to parity. Confirm or choose otherwise.
- **Home Run's ball** is drawn 1.8× its sim size so it reads on a phone, which breaks the 2 px bounds rule unless the sim's
  ball grows to match.
- **Win edge for Action:** the frame's win edge is the family colour, which for Action is red and reads as a loss; Swerve
  uses gold for its win. The shared finish needs a rule for red families.
- **Tier word in the reveal strip:** "Supercharged" did not fit beside Breakdown at either size. The gallery sets tier
  words at 85 % width and Breakdown at 13 px; the real reveal (#745) needs the same check.
- **Proof:** no score split here is proved. Each needs a flawless run reaching 200 on every dealt deal through the server
  replay before a build is approved.


## How the pictures are made

`source/` holds a small three.js kit (`kit.js`, `kit.css`), one scene per game (`source/games/<id>.js`), and
`capture.mjs`, which draws every frame in headless Chromium (software WebGL, full-quality tier), records the clips and
runs the picture checks. Everything is procedural (no downloaded art) and seeded, so a re-run draws the same pictures.
The scenes are display studies, not the build: the real games keep 2D integer sims under a 3D view (docs/three-engine.md).

```bash
node docs/mockups/retired-return-dec-2026/source/capture.mjs            # all eight
node docs/mockups/retired-return-dec-2026/source/capture.mjs swerve --no-clip --frames=start,play1
```

## Picture checks

Run by `capture.mjs` on every frame at both sizes (results in `<game>/checks.json`):

| Check | What it proves |
| --- | --- |
| frame-size | each PNG is exactly 375 × 667 or 390 × 844 |
| text-10px-floor | no visible text under 10 px |
| no-ellipsis | no “…” or "..." and no ellipsis overflow anywhere |
| no-cut-text | no text overflowing its box or the screen |
| targets-44px | every control is at least 44 × 44 |
| world-fills-between-header-and-controls | the 3D world spans exactly from the header's foot to the controls' top (reveal: strip to the foot) |
| world-drawn | the world canvas is really drawn (colour variety), not blank |
| page-errors | no page or console errors while drawing |
| clip-8s-390x844 | the clip is 8.0 s at 390 × 844 |

Results (run locally, 18 Dec 2026; the parts check reads each design page's score table):

| Check | Ringer | Flightpath | Swish | Home Run | Top Bins | Turntable | Ball Tracker | Swerve |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frame-size | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| text-10px-floor | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| no-ellipsis | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| no-cut-text | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| targets-44px | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| world-fills-between-header-and-controls | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| world-drawn | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| page-errors | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| clip-8s-390x844 | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| parts-sum-200 (design page table) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
