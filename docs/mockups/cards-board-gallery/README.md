# Cards & Board redesign gallery (mockups only, Dec 2026)

**Signed off by Joe, 14 Dec 2026.** Build reference: Free Cell, Summit and Five Hands as shown in round 3
(`screenshots/cards-board-gallery/round-3/`); Mahjong as shown in round 4 (`screenshots/cards-board-gallery/round-4/`:
Normal fitted to the stack's real outline; Easy, Expert and the finishes as round 3).

Open `index.html` in a browser (add `?size=375x667` or `?size=390x844`). Each game page shows today's live screen
beside the redesign, then an in-world win and loss finish, each before RUN BANKED. Nothing under `src/` or
`supabase/` changed.

- Art in `assets/` is copied from `public/cards-board/` (the green felt is the real baize, recoloured by a CSS filter);
  the font is Archivo from `public/fonts/` (OFL). Nothing loads from the network.
- Today's frames (`assets/today/`) are practice rounds at Normal from the live app on the local server-fn harness.
- The pages are built from `source/` (`python3 docs/mockups/cards-board-gallery/source/build.py`; CSS and JS inline).
- `bun scripts/shots/cards-board-redesign-gallery.mjs [pages…] [--no-shots]` loads every page in headless Chromium at
  both sizes, fails on any error, network request, text under 10 px, "…" or cut text, and writes the frames to
  `screenshots/cards-board-gallery/` (round 1) or, with `--out=round-2`, `screenshots/cards-board-gallery/round-2/`.

## Round 2 (Joe's review of round 1)

Start from today's game and upgrade it. Agreed for all four: the green felt, wood rail and lamp light.

- Free Cell and Five Hands: as round 1 (Five Hands' columns glow with TAP and never show a score before the tap).
- Summit: the run is a slim figure above the stock; the peaks grow into the space it frees (on 390 × 844 the cards
  are half as big again as today's). The win brings the real peak cards back face up and lights them one by one,
  each peak bottom to top. The loss is unchanged.
- Mahjong: a phone-sized classic Turtle (a stepped shell five tiles wide, a wing tile out on each side, a single top
  tile) at Easy 56, Normal 72 and Expert 88, with thicker tile edges. Win (the last pair bursts) and loss (stuck tiles
  dim, a missed pair shown) as round 1. **The Turtle is a new layout, so it needs a new `mahjongRev`** (new places,
  new backwards-built deals and their proofs); scoring is unchanged.

## Round 3 (Joe's review of round 2)

Free Cell and Summit are signed off. Frames in `screenshots/cards-board-gallery/round-3/`; one dark picture sheet a game
(`sheet-<game>.png`: TODAY at 390 × 844 on the left, round 3 beside it, then one 375 × 667 shot), drawn from
`sheet.html?game=…` by `bun scripts/shots/cards-board-gallery-sheets.mjs` after
`bun scripts/shots/cards-board-redesign-gallery.mjs --out=round-3`.

- Free Cell: the loss toast ("Need a free cell to move 2 cards") sits centred over the columns, the whole line shown
  (in round 2 the first column's cards covered its start).
- Summit: unchanged from round 2.
- Mahjong: the Turtle is six columns, today's width, so it fills the felt at every level with today's tile size
  (57–58 px on 390 × 844, 46–47 px on 375 × 667). Eight rows at every level: a head and tail row three wide, a shell
  five wide set half a tile in, a four-wide waist with a wing tile out at full width on each side, and the layers
  stepping in to a single top tile. Easy 56 (four layers), Normal 72 (five), Expert 88 (six). **Still needs a new
  `mahjongRev`.** The 3D edges, the lighting and the missed-pair loss are kept.
- Five Hands: one score on screen, the header's (the hand points times the level's multiplier). The POINTS pill is gone,
  and on RUN BANKED the marquee's Score replaces the header's figure; the multiplier is explained there only. The win
  keeps every card face up and lights each row in turn with its hand name and points, then the picked column, then RUN
  BANKED. Hand names on the rows, the glowing columns before the pick and no column score before the tap are kept.

## Round 4 (Joe's review of round 3; Mahjong only)

Free Cell, Summit and Five Hands are signed off as shown in round 3 and unchanged. Frames in
`screenshots/cards-board-gallery/round-4/`, sheet `sheet-mahjong.png` (TODAY on the left, round 4 beside it, a row at
390 × 844 and a row at 375 × 667; `bun scripts/shots/cards-board-gallery-sheets.mjs --round=4`).

- Normal (72) is sized to the stack's real outline (each tile's body and depth, the upper layers lifted up and left,
  2 px from each felt edge) rather than a box reserving every layer's lift on every side, and the play frame keeps its
  wing tiles on (round 3 had taken them off, so the stack there was only the five-wide shell). On 390 × 844 its tiles
  grow from 57 to 61 px (+7 %) and the stack spans 98 % of the felt's width.
- On 375 × 667 the eight rows bind on height: Normal's tiles grow from 46 to 48 px and the stack spans 80 % of the
  felt's width, with nothing cut off. Filling the width there would need about 59 px tiles, which the eight rows can't
  fit above the buttons (today's board at that size is height-bound too, at about 47 px).
- Easy, Expert, the tile art, the win burst and the missed-pair loss are as round 3 (the Normal frames' tiles are the new
  size). Still needs a new `mahjongRev`.
