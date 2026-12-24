# Crazy Golf (`minigolf`): built against signed

## Polish review, 24 December

The win lens compensates for a short camera stand on golfRev 7. Both sizes now show more sky and green, with a smaller flag. The dealt pier, view angle, light spread and flag silhouette still differ from the example. The card has more space inside its rule, a lower hole grid and tighter part rows. “On target” can still fit on one line. The play camera, ball and kerbs are unchanged. Joe still owns items 3, 4, 6 and 16.

The earlier comparison follows for context.

Sheets: `docs/design/build-sheets-dec-2026/minigolf/` (made by `bun scripts/shots/signed-compare.ts minigolf`). `3d/`
holds what players get since 24 December, the 3D view, which is the signed picture's own. The top level is the 2D view, kept for
weak phones, reduced motion and Battery saver.

Most visible first. A line struck through was closed and checked on the sheets.

**What is left needs Joe:** nothing. **Kept as built (Joe, 24 Dec):** 3 (ball size), 6 (softened corners), 16 (the loss
camera). **By rule or by the deal:** 2, 7, 8, 9, 15, 17, 18. **Needs painted art:** nothing.

## The whole screen

1. ~~Players see the 2D view.~~ **Closed 24 Dec:** 3D is on for everyone. The signed play screen, finishes and boxes are all the 3D pier from behind the ball. On a
   weak phone the same pier, felt, windmill, putter, power ring, dusk and box are drawn from straight above.

## Play screen, 3D

2. **The holes are not the mockup's holes.** The mockup's windmill hole and ladder hole were drawn for the picture. The
   built screen draws the dealt hole, so what stands ahead of the ball (castle, loop, windmill, pond, ramp) and how far
   away it is changes by hole. Nothing in the deal was changed.
3. **The ball is about 15 % bigger** than signed (about 36 px across against 31 px at 390 wide). Kept (Joe, 24 Dec). It is drawn at the
   sim's own radius, which the 2 px bounds rule fixes.
4. ~~A cream kerb shows at the foot of the screen on holes whose tee is close to the hole's near edge.~~ **Closed 24 Dec:**
   on such a lie the camera tips up just enough (6 degrees at most at 390x844, 3 at 375x667) and, on a few holes with a
   slanted near edge, also rises over the ball (4 and 9 degrees at most). Measured on all 358 banked holes from the tee: no
   kerb at the foot on any at 360x640, 360x800, 375x667, 390x844, 414x896 or 430x932, with the ball, the aim line and the
   power ring whole. Where the tee sits lowest, a strong pull carries the club's head off the foot. Left alone, as no
   such move clears them: 1102, 1108 and 1114 (and their mirrors) on a 320x568 phone, 1110 and 1116 on a tablet.
5. ~~The aim line is shorter on a soft pull.~~ **Closed 24 Dec:** the line leaves the arrowhead and is
   never a stub, on a putt or a chip.
6. **Kerb corners are softened, not fully round.** Kept (Joe, 24 Dec). The dealt outline is a polygon. Each corner is now a curve that stays
   inside the 2 px bounds rule (1.8 px); a rounder one would draw a wall where the ball does not meet it.
7. **Banks (slopes) are drawn as raised felt with chevrons**; the signed pictures have none.
8. **The Captain is in the opening sweep**, taking a practice stroke beside the ball at the tee, then flying off along
   the hole. The signed sweep frames have no figure. This follows the build brief, not the picture.
9. **On holes 2 to 5 the sweep plays with the clock running**, because the next hole starts on the run's own ticks and
   holding the clock there would be a rule change. The first hole's sweep plays before the clock, as the brief asks. A
   touch ends any of them at once and plays the ball.

## Play screen, 2D

10. ~~HOLE / PAR and STROKE pills are still written top left and top right.~~ **Closed 24 Dec:** gone on the dealt revision.
11. ~~The map button is the small live map with MAP under it, not the signed round scorecard button.~~ **Closed 24 Dec:** the signed round button.
12. ~~Easy and Normal keep the dotted preview and landing ring.~~ **Closed 24 Dec:** the signed short white line at every
   level, as in 3D.

## Finishes

13. **2D win:** ~~light beams, bulbs on the sails, the sails spinning up~~ **closed 24 Dec.** Only the low camera is left: it
    belongs to the 3D view.
14. **2D losses:** the evening goes out round a light on the cup, as signed, seen from above.
15. **3D win:** ~~the ball shows in the cup; the light is fainter~~ **closed 24 Dec.** There is still no windmill behind the
    cup unless the dealt hole has one there; the camera turns to put it in the picture when it can. It stands at the signed
    3.2 m from the cup on three dealt last holes in four, and nearer (2.3 to 2.9 m, with the lens now widened on golfRev 7) where walls leave no room.
16. **3D losses with the ball far from the cup:** the camera draws back and up over 0.9 s until the ball, the cup and the
    flag are all in the picture. With the ball near the cup, as signed, it stays low. `three-minigolf-check` asserts that
    frame. Kept (Joe, 24 Dec).

## Performance box

17. **Numerals are Archivo**, not the signed slab serif (one font, DESIGN.md).
18. **Two parts, not three.** The server stores Holes (120) and Par (80). The signed loss box shows holes, stroke bonuses
    and distance to cup as three rows; the third is not stored, so the page has two rows with more air.
19. ~~Part names are the stored ones.~~ **Closed 24 Dec:** "5 holes completed" (the stored count) and "On target", as signed.
20. ~~The result line is the answer reveal's own ("5 of 5 holed").~~ **Closed 24 Dec:** the signed words, from the
    stored counts: "Five at par", "Five at par or better", "Five holed", "Out of time", "Out of strokes".
21. ~~The box sits about 10 px higher than signed at 390 and 14 px higher at 375.~~ **Closed 24 Dec:** it lines up with the signed card at both sizes.

## Shared, not this game's

22. ~~The clock ring reads 0 in every finish.~~ **Closed 24 Dec** by the foundations: it holds the time left when play ended, and 0 only
    after a time-out.
