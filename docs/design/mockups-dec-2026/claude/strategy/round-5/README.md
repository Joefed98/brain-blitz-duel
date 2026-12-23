# Strategy mockups, round 5 (December 2026)

Joe's final review of round 4 for Coral Pop, Tilt and Rainbow Bridge. Pictures only. Start with each game's `sheet.jpg`, which shows round 4 beside this one.

| Game | Sheet | What changed |
|---|---|---|
| Coral Pop | [`bubble/sheet.jpg`](bubble/sheet.jpg) | The five reef bubbles carry the first Claude trial's icons again. Nothing else changed |
| Tilt | [`tilt/sheet.jpg`](tilt/sheet.jpg) | Warm walnut floor, gold walls and gold fittings, as on Codex's round 1 table, and a strip of the table dipping |
| Rainbow Bridge | [`inkbridge/sheet.jpg`](inkbridge/sheet.jpg) | Drawn lines 12 px across instead of 16, a full-colour ink bar and a gold par mark |

Each folder has the start, mid-play, three frames of the win and three of the loss at 390x844 and 375x667. Tilt also has the dip, as `dip-1` to `dip-3` and side by side in `dip-strip-*.webp`, and `held-390x844.webp`. Coral Pop also has `close-390x844.webp`, every bubble close up.

## Worth knowing

- **Line thickness.** Today's live line is 12 px across (`INK_RIBBON_HALF` is 6 in `src/lib/arcade/inkBridge.ts`). The mockup's is 12 px on the taller phone and 11 px on the smaller one, where the course is drawn smaller.
- **The dip.** The last frame leans 13 degrees, which is drawn to be seen. The build has to choose the lean that plays well.
- **The trial's crab, fish and jellyfish have eyes.** Round 3 took eyes off; they are back because the trial's icons have them.
- **Captain Joulz is final in every Rainbow Bridge picture**, wins and losses included. The poses and places are unchanged.
- **Still true from round 4:** Rainbow Bridge's courses are arranged by hand and need their own levels and a new stamp. Its bend is drawn by eye. Tilt needs new mazes and a new stamp. Coral Pop's earned specials are stage 2 in the rules page.

## How they were made

- Rainbow Bridge and Tilt: `../src/` (`inkbridge.ts`, `captain.ts`, `tilt.ts`, `blender/tilt_models.py`), photographed by `../src/shoot.ts`.
- Coral Pop: `bubble/source/`. Run `node serve.mjs`, then `node shot.mjs`. `art/icons.py` renders the icons in Blender from the trial's masks. The rest of the art is read from rounds 2 and 4.
- Sheets: `../src/sheet5.ts`.
