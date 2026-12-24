# Hundred Metres (`sprint`): what still differs from the signed pictures

Compared with `signed-compare.ts` in the real app (win and loss by real play) and with the pictures' own states at
390 x 844 and 375 x 667, on every level, most visible first.

| Where | What | By how much |
| --- | --- | --- |
| Finish and box, runner | The finish picture has the runner's lane higher than the look picture. The look wins, so at the finish he stands lower, his feet show under the board and the time saved sits lower | 80 px down; "-0.32 s" 93 px down |
| Captain Joulz | Drawn from the shared model in its canonical suit; the look picture shows an older one with grey plates | suit plates; a slightly shorter cape |
| Box, part names, figures and line | The box shows the stored parts, not the picture's: Finish, Clean and Speed (a loss: Progress and Time), "Finished the race" and "87 of 100 metres" | words and figures |
| Box, count | Arrives in about 1.05 s, the shared box's own count, not the 1.6 s written on the picture | 0.55 s quicker |
| Header, finish and box | The shared header shows 0 while a finished board is held | one figure (shared code, `practice.tsx`) |
| Play, distance | Plain bold white figures: the picture has it in a pill (an app rule beats the picture) | no pill |
| Play, boards along the track | They move with the track, so which colour stands where depends on the distance | up to 32 px at 52 m |
| Play, cross lines | Every 10 m, where they really are: the picture shows one | one more line at the right edge |
| Finish, floodlights | The settled camera flashes and beams | about 5% tone |
| Box | Frame's foot and inner plate | 1 to 2 px |
| 375 x 667 finish and box | No signed picture at this size: the 390 x 844 one scaled to the play area | not compared |

Built differently on purpose (the build note or an app rule beats the picture):

- No on-screen buttons and no instructions. The two halves of the play area take the thumbs, as the pads did, with the
  same press and swipe rules and the same log. The hurdle count, the beat meter and the CLEAR and STUMBLE words went with
  them, because no signed picture has them.
- "ON YOUR MARKS", "SET" and "GO!" stay as plain white words: the round cannot start without them.

For Joe: the signed picture's scale shows about 5.8 m of track ahead of the runner; the old stage showed about 9.9 m. At
full speed that is about 0.4 s less sight of a hurdle. Nothing in the race itself changed. One constant sets it (`PXM` in
`src/puzzles/sprintLook.renderer.ts`).

His pictures: the shared 2D Captain (`src/lib/arcade/captain2d.renderer.ts`) has one running pose and no stride, hurdle or
dip, so the twelve frames here (`public/speed-art/sprint-captain.webp`) are drawn from the same shared model by
`scripts/looks-art/sprint-captain/`.
