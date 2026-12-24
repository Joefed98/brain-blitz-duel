# Safe Cracker (`safe`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert mid-play (the only state in `look/`), the finish on Easy and Expert and the
box on Easy at 390x844, on deals made up to match the pictures. `scripts/shots/signed-compare.ts` had not landed.

## Play screen (`look/mid-play.png`)

1. The count is white with no pill (build rule 2). The picture's is yellow in a pill, drawn before that rule.
2. **Real deals have more clues than the pictures** (Expert 13, Hard 11, Normal 7; the Expert picture shows 10), so Normal,
   Hard and Expert use the picture's two-column card, with shorter rows on Expert.
3. Clues the pictures do not show: which dial is higher reads "3 > 4" (sealed: "3 ? 4"), and an opened difference reads
   "4 apart", because the rule never says which dial is higher and "= 4" after a minus would.
4. Try brightens once the open clues leave one code. The picture draws it dull at all times.
5. "Next clue −5" follows the count when the free keys are gone and another clue is needed (it was on the old lamp row).
6. After a wrong Try each broken clue turns red with a small cross. No picture shows this; the game page asks for it.

The drawn 3D vault door is gone: the signed door is flat brass and steel, so its 3D files were removed.

## Finish (`finish/finishes.png`)

1. **Loss: steel closes over every dial the open clues do not settle where it stands**, so more than one can close. The Easy
   picture closes only dial 3 while dials 1 and 2 are not settled either; closing one there would hint at the code.

## Performance box (`box/performance.png`)

1. Its place on the screen is the shared box host's (about 14 px higher than the picture).

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.
