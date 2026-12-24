# Snap (`snap`): what still differs from the signed pictures

Compared with `signed-compare.ts` in the real app (win and both losses by real play) and with the look pictures at
390 x 844 and 375 x 667, on every level, most visible first.

| Where | What | By how much |
| --- | --- | --- |
| Box, part names, figures and line | The box shows the stored parts, not the picture's: Finish, Clean and Speed (a loss: Progress and Time) and "21 of 21 matches" | words and figures |
| Box, count | Arrives in about 1.05 s, the shared box's own count, not the 1.4 s written on the picture | 0.35 s quicker |
| Header, finish and box | The shared header shows 0 while a finished board is held | one figure (shared code, `practice.tsx`) |
| Finish, strip at the foot | Missed matches keep the look's red stroke; the finish picture shows them as grey gaps | colour of up to five cells |
| Finish, table | Keeps the look's gold line round the table; the finish picture has none | one 2 px line |
| Box, top of the screen | The picture's thin green line above the table is left out (the banner has dropped into the box) | one 2 px line |
| Finish, light in the air | The two beams are a little flatter and the haze a little greyer | about 5% tone |
| Box, card edges | The two held cards' pale side edge is slightly thinner | 1 to 2 px |
| Play, cards and numbers | Position and size | 1 to 4 px |
| Phones with a notch or a home bar | The table stops clear of both, on the app's plain black (an app rule, bottom-clearance-check). With neither it runs to the edges, as drawn | the inset and 18 px at the foot |
| 375 x 667 finish and box | No signed picture at this size: the 390 x 844 one scaled to the table | not compared |

Built differently on purpose (the build note or an app rule beats the picture):

- No symbol marks on the cards: colour alone tells the four apart.
- The look picture's older win and loss screens (cards in a horseshoe) give way to the finish picture's three hands.
- A deal's own matches fill the hands, so a hand can hold more or fewer than seven, and Easy has fewer hands.
