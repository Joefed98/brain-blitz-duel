# Tilt: holes and marbles first (December 2026)

A second design review found the gold walls the loudest thing on the board and the marbles among the quietest, with holes that were easy to miss. The dark wood and brass Joe chose stay. Pictures only.

- `sheet.jpg`: round 5 beside the new pictures at both phone sizes.
- `mid-*.webp`: mid-play. `tilted-*.webp`: the table right over to the right, as in round 5's `dip-3`.

| | Round 5 | Now |
|---|---|---|
| Marbles, measured in the picture (390 wide, 375 wide) | 25.5 px, 22 px | 33 px, 31 px |
| Maze | 11 x 17 cells | 9 x 13 cells |
| Cells | 32 px, 28 px | 38 px, 36 px |
| Maze size | 340 x 513, 297 x 447 px | 335 x 472, 312 x 438 px |

## Worth knowing

- **The maze has fewer, bigger cells.** The old openings were too narrow for a marble this size. Both phones get the same maze, so a duel stays fair. It is a simpler maze, so difficulty and par times need setting again.
- **The walls are slightly thinner** (0.11 of a cell, was 0.13), which gives the marble its room.
- **The ice is a step darker** and the cups' rings are cleaner in colour, so the marbles stay brightest and each still matches its cup.
- Round 5's start, win and loss pictures still show the old maze and colours.

## How it was made

`../../src/tilt.ts` and `../../src/blender/tilt_models.py`, photographed by `../../src/shoot.ts` (frames `mid` and `dip-3`), then `source/sheet.mjs`.
