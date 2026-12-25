# Rooms, TV pairing, no clock and welcome: mockups

Pictures only, 25 December 2026. Not app code, and never merged. Open `index.html` for the gallery: round 2 first, round 1 kept at the end, with my pick for each and every assumption.

| Screen | Where it stands |
|---|---|
| Choosing the kind of room | **Passed by Joe: A, three pictures**, as drawn in round 1 |
| Connect a TV | Round 2: three mixes of A and B. My pick is mix 1, the Captain turns round |
| Practice with no clock | Round 2: B's page, C's lights and pale look, from the press to the end |
| First-time welcome | Round 2: puzzle or arcade first, a five-second tutorial, the name after the result. My pick is choice 3 with tutorial 2 |

**Waiting for Joe's picks on the last three.**

No clock as drawn changes four of Joe's 16 decisions in PR 933; the other twelve stand:

- 4: two buttons in place of a Timed / No clock switch
- 5: nothing to default to or remember
- 6: no ring at all in place of the still grey one
- 10: Show answer is a button in the header, not in the ⋮ menu. It is still asked once

- `frames/`: every picture. `r2-` is round 2. Phones at 375 × 667 and 390 × 844 (drawn at 2x), TV at 1920 × 1080.
- `source/`: the pages the pictures were rendered from. `render.mjs` draws them in Chromium and measures text size, tap targets, cut text and anything off screen; `gallery.mjs` writes `index.html`. The app screenshots and art they sit on were captured from the batch branch and aren't stored here.
