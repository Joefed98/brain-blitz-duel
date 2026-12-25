# Round Trip (`roundtrip`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert mid-play (the only state in `look/`), and the finish and box on Easy at
390x844, on the pictures' own deals and routes. Then with `scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/mid-play.png`)

1. The count has no pill (build rule 2). The picture was drawn before that rule.
2. ~~The fields, hedges and copses are not the same plots.~~ Matched 24 December: the tilt, every field, its colour and its
   ploughing, the hedges and the copses leaf by leaf are read off the picture (`src/puzzles/logicB/land.data.ts`), at both
   sizes. A desktop's bigger map carries on with fields of the same kind.
3. ~~Which town has a church or a windmill differs.~~ Matched 24 December: the same town on the deal has the same buildings,
   roofs and bushes. The river, its signs, the leg signs, the way home and the map's edge stand where they do in the picture.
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
   run differently from the picture. Kept: the picture's own way round is not known on the phone.
2. ~~The dusk is greener, the lit road thicker and the towns' glows smaller.~~ Matched 24 December: the colours are measured
   from the picture.

## Performance box (`box/performance.png`)

1. ~~The lettering is lighter and the gold edges thinner.~~ Matched 24 December.
2. Its place on the screen is the shared box host's (about 14 px higher than the picture).

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/roundtrip/`, 24 December)

1. Settled by Joe, 24 December: the parts keep their stored names ("Finish", "Length", "Speed"), and a loss shows its one
   scored part with the time beside it.
2. The line is the signed one on a win ("Eight legs back to start."), from the stored towns. On a loss the legs still to
   travel are not stored, so the line is the answer screen's ("7 of 8 towns joined").
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.

## Settled by Joe

Nothing here needs painted art. The signed full-height map stays (Joe, 24 December), provided every control clears the bottom
of the screen by the existing amount: `bottom-clearance-check` measures Undo, Clear and Finish 16 px up at 375x667 and 390x844,
with and without a browser toolbar.

## The polish pass (25 December 2026)

Before and after beside the signed picture: `docs/design/build-sheets-dec-2026/roundtrip/polish-before-after.jpg`.

1. ~~The buttons were more orange than drawn, with a bright ledge.~~ Closed: the face, its light, its edge and its ledge are
   measured from the picture.
2. ~~"Finish", waiting, was pink.~~ Closed: the picture's pale blue-grey.
3. The map, towns, legs, signs, river, both finishes and the box were compared again and needed no change.
