# Mosaic (`nonogram`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (start and mid-play), and the finish and box on both levels at 390x844.
First by eye, then with
`scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/start-mid-play.png`)

1. ~~Which of the wall's small tiles catch the light differs.~~ Matches: every tile's light or dark glaze, the nine glazes, the
   curve and the fade are read off the picture. Tiles hidden there by a board, button or count are a plain repeatable pick.
2. A line filled past its numbers still turns its numbers a soft red. The picture shows no such state; the game
   has it today, so it stays.

## Finish (`finish/finishes.png`)

1. **No dark bands behind matched column numbers.** The finish pictures show one down from the top of the screen behind every
   matched column; the look has none, and the look wins.
2. A row that was not matched but has some tiles keeps them flat in the shadow; the pictures only show empty unfinished rows.
3. Crosses still on the board fade out on the win and grey with their wells on the loss. The pictures show a board without any.
4. The old loss showed the finished picture faintly and ringed wrong tiles. The signed loss shows neither, so both are gone;
   the answer screen still shows them.

5. ~~The raised tiles' light, their black feet and the gloss differ a little.~~ Matches.

## Performance box (`box/performance.png`)

1. Its height on the screen is the shared box host's, not the picture's (36 px higher there).
2. ~~The lettering was lighter than drawn.~~ Matches: size, weight and the bars' width are measured from the picture.
3. The picture's lines "All 10 lines match" and "4 of 10 lines match" are not shown: the server stores squares, not lines, and a box
   shows only stored figures (Joe, 24 December midday).

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/nonogram/`, 24 December)

1. Settled by Joe, 24 December: the parts keep their stored names ("Finish", "Clean", "Speed"), and a loss keeps its one
   scored part with the time.
2. The line is the answer screen's ("Solved in 2.1 s", "12 of 13 squares right"): the lines matched are not stored.
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.

## The polish pass (25 December 2026)

Before and after beside the signed picture: `docs/design/build-sheets-dec-2026/nonogram/polish-before-after.jpg`.

1. ~~The laid tiles' corners were too round, their top light too long and their foot too thin.~~ Closed on the board and in
   both finishes.
2. ~~"Lines 3 / 10" was set a little tight.~~ Closed.
3. ~~The box's words came in after the score had begun to count.~~ Closed: the frame locks and the words are up by 0.4 s.
