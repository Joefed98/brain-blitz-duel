# Word Thief (`wordthief`): build beside its signed pictures

The `.jpg` sheets are made by `bun scripts/shots/signed-compare.ts wordthief`. Every difference is written out in
[`docs/build-dec-2026/differences/wordthief.md`](../../../build-dec-2026/differences/wordthief.md), numbered; the table says which lines a sheet shows.

| Sheet | Differences at 375x667 | Differences at 390x844 |
| --- | --- | --- |
| [box-loss-clock.jpg](box-loss-clock.jpg) | Line 10 of the differences list; caught as the box arrives, see below | The same |
| [box-win.jpg](box-win.jpg) | None; caught as the box arrives, see below | The same |
| [finish-loss-clock.jpg](finish-loss-clock.jpg) | Line 6 of the differences list; the half-way frame is the tool's timing, see below | The same |
| [finish-win.jpg](finish-win.jpg) | Line 6 of the differences list; the half-way frame is the tool's timing, see below | The same |
| [look-easy.jpg](look-easy.jpg) | Lines 1, 2 and 4 of the differences list; dealt at Normal, see below | The same |
| [look-expert.jpg](look-expert.jpg) | Lines 1, 2 and 4 of the differences list; dealt at Normal, see below | The same |

The compare tool steps a stopped page clock, which CSS motion does not follow. So its half-way frame can look settled, and its box
can be caught part-way in. `live.webp` has the same rounds played and photographed in real time
(`bun scripts/shots/looks-word-b-live.ts`): the finish at 1.0 s and 3.3 s, the box at 0.3 s and 2.4 s, then the answer reveal.

The tool's two play sheets are both dealt at Normal, the level these games' test round uses; `play.webp` and `levels.webp` have
the real Easy and Expert.

- `play.webp`: signed beside built, Easy and Expert, both sizes.  `levels.webp`: all four levels.
- `finish.webp`: signed frames beside each finish and box, at the signed moments.  `reveal.webp`: the reveal and the intro still.
- `signed-state/`: every signed panel beside the same board, words and moment on the real play screen, and the difference between
  the two (black is a match), after the polish pass of 25 December (`bun scripts/shots/looks-word-b-signed.ts wordthief`).
  `finish-win.jpg` and `box-win.jpg` hold 375 × 667 only: the tool's stopped clock failed at 390 × 844 on each try. That size's win is
  in `signed-state/`.
