# Rooms, TV pairing, no clock and welcome: mockups

Pictures only, 25 December 2026. Not app code, and never merged.

- **`BUILD-NOTES.md`: what Joe has decided**, what is still open, and which PR 933 decisions no clock changes. Start here.
- `index.html`: the gallery. The newest round is first, then what's settled, then the earlier rounds with every assumption.
- `frames/`: every picture. `r2-` is round 2, `r3-` is round 3 and `r4-` is the final set. Phones at 375 × 667 and 390 × 844 (drawn at 2x), TV at 1920 × 1080. `r3-we-5-sheet-*` are the whole welcome run on one sheet, and `r4-sheet-*` show before and now side by side.
- `source/`: the pages the pictures were rendered from. `render.mjs` draws them in Chromium and measures text size, tap targets, cut text and anything off screen; `sheet.mjs` makes the two run sheets; `final.mjs` makes the before and now sheets; `gallery.mjs` writes `index.html`. The app screenshots and art they sit on were captured from the batch branch and aren't stored here.
