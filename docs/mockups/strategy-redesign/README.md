# Strategy redesign gallery (mockups only)

How the four Strategy arcade games should look after the redesign Joe agreed: Tilt, Gemstone, Coral Pop and Rainbow
Bridge. Ball Tracker retires. Nothing here is built into the app, and nothing under `src/`, `supabase/` or the game
scripts changed.

Open `index.html` in a browser (it works from the file system, with nothing loaded from the network). Every page shows
each screen at 375×667 and 390×844.

| Page | What it shows |
| --- | --- |
| `index.html` | The arcade art standard, game by game, and which changes need a new stamp |
| `tilt.html` | Today's Tilt against direction A (camera tilted slightly over the table) and B (lower, closer to the marble), with the pick |
| `gemstone.html` | The board at full width with the six goals as gem icons in one row under it, counting down |
| `coral-pop.html` | The launcher's three-step power arc (drag further = faster) and the danger line |
| `rainbow-bridge.html` | The ink par bar (fills as you draw, gold under par) and the sky filled to the bottom |
| `finishes.html` | Win and loss finishes for all four, each ending on RUN BANKED |

`screens/*.html` are the phone screens themselves. Each takes `?t=<seconds>` to hold one moment, and some take options:
`tilt.html?view=a|b`, `coralpop.html?step=1|2|3`, and `finish=win|lose` on all four.

## The Tilt pick: A

Direction A is the one that makes Tilt more fun to play, not just nicer to look at:

- You see the whole maze, so you can plan the route against the par instead of reacting to the next corner.
- The camera stays put, so pushing your thumb up always rolls the marble up the screen. B's camera follows the marble,
  so the meaning of a push keeps shifting, which fights the steering and can make people queasy.
- The table leans about 6° as you steer, enough to feel the board move under the marble without losing the maze.
- The marble is about 9 % of the screen's width (today's is about 6 %), and the pits, key, gate and ice are easy to read.

B is better saved for the intro demo, a trailer or the replay of a win.

## Pictures

`screenshots/strategy-redesign/`, drawn by `bun scripts/shots/strategy-redesign-shots.ts` (which also checks every page
loads in headless Chromium with no errors, no network requests, no text under 10 px, nothing cut with "…" and no juice
word over the header or HUD). Stills are at both sizes (`-375x667`, `-390x844`); `-anim` clips are animated WebP at
375×667.

## Stamps

- **Tilt needs a new `tiltRev`**: steering by leaning the board on two axes (today you turn a disc), rectangular 8×13
  mazes with a new proved deal, and a looser par (the mockup uses about 1.6× the proved route's time; the real figure
  comes from measurement).
- Gemstone, Coral Pop and Rainbow Bridge: display only, no stamp. Rainbow Bridge's miss is judged by the sim's floor
  line under the pot, so filling the sky to the bottom changes nothing in play.
- Ball Tracker retiring needs no stamp (it moves to `RETIRED_TYPES`).

Third-party files in `assets/`: Archivo (OFL, `OFL-Archivo.txt`) and three.js r149 (MIT, `three-LICENSE.txt`).
