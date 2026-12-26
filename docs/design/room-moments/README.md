# Room and match moments: built against signed

Joe signed round 2 on 25 Dec 2026: the sharper stage, lit cards, the big round number, the margin on a lead change. The
signed set is `docs/design/mockups-dec-2026/room-moments/` (`combined.html`, the `c-*` scenes) on
`claude/room-moments-mockups-dec24`; the round title is Combined 1, the number. Scenes: `src/components/moments/stage/scenes/`.
Lengths and the stamp: `src/lib/duel/momentTimings.ts`, unchanged by round 2. Tools: `scripts/moment-stage/` (`compare.ts` the
sheets, `film.ts` the clips, `pace.ts` the frame rate).

- `round-2/`: one sheet a moment, form and size, signed above, built below. `reduced-*` is Reduce Motion, `battery-*` Battery saver.
- `built/`: one clip a moment, before (the first signed look), signed, built, at 390 x 844. Lead change and Final round have no
  signed clip at 16 players; their sheets are drawn from the signed scenes. A lead change is the same picture at 8 and 16.

## How far each is from its signed frames

Over the sheet's frames, the first and the last: mean difference (0 to 255), then the worst frame's share of pixels more
than 24 off. Almost all of it is the cards: see the first three lines under "Whole set".

| Moment | 390 x 844 | 375 x 667 |
| --- | --- | --- |
| Room starting, 2 players | [start-2](round-2/start-2-390x844.webp) 0.68, 3.06% | [start-2](round-2/start-2-375x667.webp) 1.41, 8.16% |
| Room starting, 8 | [start-8](round-2/start-8-390x844.webp) 1.09, 6.93% | [start-8](round-2/start-8-375x667.webp) 1.43, 8.29% |
| Room starting, 16 | [start-16](round-2/start-16-390x844.webp) 1.30, 2.44% | [start-16](round-2/start-16-375x667.webp) 1.72, 4.88% |
| Room starting, short | [start-short](round-2/start-short-390x844.webp) 0.74, 3.06% | [start-short](round-2/start-short-375x667.webp) 1.59, 8.16% |
| Prepare to Duel, 2 players | [prepare-2](round-2/prepare-2-390x844.webp) 1.27, 1.38% | [prepare-2](round-2/prepare-2-375x667.webp) 1.43, 1.34% |
| Prepare to Duel, 8 | [prepare-8](round-2/prepare-8-390x844.webp) 3.92, 13.82% | [prepare-8](round-2/prepare-8-375x667.webp) 3.87, 13.5% |
| Prepare to Duel, 16 | [prepare-16](round-2/prepare-16-390x844.webp) 4.87, 15.25% | [prepare-16](round-2/prepare-16-375x667.webp) 5.81, 19.6% |
| Prepare to Duel, short | [prepare-short](round-2/prepare-short-390x844.webp) 1.23, 1.1% | [prepare-short](round-2/prepare-short-375x667.webp) 1.41, 1.74% |
| Round title (the same in every room size) | [title-r1](round-2/title-r1-390x844.webp) 0.50, 0.03% | [title-r1](round-2/title-r1-375x667.webp) 0.48, 0.11% |
| Round title, short | [title-short](round-2/title-short-390x844.webp) 0.53, 0.01% | [title-short](round-2/title-short-375x667.webp) 0.51, 0.01% |
| Final round, 2 players | [final-2](round-2/final-2-390x844.webp) 1.07, 5.24% | [final-2](round-2/final-2-375x667.webp) 1.16, 6.05% |
| Final round, 8 | [final-8](round-2/final-8-390x844.webp) 1.07, 5.24% | [final-8](round-2/final-8-375x667.webp) 1.16, 6.05% |
| Final round, 16 | [final-16](round-2/final-16-390x844.webp) 1.10, 5.44% | [final-16](round-2/final-16-375x667.webp) 1.19, 6.33% |
| Game to result (the same in every room size) | [hand](round-2/hand-390x844.webp) 1.36, 0% | [hand](round-2/hand-375x667.webp) 4.70, 7.02% |
| Game to result, short | [hand-short](round-2/hand-short-390x844.webp) 0.39, 0.15% | [hand-short](round-2/hand-short-375x667.webp) 3.37, 4.92% |
| Lead change, 2 players | [lead-2](round-2/lead-2-390x844.webp) 3.56, 4.84% | [lead-2](round-2/lead-2-375x667.webp) 4.42, 6.38% |
| Lead change, 8 | [lead-8](round-2/lead-8-390x844.webp) 5.27, 6.93% | [lead-8](round-2/lead-8-375x667.webp) 6.40, 8.81% |
| Lead change, 16 | [lead-16](round-2/lead-16-390x844.webp) 5.27, 6.93% | [lead-16](round-2/lead-16-375x667.webp) 6.40, 8.81% |
| Lead change, short | [lead-short](round-2/lead-short-390x844.webp) 4.25, 4.84% | [lead-short](round-2/lead-short-375x667.webp) 5.31, 6.38% |
| Scores are in, 2 players | [seal-2](round-2/seal-2-390x844.webp) 0.62, 0.23% | [seal-2](round-2/seal-2-375x667.webp) 0.91, 0.97% |
| Scores are in, 8 | [seal-8](round-2/seal-8-390x844.webp) 3.13, 7.25% | [seal-8](round-2/seal-8-375x667.webp) 3.23, 6.58% |
| Scores are in, 16 | [seal-16](round-2/seal-16-390x844.webp) 4.03, 9.34% | [seal-16](round-2/seal-16-375x667.webp) 4.34, 9.45% |
| Match found (always 2 players) | [found](round-2/found-390x844.webp) 6.00, 10.97% | [found](round-2/found-375x667.webp) 7.86, 14.59% |
| Match found, short | [found-short](round-2/found-short-390x844.webp) 6.52, 10.94% | [found-short](round-2/found-short-375x667.webp) 8.56, 14.57% |
| Rank change (one player) | [rank](round-2/rank-390x844.webp) 6.08, 8.22% | [rank](round-2/rank-375x667.webp) 7.47, 9.87% |
| Rank change, short | [rank-short](round-2/rank-short-390x844.webp) 7.27, 8.21% | [rank-short](round-2/rank-short-375x667.webp) 8.90, 9.83% |

## Every difference

Whole set
- Card arts, frames and avatars redrawn in the shop batches since the mockups were drawn look like they do in the shop today
  (Jo, Sol, Bea, Nia, Kim and Lou's arts, Maya's and Kit's frames, Kit's name colour).
- The podium-shaped cards of the Final round and a Lead change wear their player's frame and name colour (Joe, 25 Dec 2026);
  the signed frames show them plain. The line-up's small cards (three or more players) are plain, as
  signed, when drawn from their lobby pictures; one drawn live because its picture isn't ready wears its frame (as before round 2).
- With Reduce Motion or Battery saver a card art's own light rests fully on, as it does in the rest of the app, so Maya's art
  is brighter than in the signed stills. The group cards are pictures painted the same way, in every mode.
- The column stops at 480 px on wide screens; the light and floor still run edge to edge.
- Lamps, room code and title move down under a notch.
- Cards are lit with a dark and a light layer over them, not a brightness filter, so a guest's pale colour is a shade softer.

Room starting
- The stand-in lobby under it differs a little at frame 0, before the moment has drawn anything.
- A room that opens on its veto or draft cuts straight from the start to it.

Prepare to Duel
- The line-up is lit a row at a time, not a card at a time, and the slam's ring and flash are layers: the step-down for 16 players.
- A group card's reflection reaches a little lower.
- The short form for three or more players was never filmed: it follows the two-player one.

Round title
- As the number arrives (about 300 ms) it is slightly see-through; the signed one is grey.
- A knockout's note keeps the full 3 seconds in round 1 only.

Final round
- "Ten can still win", in words as the app writes it; the signed frame says "10".
- A phone that reloads straight into the final has the title without the Captain.

Game to result
- When a finish box is up, the blackout falls after it, so phones can be a few seconds apart there.
- The reveal opens with its score blank until its own clock starts.
- Reduce Motion and Battery saver leave out the white flash at 0 ms, because the build notes say nothing flashes there.

Lead change
- "1 point ahead" for one. When the two are level, or the lead is on the tie-break alone, there is no margin line.
- The margin is between the two players shown. In Placings rooms it is in place points.
- Left out of rated matches, tournaments and knockouts.

Scores are in
- A guest's small card has the same lit base as in Prepare to Duel; the signed one is near black here.
- A two-line name lifts its plate 11 px.

Match found and rank change
- The rank emblem keeps its real proportions; the clip squashes it.
- "Next step" is on the result under the forge, not on it.
- Lightning and Top 500 were not in the clip: their light takes the tier's own colour.
- A division step (not part of round 2, unchanged) sits in a rounded dark box at the top of the result; the clip centres it on
  a full page.
- Continue sits 12 px lower.

## Words the clips did not have

"Level"; "<name> can’t be caught"; "One game each"; "This decides it"; "<name> leads by a game"; "Rated duel"; "Best of
three. One winner."; "Up to Volt I".
