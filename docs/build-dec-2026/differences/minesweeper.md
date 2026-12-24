# Minefield (`minesweeper`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert against the "After" columns. First by eye, then with
`scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/mid-play.png`)

1. **Easy's squares are square, the picture's are not.** At 390x844 the picture stretches Easy's squares to 47.8 x 56.4 px to
   fill the screen; at 375x667 it squashes them to 46 x 41.7. Rule 3 at the top of `puzzle-finals.md` says Easy boards keep
   square squares and never stretch, so Easy is 47.8 x 47.8 centred at 390x844 and 41.8 x 41.8 at 375x667. Normal, Hard and
   Expert fill the space as pictured (at most a quarter off square). To go back to the picture, pass `square: false` where
   `src/puzzles/minesweeper.tsx` calls `minesViewGeo`.
2. Where Easy leaves the violet ground bare it carries the game's hexagons very faintly (5% violet). The picture has no bare
   ground to copy.
3. The stone's grain is drawn in code, so its mottling falls in different places.
4. The count has no pill (the note), and reads "1 mine left" where there is one.

## Finish (`finish/finishes.png`)

1. The board is square on Easy, so the beam and rings start from the same square a little higher or lower on the screen.
2. A mine never flagged takes a flag on the win, and shows as the iron mine through its cover on the loss. The pictures only
   show boards with every mine flagged.
3. The finish plays in the arcade stage's end hold (Minefield runs on `ArcadeCanvasStage`), as the guide's table says.

## Performance box (`box/performance.png`)

1. The fine moire in the beam is a smooth gradient.

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/minesweeper/`, 24 December)

1. **The box's words are the stored ones.** Parts read "Safe squares", "Accuracy", "Speed" where the picture writes its own names, and the line is the
   answer screen's ("Solved in 7.4 s", "57 of 60 safe squares").
2. A loss shows its three stored parts, Accuracy and Speed at 0 ("57 of 60 safe squares" under them). The picture shows two.
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.
