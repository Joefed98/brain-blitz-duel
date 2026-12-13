# Sports redesign gallery (mockups only, December 2026)

HTML mockups of new directions for four Sports games, each shown beside today's look. **Mockups only**: nothing under
`src/` or `supabase/` changes, no stamp is dealt, and this branch is never merged. Downhill and Slipstream are in their
own sessions and are not here.

Open `index.html` for the whole picture list side by side. Every other page is one phone screen. The 3D pages use
three.js 0.170 and the shared kit (`src/kit.js`), bundled and inlined into each page. Art and the Archivo font come from
`assets/` (copied from `public/`). Nothing loads from the network.

Pictures are in `screenshots/sports-gallery/` at 375×667 and 390×844 (2×). Frame strips (`…-strip.png`) show the
camera moves as six frames, with each frame's time printed under it. `…-0-today-…` is today's game, captured from
main (`bun scripts/shots/capture.ts racing curling minigolf pool --phases=play`).

The art standard for every page:

- a broadcast look, with lit stadium or course scenery out to the screen's edges;
- the player's object (car, stone, ball) big enough to read at a glance;
- no big banners over play (small juice words only);
- an in-world WIN finish and an in-world LOSS finish, each ending on a small RUN BANKED pill.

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

`shoot.mjs` serves the folder locally, opens every shot in headless Chromium (SwiftShader WebGL) at both sizes and
writes the PNGs. It fails on any console or page error, any text under 10 px, or any text cut with "…".
