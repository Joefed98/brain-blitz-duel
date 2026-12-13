# Retro redesign gallery (mockups only)

How the ten Retro arcade games should look after the agreed redesign, before anything is built. Nothing under
`src/`, `supabase/` or the game scripts changed; `bun.lock` is unchanged.

Open `index.html` in a browser (works from disk, nothing is loaded from the network). Each game page on a computer
shows both phone sizes (375 × 667 and 390 × 844) animated, with notes; on a phone, or with `?phone=1`, it shows the
game screen alone. `?t=<ms>` freezes a frame; `?dir=A|B` picks a direction on Rally and Tempo.

- Tokens: `assets/tokens.css`, a copy of `src/design/tokens.css` (`bun scripts/retro-redesign/sync-tokens.ts`).
- Type: Archivo (the repo's own files, OFL) for chrome and HUD chips; Press Start 2P (OFL, copied in from Google
  Fonts, `assets/OFL-PressStart2P.txt`) inside the game art only.
- Shared kit: `assets/kit.css` (header, timer, chips, deck layout) and `assets/kit.js` (page loop, backdrop, bursts,
  juice words, the RUN BANKED marquee).

## The arcade art standard, on every page

Player's object at least 8–10 % of the screen's width; the world fills the screen to the foot or the controls, no
empty bands; a lit background with at least two layers; no big banners over the play (small juice words only); a
designed win and loss finish ending on RUN BANKED. HUD chips are Archivo 13 px over the world's top edge.

## Pages

| Page | What it shows |
| --- | --- |
| `01-hover.html` | World zoomed 15 % (craft and gaps together), neon pylons with depth over a scrolling synthwave grid, filling to the foot |
| `02-breaker.html` | Bevelled bricks, layered background, no track lines on sliding rows, shard break and glow, paddle lower, five ball paths off the smooth paddle angle |
| `03-pinball.html` | Table goals: two ramps, drop targets, J-O-U-L-Z lanes, jackpot; points as the tally chip |
| `04-blockzone.html` | Slim NEXT row above a full-width well down to the foot; a back-to-back 4 then 3 line clear |
| `05-rally.html` | A: 3D neon table. B: today's court upgraded. Placement scoring (corners ×3, pads ×2, gold ×5, return streak) |
| `06-tempo.html` | A: 3D note highway. B: today's lanes upgraded. Fever, and the perfect streak large in the HUD |
| `07-meteor.html` | Zoomed in, nebula behind the grid, a full comet, gold stars (bigger, pulsing, ring, ×2) |
| `08-spacewalk.html` | Bigger astronaut, ride-on freighters and drifting debris, crossing-time bonus, no close calls or no-stop |
| `09-wavefront.html` | Full-width formation of big ships, planet and two star layers, gold saucer, the boss; no WAVE banner |
| `10-fission.html` | Reactor chamber with glass and glow, miss mark, hold bottom-left / bottom-right to move, tap higher to fire |
| `11-finishes.html` | Win and loss finish for all ten, each ending on RUN BANKED (`?phone=1&game=<name>&end=win\|loss`) |

## Picks for the two-direction games

- **Rally: B** (today's court upgraded). What you see is exactly where the ball lands: the far ×3 / ×5 zones keep full
  size, the paddle maps 1:1 and the art meets the bounds rule with no projection.
- **Tempo: A** (3D highway). It is the genre's picture; judging happens at the widest point (line and keys full
  width) and the far notes give more look-ahead.

## Would need a new stamp

Display-only changes need none. These change play or hit boxes, so each needs its game's next stamp:

- Hover: craft radius 11 → 13.5 to reach 8 % width (the zoom itself is display only).
- Breaker: the smooth paddle angle and the lower paddle.
- Pinball: only if the core pays table goals instead of points.
- Rally: placement scoring, the rival paddle, the bigger gold targets.
- Spacewalk: rides on freighters and debris, the crossing-time bonus, dropping close calls and no-stop, astronaut
  radius 16 → 20.
- Wavefront: bigger ships and the full-width formation.
- Fission: emitter hit box half-width 12 → 17 and bigger atoms.

Display only: Blockzone, Tempo (either direction), Meteor (camera and art), all finishes.

## Open points for Joe

- Blockzone at 375 × 667: a full-width well down to the controls needs cells 37.5 × 29 (not square). The square
  alternative is a centred narrower well.
- Meteor's zoomed camera hides parts of the field; an edge arrow warns of rocks off screen.

## Checks and screenshots

`bun scripts/retro-redesign/shots.ts [page …]` loads every page in headless Chromium and fails on a page or console
error, any request that leaves the folder, DOM text under 10 px, "…" or ellipsis cuts, and sideways overflow; it writes
`screenshots/retro-redesign/`: `00-index-review.png` and `NN-<game>-review.png` (each page's review layout), then each
game's moments at both sizes (`NN-<game>[-dirX][-tag]-375x667.png` / `-390x844.png`) and every finish at its moment and
its RUN BANKED (`11-finishes-<game>-<win|loss>-<moment|banked>-<size>.png`).
