# Meteor in 3D: clips and drawings (31 December 2026)

**Watch them on one page:** https://claude.ai/artifact/MRZjQhE2DEDESvUtMS6bPX (private to Joe’s account)

Prototype clips to help Joe decide whether Meteor moves into 3D. Nothing here is app code, no check was changed, and **nothing has been tested on a phone**. Computer players are at the controls. The decisions behind it are in the Meteor section at the end of `docs/build-dec-2026/races-final-dec31.md`.

## The answer in short

- **Inside the box: no.** It looks the best, but every turn wipes the picture, so the route choice goes and it becomes “follow the arrow”.
- **Outside of the cube: it works, but** most new stars are out of sight and the cube rolls every second or so.
- **A third shape, the drum: my pick.** The old board rolled into a tube. It keeps the route choice and adds one: left round, right round, or through the middle.
- **The new skill: the skim.** Pass right beside a rock or your own older tail for a burst of speed.

## The files

| | Played well | Beginner beside master | Controls |
|---|---|---|---|
| Version 1, inside the box | [clip](1-box-played-well.mp4) | [clip](1-box-beginner-and-master.mp4) | [sheet](1-box-controls.jpg) |
| Version 2, outside of the cube | [clip](2-cube-played-well.mp4) | [clip](2-cube-beginner-and-master.mp4) | [sheet](2-cube-controls.jpg) |
| Third shape, the drum | [clip](3-drum-played-well.mp4) | [clip](3-drum-beginner-and-master.mp4) | [sheet](3-drum-controls.jpg) |

Skills, both on the drum: [the skim](skill-a-skim.mp4) and [the corner cut](skill-b-corner-cut.mp4). The page itself is [index.html](index.html); what works and what does not for each shape is written there under its clips.

The single clips are 390 x 844 (drawn at double size). The comparison clips are two of those side by side with a strip under each showing when every star was taken (blue a star, gold a gold star, red a crash).

## What the original was

`snakeRev` 9 (25 October 2026) to 17 (dealt until 22 December 2026, when 18, the loop version, replaced it). Before 9 it was plain Snake.

- A flat board of 19 x 34 (646 squares), 60 seconds, four swipes, no reversing. One star at a time from a queue set by the room seed.
- 9 ticks a square (6.7 squares a second), one tick quicker every 5 stars, down to 4 ticks (15 a second).
- Speed lanes: one row, and from rev 10 two columns, 3 ticks a square quicker. Wormholes: 2 pairs, then 3 from rev 10, keeping your heading.
- Gold star: about every 7 seconds from the 8th second. It stayed 3.5 seconds (rev 9), then 5 (rev 10 on), worth less the later it was reached. It did not grow the tail.
- Rocks: fell with a 2 second warning once the tail reached 9, up to 11, plus a shower at 20 stars.
- Edges wrapped on Normal and Easy from rev 13. The first crash was forgiven on Normal from rev 15.
- Scoring from rev 11: stars 120, gold 40, combos 20, lanes 10, wormholes 10.

Two findings that matter for going back:

1. **The tail was barely a hazard.** It grew one square a star from 3, so about 31 squares of 646 after 28 stars. On the drum, growth that slow was in the way of 5% of routes (30 deals); at 3 a star it was 19% (80 deals).
2. **The score filled up too early.** The three best computer players bunched at 171, 181 and 182.

## What was measured

Computer players, 60 seconds a run. The master uses the app’s own human limits (0.25 s to react, 0.15 s between swipes). **The beginner’s slips are a guess**, set out in `source/play.ts`. Points in the clips are placeholders.

| | Box | Cube | Drum |
|---|---|---|---|
| Squares | 729 | 294 | 640 |
| Pace, start to fastest (ticks a square) | 15 to 5 | 11 to 5 | 9 to 5 |
| Tail growth a star | 4 | 3 | 3 |
| Stars, master / beginner | 20.4 / 3.9 | 28.3 / 8.3 | 29.6 / 7.7 |
| Tail in the way of the quickest route | 17% | 22% | 18% |
| New star in plain sight at once | 36% | 22% | 47% |
| Average turn of the view, degrees a second | 129 | 82 | 52 |
| Share of the time turning faster than 120 | 40% | 27% | 8% |

Stars: 16 deals (box, cube) and 24 (drum). View: 5 deals each. “In plain sight” leaves out stars seen through the glass.

The cube’s roll: its fastest 1% of moments turn at 226 degrees a second, against 714 for a plain quarter turn at the edge.

The skills, on the drum, same 80 deals: none 28.7 stars, skim 34.2 (more on 72 of 80), corner cut 32.3 (more on 66 of 80).

## Drawing them again

Everything is in `source/`. It needs bun, ffmpeg and the pre-installed Chromium, and installs nothing.

```bash
cd docs/design/mockups-dec-2026/meteor-3d/source && node render.mjs 3-drum-played-well --secs=22 --out=..
```

`play.ts` holds the rules and the players, `worlds.ts` the shapes, `setups.ts` each shape’s numbers, `scene.ts` and `look.ts` the drawing (the signed look copied from `src/lib/arcade/meteorLoops.renderer.ts`), `clips.ts` the list of clips, `sheets.mjs` the control sheets, `measure.ts`, `compare-skills.ts` and `render.mjs --facts=5` the numbers above.
