# True Colours (`truecolours`): what still differs from the signed pictures

Compared with `signed-compare.ts` in the real app (win and both losses by real play, Easy and Expert mid-play) and with
the pictures' own states at 390 x 844 and 375 x 667, on every level, most visible first.

| Where | What | By how much |
| --- | --- | --- |
| Red object | A cut gem, as the build note says. The pictures still draw a kite with a bow and write "Kite" | the bow at its foot; one word |
| Header, finish and box | The shared header shows 0 while a finished board is held; the picture shows the seconds left | one figure (shared code, `practice.tsx`) |
| Box, part names, figures and line | The box shows the stored parts, not the picture's: Finish, Clean and Speed (a loss: Progress and Time) and "20 of 20 cards right" | words and figures |
| Box, count | Arrives in about 1.05 s, the shared box's own count | about 0.4 s quicker |
| Tray, foot | The app keeps 16 px clear at the foot of the screen, so the tray is that much shorter | 2% of its height |
| Finish, first half | The answers' places on their way out, and the card's tilt while it turns | up to 40 px, for part of a second |
| Finish, objects | The picture blurs the flying objects slightly; here they stay sharp | softness |
| Play, mug | Mouth and body | 2 to 4 px |
| Play, card edges | The stack's fan of pages | 1 to 2 px |
| Finish, light | Haze, cone and lens flares | about 5% tone |
| Phones with a notch or a home bar | The table stops clear of both, on the app's plain black (an app rule, bottom-clearance-check). With neither it runs to the edges, as drawn | the inset and 18 px at the foot |
| 375 x 667 finish and box | No signed picture at this size: the 390 x 844 one scaled to the play area | not compared |

Not in any picture, so built to the same look:

- Three objects on a card (Hard and Expert): the same stagger, 158 px objects instead of 214.
- Right and wrong: a green ring on the disc and card for a right grab, red for a wrong one, and after a lost card its right
  answer ringed green until the next card, as the round already marked it.
- The card's back, and its turn between cards.
- A loss by a wrong last grab uses the same darkened room as the clock's.

Built differently on purpose (the build note or an app rule beats the picture):

- No marks on the objects: colour alone tells them apart.
- No notes, streak or score on the play screen.

The deal is untouched. A card stores the numbers of its objects and colours, never a name, so the new set is a drawing and
a word: no stamp. A `trueColoursRev` 2 round dealt before this change shows the new set too; older rounds keep their own
table, objects and words.

In the compare sheets a win can show "Progress" and about 90 to 116 points. That is the tool: it plays the round on a held
clock in a few real seconds, and the server drops taps later than the real time it saw. The same taps graded on time score
200 (Finish 150, Clean 20, Speed 30).
