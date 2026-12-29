# Swerve: differences left from the signed pictures

Built 24 December 2026, second pass the same day. Sheets: `../../design/build-sheets-dec-2026/swerve/` (the compare tool's, built
beside signed, both sizes). Most visible first. Files: `src/lib/arcade/swerve4Look.renderer.ts`, `swerve4End.renderer.ts`,
`src/puzzles/boxes/swerveBox.tsx`, art `public/action/swerve/`.

## Needs Joe's decision

1. **Big rocks are still a little rounder in play.** Signed: outlines dented to about 12 % of the radius. A rock may be drawn no
   more than 2 px off the circle the sim collides, so built: corners 2 px out, dents 2 px in, and deeper shaded dents inside
   the outline that read as a ragged edge. Going all the way needs a new collision shape on a new stamp.

## Follows from the run itself (nothing to paint)

2. **Loss: the rock at the end is the one that really hit her**, at its real side, so it is often a teal one at the left. Signed:
   an iron one at the right that rolls out of the picture.
3. **Win: the pink light behind the ship is the look picture's soft cloud**; the signed finish has a cloud of flat angular
   facets, which came from its older sky.

## Struck in the second pass

Teal veins on small rocks; the loss's planet, top left at the signed size; the blue haze with eight teal pieces; the wreck
pointing right over a dark sky; the win's cream wakes in pale teal and their width; about 14 pieces of stone left hanging;
the box's words ("Storm cleared", "Last shield lost"); the box's inner blue edge and its grain.

## Codex polish

The impact rock now rolls out below the wreck on its actual side. The orange light holds through the breakup, the pod settles relative to the visible height, and the Lance lights a broader cyan burst only after firing. The console has wider, upright segments and finer metal lines. Large rocks have longer shadow planes and broken highlights painted inside the existing clip.

The play silhouette still follows the collision circle. The impact side and material still depend on the run. The soft cloud follows the signed play sky. The signed mid-play Lance requires a charged shot and is absent in idle frames.
