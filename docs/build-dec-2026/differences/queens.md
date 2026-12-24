# Crowns (`queens`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (start and mid-play), and the finish and box at 390x844.
First by eye, then with
`scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/start-mid-play.png`)

1. **The quota line stands above the buttons** (Joe, 24 December). The picture has none.
2. **The zoom switch is gone on Hard and Expert.** The picture has three buttons and no zoom, so the old close-up is not
   reachable. A square on Expert is 37.5 px across on a 390 px phone and 36 px on a 375 px one, as drawn.
3. A crown breaking a rule still turns red with a ring round it. The picture shows no such state.
4. The wallpaper's lilies are drawn in code and a touch simpler than the picture's.

## Finish (`finish/finishes.png` "New win", `finish/loss-from-final/finishes.png`)

1. The board keeps its square cells and its place through the finish; the finish pictures stretch it to the buttons. The look wins.
2. The crowns keep the look's heavier outline; the finish pictures draw a thinner one.
3. The loss's searching light picks the first column and last row still short of a crown, so on Expert it can fall elsewhere
   than in the picture. It is worked out from the board everyone sees, never from the answer.

## Performance box (`box/performance.png`)

1. It hangs about 25 px lower than the picture: its place on the screen is the shared box host's.

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/queens/`, 24 December)

1. **The box's words are the stored ones.** Parts read "Finish", "Clean", "Speed" where the picture writes its own names, and the line is the
   answer screen's ("Solved in 2.1 s", "4 of 5 crowns right").
2. **A loss has one scored part**, so the shared host adds the time as a second ("60 s of 60"). The picture shows two scored parts.
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.
