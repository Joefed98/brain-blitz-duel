# Tenfall (`tendrop`): what still differs from the signed pictures

Compared by eye against `look`, `finish` and `box` at 390 x 844 and 375 x 667 (play, win, loss and both boxes), most visible
first. The compare tool (`signed-compare.ts`) had not landed when this was written.

| Where | What | By how much |
| --- | --- | --- |
| Play, Clear button | Sits higher than drawn: the app keeps every lowest control 16 px above the foot of the screen (arcade-play-check) | 5 to 6 px up |
| Play, wood | The planks are our own drawn wood: the same four boards, tone and grain, not the same knots | detail only |
| Play, ghosts of the next tiles | Each stands in the lane its tile will really fall in, so they are not always lanes 2, 3 and 4 as drawn | lane |
| Play, tile numbers | A picture's tiles are examples; a level deals its own | content |
| Loss, wood behind the tiles | Slightly lighter and greyer at the foot | about 5% lighter |
| Box, top left | The small glint on the timber's corner is left out | about 20 px of glow |
| Box, Continue | Text and button | 1 px up |
| 375 x 667 finish and box | No signed picture at this size: the 390 x 844 one scaled to the play area | not compared |

Built differently on purpose (the build note or an app rule beats the picture):

- The mid-play "TEN!" burst when a target is made is today's and is kept. No picture shows it.
- Rooms dealt before tenRev 9 keep the board they were dealt with, and have no drawn finish on it.
