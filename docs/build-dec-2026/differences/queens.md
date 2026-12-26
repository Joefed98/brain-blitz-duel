# Crowns (`queens`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (start and mid-play), and the finish and box at 390x844.
First by eye, then with
`scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/start-mid-play.png`)

1. **The quota line stands above the buttons** (Joe, 24 December). The picture has none.
2. **The zoom switch is gone on Hard and Expert.** The picture has three buttons and no zoom, so the old close-up is not
   reachable. A square on Expert is 37.5 px across on a 390 px phone and 36 px on a 375 px one, as drawn.
3. A crown breaking a rule still turns red with a ring round it. The picture shows no such state.
4. ~~The wallpaper's lilies are simpler than the picture's.~~ Matched 24 December: redrawn from the picture, with the lighter
   diamonds, the brighter lattice, and the board, crowns, pearls and crosses at their measured sizes.

## Finish (`finish/finishes.png` "New win", `finish/loss-from-final/finishes.png`)

1. The board keeps its square cells and its place through the finish; the finish pictures stretch it to the buttons. The look wins.
2. ~~The crowns keep the look's heavier outline.~~ Matched 24 December: the finish thins it to the picture's fine brown line.
3. The loss's searching light picks the first column and last row still short of a crown, so on Expert it can fall elsewhere
   than in the picture. It is worked out from the board everyone sees, never from the answer.

## Performance box (`box/performance.png`)

1. It hangs about 25 px lower than the picture: its place on the screen is the shared box host's.

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/queens/`, 24 December)

1. Settled by Joe, 24 December: the parts keep their stored names, and a loss keeps its one scored part with the time.
2. The line is the signed one on a win ("All five regions crowned."). On a loss the regions left empty are not stored, so the
   line is the answer screen's ("4 of 5 crowns right").
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.

## The polish pass (25 December 2026)

Before and after beside the signed picture: `docs/design/build-sheets-dec-2026/queens/polish-before-after.jpg`.

1. ~~The board crown's gleam ran over its outline and its inner notches were too deep.~~ Closed.
2. ~~The win's crowns were browner than drawn.~~ Closed: their shadow was falling on their own gold.
3. ~~The ruby was small and dull, and the second small sparkle was missing.~~ Closed.
4. ~~The loss's kept crowns had no gold line round them.~~ Closed.
