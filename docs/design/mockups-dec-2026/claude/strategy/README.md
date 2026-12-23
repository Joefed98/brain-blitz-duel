# Strategy mockups, stage 1 (December 2026)

**Newest: [round 4](round-4/README.md)**, Joe's changes to Rainbow Bridge, Tilt and Coral Pop after [round 3](round-3/README.md). Codex is finishing Gemstone and Outpost.

Pictures only: nothing in `src/` reads this folder. Each game has one `sheet.jpg` (today beside the new screens, the play area's size, the change in one line) and its pictures at 2x: `start`, `mid`, `win-1` to `win-3` and `loss-1` to `loss-3` at 390x844 and 375x667.

| Game | Sheet | Play area, 390x844 | Play area, 375x667 |
|---|---|---|---|
| Gemstone | [matchup](matchup/sheet.jpg) | 378 x 432 | 363 x 415 |
| Outpost | [outpost](outpost/sheet.jpg) | 390 x 696 | 375 x 519 |
| Coral Pop | [bubble](bubble/sheet.jpg) | 390 x 551 | 375 x 500 |
| Tilt | [tilt](tilt/sheet.jpg), and the [taller maze](tilt/portrait-390x844.webp) | 390 wide table, maze 356 x 370 | 375 wide table, maze 341 x 352 |
| Rainbow Bridge | [inkbridge](inkbridge/sheet.jpg) | 390 x 792 | 375 x 615 |

**Coral Pop, round 2:** Joe chose the Claude trial's screen, with Codex's coral roots. He then picked style B from [bubble-round-2](bubble-round-2/sheet.jpg), with quieter marks. The full set in [round 4](round-4/bubble/sheet.jpg) replaces the one in `bubble/`.

## What the look build must settle

- **Outpost's map.** The pictures use the road from the army set Joe accepted (two roads meet, a bridge, a loop, the base at the foot). The Crossing in PR 810 has a different road, with the core at the lower right.
- **Tilt's mazes.** Today's mazes are cut to a circle. A full rectangle needs new mazes and a new stamp. These were made for the pictures, with every route checked on the grid, not played.
- **Rainbow Bridge's sizes.** The levels are real ones from PR 810, but a bigger pot, anchor and rail are only drawn here. If the sizes players hit change, that is a new stamp.
- **Gemstone's board** is PR 810's 7 x 8, against 7 x 10 today. It fills the width, so the tall phone's spare height is the chest ledge. Its score moves from the strip to the shared header, as in the other games.
- **Coral Pop** keeps the same depth of water on both phones, so the tall one shows more seabed.

## What is real and what is set up

Gemstone, Coral Pop and Rainbow Bridge start from real deals of the gameplay build in PR 810. Some states were arranged by hand: Gemstone's specials, Coral Pop's reef at the loss, the wave shown in Outpost, and all scores.

Captain Joulz is from the master sheet in PR 823. The header is the app's own, photographed.

## How they are made

`src/` holds everything. Tilt and Outpost are frames from the repo's three.js engine (`src/lib/three/`) with Blender models; light and shots are painted over the frame. The other three are drawn on a canvas with sprites rendered in Blender (`src/blender/`). No picture is AI-generated.

    bun docs/design/mockups-dec-2026/claude/strategy/src/shoot.ts tilt --frames=mid --sizes=390x844
    bun docs/design/mockups-dec-2026/claude/strategy/src/sheet.ts <folder of today's screenshots> tilt
