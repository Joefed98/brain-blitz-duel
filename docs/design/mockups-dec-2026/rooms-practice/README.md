# Rooms, TV pairing, no clock and welcome: mockups

Pictures only, 25 December 2026. Not app code, and never merged. Open `index.html` for the gallery: three directions (A, B, C) for each screen, my pick for each, and every assumption.

| Screen | Pick | Why |
|---|---|---|
| Choosing the kind of room | A, three pictures | You see where you'll be looking before you read a word |
| Connect a TV | A, the TV shows the code | Nobody types with a TV remote |
| Practice with no clock | C, the lights come up | Pale from start to end, so it never looks like a scored game. Changes decisions 4, 6 and 10 of PR 933 |
| First-time welcome | B, straight into the game | One screen, one tap |

**Waiting for Joe's picks.** Nothing here is agreed yet.

- `frames/`: every picture. Phones at 375 × 667 and 390 × 844 (drawn at 2x), TV at 1920 × 1080.
- `source/`: the pages the pictures were rendered from. `render.mjs` draws them in Chromium and measures text size, tap targets, cut text and anything off screen; `gallery.mjs` writes `index.html`. The app screenshots and art they sit on were captured from the batch branch and aren't stored here.
