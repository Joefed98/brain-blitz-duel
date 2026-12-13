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
