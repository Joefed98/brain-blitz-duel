# Night Shift: gallery rounds 1 and 2 (mockups only)

Night Shift brought up to the arcade art standard set by the Action gallery (draft PR #712). This is Joe's one gallery round after the first half (draft PR #710). The sim, the rules and the proof are unchanged. Nothing here is wired into the app.

Open `index.html` from disk. It needs no network.

## Round 2 (Joe, 14 Dec 02:39)

Joe's note on round 1: the floor now fills the height, but the thief, the guards and the battery are still tiny. He measured the thief at about 4 % of the screen's width.

- **The camera is zoomed in.** Six of the floor's twelve columns fit across the screen.
  - Tiles are square again: 65 px at 390 × 844 (11 rows in view) and 62.5 px at 375 × 667 (9 rows). That is twice round 1's 32.5 px.
  - Crates, torch beams, the battery and the exit all scale with the tiles.
- **The thief reads at 9.2 % of the screen's width.** He is 35.8 px at 390 and 34.4 px at 375, measured arms out.
  - In round 1 his body was almost black on a dark floor, so only the cyan visor and the gold trim showed, which is the 4 % Joe saw.
  - He now wears a slate hoodie with a pale rim all round, so the whole figure reads.
  - Guards are 8.8 % (34.3 px and 33 px), in a lighter jacket with the same rim and a glowing torch.
- **The camera follows the thief.** It is centred on him and clamped to the floor's edges.
  - The view is the band between the HUD and the 14 px foot, and the floor is clipped to it, so nothing ever sits under the HUD.
  - **Spotted:** the camera holds on the spot where you were seen for about 0.2 s, then pans back to you at the start.
  - **Win:** it stays on the exit.
  - **Loss:** it pans up to frame the battery you left and the shut exit.
- **Off-screen markers.** Small chevrons at the edge of the view point to whatever is out of sight:
  - guards (amber);
  - the battery (gold);
  - the exit (red or green);
  - the thief (cyan), while the camera is away from him.
- **The finishes are round 1's**, unchanged apart from the camera.
- **Decision for Joe.** Today you tap a tile to walk there. With a zoomed camera you can only tap tiles in view, so the second half needs one of two things:
  - the follow camera alone: walk to the view's edge and it scrolls on;
  - a drag to look ahead.

Round 1, below, still describes the art, the HUD and the finishes. Its notes on the stretched rows and the 9 % player are replaced by the round-2 notes above.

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
  - a thief outside 8–10 % of the screen's width;
  - a view that stops more than 16 px above the arena's foot;
  - a thief outside the view under the HUD. The spotted hold, the win (he has left) and the loss after its pan (a cyan marker points to him) are exempt.

  Last run (round 2): 28 frames, 0 problems.
- **Sheet:**

  ```bash
  python3 tools/sheet.py
  ```

## Copied kit

`assets/tokens.css`, `kit.css`, `kit.js`, `r3.css`, `r3.js` and `fonts/` are copied unchanged from the Action gallery (`docs/mockups/action-redesign/`). The font is Archivo, under the SIL OFL (`fonts/OFL-Archivo.txt`).

## Build notes

- **Display only:** the stretched rows, the art, the HUD and both finishes. Taps still map to the tile under the finger.
- **Device test:** the darkness layer is one offscreen canvas a frame. It needs trying on an iPhone 11 with three guards.
