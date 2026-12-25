# Room and match moments: built against signed

The signed set is `docs/design/mockups-dec-2026/room-moments/` on `claude/room-moments-mockups-dec24`. `built/` holds one
clip a moment: before (today), signed, built, side by side at 390 x 844. Scenes: `src/components/moments/stage/scenes/`.
Lengths and the stamp: `src/lib/duel/momentTimings.ts`. Compare tool: `scripts/moment-stage/compare.ts`; pace:
`scripts/moment-stage/pace.ts`.

## How far each is from its clip

Mean difference (0 to 255) and the worst frame's share of pixels more than 24 off. Card faces, words and light all count.

| Moment | 390 x 844 | 375 x 667 |
| --- | --- | --- |
| Room starting (2 to 16 players, and short) | 0.93 to 1.43, worst 2.17% | 1.58 to 1.96, worst 5.68% |
| Prepare to Duel, 2 players | 1.88, 0.73% | 1.98, 0.85% |
| Prepare to Duel, 8 players | 3.44, 6.78% | 3.58, 6.84% |
| Prepare to Duel, 16 players | 4.37, 6.58% | 4.73, 8.03% |
| Prepare to Duel, short | 2.10, 0.38% | 2.26, 0.31% |
| Round title, long and short | 1.56 to 1.90, worst 0.42% | 1.44 to 1.71, worst 0.58% |
| Final round | 1.27, 0.46% | 1.21, 0.38% |
| Game to result | 1.70, 0.09% | 5.14, 7.86% |
| Game to result, short | 0.94, 0.41% | 4.55, 5.43% |
| Lead change | 2.00 to 2.24, worst 0.61% | 2.22 to 2.54, worst 0.99% |
| Scores are in (sealed) | 2.00 to 2.22, worst 0.65% | 2.19 to 2.61, worst 1.43% |
| Match found, long and short | 0.83 to 0.87, worst 1.55% | 0.87 to 0.92, worst 1.95% |
| Rank change | 2.56, 2.81% | 2.67, 5.33% |
| Rank change, short | 2.79, 2.84% | 2.75, 2.48% |

At 375 the Room starting and Game to result differences are there at frame 0, before the moment has drawn anything: the
likely cause is the stand-in screen under it, which was not proved.

## Every difference

Whole set
- The column stops at 480 px on wide screens; the light and floor still run edge to edge.
- Lamps, room code and title move down under a notch.
- Cards are lit with a dark and a light layer over them, not a brightness filter.

Room starting
- A room that opens on its veto or draft cuts straight from the start to it.

Prepare to Duel
- With three or more players the cards are pictures taken in the lobby, with their art fully lit, so a few arts read
  brighter than in the clip. This and the next two lines are the step-down for 16 players.
- The line-up is lit a row at a time, not a card at a time.
- The slam's ring starts thinner, and the ring and flash are layers, not canvas.
- The short form for three or more players was never filmed: it follows the two-player one.

Round title
- A knockout's note keeps the full 3 seconds in round 1 only.

Final round
- A phone that reloads straight into the final has the title without the Captain.

Game to result
- When a finish box is up, the blackout falls after it, so phones can be a few seconds apart there.
- The reveal opens with its score blank until its own clock starts.
- Reduce Motion and Battery saver leave out the white flash at 0 ms, because the build notes say nothing flashes there.

Lead change
- Left out of rated matches, tournaments and knockouts.
- In Placings rooms the gap is in place points.

Scores are in
- A two-line name lifts its plate 11 px.

Match found and rank change
- The rank emblem keeps its real proportions; the clip squashes it.
- "Next step" is on the result under the forge, not on it.
- Lightning and Top 500 were not in the clip: their light takes the tier's own colour.
- A division step sits in a rounded dark box at the top of the result; the clip centres it on a full page.
- Continue sits 12 px lower.

## Words the clips did not have

"Level"; "<name> can’t be caught"; "One game each"; "This decides it"; "<name> leads by a game"; "Rated duel"; "Best of
three. One winner."; "Up to Volt I".
