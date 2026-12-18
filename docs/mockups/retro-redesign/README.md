# Retro redesign gallery (mockups only)

How the ten Retro arcade games should look after the agreed redesign, before anything is built. Nothing under
`src/`, `supabase/` or the game scripts changed; `bun.lock` is unchanged.

**Signed off by Joe, 14 Dec 2026.** All ten Retro games are approved as shown in round 5 (Hover and Tempo as round 3;
Breaker, Blockzone, Rally and Spacewalk as round 4; Pinball, Meteor, Wavefront and Fission as round 5). Rally keeps the
corner target pads, on a new stamp. This gallery and draft PR #711 are the build reference.

**Round 5 (Joe's verdict on round 4, 14 Dec 2026):** Hover and Tempo (round 3) and Breaker, Blockzone, Rally and
Spacewalk (round 4) are **signed off as shown**; their art is unchanged and their sheets say which round Joe signed.
Rally keeps the corner target pads, part of the agreed new Rally scoring on its new stamp. Pinball, Meteor, Wavefront
and Fission take small fixes only (see "Round 5 changes"). Pictures in `screenshots/retro-redesign/round-5/`.

**Round 4 (Joe's verdict on round 3, 14 Dec 2026):** every game now reads as today's game, upgraded. **Hover and Tempo
are signed off as round 3** (their pages are unchanged and labelled so). The other eight take small changes only (see
"Round 4 changes" below); everything else stays exactly as round 3. Pictures in `screenshots/retro-redesign/round-4/`.

**Round 3 (Joe's review of round 2):** keep the retro feel in every Retro game: retro colours, and pixel art wherever
today uses pixel art; lean on today's look and upgrade it, don't replace it. Joe's per-game notes are applied (see
"Round 3 changes" below). The finishes page is now built from each game's own -win / -loss screenshot, so every frame
shows.

**Round 2 (Joe's steer):** round 1 went too far from today's games. Round 2 is an *upgrade of today's look*, not a
re-skin: every page starts from today's frame and keeps its palette, objects, characters and world, improving only
lighting and depth, object sizes (the player's object 8–10 % of the width), the world filling the screen to the
controls, the clarity of special items and a cleaner HUD. Fundamental changes appear only where Joe agreed them, and
only the round-1 pieces Joe picked come back (listed below).

Open `index.html` in a browser (works from disk, nothing is loaded from the network). Each game page on a computer
shows **today's frame beside the upgrade at 390 × 844**, then the upgrade at 375 × 667, animated, with notes. Query
options: `?phone=1` the game screen alone; `?compare=1` today | upgrade side by side; `?end=win|loss` the game's own
finish; `?t=<ms>` freezes a frame.

- Today's frames: `assets/today/<game>.png`, cropped from the screenshot audit's contact sheet (#704, branch
  `claude/confident-brown-32mq17`, `screenshots/game-audit-dec-2026/sheet-arcade-retro.jpg`; each game's mid frame,
  Hover's start frame, which shows the craft). A fresh capture of main was not possible here: the app's packages come
  from a private registry this session can't reach.
- Tokens: `assets/tokens.css`, a copy of `src/design/tokens.css` (`bun scripts/retro-redesign/sync-tokens.ts`).
- Type: Archivo (the repo's own files, OFL) for the page chrome; Press Start 2P (OFL, copied in,
  `assets/OFL-PressStart2P.txt`) for the game art and the HUD chips, as today.
- Shared kit: `assets/kit.css` and `assets/kit.js` (page loop, compare view, finishes, bursts, juice words, the RUN
  BANKED band).

## Round 5 changes (Joe's notes on round 4)

| Game | Round 5 |
| --- | --- |
| Pinball | Both ramp tubes end square in today's dark portals (neon edges keep the tube's width round every bend); the magenta tube drops into the middle of the left orbit lane, above the spinner, and LOCK sits on its bend; today's three short cyan posts back beside the tube mouths |
| Meteor | The board inset 6 px each side with its frame on both sides (round 4 ran edge to edge with a grid line on the left only, so it read as sitting right); proportions as round 4 |
| Wavefront | Centred: the formation's sway swings about the middle (round 4's frame caught it 4 px right); today's hero ship again (pointed nose, cyan-blue spine, cream wings with gold tips, orange engine) in pixel art with a dark outline, a lit and a shaded wing, a canopy glint and a white-hot engine core; the same 53 px |
| Fission | Centred (the right wall mirrors the left); today's gold stepped cannon in pixel art with a dark outline, shade bands and highlights on each step, a darker plinth, a floor shadow and a glowing muzzle that flares on a shot; the same 33 px |

**Centring, every page** (`window.__play`, play-area margins left / right; shots.ts fails beyond 2 px):

| Page | 390 × 844 | 375 × 667 |
| --- | --- | --- |
| Hover | 0 / 0 (the world runs edge to edge) | 0 / 0 |
| Breaker | 3.7 / 3.7 | 3.6 / 3.6 |
| Pinball | 12.5 / 12.5 (already centred) | 12 / 12 |
| Blockzone | 10 / 10 | 48 / 47 |
| Rally | 4 / 4 | 4 / 4 |
| Tempo | 0 / 0 | 0 / 0 |
| Meteor | 6 / 6 (fixed) | 6 / 6 (fixed) |
| Spacewalk | 22 / 22 | 21.2 / 21.2 |
| Wavefront | 6 / 6 (fixed) | 6 / 6 (fixed) |
| Fission | 9 / 9 (fixed) | 8.7 / 8.7 (fixed) |

Close-ups (780 × 420, today's crop beside round 5, both at 4×): `09-wavefront.html?closeup=1`,
`10-fission.html?closeup=1`. Today's crops from the 234 × 506 audit frames: Wavefront (72, 450)–(106, 482), Fission
(8, 398)–(34, 430); today's audit frame shows the Fission cannon through the green phosphor screen, so it reads pale
green there.

## Round 4 changes (Joe's notes on round 3)

| Game | Round 4 |
| --- | --- |
| Hover | Signed off as round 3, unchanged |
| Breaker | Today's trapezium paddle (angled ends, the same 84 px), lit and 3D in round 1's colours; gold bricks keep today's twinkling corner pieces |
| Pinball | The spinner at today's place: the left orbit lane, level with JACKPOT |
| Blockzone | Today's 3D gridded bricks and colours, unchanged (`drawBfSquare`, `BF_COLOURS`); the rest as round 3 |
| Rally | The far corners as target pads (pulsing frame, stripes, a +3 CORNER plate) that light gold with rings on a hit; the play frame shows a corner shot scoring |
| Tempo | Signed off as round 3, unchanged |
| Meteor | Today's proportions against the cell: head 0.9, stars 0.8, wormholes 0.76, rocks one cell (or 2 × 2); the gold star a little bigger at 1.25 |
| Spacewalk | The play frame rides a freighter: the astronaut stands on its roof, carried sideways, boots lit, with speed streaks |
| Wavefront | The magenta planet removed; deep space, nebula and star layers kept |
| Fission | TAP TO FIRE moved under the chamber floor, off the play area; the play frame's miss beam runs clear to the ceiling with a bigger red x |

## Round 3 changes (Joe's notes on round 2)

| Game | Round 3 |
| --- | --- |
| Hover | Today's pixel look and today's gold saucer (31 px, 8 %); round 2's lit pylons redrawn in pixel art; round 2's HUD and the world to the foot kept |
| Breaker | One smooth aim arc (dotted, ±60°) in place of the five-line fan; pixel bevels kept; a solid 3D paddle (top and front faces, end caps) |
| Pinball | Round 2's layout, HUD and flippers; today's 3D parts: the three domed middle bumpers, the gold and purple slingshots, the drop targets, J-O-U-L-Z lanes and the chrome spinner; the ball over LOCK |
| Blockzone | Square cells, the well centred (37 px cells at 390 × 844, 28 px at 375 × 667) on a lit floor; NEXT clear of LINES; a falling piece and its ghost; blocks on today's 3D gridded cell |
| Rally | The court fills the width (side walls with today's bulbs, no dark wedges); a bigger ball; PLACE renamed POINTS; landing words beside their zones; today's gold target; +3 / +2 / +5 painted on the court |
| Tempo | Full-width highway, no bars behind it, pixel art kept, note tiles 18 px (round 2: 32); the streak small under the keys |
| Meteor | No zoom: the whole 15-column board, in today's pixel look (field, grid, speed lanes, wormholes, scanlines); round 2's gold star, comet colours and rocks redrawn in pixels; the board starts below the COMBO chip |
| Spacewalk | Today's pixel ships and freighters; a new astronaut (helmet and gold visor, backpack, arms, legs; 39 × 48 px); the play frame rides a freighter; TIME shows the round clock (0:33) |
| Wavefront | Pixel-art ships again on round 1's background; the UFO smaller (34 px, was 52); the bigger ships, boss-core win and explosion kept |
| Fission | The gold cannon again; no background lines; today's HUD (WAVE 4 OF 5, ATOMS LEFT, FREEZE); a dashed TAP TO FIRE zone and HOLD zones; a miss mark in the play frame |

## Round 1 pieces Joe kept

| Game | Kept from round 1 |
| --- | --- |
| Hover | The gold star (five points, pulsing, ringed) |
| Breaker | The paddle (lit white-to-blue capsule, magenta end lights); the gradient behind the bricks (bokeh, floor grid) |
| Pinball | The outer border: cyan neon bars |
| Blockzone | The block style, in today's colours |
| Rally | The paddle |
| Tempo | The 3D note tile, direction B's key blocks, the gold fever look |
| Meteor | The colours and design, the rocks and asteroids, the stars |
| Spacewalk | The docking squares at the top, now a skill layer: land in one to score the crossing |
| Wavefront | The hero ship's size and spacing, on round 1's background (planet, nebula, two star layers) |
| Fission | The thicker beam, the miss mark, the atoms |

## Agreed changes (kept)

- Rally: the 3D neon court (today's blue court tilted away, far wall with the pink pads standing up).
- Tempo: the note highway.
- Blockzone: NEXT in a slim row above a full-width well that runs to the screen's foot.
- Spacewalk: rideable freighters (and debris); a crossing-time bonus; no close-call or no-stop parts.
- Fission: the reactor chamber, and hold bottom-left / bottom-right to move, tap higher to fire (zones shown faintly).

## Pages

| Page | What it shows |
| --- | --- |
| `01-hover.html` | Today's space, striped and brick pylons and round craft, lit, zoomed 15 %, to the foot; round 1's star |
| `02-breaker.html` | Today's rainbow wall, gold and power-up bricks, bevelled and lit; no track lines; five paths off the smooth paddle angle |
| `03-pinball.html` | Today's purple table, ramps, J-O-U-L-Z lanes and bumpers, lit; goals as HUD counts; round 1's neon border |
| `04-blockzone.html` | Today's well and colours; NEXT row above the full-width well; a 4 then 3 back-to-back clear |
| `05-rally.html` | Today's court on the 3D neon court; placement scoring (corners ×3, pads ×2, target ×5, streak) |
| `06-tempo.html` | Today's five lanes and ring keys on the note highway; fever and the perfect streak large in the HUD |
| `07-meteor.html` | Today's whole board in pixel art, with round 1's gold stars, comet colours and rocks |
| `08-spacewalk.html` | Today's ships, freighters, bands and astronaut (bigger), rides, the crossing clock and the docking bays |
| `09-wavefront.html` | Today's fighters, gunships, hero and mothership, lit, on round 1's background; no WAVE banner |
| `10-fission.html` | Today's green chamber as a reactor, green cannon, the hold / tap zones; round 1's beam, miss mark and atoms |
| `11-finishes.html` | All twenty finishes side by side (each built in its game's page from its own hero object) |

## Finishes

Each game ends in its own world, from its own hero object, with no banner over play; then the RUN BANKED band (today's,
lit) with the counts rising, a small gold line above the title on a win.

| Game | Win | Loss |
| --- | --- | --- |
| Hover | The craft boosts up and out of the top | It clips a pylon's cap, sparks out and drops |
| Breaker | The ball bursts the last (gold) brick | The ball falls past the paddle, which dims |
| Pinball | The table lights gold from the flippers up | The ball drains; the table goes dark row by row |
| Blockzone | Light sweeps down the well; the low stack glints | Tops out; the well greys from the top |
| Rally | The last return blazes into the gold target | The return skips past your paddle; the court dims |
| Tempo | A gold final chord across all five lanes | The highway winds down, sinking in pitch |
| Meteor | The comet streaks out over the field's edge | It hits a rock and shatters |
| Spacewalk | Lands in a bay; the dock lights gold | Clipped by a ship, tumbles away into space |
| Wavefront | The mothership's core opens and it bursts | The hero ship explodes on its last life |
| Fission | The last atom splits; the chamber calms | An atom hits the cannon; the chamber flashes red |

## Would need a new stamp

Display-only changes need none. These change play or hit boxes, so each needs its game's next stamp:

- Hover: craft radius 11 → 13.5 to reach 8 % width (the zoom itself is display only).
- Breaker: the smooth paddle angle and the lower paddle line.
- Pinball: only if the core pays table goals instead of points (as HUD counts, none). Round 3 draws the middle
  bumpers at 21 px against today's 17 px hit radius: either they grow in the same stamp, or they are drawn at 17 px.
- Rally: placement scoring (corners, pads, target, streak; the corner target pads signed off in round 4), the bigger targets and, if its hit box grows with it, the
  bigger ball (radius 3 → 12), all in one new rallyRev.
- **Spacewalk: the docking bays as a scoring rule (new, Joe's round-2 pick): a crossing scores only when the astronaut
  lands inside a bay; landing on the dock between bays doesn't count.** Also the rides, the crossing-time bonus,
  dropping close calls and no-stop, and the astronaut radius 16 → 20: one new crossRev, every crossing proved
  passable and every bay reachable again.
- Wavefront: bigger ships and the full-width formation (the bigger hero drawing is display only unless its hit box
  grows).
- Fission: cannon hit box half-width 12 → 17 and the bigger atoms.

Display only: Blockzone, Tempo, Meteor, all finishes, all lighting.

## Interpretations

- Rally "3D court B": the 3D neon court (round 1 called it direction A). Today's Rally has no rival paddle, so none is
  drawn; the win finish is the ball into the gold target.
- Tempo "direction B's blocks": B's straight key blocks under the line, with today's ring keys on them.
- Wavefront: today's ship art at round 1's hero size and spacing, on round 1's background.
- Meteor: Joe kept round 1's colours, rocks and stars; round 3 puts them on today's unzoomed pixel board.

## Open points for Joe

- None new. Round 2's two are settled: Blockzone uses square cells in a centred well, and Meteor shows the whole board
  (no zoom, so no edge arrow).

## Checks and screenshots

`bun scripts/retro-redesign/shots.ts [page …]` loads every page in headless Chromium and fails on a page or console
error, any request that leaves the folder, DOM text under 10 px, "…" or ellipsis cuts, and sideways overflow. It writes
`screenshots/retro-redesign/round-5/` (the game frames first, then the review pages, which show them):

- `00-index-review.png`, `NN-<game>-review.png`, `11-finishes-review.png`: each page's review layout.
- `NN-<game>-today-vs-upgrade.png`: today | upgrade, 390 × 844 each.
- `NN-<game>-upgrade-375x667.png`, `-390x844.png`: the upgrade alone.
- `NN-<game>-win.png`, `NN-<game>-loss.png`: the finish moments (390 × 844).
- `00-run-banked-win.png`, `00-run-banked-loss.png`: the RUN BANKED band.
- `09-wavefront-closeup.png`, `10-fission-closeup.png`: the hero ship and cannon beside today's (round 5).

Round 1's pictures stay in `screenshots/retro-redesign/` rounds 2–4 in `screenshots/retro-redesign/round-2/`,
`round-3/` and `round-4/`, for reference.
