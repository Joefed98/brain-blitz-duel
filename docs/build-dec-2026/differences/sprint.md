# Hundred Metres (`sprint`): what still differs from the signed pictures

Compared with `signed-compare.ts` in the real app (win and loss by real play) and with the look pictures, 24 December 2026,
at 390 x 844 and 375 x 667, most visible first. Nothing here waits for painted art.

| Where | What | By how much | Waits for |
| --- | --- | --- | --- |
| Finish and box, runner | The finish picture has his lane higher than the look picture does. The look wins, so he stands lower and his feet show under the board | 80 px | nothing: two signed pictures disagree and the brief says which wins |
| Captain Joulz | The look picture has an older suit with grey plates and a longer cape. The build guide: one Captain, his suit is not changed | plates; cape 15 px shorter | Joe, only if he wants that suit back |
| Box, win | The picture splits Hurdles 10 and Rhythm 10. The server stores the two as one figure, shown as "Hurdles and rhythm" | three rows, not four | nothing: stored parts only (Joe, 24 December) |
| Box, loss | "4 m short at the buzzer" and "Finish and bonuses 0" are not stored. The box shows the reveal's "86 of 100 metres" and the stored time | one line, one row | nothing: the same decision |
| Box, count | Arrives in about 1.05 s, the shared box's own count, not the 1.6 s written on the picture | 0.55 s quicker | nothing: the shared length stays in every game (Joe, 24 December) |
| Header, loss | The race clock stops at 22.00, the race's own time: the round's 25 s starts with 3 s before the gun | one figure | nothing: the real clock |
| Play, distance | Plain bold white figures: the picture has it in a pill (an app rule beats the picture) | no pill | nothing |
| Play, cross lines | Every 10 m, where they really are: the picture shows one | one more line at times | nothing |
| 375 x 667 finish and box | No signed picture at this size: the 390 x 844 one scaled to the play area | not compared | nothing |

Struck, each seen to match on the new sheets:

- ~~Header, the time left~~: held through the finish and the box (the shared fix). It shows 0 only when the clock ran out.
- ~~The foot of the screen~~: the stadium runs to the bottom edge; it stopped 16 px short, which also set every lane, the
  boards and the flip board 3 to 16 px high.
- ~~Finish, time saved~~: at the picture's height, clear of the flip board.
- ~~Finish, floodlights and flashes~~: every camera flash and both wide beams are lit at the picture's half way, and settle
  after it.
- ~~Finish, the line and the tape~~: he stops on the line, not a metre past it, and the two halves stream from the picture's
  posts.
- ~~Box, place, frame and plate~~.
- ~~Play, boards along the track~~: they pass at the speed that puts them where all three pictures have them.
- ~~Camera~~: Joe, 24 December: keep the signed one (about 5.8 m of track ahead).

Struck in the polish pass (25 December), each seen on a new sheet beside the picture:

- ~~Play, stands~~: the crowd is dimmer and sits back in the haze, the roof line and the masts are fainter, and there are fewer stars
- ~~Play, floodlights~~: a wider, softer glow and paler beams
- ~~Play, hurdle~~: it stood 4 px to the left of its place; its steel has the picture's darker line and shade
- ~~Play, track~~: a redder light round him that falls off sooner
- ~~Play, boards~~: at 52 m they stood 26 px to the right, with a sliver of orange showing
- ~~Win, beams~~: narrower at the half way, and the right one closes in as it settles
- ~~Loss, track and pool~~: the near lanes keep their colour, and the pool of light is wider and brighter
- ~~Box, flip board~~: the frame's edges, the hinges, the axle, the shadow and the tiles' split line

Built differently on purpose (the build note or an app rule beats the picture):

- No on-screen buttons and no instructions. The two halves of the play area take the thumbs, as the pads did, with the
  same press and swipe rules and the same log. The hurdle count, the beat meter and the CLEAR and STUMBLE words went with
  them, because no signed picture has them.
- "ON YOUR MARKS", "SET" and "GO!" stay as plain white words: the round cannot start without them.

His pictures: the shared 2D Captain (`src/lib/arcade/captain2d.renderer.ts`) has one running pose and no stride, hurdle or
dip, so the twelve frames here (`public/speed-art/sprint-captain.webp`) are drawn from the same shared model by
`scripts/looks-art/sprint-captain/`.
