# Pattern galleries (mockups only)

December 2026, **round 2** (Joe's review of round 1). Eight Pattern games, each started from **today's game** and
upgraded, at Easy, Normal and Expert, then an in-world **win** and **loss** finish. Every picture shows **today on the
left** and the upgrade beside it. Nothing under `src/` or `supabase/` changed and `bun.lock` is untouched; these pages
are design proposals. Gradient and Turntable are retired and left out. Round 1 is in commit `6795da83` (its pictures
stay at the top of `screenshots/pattern-galleries/`).

- **Open:** `index.html` (all eight), or one game: `gridlock.html`, `tessellate.html`, `pipeline.html`, `chroma.html`,
  `skid.html`, `heave.html`, `lightbender.html`, `topsy.html`. Serve the folder (`python3 -m http.server 8123` here)
  rather than opening the files, so the fonts load. `index.html?solo=1&game=topsy&state=normal` draws one upgraded
  phone filling the window (Topsy-Turvy's swipe works there, and on a computer the arrow keys);
  `index.html?game=heave&sheet=1` draws one game's gallery image.
- **Today** is captured from the real app (`assets/today/<game>-<level>-<size>.webp`): the repo's dev server run
  offline (Supabase requests refused) at 375×667 and 390×844, device scale 2, a practice round at each level after
  Ready. Win and loss pair with today's Normal, which has no in-world finish.
- **Everything is local:** the `--jz-*` tokens (`assets/tokens.css`, a copy of `src/design/tokens.css` with the font
  paths made relative) and Archivo (`assets/fonts/`, OFL). The picture script fails on any request leaving the page's
  server.
- **Pictures:** `screenshots/pattern-galleries/round-2/<game>-<easy|normal|expert|win|loss>-<375x667|390x844>.png`
  (today | upgrade, device scale 2) and `round-2/<game>-gallery.png` (the game's five pairs, today on the left of
  each). Redraw with `node docs/mockups/pattern-galleries/shots.mjs` while the folder is served; the committed files
  were then reduced to 256 colours with Pillow (`Image.quantize`, median cut, dithered) to keep them near 25 MB.
- **Boards are illustrative**, generated or hand-made for the pictures at today's sizes, not proved by the games'
  solvers.

## The rules every game follows (round 2)

- **Start from today and upgrade it.** Today's frame (name bar, time bar, goal), today's board, pieces, colours and
  controls, lit: one light from above, bevels, real drop shadows, gloss. No new look unless Joe agreed it (the gold
  car, the Chroma Lines rings, the 3D Topsy-Turvy board).
- **The category gradient** behind every puzzle: today's stage gradient (`src/polish-layout/game-frame.css`: the
  Pattern colour 34 % into navy at the top, 20 % in the middle, the page colour at the foot, a soft glow from the top).
- **Boards centred and filling the width, never smaller than today's** (table below). To make room for the figure,
  the goal line shares the figure's row (today's goal line, folded in; a long goal is cut short as today's is when
  progress sits under it), and a tall board on the short phone (Chroma Lines and Skid Expert at 375×667) gets a
  smaller figure row (48 px) and buttons (44 px). Today's sizes are kept, so 10×10 boards have squares under 44 px on
  the 375 phone, as today (34–35 px).
- **One big figure, never shown twice:** moves against par in the same place in every game (white under par, gold at
  par, red over), labelled with the game's own unit (moves, turns, lines, slides, pushes, mirrors, tilts). Today's
  "Moves 0 · Par 17" chip row goes, since the figure replaces it; progress ("6 / 12 covered") sits once, under the goal.
- **Undo and Reset** on every game, as today's buttons.
- **In-world finishes**, no banners over play: at most a small juice word on a dark pill inside the board ("Out!",
  "Leak", "Stuck for good"). Each finish loops every 4 s in the gallery; reduced motion shows its last frame.

Board width in px, Easy / Normal / Expert (today's read from the captures to a few pixels, the upgrade's from the page):

| Game | 375×667 today | 375×667 upgrade | 390×844 today | 390×844 upgrade |
|---|---|---|---|---|
| Gridlock | 350 / 350 / 350 | 362 / 360 / 360 | 365 / 365 / 365 | 377 / 378 / 378 |
| Tessellate | 364 / 364 / 364 | 365 / 367 / 364 | 369 / 379 / 375 | 380 / 381 / 380 |
| Pipeline | 356 / 355 / 361 | 361 / 363 / 360 | 370 / 369 / 373 | 376 / 377 / 376 |
| Chroma Lines | 350 / 350 / 357 | 361 / 363 / **349** | 364 / 365 / 366 | 376 / 376 / 376 |
| Skid | 358 / 358 / 351 | 360 / 358 / 363 | 373 / 373 / 373 | 376 / 376 / 374 |
| Heave | 358 / 358 / 358 | 359 / 359 / 359 | 365 / 365 / 365 | 377 / 377 / 377 |
| Lightbender | 350 / 350 / 350 | 361 / 361 / 361 | 365 / 365 / 365 | 376 / 376 / 376 |
| Topsy-Turvy | 350 / 350 / 350 | 361 / 361 / 361 | 360 / 360 / 360 | 376 / 376 / 376 |

The one exception is **Chroma Lines Expert at 375×667**, 8 px (2 %) narrower than today: its 9×13 board is limited
by height, and today fits it by having no figure. Matching it would mean moving Undo and Reset into the figure row on
that phone, or a smaller figure there; Joe's call.

## Per game

Cost is rough build effort for one person who knows the code: **S** about a day, **M** 2–4 days, **L** a week or
more (a new stamp, a new proved bank and its checks usually make it L).

### 1. Gridlock (agreed)

- **Pick:** today's lot as agreed in round 1: today's grey frame (lit, bevelled), today's lane lines painted behind
  the cars, every car lit (roof sheen, glass, lamps, contact shadow), the gold car **polished metal** (five-stop gold,
  moving sheen, warm pool of light, crest). The board fills the width with its exit tab: 360 px at 375×667 (today
  350), 378 at 390×844 (today 365). A full 10 % over today's would run off the 375 phone; this is as wide as it goes.
  Sizes 6×6 and 7×7 as today; **Expert 7×9** (bigger, by rows, as agreed).
- **Win:** the gold car drives out through the gate; the gate lamp turns green ("Out!"). **Loss:** the cars still in
  its row outlined red ("2 in the way").
- **New stamp:** yes, for Expert's 7×9 lot (today `unblock.ts` takes one size for both sides, and Expert is 7×7).
- **Cost:** art **S**; the taller lot with its bank and checks **L**.

### 2. Tessellate

- **Pick:** today's cream board with brass studs, lit: bevelled cream squares under a light, polished brass studs
  that cast shadows, glossy pieces (a bright band, a lit top edge, a shaded foot). The piece under the finger lifts,
  its landing squares dashed. **Today's big tray shelf** stays (a lit shelf with the pieces on it), with Undo and Reset
  under it. Sizes 5×5, 7×7, 8×8 as today.
- **Win:** pieces press in, then a light sweeps the board ("Locked in"). **Loss:** today's "gaps left", every empty
  square outlined red, the unused pieces dimmed in the tray.
- **New stamp:** no (look only).
- **Cost:** **M**.

### 3. Pipeline

- **Pick:** iterated towards **real metal**: today's grey steel network, each pipe a lit cylinder (a bright line where
  the light falls, dark underneath), today's collars and hubs turned and lit, on today's dark plates; today's red valve
  wheel glossy. Water shows through a seam in every joined pipe, flowing out from the valve. Today's puzzle kept
  (every tile a pipe, all joined to the source). Sizes 5×5, 7×7, 8×11 as today.
- **Win:** the water runs out through the whole network from the valve ("Flowing"). **Loss:** the flow stops at the
  turned tile, ringed red, and drips from the open pipe ("Leak").
- **New stamp:** no (look only).
- **Cost:** **M** (the metal art **S**, the live water **M**).

### 4. Chroma Lines (option B)

- **Pick:** today's board at today's sizes (6×6, 9×9, 9×13), filling the width, no dead space. The ends are the agreed
  **hybrid**: today's glossy ball with its white mark at a line's start; the same ball, smaller, seated in round 1's
  coloured ring at its end, so every line has a direction. Lines as lit tubes.
  - **Bridge:** a raised steel deck with rails on two sides and tunnel mouths on the other two; one line rides over,
    one runs under. The only square two lines may share.
  - **One-way:** an engraved plate with a double chevron; the line passes straight through the way it points (ball to
    ringed ball), and the plate lights in the line's colour when used right.
  - Both are shown alone in the gallery's legend. Easy has neither; Normal one bridge and two one-ways; Expert two of
    each.
- **Win:** every line glows in turn ("All lit"). **Loss:** the unjoined ends pulse ("2 not joined").
- **New stamp:** yes (new square types, the start/end distinction, generator and solver rules, a new bank).
- **Cost:** **L** (the solver must prove one solution with bridges and directions); the hybrid ends alone **S**.

### 5. Skid

- **Pick:** today's board and objects at today's sizes (8×8, 12×12, 11×13), lit better: today's blue frosted ice with
  its cloudy mottling, white grid and skate scratches; today's dark granite blocks, now bevelled and casting shadows
  down the ice; today's holes, thin-ice squares, arrows and pink portal gems; a glossy blue ball with its reflection;
  the gold exit. Today's arrow pad (gold on navy), Undo and Reset.
- **Win:** the final slide into the gold exit, which flares ("Home!"). **Loss:** today's dotted "last slide" line, the
  slide replaying with ghosts behind the ball ("Last slide").
- **New stamp:** no (look only; round 1's 6-column boards are dropped).
- **Cost:** **S–M**.

### 6. Heave (options A + B)

- **Pick:** today's look, upgraded (round 1 went too far): today's brick walls, now lit with deep mortar and a shadow
  on the floor; today's cream floor as bevelled flagstones under a light; today's marks and gold crate and mark;
  wooden crates, lit; a crate home gets a **gold ring**. Today's 9×9 with 3, 5 and 7 crates, today's "Gold crate not
  yet" line and arrow pad (white on black).
  - **A, undo costs a move:** the Undo button carries a **"+1 move"** chip and the figure counts it.
  - **B, stuck for good:** a crate pushed into a corner it can never leave (off a mark) gets an amber ring, a "!" and
    "Stuck for good" (Expert picture). The `push.stuck` sound slot already waits for this hint.
- **Win:** each crate settles onto its mark with a gold ring ("All home"). **Loss:** the dead crate turns red and is
  crossed ("Stuck for good").
- **New stamp:** **A yes** (the push count and par change: today Undo gives the push back). **B no** (presentation;
  corners as drawn here, wall-line deadlocks later).
- **Cost:** A **M** (stamp, grading, checks); B **S**; the lit look **S**.

### 7. Lightbender

- **Pick:** today's purple bench and brick palette at today's full width (10×10 at every level), lit: bricks that
  shadow the board, bombs with a lit fuse, today's silver gems that light cyan-white as the beam passes, mirrors in
  silver on gold-ringed squares. **The beam is brighter:** a wide magenta glow round a white-hot core. Today's
  controls (mirror and splitter picker, FIRE, Undo, shots left).
- **Win:** the beam draws out and each gem lights as it reaches it ("All six lit"). **Loss:** "Beam ends here": the
  end sparks inside a pulsing ring; the gems it missed are ringed dashed.
- **New stamp:** no (look only; round 1's 7-column boards are dropped).
- **Cost:** **M**.

### 8. Topsy-Turvy

- **How today's game takes input (checked):** `TopsyStage` in `src/components/puzzles/pattern/topsyBoard.tsx` takes
  the shared four-arrow `ArrowPad` (`modeSwitch={false}`) and, on a computer, the arrow keys through `useGameKeys`.
  There is **no swipe** on the board, as Joe confirmed. (`useSwipe` in `GridDrag.tsx` exists; Skid and Heave use it.)
- **Pick:** today's dark board, grey blocks and coloured holes, in 3D: a slab with real edges that **tips toward the
  swipe**, raised blocks, glossy balls that roll (a turning band) and slide. The holes are scattered as today's.
  **Swipe only on screen:** the arrow buttons are gone and the board takes their space (a one-line hint, "Swipe the
  board to tip it · 6 tilts left", replaces them, with a one-time swipe trail on the first board). The board is
  limited by the width (10 columns), so it grows to the full width and sits centred in the freed height. The arrows
  stay an option under **Settings → Game controls → Direction controls**, which today offers Arrows and Joystick for
  arrow games: Topsy-Turvy would add Swipe there as its default. A computer uses the arrow keys. Sizes 10×9, 10×10,
  10×10 as today; "Board 1 of 3" under the goal.
- **Win:** the board tips and the balls drop into their holes ("All home"). **Loss:** the balls left out ringed
  ("1 left out").
- **New stamp:** **no: input only.** A swipe sends the same tilt as an arrow; the 3D board is presentation.
- **Cost:** swipe and the setting **S**; the 3D board and rolling **M**.

## Stamp list (round 2)

| Game | Pick | New stamp | Cost |
|---|---|---|---|
| Gridlock | Lit lot, gold metal car, full width, Expert 7×9 | **Yes**, Expert's 7×9 lot only | S art, L lot |
| Tessellate | Today's cream and brass, lit; glossy pieces; big tray | No | M |
| Pipeline | Today's steel as real lit metal; water flow | No | M |
| Chroma Lines | Option B; hybrid ball and ring ends; today's sizes | **Yes**, bridges and one-ways | L |
| Skid | Today's ice and stones, lit; dotted last slide | No | S–M |
| Heave | Today's bricks and floor, lit; A undo +1 move; B stuck warning | **A yes**, B no | M + S |
| Lightbender | Today's purple and bricks, brighter beam | No | M |
| Topsy-Turvy | Today's board in 3D, tipping; swipe only on screen | No (input only) | S + M |

Changes from round 1's list: Skid, Lightbender and Pipeline no longer need a stamp (today's sizes are kept, so no
7-column boards), Heave's smaller boards are dropped (only A needs one), and Gridlock's stamp is for Expert's 7×9 lot
alone. Tessellate and Topsy-Turvy stay without one.

## Files

`index.html` and one page per game; `assets/kit.js` (phone frame, figure, SVG helpers), `assets/games-a.js`
(Gridlock, Tessellate, Pipeline, Chroma Lines), `assets/games-b.js` (Skid, Heave, Lightbender, Topsy-Turvy),
`assets/gallery.js` (the pages, the today | upgrade pairs and the picks' captions), `assets/gallery.css`,
`assets/anims.css` (the finishes), `assets/today/` (today's captures), `assets/tokens.css`, `assets/fonts/`,
`shots.mjs` (the pictures).
