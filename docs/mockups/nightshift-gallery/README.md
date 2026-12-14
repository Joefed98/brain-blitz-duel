# Night Shift: gallery round 1 (mockups only)

Night Shift brought up to the arcade art standard set by the Action gallery (draft PR #712). This is Joe's one gallery round after the first half (draft PR #710). The sim, the rules and the proof are unchanged. Nothing here is wired into the app.

Open `index.html` from disk. It needs no network.

## What changed from today

- **The floor fills the screen.** The 12 × 19 floor spans the full width and runs from a slim 40 px HUD down to a 14 px foot.
  - Tiles are 32.5 × 38.3 px at 390 × 844, and 31.3 × 29.0 px at 375 × 667.
  - Today's grid is 32 px square in a 390 × 720 world, anchored at the top. At 390 × 844 that leaves a fifth of the screen empty below it.
- **The player is 9 % of the screen's width:** 35.1 px at 390 and 33.8 px at 375, inside the 8–10 % rule. He is a hooded runner in obsidian, with gold trim and a cyan visor. The guards are drawn a touch smaller.
- **The background is lit in layers:**
  - a slab floor with seams and scuffs;
  - cast shadows;
  - walls with lit tops and dark front faces;
  - crates with lit lids;
  - moonlight through the top windows;
  - a darkness layer with holes for the lights;
  - a vignette.
- **The torch beams are readable.** They are warm amber, drawn only on the tiles the sim lights (`nsLitTiles`), with a hatch and an edge line, so what you see is exactly what can see you. Amber is used for nothing else.
- **The HUD is slim.** One row of pills shows Floor n/3, the battery cell, and Unseen with a pip for each floor cleared unseen (or "Seen ×n"). The score and the clock stay in the header.
- **There are no banners over play.**
  - Today's SPOTTED is shown in the world instead: a "!" over the guard, a red line to where you stood, your ghost, a dotted line back to the start, a cold ring while you're held, and a thin red pulse round the floor.
  - Today's ALL CLEAR becomes the win finish below.
- **The finishes happen in the world, then the RUN BANKED card**, which prints the grader's own parts:
  - **Win:** the exit door opens and he slips out. The floor's lights come on from the exit outwards, the torches click off and the guards look round, then the three unseen pips light.
  - **Loss (time's up):** dawn rises through the windows and the dark lifts. The torches click off, the battery is left blinking on its tile, and the exit stays shut.

## Where the frames come from

- **Every frame is real.** It is drawn from the first half's sim on the deal today's pictures use: seed 428011710 at Normal, `NIGHTSHIFT_DEALS.normal[4]`. Each moment is at the same tick as the TODAY beside it.
- **Runs used:**
  - The oracle: a perfect run, 90 + 60 + 50 = 200, cleared in 12.9 s.
  - The rush kit: straight in, seen 44 times, 1 point at the buzzer.
- **`assets/data.js`** is written by `tools/ns-gallery-export.ts`. Run that script on #710's branch:

  ```bash
  bun docs/mockups/nightshift-gallery/tools/ns-gallery-export.ts assets/data.js
  ```

- **TODAY pictures** (`assets/today/`) are the first half's live stage, captured by its own picture tool at 375 × 667 and 390 × 844.
  - Today's reveal is the same capture as on #710. It is a different run (seen 8 times), so it shows only what today's reveal looks like.

## Pictures and check

- **Contact sheet:** `shots/nightshift-contact-sheet.webp`. It shows each moment's TODAY beside the new frame at both sizes. After that come the win and loss finishes: today's finish, four new moments, then today's reveal.
- **Frames:** `shots/ns-*.webp`, at device scale 2.
- **Check:**

  ```bash
  NODE_PATH=$(npm root -g) node tools/shots.cjs
  ```

  The check takes the shots, then fails on any of these:
  - a page or console error;
  - a network request;
  - HTML text that is cut or ends in an ellipsis;
  - canvas text under 10 px;
  - a player outside 8–10 % of the screen's width;
  - a floor that stops more than 16 px above the arena's foot.

  Last run: 28 frames, 0 problems.
- **Sheet:**

  ```bash
  python3 tools/sheet.py
  ```

## Copied kit

`assets/tokens.css`, `kit.css`, `kit.js`, `r3.css`, `r3.js` and `fonts/` are copied unchanged from the Action gallery (`docs/mockups/action-redesign/`). The font is Archivo, under the SIL OFL (`fonts/OFL-Archivo.txt`).

## Build notes

- **Display only:** the stretched rows, the art, the HUD and both finishes. Taps still map to the tile under the finger.
- **Device test:** the darkness layer is one offscreen canvas a frame. It needs trying on an iPhone 11 with three guards.
