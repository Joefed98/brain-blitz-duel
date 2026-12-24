# Swerve: differences left from the signed pictures

Built 24 December 2026. Sheets: `../sheets/swerve.jpg` (signed over built, 390×844 and 375×667), `../sheets/swerve-levels.jpg`
(Easy, Hard, Expert). Most visible first. Files: `src/lib/arcade/swerve4Look.renderer.ts`, `swerve4End.renderer.ts`,
`src/puzzles/boxes/swerveBox.tsx`, art `public/action/swerve/`.

1. **Rocks are rounder.** Signed: ragged outlines, dents to about 12 % of the radius. Built: the outline is at most 2 px off
   the sim's circle at the size drawn (the bounds rule), so a rock over 40 px in radius reads as a ball. The finishes' own
   rocks, which the sim does not hold, are cut ragged (17 %). Closing this in play would need the sim's collision shape to change.
2. **The teal rocks' veins cover less of the face** at sizes under 30 px: the signed ones are drawn with 2 to 3 px veins,
   built about 1.5 px.
3. **Loss: the planet stays where play had it** (top right, 236 px wide). The signed loss frames have it top left and about
   300 px wide. Kept so nothing jumps when the finish starts.
4. **Loss: what hit her is the rock that really did**, at its real side and size, so it is often a teal rock and not the
   signed 230 px iron one at the right.
5. **Loss, last frame: no cyan haze or drifting teal pieces at the left** (signed: seven pieces round (110, 420)).
6. **Win: the wakes are blue white**, signed cream inside pale teal, and about 3 px narrower each.
7. **Win: teal pieces left at the end are fewer** (built 6 to 8, signed about 14) and most are crystals, not cubes of stone.
8. **Box: part names are the stored ones**, so "Near misses" stands where the picture says "Near miss" (12 px, squeezed to
   74 px wide). The line is the app's own wording and takes two rows when it is over 18 letters.
9. **Box: the hull's inner blue edge is about 1.5 px heavier** than signed, and the shell has no leather-like grain.
