# High Rise: differences left from the signed pictures

## skylineRev 16, the thrown floor (1 January 2027)

The signed look, kept: the same painters, palette, street, city, moon, crane, lamps, windsock and finishes
(`src/lib/arcade/skyline16Look.renderer.ts` on `skyline15Look.renderer.ts`). What differs, and why:

1. **Floors differ.** Silver floors are as signed. Light ones are glass on one cable, heavy ones grey stone on four, because
   weights have to be seen before the floor lands.
2. **The steel** fills whatever storey a balanced floor leaves open, so it can be on either side, on both, or long. Signed: a fold on
   the narrow floor.
3. **Setbacks.** Every ten floors or so there is a ledge with planting and a narrower white deck. Not in any signed picture.
4. **The tower leans** over its top nine storeys when an overhang pulls it. Signed: upright.
5. **The crane swings**, so a wide floor is partly off the screen at the ends of its first passes. Signed: a sliding floor.
6. **The next two floors** move to the other side of the lamp when the crane is over them, and each hangs on its weight's cables.
7. **Finishes** as signed (gold light and the clearing sky; the lamps out and the city dark), over the tower the player built.
   A run that ends on the clock with a tall tower plays the win; one that ends low plays the clock's loss, as before.
8. **The box** has Floors, Level floors and one line on how it ended. Signed for the forty planned floors: "40 of 40 floors".

The rest of this page is skylineRev 15's.

Built 24 December 2026 for skylineRev 15 (the pairs), second pass the same day. Sheets:
`../../design/build-sheets-dec-2026/skyline/` (the compare tool's, built beside signed, both sizes). Most visible first. Files:
`src/lib/arcade/skyline15Look.renderer.ts`, `skyline15End.renderer.ts`, `src/puzzles/boxes/skylineBox.tsx`, art
`public/action/skyline/` (built by `docs/design/looks-dec-2026/action-2d/skyparts.py`, `bake_skyline.py`, then `far_city.py`).

The finish and box pictures still show the older orange building, three hearts and the lit cone's hard edges. The look
pictures win, so the finishes and the box stand over the silver, yellow and dark blue building and the crane's lamps. The win's moon is low on the left and its city low, as in the
look picture of the fortieth floor (`look/full-set/win-1.jpg`); the finish strip drew them as they stand half way up.

## Needs Joe's decision

1. **The folded steel on a hanging narrow floor sits inside the floor's own edge** (signed: folded outside it, 15 px wide).
   Drawn art must stay within 2 px of what the sim collides, so drawing it outside needs his yes or a new stamp.

## Follows from the run itself (nothing to paint)

2. **Loss: the fallen floor is the one really missed**, at its real width, so after many trims it is narrower than signed.
3. **Loss: a tower that stopped lower stands lower in the picture**, with the crane over it (signed: 26 floors high).

## Struck in the second pass

The loss's camera is back in 0.4 s, before the floor is a storey down; bursts at the roof and the street at the signed size;
the win's pink sky and white moon; the moon right early in the climb and left late, as in the pictures; the tiled roof on the
floor in the air; the top two floors lit under the lamp; the far city in the signed picture's own shapes; the box sign's
grain and a shadow for each part; the box's words ("Tower complete", "Last floor fell"; the clock's end, which has no signed
box, says "Time ran out" as the other games' do).

## Codex polish

Folded supports now reach the signed 15 px width where a third of the floor allows it, with a bright outer flange and a recessed seam. The window sweep reflects on the rising crane hook. Losses dim the city further and soften the tower light. The crane sign shrinks to 302 px on the short viewport and sits lower on both. Its number of floors and lit windows now read the stored blocks count directly.

The fold stays inside the floor. The missed width and tower height are still the run's own. The approved tower colours, lamps and low late moon take priority over the old finish. There is no separate signed clock loss.
