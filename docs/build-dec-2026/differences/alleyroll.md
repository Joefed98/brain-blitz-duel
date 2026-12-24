# Ringer (`alleyroll`): differences from the signed picture

Read off the sheets of `bun scripts/shots/signed-compare.ts alleyroll` in `docs/design/build-sheets-dec-2026/alleyroll/`
(the 3D view; the same names with `-2d` are the 2D view a weak phone gets). Both sizes unless one is named. Most visible first.
The look is the newest picture, with the spaced RINGER sign. The tool pairs the look sheets with the older `look/full-set/`
pictures, so `look-newest.jpg` puts the newest picture beside the build.

1. **The wheel is smaller and higher.** Signed about 256 px across at 390x844; built about 198, and about 140 on Easy. At
   375x667 signed about 220, built 154. It is the size and place the ball meets it.
2. **Two rings of cups on Normal, Hard and Expert:** eleven or twelve cups about 36 px wide, against the signed single ring of
   six about 72 px wide. Easy has the one ring of six.
3. **The ball is about 28 px wide,** signed 68, at 390x844. It is drawn at the size that rolls.
4. **The speed lanes are shorter:** about 58 by 85 px at 390x844, where the signed ones are about 80 wide and run off the bottom. They cover the
   stretch that speeds a ball.
5. **The lane is narrower than the board,** with a second gold rail at each side.
6. **At 375x667 the whole machine is in view,** with the dark sides of its neighbours; the board is about 260 px wide, signed about 292. This keeps the
   ball in view (Joe's note).
7. **Pockets:** both are dark until the game lights one green. The signed picture has one lit.
8. **Expert's pin** stands on the lane. No signed picture has one.
9. **Finishes and box: the sign.** The signed ones have the older, larger sign; built with the newest.
10. **Win: the tickets** come out of the slot into the same pile, and one more strip runs from it to the bottom of the screen.
    The signed frames show a black hole behind the falling tickets, a fault in the picture that is not built.
11. **Win: the last ball.** Signed it lies in the gold cup. Built, it lies in a cup only when the last ball went into one.
12. **Win and losses: the balls left.** The lamps show the balls not yet rolled: none after a full round. Signed, three stay lit.
13. **Losses: the gate** comes up as signed, 280 px wide on a 390 screen where the signed one is 325, to fit the narrower lane.
14. **Box: the middle ticket.** Signed, the points of each kind of ball over its count ("120, 5 x Gold"). The server stores the
    total and two counts, so built it is "200 Ring points", "5 Gold cups" and "7 Bank shots".
15. **Box: the result line.** "Time ran out after 5 balls" is built as signed. "Gold on the last ball" and "Last ball hit the
    outer ring" are not stored: built, "200 ring points from 9 balls".
16. **Box: the figures** are the app's Archivo, about a fifth wider than the signed condensed ones.
17. **Box: size and place.** About 312 px wide, signed about 303 at 375x667; its top is 6 px higher there, level at 390x844.

## Polish after the 3D handoff

The cabinet has less glare, the live strip casts more cyan light and the nine lamps have a softer halo. On a win the ribbon folds back on the pile in 3D, with the matching pile pose in the fallback (10). On both losses the shutter reaches across the trim, about 325 px at 390 wide (13). The tickets have condensed Archivo figures and the compact strip scales to about 303 px (16–17).

The ball, cups, wheel, lane widths and boost areas follow the actual deal and collision bounds (1–5, 8). The short screen keeps the whole ball visible (6). Only earned pockets light up (7). The current sign stays (9), the final ball and lamp count reflect the run (11–12), and the ticket parts and last line use the stored breakdown (14–15). No new image or model bytes.
