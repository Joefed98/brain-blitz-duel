# Crazy Golf (`minigolf`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/minigolf/` (made by `bun scripts/shots/signed-compare.ts minigolf`). The top
level is what players get today, the 2D view, because the 3D switch is off for every arcade game
(`src/config/threeConfig.ts`). `3d/` holds the 3D view, which is the signed picture's own.

Most visible first. A line struck through was closed and checked on the sheets.

**What is left needs Joe:** 1 (the 3D switch), 3 and 4 and 6 (the bounds rule), 16 (a check asserts it). **By rule or by the
deal:** 2, 7, 8, 9, 17 to 20, 22. **Needs painted art:** nothing.

## The whole screen

1. **Players see the 2D view.** The signed play screen, finishes and boxes are all the 3D pier from behind the ball. With
   the switch off the same pier, felt, windmill, putter, power ring, dusk and box are drawn from straight above. The 3D
   view is built and ready behind the switch. Turning it on is Joe's decision after the phone test.

## Play screen, 3D

2. **The holes are not the mockup's holes.** The mockup's windmill hole and ladder hole were drawn for the picture. The
   built screen draws the dealt hole, so what stands ahead of the ball (castle, loop, windmill, pond, ramp) and how far
   away it is changes by hole. Nothing in the deal was changed.
3. **The ball is about 15 % bigger** than signed (about 36 px across against 31 px at 390 wide). It is drawn at the
   sim's own radius, which the 2 px bounds rule fixes.
4. **A cream kerb shows at the foot of the screen** on holes whose tee is close to the hole's near edge. The signed tee
   is well inside the felt.
5. ~~The aim line is shorter on a soft pull.~~ **Closed 24 Dec:** the line leaves the arrowhead and is
   never a stub, on a putt or a chip.
6. **Kerb corners are softened, not fully round.** The dealt outline is a polygon. Each corner is now a curve that stays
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
    cup unless the dealt hole has one there; the camera turns to put it in the picture when it can.
16. **3D losses with the ball far from the cup:** the camera draws back and up over 0.9 s until the ball, the cup and the
    flag are all in the picture. With the ball near the cup, as signed, it stays low. `three-minigolf-check` asserts that
    frame, so holding the play camera instead needs Joe's yes.

## Performance box

17. **Numerals are Archivo**, not the signed slab serif (one font, DESIGN.md).
18. **Two parts, not three.** The server stores Holes (120) and Par (80). The signed loss box shows holes, stroke bonuses
    and distance to cup as three rows; the third is not stored, so the page has two rows with more air.
19. **Part names are the stored ones**, "Holes" and "Par", where the picture says "5 holes completed", "On target",
    "Stroke bonuses".
20. **The result line is the answer reveal's own** ("5 of 5 holed") where the picture says "Five at par", "Out of time",
    "Out of strokes".
21. ~~The box sits about 10 px higher than signed at 390 and 14 px higher at 375.~~ **Closed 24 Dec:** it lines up with the signed card at both sizes.

## Shared, not this game's

22. **The clock ring in the header reads 0** once the run ends. The signed win and stroke loss still show the time left.
