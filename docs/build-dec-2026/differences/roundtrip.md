# Round Trip (`roundtrip`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert mid-play (the only state in `look/`), and the finish and box on Easy at
390x844, on the pictures' own deals and routes. `scripts/shots/signed-compare.ts` had not landed.

## Play screen (`look/mid-play.png`)

1. The count has no pill (build rule 2). The picture was drawn before that rule.
2. The fields, hedges and copses are drawn in code: the same tilt, colours, sizes and density, but not the same plots.
3. Which town has a church or a windmill differs. Start always has the church.
4. **A dotted lane still shows which two towns the free ferry joins** until that leg is drawn. The picture shows only the
   boat (its ferry leg is already drawn), and without the lane a player could not tell before drawing.
5. Crossed legs still get their red ring. The picture shows none crossed.
6. Undo or Clear on a closed loop still asks for a second press; the warning now takes the count's place. Not in the picture.

**Follows the picture, and worth knowing:** the map now fills the space, so it is taller than the old 3:4 map and up and down
is stretched more than side to side. Distances, scoring and the drag target (22 px) are unchanged, and each drawn leg shows
its true cost, but a leg's length on the screen is no longer an exact guide to its km. The best length, the towns count, the
hint line and the paid-crossing badges on the legs are gone, as drawn.

## Finish (`finish/finishes.png`)

1. The missing legs join the unvisited towns by the nearest one each time, never from the best route, so on Expert they can
   run differently from the picture.

## Performance box (`box/performance.png`)

1. Its place on the screen is the shared box host's (about 14 px higher than the picture).

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.
