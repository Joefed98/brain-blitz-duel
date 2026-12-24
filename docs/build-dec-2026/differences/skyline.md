# High Rise: differences left from the signed pictures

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
