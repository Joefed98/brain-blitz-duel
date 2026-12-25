# Safe Cracker (`safe`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert mid-play (the only state in `look/`), the finish on Easy and Expert and the
box on Easy at 390x844, on deals made up to match the pictures. Then with `scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/mid-play.png`)

1. The count is white with no pill (build rule 2). The picture's is yellow in a pill, drawn before that rule.
2. **Real deals have more clues than the pictures** (Expert 13, Hard 11, Normal 7; the Expert picture shows 10), so Normal,
   Hard and Expert use the picture's two-column card, with shorter rows on Expert.
3. Clues the pictures do not show: which dial is higher reads "3 > 4" (sealed: "3 ? 4"), and an opened difference reads
   "4 apart", because the rule never says which dial is higher and "= 4" after a minus would.
4. Try brightens once the open clues leave one code. The picture draws it dull at all times.
5. "Next clue −5" follows the count when the free keys are gone and another clue is needed (it was on the old lamp row).
6. After a wrong Try each broken clue turns red with a small cross. No picture shows this; the game page asks for it.

7. ~~The clue columns, card height, key tiles, circles, arrows and screws are 1 to 12 px out, and the room is darker at its
   sides.~~ Matched 24 December at both sizes: measured from the picture, which gives the card 52% of the room plus 28 px.

The drawn 3D vault door is gone: the signed door is flat brass and steel, so its 3D files were removed.

## Finish (`finish/finishes.png`)

1. **Loss: steel closes over every dial the open clues do not settle where it stands**, so more than one can close. The Easy
   picture closes only dial 3 while dials 1 and 2 are not settled either; closing one there would hint at the code.
2. ~~The steel, the gold room's light and its screws differ.~~ Matched 24 December: colours measured from the picture.

## Performance box (`box/performance.png`)

1. ~~The dials' rims, the plate's line and the lettering are lighter.~~ Matched 24 December.
2. Its place on the screen is the shared box host's (about 14 px higher than the picture).

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/safe/`, 24 December)

1. Settled by Joe, 24 December: the parts keep their stored names ("Finish", "Clean", "Speed"), and a loss shows its one
   scored part with the time beside it.
2. ~~The line is the answer screen's.~~ Matched 24 December: "All three dials aligned." and "Two of three dials aligned.",
   from the stored count of dials right.
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.

## Settled by Joe

Nothing here needs painted art. Which dials close on a loss stays as it plays today (24 December): every dial the open clues
do not settle.

## The polish pass (25 December 2026)

Before and after beside the signed picture: `docs/design/build-sheets-dec-2026/safe/polish-before-after.jpg`.

1. ~~The dials had plain round corners.~~ Closed: the picture's cut corners, pale top and left edge and brown foot, on the door
   and in both finishes.
2. ~~The door's screws were too white, with a slot right across.~~ Closed.
3. ~~The loss dimmed the dials and the steel evenly.~~ Closed: each set dial keeps a little light at its middle, the steel stays
   cold and its two bolts bright.
4. ~~No light caught the steel as it shut.~~ Closed.
5. ~~Try stayed too bright through both finishes.~~ Closed.
6. ~~The box's shutters were still over the score when it began to count.~~ Closed: parted by 0.4 s.
