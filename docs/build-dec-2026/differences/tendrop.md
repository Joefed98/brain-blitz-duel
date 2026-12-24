# Tenfall (`tendrop`): what still differs from the signed pictures

Compared with `signed-compare.ts` in the real app and with the pictures' own states at 390 x 844 and 375 x 667 (play on
every level, win, loss and both boxes), most visible first.

| Where | What | By how much |
| --- | --- | --- |
| Box, part names, figures and line | The shared box reads only Efficiency and Overshoots (a loss: Overshoots and Clears) and the line "Finished" from the stored result, so the picture's Targets and Speed wells and "All 10 targets matched" cannot show yet. The server does store targets and speed points; the box asks for them by name and shows them once the shared reader passes them on | words and figures |
| Box, count | Arrives in about 1.05 s, the shared box's own count, not the 1.7 s written on the picture | 0.65 s quicker |
| Header, play and finish | The shared header keeps the app's live score at its right; the pictures have none | one gold figure (shared code) |
| Header, finish and box | The shared header shows 0 while a finished board is held; the picture shows the seconds left | one figure (shared code, `practice.tsx`) |
| Play, Clear button | Sits higher than drawn: the app keeps every lowest control 16 px above the foot of the screen (arcade-play-check) | 5 to 6 px up |
| Play, wood | The planks are our own drawn wood: the same four boards, tone and grain, not the same knots | detail only |
| Play, ghosts of the next tiles | Each stands in the lane its tile will really fall in, so they are not always lanes 2, 3 and 4 as drawn | lane |
| Play, tile numbers | A picture's tiles are examples; a level deals its own | content |
| Loss, wood behind the tiles | Slightly lighter and greyer at the foot | about 5% lighter |
| Box, top left | The small glint on the timber's corner is left out | about 20 px of glow |
| Box, Continue | Text and button | 1 px up |
| 375 x 667 finish and box | No signed picture at this size: the 390 x 844 one scaled to the play area | not compared |

Built differently on purpose (the build note or an app rule beats the picture):

- Clear goes as the round ends (the finish pictures have the ten coins there), and the loss's tiles stop where they were.
- The mid-play "TEN!" burst when a target is made is today's and is kept. No picture shows it.
- Rooms dealt before tenRev 9 keep the board they were dealt with, and have no drawn finish on it.
