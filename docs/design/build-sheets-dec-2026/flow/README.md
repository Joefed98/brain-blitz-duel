# Chroma Lines (`flow`): build beside its signed pictures

Made by `bun scripts/shots/signed-compare.ts flow`. Every difference, however small, or "none".

| Sheet | Differences at 375x667 | Differences at 390x844 |
| --- | --- | --- |
| [look-easy.jpg](look-easy.jpg) | Board 366 px wide, not 371 (whole-pixel squares); its squares are square, signed 1.2 times as tall as wide, so it is 366 tall, not 445 | Board 384 × 384, not 386 × 463: Easy keeps square cells (rule) |
| [look-expert.jpg](look-expert.jpg) | Board 505 px tall, not 511 | none |
| [box-loss-clock.jpg](box-loss-clock.jpg) | Same box as 390×844 | "Progress 95 / Time 75 s of 75" for "5 of 6 pairs 54 / 30 of 36 cells 54"; "4 of 5 pairs" for "Red ends still apart" |
| [box-win.jpg](box-win.jpg) | Same box as 390×844 | "Finish / Clean / Speed" for "Full coverage / Speed / Route care"; "Solved in 4.7 s" for "All 6 pairs connected" |
| [finish-loss-clock.jpg](finish-loss-clock.jpg) | The signed sheet has no 375×667 finish; same as 390×844 | none |
| [finish-win.jpg](finish-win.jpg) | The signed sheet has no 375×667 finish; same as 390×844 | The sparkles have a short upright arm; signed ones are flat. The header's clock reads 0 (shared header) |
