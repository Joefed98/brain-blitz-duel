# Cards & Board redesign gallery (mockups only, Dec 2026)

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
