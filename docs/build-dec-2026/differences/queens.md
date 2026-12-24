# Crowns (`queens`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (start and mid-play), and the finish and box at 390x844.
Sheets were made with the session's own side-by-side tool; `scripts/shots/signed-compare.ts` had not landed.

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
