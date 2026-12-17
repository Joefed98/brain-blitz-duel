# Pattern galleries (mockups only)

December 2026. Eight Pattern games, each at Easy, Normal, Hard and Expert, then an in-world **win** and **loss**
finish. Nothing under `src/` or `supabase/` changed and `bun.lock` is untouched; these pages are design proposals.
Gradient and Turntable are retired and left out.

- **Open:** `index.html` (all eight, phones at 375×667 shown at 62 %), or one game: `gridlock.html`,
  `tessellate.html`, `pipeline.html`, `chroma.html`, `skid.html`, `heave.html`, `lightbender.html`, `topsy.html`.
  Serve the folder (`python3 -m http.server 8123` here) rather than opening the files, so the fonts load.
  `index.html?solo=1&game=topsy&state=normal` draws one phone filling the window (Topsy-Turvy's swipe works there,
  and on a computer the arrow keys).
- **Everything is local:** the `--jz-*` tokens (`assets/tokens.css`, a copy of `src/design/tokens.css` with the font
  paths made relative) and Archivo (`assets/fonts/`, OFL). The script fails on any request leaving the page's server.
- **Pictures:** `screenshots/pattern-galleries/<game>-<state>-<375x667|390x844>.png` (device scale 2) and
  `gallery-overview.png`. Redraw with `node docs/mockups/pattern-galleries/shots.mjs` while the folder is served;
  it fails on a page error, an outside request or a square under 44 px.
- **Boards are illustrative**, generated or hand-made for the pictures, not proved by the games' solvers.


## Round 4 (Joe's verdict on round 3): size and position only

**Signed off by Joe, 14 Dec 2026.** All eight games are approved as shown in round 4; this PR stays a draft as the build
reference. **Heave's pusher: Option 1, today's worker redrawn** (not Captain Joulz).

`round-4/index.html`. Every look, finish and control is exactly round 3's (the files are round 3's; only the sizing in
`round-4/assets/kit4.js` and Heave's close-up are new). Round 3 shrank the Easy and Normal boards to Expert's square
size; round 4 puts the width back:

- **Normal and Expert fill the width:** 10 px each side (today has 12), so every board is at least as large as today's:
  368–370 px at 390×844 (today 366) and 353–355 px at 375×667 (today 351). The one exception is Pipeline Expert at
  375×667: its 8×11 board is limited by the height, so it is 351 px, the same as today's.
- **Easy is 84 % of the width** (326–328 px at 390×844, 314–315 px at 375×667), so it is never a small island.
  Round 3's Easy boards were 231 (Pipeline), 246 (Chroma Lines) and 268 px (Skid) at 390×844.
- **Every board is centred** between the header and the controls: measured from the figure to the board's drawn edge
  and from the board to the first visible button, the two gaps are within 6 px in every game and state. **Heave** sits 113 px below the figure and 119 px above its arrows at 390×844 (33 / 39 at
  375×667), at today's 9×9.
- **Heave's pushers close up:** the top of Heave's sheet and `heave-pushers.png` show three crops: today's app sprite
  (the worker, `public/pattern-art/push/worker-u.webp`, copied in), option 1 (today's worker redrawn, as in round 3)
  and option 2 (Captain Joulz). Each is drawn at 96 px squares pushing a crate toward its mark. Joe picks one.
- The finishes are unchanged; the sheets still show their frames, now on the slightly larger boards.

Pictures: `screenshots/pattern-galleries/round-4/<game>.png` (one sheet per game: today | round 4 at Easy, Normal and
Expert on 390×844, the win and loss frames, today | round 4 at Normal on 375×667; Heave's opens with the pusher
close-up) and `heave-pushers.png`. Redraw with `node docs/mockups/pattern-galleries/round-4/shots.mjs`. It fails on a
Normal or Expert board narrower than today's, an Easy board under 80 % of the width, and everything round 3's script
checked.


## Round 3 (Joe's verdict on round 2)

`round-3/index.html` (serve this folder; `round-3/index.html?game=heave` for one game). Built on round 2's look,
except where Joe asked for today's. What changed for every game:

- **Boards centred and growing with the level.** Each game now uses one square size at every level, set by its Expert
  board (`round-3/assets/kit3.js`). Easy is smaller and Expert the largest, and each sits centred between the header and
  the controls (the gap above and below are within 6 px at both sizes). This trades round 2's "every level fills the width" for
  Joe's "grows up and down": Easy and Normal can now be narrower than today's, and Expert is still at least today's
  width. Heave (9×9), Lightbender (10×10) and Topsy-Turvy (9×9) keep one grid at every level, as today does, so their
  boards stay one size, centred.
- **In-world finishes, no pills.** The small "Out!", "All lit" pills are gone (the kit ignores them and no game draws
  its own). Each finish is a 4 s loop shown as four frames in the pictures.

| Game | Round 3 | Win (frames) | Loss (frames) | New stamp |
|---|---|---|---|---|
| Gridlock | Today's car shapes (toy bodies, roofs, windows, lights, ribbed vans) in round 2's clean light; a deep metallic gold car with a sheen and glint | The gate lights green and the gold car drives out through it | The cars in its row outlined red, the rest dimmed, its hazards blinking | Yes (Expert 7×9, as round 2) |
| Tessellate | Today's glossy separate blocks on round 2's cream-and-brass board and big tray | The last pieces drop in one by one, then a light sweep | The empty squares glow red, shelf pieces greyed | No |
| Pipeline | Round 2's steel; the valve is a small handwheel in the source tile's free corner, so the pipe's shape always reads | Water spreads out from the source through the whole network | The water stops at the break: cap lit, drips, a puddle | No |
| Chroma Lines | As round 2 | The lines light one by one, both ends flaring | The open ends pulse, empty squares faintly red | Yes (bridges, one-way squares) |
| Skid | Today's cracked ice, cleaned up; teleports as glowing portal rings, each pair its own colour | The slide into the gold exit, which flares | The dotted last slide replays | No |
| Heave | Round 2's board with **two pushers for Joe to choose**: today's worker (hard hat, hi-vis vest) and Captain Joulz (gold cape, masked head) | The crates settle onto their marks one by one and glow home | The cornered crate crossed in red, its ring pulsing | Yes (Undo costs a move) |
| Lightbender | As round 2 | The beam lights all six gems in turn | The beam sparks against a wall; the missed gems ringed | No |
| Topsy-Turvy | Today's dark board, grey blocks, ring holes and glossy balls as a real 3D slab that leans back and tips toward the swipe; balls roll (a turning band) and slide. Swipe only on screen, arrows under Settings › Controls | The balls roll and drop into their holes, the rings flare | The board settles and the balls left out get red rings | No (input only) |

**New stamps after round 3:** the same as after round 2: Gridlock (Expert 7×9 lot), Chroma Lines (bridges and
one-way squares) and Heave (Undo costs a move). Topsy-Turvy's swipe is input only.

Pictures: `screenshots/pattern-galleries/round-3/<game>.png`, one sheet per game (device scale 2, dark): today | round 3
at Easy, Normal and Expert on 390×844, the win and loss as four frames each, and today | round 3 at Normal on 375×667.
Heave's sheet shows the levels and finishes twice, once per pusher. Redraw with
`node docs/mockups/pattern-galleries/round-3/shots.mjs` while this folder is served. It first checks every phone at both
sizes at three points of its loops. It fails on a page error, a console warning, an outside request, text under 10 px,
text cut with "…", or anything drawn past the screen's edge.

Notes for Joe:
- **Skid's portals:** round 2 drew today's teleports as gems; they are now portal rings (Normal one pink pair, Expert a
  pink and a teal pair, Easy none, as today).
- **Tessellate Expert:** the lifted piece pokes a third of a square above the board frame, as in round 2.
- **Topsy-Turvy:** the mockup plays (swipe or arrow keys, Undo, Reset) at `round-3/index.html?solo=1&game=topsy&state=normal`.
- Boards, pars and counts are still illustrative, not proved by the solvers.


## Round 2 (Joe's review of round 1)

`round-2/index.html` (serve this folder; `round-2/index.html?game=heave` for one game). Each game now **starts from
today's game and upgrades it**; round 1's look is kept only where Joe agreed it. What every game follows in round 2:

- **Today's category gradient** behind every puzzle (the `[data-puzzle-play] > .screen-background` of
  `src/polish-layout/game-frame.css`, Pattern accent), drawn by `round-2/assets/kit2.js`.
- **Boards centred and filling the width, never narrower than today's** (366 px at 390×844, 351 px at 375×667, 329 px
  for Skid Expert at 375×667, measured in the December audit, PR 704). Round 1's 44 px floor and 7-column limit are
  dropped: every game is back at today's level sizes unless Joe agreed otherwise (Gridlock, Chroma Lines). The picture
  script fails on a board narrower than today's; every board in the pictures is exactly today's width.
- **One figure in one place:** moves against par only in the big figure; today's Moves / Par chips are gone.
  Tall boards at 375×667 take a lower figure row (48 px) so the board keeps its width.
- **Kept from round 1 everywhere:** the big moves-vs-par figure, Undo and Reset, the win and loss finishes.
- **Today on the left:** every picture is today (a frame from the audit's contact sheet, scaled up, so it is soft)
  beside the upgrade. Win and loss pair with today's Expert, since today has no finish.

| Game | Round 2 | Sizes (Easy, Normal, Expert) | New stamp | Cost |
|---|---|---|---|---|
| Gridlock | Agreed look: today's grey frame (lit, bevelled), lanes behind the cars, the polished gold car | 6×6, 7×7, **7×9** | **Yes**, Expert's 7×9 lot (Joe's "agreed" read as keeping round 1's taller lots) | S art, L lots |
| Tessellate | Today's cream board and brass studs lit, glossy pieces, today's big tray shelf; "gaps left" loss | 5×5, 6×6, 8×8 (today's) | No | M |
| Pipeline | Today's grey steel and fittings, lit; joined pipes stay steel with water in a lit channel; water-flow win | 5×5, 7×7, 8×11 (today's) | No | M |
| Chroma Lines | Today's glossy balls with round 1's ring at the end ball; bridges and one-way squares as mocked | 6×6, 9×9, 9×13 (today's) | **Yes** (bridges, one-ways) | L |
| Skid | Today's ice, stone blocks, boxes and gems, lit better; dotted "last slide" loss | 8×8, 12×12, 11×13 (today's) | No | S–M |
| Heave | Today's brick walls and cream floor with depth; wooden crates, gold rings on home, "Stuck for good", Undo "+1 move" | 9×9 (today's), 3 / 5 / 7 crates | **Yes** (Undo costs a move) | M |
| Lightbender | Today's purple and brick board, full width; brighter beam; "Beam ends here" loss | 10×10 (today's) | No | S–M |
| Topsy-Turvy | Today's dark board, grey blocks and coloured holes as a 3D slab that tips; swipe only, arrow pad removed (arrows under Settings › Controls, keys on a computer) | 9×9 (today's) | **No**, input only | S + M |

**New stamps after round 2:** Gridlock (Expert 7×9 lot), Chroma Lines (bridges and one-way squares) and Heave (Undo
costs a move). Round 1's stamps for Skid, Lightbender, Pipeline and Tessellate are gone: they are back at today's sizes.

Notes for Joe:
- **Gridlock "10% wider":** today's lot already fills the screen less 12 px each side, so the board can't be 10% wider
  than today's within the frame. Round 2's lot is today's full width with a thinner frame (4% wider than round 1's lot,
  11% on Expert at 375×667). Going further means narrowing the screen's side margins.
- **Tessellate:** on 375×667 Expert the shelf's pieces are drawn smaller than today's, because the board keeps today's
  width and the figure sits above it.
- **Chroma Lines Expert at 375×667:** Undo and Reset sit either side of the figure; that is the only way the 9×13 board
  keeps today's 351 px width.
- **Skid:** today's gems and boxes are kept as asked, though `slideRev 3` deals boards without gems.
- Boards, pars and counts are illustrative, not proved by the solvers.

Pictures: `screenshots/pattern-galleries/round-2/<game>-<easy|normal|expert|win|loss>-<375x667|390x844>.png` (today |
upgrade, device scale 2) and `<game>-gallery.png` (today's Easy, Normal, Expert on the left, the upgrade's five beside
them, both sizes). Redraw with `node docs/mockups/pattern-galleries/round-2/shots.mjs` while this folder is served; it
fails on a page error, a console warning, an outside request, a board narrower than today's, text under 10 px, text cut
with "…" or anything past the screen's edge. Files: `round-2/assets/kit2.js` (the round-2 phone), `gallery2.js` (the
pages), `r2.css`, `assets/today/` (the audit frames), `round-2/games/<game>.js`.

## Round 1

The rest of this page is round 1, kept for reference; where it differs from the table above, round 2 wins.

## The rules every game follows

- **The board is centred** between the figure and the controls, so as the level rises it grows up *and* down from
  the same middle (compare the four level phones of any game).
- **Squares at least 44 px.** On a 375 px phone that allows **at most 7 columns** (7 × 44 = 308 px plus the frame), so
  the harder levels grow by **rows** (7×8, 7×9). This is the biggest consequence of the brief: Chroma Lines (9×9 today),
  Heave (9×9), Lightbender (10×10) and Skid (12×12) have to shrink to 7 columns or fewer, which means new boards and a
  new stamp for each (sizes from `docs/design/game-reviews/pattern.md`). Every picture was measured: the smallest
  square drawn is 44 px (Tessellate and Topsy-Turvy Expert at 375×667; Topsy-Turvy's tray is then foreshortened a little by its tilt).
- **One big figure in one place:** MOVES against PAR under the header, white under par, gold at par, red over.
  Every game says "moves" (lines, turns and tilts all count as moves) so the figure reads the same everywhere.
- **Lit, physical materials**: painted and glazed cars, acrylic, brushed steel and brass, glass, ice, stone, wood,
  anodised metal, felt; one light from above, real drop shadows and sunk sockets.
- **In-world finishes, no banners over play:** at most a small juice word ("Out!", "Leak", "Stuck for good") beside
  the board. Each finish loops every 4 s in the gallery; reduced motion shows its last frame.

## Per game

Cost is rough build effort for one person who knows the code: **S** about a day, **M** 2–4 days, **L** a week or
more (a new stamp, a new proved bank and its checks usually make it L).

### 1. Gridlock

- **Pick:** a lit car park. Every car painted and glazed (cabin glass, roof highlight, head and tail lights); the gold
  car **polished metal**: a five-stop gold gradient, a sheen that runs across it, a warm pool of light under it and a
  crest on the bonnet, so it can't be read as a yellow car. Sizes 6×6, 7×7, **7×8, 7×9**: Hard and Expert are bigger
  as asked, by rows, because an 8-wide lot would drop squares under 44 px.
- **Win:** the row clears and the gold car drives out through the gate; the gate lamps turn green.
  **Loss:** time runs out with the cars still in the gold car's row outlined red and marked; the rest dim.
- **New stamp:** yes, for Hard and Expert. Today Easy is 6×6 and the others 7×7 (`unblockLevelsBank.server.ts`), and
  `unblock.ts` takes one size for both sides; a 7×8 lot needs columns and rows apart, and new proved banks.
- **Cost:** gold car and lot art **S**; taller lots with their banks and checks **L**.

### 2. Tessellate

- **Pick:** pieces as lit acrylic blocks (one gradient a piece, bright top edge, shaded foot, soft shadow), sunk sockets,
  stone studs for blocked squares, neighbouring pieces always in different colours. The piece under the finger lifts
  with a deeper shadow and its landing squares dashed. The tray sits in the controls so the board stays centred.
  Sizes 5×5, 6×6, 7×7, 7×8.
- **Win:** the pieces press in one after another, then a light sweeps across the board.
  **Loss:** every empty square outlined red; the unused pieces greyed in the tray.
- **New stamp:** no for the look. Only if the level sizes change from today's.
- **Cost:** **M** (piece rendering and the tray layout).

### 3. Pipeline

- **Pick:** brushed-steel pipes with brass flanges and a glass slot down each pipe, so the water can be seen in the run
  that's joined, which also shows the open ends live (asked for in the game review). The source sits above the board
  and the drain below, so the route uses the phone's height. Sizes 5×5, 6×6, 7×7, 7×8.
- **Win:** water runs the whole route and out of the drain, which glows.
  **Loss:** the flow stops at the break, which is ringed red; water drips and pools under the open end.
- **New stamp:** only if the source and drain move from where today's boards put them, or for Expert's 7×8.
- **Cost:** **M** for the art and the live water; **L** with a new board shape.

### 4. Chroma Lines (option B)

- **Pick:** option B, two new squares, from Normal up (Easy keeps the plain game).
  - **Bridge:** a raised steel deck with rails along two sides and dark tunnel mouths on the other two. One line rides
    over (along the rails), one runs under (through the tunnels); the under line is drawn below the deck. It is the
    only square two lines may share.
  - **One-way:** an engraved plate with a double chevron. The line must pass straight through it the way the chevrons
    point; it lights in the line's colour when used right. For a direction to exist, each pair has a **bright start
    dot** and a **ringed end dot**, and lines run from the first to the second.
  - Both are shown alone in the gallery's legend, and on Normal (6×6: one bridge, two one-ways), Hard (7×7) and
    Expert (7×9: two bridges, two one-ways).
- **Win:** every line glows, one after another. **Loss:** the ends of the lines not joined pulse.
- **New stamp:** yes: new square types, the start/end distinction, new generator and solver rules, a new bank, and
  boards of at most 7 columns.
- **Cost:** **L** (the solver must prove one solution with bridges and directions).

### 5. Skid

- **Pick:** a real rink: lit ice with a sheen and skate scratches, snow-capped boulders, a polished red stone with its
  reflection, a gold-rimmed hole for the goal, skate marks for the slides made. **Expert has bigger squares:** it drops
  to 6 columns (51 px squares at 375×667, Hard's are 46) and gets harder from a longer route. Sizes 6×6, 6×7, 7×8, 6×8.
- **Win:** the final slide into the hole, which flares gold. **Loss:** the last slide replays on a loop, past the line it
  needed, with ghost stones behind it.
- **New stamp:** yes (today 12×12, too many columns for 44 px).
- **Cost:** **L** (new banks; the art itself is S–M).

### 6. Heave (options A + B)

- **Pick:** a warehouse with height: raised stone walls, a plank floor, wooden crates with steel corners, brass target
  plates; a crate on its plate glows gold and shows a tick.
  - **A, undo costs a move:** the Undo button says **"+1 move"** and the figure counts it.
  - **B, stuck for good:** the moment a crate is pushed into a corner it can never leave (off a plate), it gets an amber
    dashed ring, a "!" and the words "Stuck for good" (Expert picture). Today the `push.stuck` sound slot already waits
    for this hint (`docs/sound-cues/pattern.md`).
  - Sizes 6×6, 7×7, 7×8, 7×9.
- **Win:** each crate lifts and settles onto its plate with a gold ring. **Loss:** the dead crate turns red and is
  crossed out.
- **New stamp:** **A yes** (the move count and par change: today Undo gives the push back). **B no**, presentation
  only (corner test as drawn here; wall-line deadlocks are a later step). Smaller boards (today 9×9) also need one.
- **Cost:** A **M** (stamp, grading, checks); B **S** for corners; new boards **L**.

### 7. Lightbender

- **Pick:** an anodised optics bench: mirrors as silver plates on brass turntables, crystal targets dark until the
  beam passes through, bombs as today's hazard, the beam a cyan glow round a white core. Input as today: tap a square
  to place a mirror, again to turn it, again to clear. Sizes 5×5, 6×6, 7×7, 7×8. Today's splitter and one-sided gems
  are left out of the pictures; they would take the same materials.
- **Win:** the beam draws out from the emitter and each crystal lights as the beam reaches it.
  **Loss:** the beam's end sparks inside a red ring; the crystals it missed are ringed dashed.
- **New stamp:** yes, for boards of at most 7 columns (today 10×10). The look alone needs none.
- **Cost:** art **M**; boards **L**.

### 8. Topsy-Turvy

- **How today's game takes input (checked first):** `TopsyStage` in `src/components/puzzles/pattern/topsyBoard.tsx`
  takes the shared four-arrow `ArrowPad` (with `modeSwitch={false}`, so no swipe pad either) and, on a computer, the
  arrow keys through `useGameKeys`. There is **no swipe** on the board, as Joe confirmed. (The shared `useSwipe` in
  `GridDrag.tsx` exists and Skid and Heave use it; Topsy-Turvy doesn't.)
- **Pick:** a wooden tray on green felt, drawn in 3D with a real edge, that **visibly tips** the way you swipe and rolls
  the balls (each ball has a turning band, so it reads as rolling and sliding, and casts its own shadow). **New:** a
  swipe anywhere on the board tips it in that direction; the arrow pad stays as the fallback and the keys still work.
  A one-time swipe hint shows on the first board. Balls per level as today: 3 on Easy, 4, 4, 8 on Expert; "Board n of
  m" under the pad. Sizes 5×5, 6×6, 7×7, 7×8. The gallery's phones are playable (a stand-in of the tilt rule).
- **Win:** the board tips and the balls drop into their cups, which flash. **Loss:** the balls left on the board ringed.
- **New stamp:** no. Swipe is input only (each swipe sends the same tilt as an arrow), and the 3D tray is presentation.
- **Cost:** swipe **S** (reuse `useSwipe` on the board); the 3D tray and rolling **M**.

## Summary

| Game | Pick | New stamp | Cost |
|---|---|---|---|
| Gridlock | Polished-metal gold car; taller lots at Hard/Expert | Yes (7×8, 7×9 lots) | S art, L lots |
| Tessellate | Lit acrylic pieces, tray in the controls | No | M |
| Pipeline | Steel pipes with visible water, source top, drain bottom | Only with a new board shape | M (L with boards) |
| Chroma Lines | Option B: bridges and one-way squares | Yes | L |
| Skid | Real ice; Expert 6 columns with bigger squares | Yes (12×12 today) | L |
| Heave | A: undo +1 move; B: stuck-for-good warning | A yes, B no | M + S (L with boards) |
| Lightbender | Optics bench, lit crystals | Yes for ≤ 7 columns | M art, L boards |
| Topsy-Turvy | 3D tray that tips; swipe to tilt, pad kept | No | S + M |

## Files

`index.html` and one page per game; `assets/kit.js` (phone frame, figure, SVG helpers), `assets/games-a.js`
(Gridlock, Tessellate, Pipeline, Chroma Lines), `assets/games-b.js` (Skid, Heave, Lightbender, Topsy-Turvy),
`assets/gallery.js` (the pages and the picks' captions), `assets/gallery.css`, `assets/anims.css` (the finishes),
`assets/tokens.css`, `assets/fonts/`, `shots.mjs` (the pictures).
