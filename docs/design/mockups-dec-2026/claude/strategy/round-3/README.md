# Strategy mockups, round 3 (December 2026)

The closing round for the three games Joe picked: Rainbow Bridge, Tilt and Coral Pop. Pictures only. Start with each game's `sheet.jpg`, which shows the last round beside this one.

| Game | Sheet | What changed |
|---|---|---|
| Rainbow Bridge | [`inkbridge/sheet.jpg`](inkbridge/sheet.jpg) | New sky after Codex's picture, a stronger bend preview, the armoured Captain Joulz, a small margin all round |
| Tilt | [`tilt/sheet.jpg`](tilt/sheet.jpg) | The 11 × 17 maze at both sizes, one colour and one mark for a plate and its gate, a clear locked-open gate, cups that match their marbles |
| Coral Pop | [`bubble/sheet.jpg`](bubble/sheet.jpg) | Style B bubbles with plain, pale marks, a matching chest bubble, and the full set of screens |

Each folder has the start, mid-play, three frames of the win and three of the loss at 390x844 and 375x667. Tilt also has `held-390x844.webp`, with blue on the plate while amber crosses. Coral Pop also has `close-390x844.webp`, the six bubbles close up.

## Worth knowing

- **Captain Joulz is not signed yet.** His three pictures are in `../src/art/captain/`, and `../src/captain.ts` sets their sizes. Replace the pictures and draw again to change him.
- **Tilt keeps all 17 rows on the small phone.** Cells are 28 px and marbles 24 px there, against 32 px and 28 px on the taller phone. Fewer rows would give the two players in a duel different mazes.
- **Tilt's mazes were made for these pictures.** The game needs new mazes and a new version stamp to match. Each picture's maze was checked by script for a path from each marble to its cup.
- **Rainbow Bridge's bend is drawn by eye.** The game must show the bend its own physics gives.
- **Rainbow Bridge's pieces are bigger than today's**, which changes what the coin touches, so it needs a new version stamp too.
- **Coral Pop has no sign of when the reef next drops.** Round 2 had none either, and Joe asked for the rest to stay as it was.

## How they were made

- Rainbow Bridge and Tilt: `../src/` (`inkbridge.ts`, `sky.ts`, `captain.ts`, `tilt.ts`), photographed by `../src/shoot.ts`. The source now draws round 3. Round 1's version is in this branch's history.
- Coral Pop: `bubble/source/`. Run `node serve.mjs`, then `node shot.mjs`. `art/balls.py` renders the bubbles in Blender and `marks.js` draws the marks. It uses round 2's scene pictures from `../bubble-round-2/source/assets/`.
- Sheets: `../src/sheet3.ts`.
