# Strategy mockups, round 4 (December 2026)

Joe's changes to round 3 for Rainbow Bridge, Tilt and Coral Pop. Pictures only. Start with each game's `sheet.jpg`, which shows round 3 beside this one.

| Game | Sheet | What changed |
|---|---|---|
| Rainbow Bridge | [`inkbridge/sheet.jpg`](inkbridge/sheet.jpg) | The island and pot sit near the bottom, the cloud bank is lower, and the anchors, rails and birds spread through the taller sky |
| Tilt | [`tilt/sheet.jpg`](tilt/sheet.jpg) | No coloured squares or discs behind the key, plates, gates or cups. The key is the violet of its gate |
| Coral Pop | [`bubble/sheet.jpg`](bubble/sheet.jpg) | A chamber for the three earned specials on the launcher's left, and round 2's chest bubble |

Each folder has the start, mid-play, three frames of the win and three of the loss at 390x844 and 375x667. Tilt also has `held-390x844.webp`. Coral Pop also has `close-390x844.webp`, every bubble close up.

## Worth knowing

- **Rainbow Bridge's courses are arranged by hand.** They start from real levels, stretched to the longer drop, with the birds and loose anchors moved and one anchor added to the start screen. They have not been played. The game needs its own levels for the longer drop, and a new version stamp.
- **The drop** is 520 px on the taller phone and 410 px on the smaller one. At mid-play in round 3 it was 403 px and 374 px.
- **Coral Pop's chamber** holds one each of Joker, Mine and Torpedo, always in that order. An empty place shows a faint mark of what goes there. Mid-play has two rescued chests, which is what earns the Torpedo. The start screen has all three places empty, because nothing is earned yet.
- **The rules page puts the specials in stage 2.** They are drawn here because Joe asked for them.
- **Captain Joulz is final** on Rainbow Bridge's start and mid-play screens, from the master sheet in PR 823. The win and loss pictures still show the earlier armour until their own pass. Drawing them again now would put the final version in the first frame of each and leave the earlier one in the rest.
- **Still true from round 3:** Tilt needs new mazes and a new stamp. The bend is drawn by eye. Coral Pop has no sign of when the reef next drops.

## How they were made

- Rainbow Bridge and Tilt: `../src/` (`inkbridge.ts`, `sky.ts`, `captain.ts`, `tilt.ts`), photographed by `../src/shoot.ts`.
- Coral Pop: `bubble/source/`. Run `node serve.mjs`, then `node shot.mjs`. `art/balls.py` and `art/chamber.py` render the bubbles and the chamber in Blender, and `marks.js` draws the marks. It uses round 2's scene pictures from `../bubble-round-2/source/assets/`.
- Sheets: `../src/sheet4.ts`.
