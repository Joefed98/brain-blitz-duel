# Strategy redesign gallery (mockups only)

**Signed off by Joe, 14 Dec 2026.** The build reference is round 4 for Tilt and Rainbow Bridge (`round-4/`) and
round 3 for Gemstone and Coral Pop (`round-3/`). Ball Tracker retires.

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

## Round 2 (Joe's review of round 1)

Joe's rule for every game: start from today's game and upgrade it; change something fundamental only where it was
agreed. `round-2/` holds the round 2 gallery (open `round-2/index.html`); every page shows TODAY beside the upgrade at
375×667 and 390×844.

| Game | Round 2 |
| --- | --- |
| Tilt | Direction A's camera and 6.5° lean on today's round walnut disc maze (its face, brass walls, ice, pits and cup from today's renderer; tiltRev 13, seed 7), not a rectangular labyrinth. The disc fills the width, a steering pad fills the space under it, ice is raised glossy blue tiles. Loss: the marble tips over a pit's lip and drops in with a thud. Win: the gold ring. |
| Gemstone | Round 1's full-width board and goal row with today's rendered gems, sockets, ice and chest; one slim stats row (Score, Ice, Treasure, Big lines); taller cells fill the space that was empty. Frozen loss kept. |
| Coral Pop | Round 1's bigger reef, power arc and danger line with today's sea creatures on the bubbles and today's reef painting (sand, rocks, plants, seaweed). The chest is its own bubble. |
| Rainbow Bridge | Round 1 kept; birds about 54 px across with a white rim and shadow; a zoomed-out level (`rainbow.html?zoom=out`, 80 %, a taller world); the miss in the world (the coin clips the island, bounces off and falls into the cloud sea with a splash, the Captain leaning to look). |

Today's art in `round-2/assets/today/` is exported from the game's own renderers by
`bun scripts/shots/strategy-redesign-r2-art.ts` (read only: it adds exports in its bundle, never on disk);
`round-2/assets/today-shots/` are captures of the live game (`scripts/shots/capture.ts`). Round 2 screens take `?t=`
and `finish=win|lose`, plus `coralpop.html?step=1|2|3` and `rainbow.html?zoom=out`. Pictures:
`bun scripts/shots/strategy-redesign-shots.ts --round=2` (the same checks) to `screenshots/strategy-redesign/round-2/`.

## Round 4 (Joe's verdict on round 3)

Gemstone and Coral Pop are signed off as round 3 shows them and are unchanged. Round 4 is Tilt and Rainbow Bridge only:
open `round-4/index.html`; each has a picture sheet (`round-4/sheet-<game>.html`): today, then round 4's play, win and
loss, at 390 × 844 and at 375 × 667.

- **Tilt:** the disc fitted to the screen's width less 6 px each side, on a slimmer brass ring and dial; the maze is 363 px
  across at 390 wide (round 3: 350) and 349 px at 375 (337). The width is the limit, so this is close to the most it can
  grow. The pad is smaller (80 px at 390 × 844, 63 px at 375 × 667; round 3: 128 and 123) and low, its caption 16 px
  above the bottom; the disc is centred in the space above it. Ice, marble, walls and finishes as round 3.
- **Rainbow Bridge:** today's white bird (dark outline, yellow beak) as a clear side view flying head first: a white
  body, round head and eye, a short forked tail and one wing beating up, level and down. It fits round 3's box, so the
  hit size is unchanged. Everything else as round 3.

Pictures: `screenshots/strategy-redesign/round-4/` (`bun scripts/shots/strategy-redesign-shots.ts --round=4`).
Stamps: unchanged from round 3 (Tilt's new `tiltRev`; Rainbow Bridge's taller world would need a new `inkRev`); round
4's changes are display only.

## Round 3 (Joe's verdict on round 2)

Gemstone and Coral Pop are signed off with small fixes; Tilt and Rainbow Bridge get one more round. Open
`round-3/index.html`; each game has a picture sheet (`round-3/sheet-<game>.html`): today on the left, round 3 beside it
at 390 × 844 on dark, plus one 375 × 667 shot, with the live screens under it.

- **Gemstone:** every callout ("Cascade ×3") in a strip between the board and the goals, never over the board. The
  frozen loss sweeps diagonally across the board with a frost front; each gem flashes as it freezes and keeps its colour
  under today's glass ice.
- **Coral Pop:** the win bursts the last cluster in a chain, the last two chests drop free and open (coins into
  Treasure), light and a wave of colour sweep the reef, then RUN BANKED.
- **Tilt:** today's frosted glass ice, raised; the marble 45 % of a cell (was 41 %) on a tighter bed, with a glow under
  it; taller walls with a gold top, a lit edge and a contact shadow; the disc, a callout strip and a smaller pad centred
  as one block under the HUD.
- **Rainbow Bridge:** today's dock (dark glass Undo and Reset, gold Release); the ink bar's tick labelled PAR; birds with
  a head, beak, white belly, forked tail and feathered beating wings; the pot drawn 25 % bigger round today's mouth.

Pictures: `screenshots/strategy-redesign/round-3/` (`bun scripts/shots/strategy-redesign-shots.ts --round=3`).

## Stamps (after round 3)

- **Tilt needs a new `tiltRev`**: lean steering, a re-proved looser par (the figure comes from measurement), and the
  bigger marble if its collision radius grows to 45 % of a cell (maze 4 of tiltRev 12 already plays 45 %; a marble
  bigger still would need wider corridors, fewer cells across the disc). Everything else in round 3's Tilt is display only.
- **Rainbow Bridge: the bigger pot is display only**: only its body grows; the mouth, where a drop counts as landing,
  stays today's width. A level with a taller world still needs a new `inkRev` and re-proved deals. Buttons, the PAR
  label, the birds (drawn round today's hit boxes) and the in-world miss are display only.
- Gemstone and Coral Pop: display only.
- Ball Tracker retiring needs no stamp.

## Stamps (after round 2)

- **Tilt needs a new `tiltRev`**: steering by leaning the disc on two axes (today you turn it) and a looser par (the
  figure comes from measurement), on today's disc mazes. Round 1's rectangular mazes and their new proved deal are
  dropped. The 3D camera, light, raised ice, the steering pad's look, the pit drop and the win ring are display only.
- **Rainbow Bridge: a level with a taller world needs a new `inkRev` and re-proved deals.** Zooming out alone (the same
  world drawn smaller), the bigger birds and the in-world miss are display only; the miss is still judged by the sim's
  floor line under the pot.
- Gemstone: display only (today's gems, the stats row, taller cells, the goal row).
- Coral Pop: display only (today's creatures and reef, the chest bubble, the power arc on bubbleRev 12's existing fast
  shot, the danger line where the sim has it).
- Ball Tracker retiring needs no stamp (it moves to `RETIRED_TYPES`).

Third-party files in `assets/`: Archivo (OFL, `OFL-Archivo.txt`) and three.js r149 (MIT, `three-LICENSE.txt`).
