# Minefield (`minesweeper`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert against the "After" columns. First by eye, then with
`scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/mid-play.png`)

1. **Easy's squares are square, the picture's are not** (rule 3 at the top of `puzzle-finals.md`: Easy boards never stretch).
   Normal, Hard and Expert fill the space as pictured. To go back to the picture, pass `square: false` where
   `src/puzzles/minesweeper.tsx` calls `minesViewGeo`.
2. Where Easy leaves the violet ground bare it carries the game's hexagons very faintly (a rule of the brief). The other
   levels leave none bare and draw none, as pictured.
3. ~~The stone's grain falls in different places.~~ Matched 24 December: the mottling is the picture's own, read off its
   covers; so are the stone's edges, the gap between stones, the flag's height, the numbers and the buttons' height.
4. The count has no pill (the note), and reads "1 mine left" where there is one.

## Finish (`finish/finishes.png`)

1. The board is square on Easy, so the beam and rings start from the same square a little higher or lower on the screen.
2. A mine never flagged takes a flag on the win, and shows as the iron mine through its cover on the loss. The pictures only
   show boards with every mine flagged.
3. ~~The loss's rings stay as wide as on the glint.~~ Matched 24 December: they draw in and the flags pale, as pictured.

## Performance box (`box/performance.png`)

1. ~~The fine moire in the beam is a smooth gradient.~~ Matched 24 December, with the lettering's weight and places.
2. It sits a few pixels lower: its place on the screen is the shared box host's.

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/minesweeper/`, 24 December)

1. Settled by Joe, 24 December: the parts keep their stored names ("Safe squares", "Accuracy", "Speed"), and a loss shows its
   three stored parts.
2. The line is the signed one on a win ("51 safe squares, no hits"), from the stored figures. On a loss the count still
   covered is not stored, so the line is the answer screen's ("57 of 60 safe squares").
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.
4. ~~In the sheet the chosen button is a brighter yellow.~~ Fixed 25 December: the tool moves its mouse away first.

## The polish pass (25 December 2026)

Before and after beside the signed picture: `docs/design/build-sheets-dec-2026/minesweeper/polish-before-after.jpg`.

1. ~~The stone's grain was blurred and its corners jagged.~~ Closed: a finer grain read off the picture, soft edges, and each
   cover set on whole screen pixels.
2. ~~The stone's foot and right side were too light.~~ Closed.
3. ~~The loss's glints washed the flags white.~~ Closed: a gold ring and a warm light from the star, as drawn.
4. ~~The win's rings passed under the covers.~~ Closed.
5. ~~The box's words were still fading in when the score began to count.~~ Closed: up by 0.35 s.
6. Left: a small mint disc can show for a moment as the finish ends. It comes from the app's shared celebration layer
   (`src/components/fx/CelebrationLayer.tsx`), not from this game.
