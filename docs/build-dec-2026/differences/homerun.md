# Home Run (`homerun`): built against signed

## Polish review, 24 December

The contact finish holds the pitcher at release, with the low slot for low deliveries. The winning floodlights and light along the stands are brighter. A tighter light picks out the glove on a catch. The diamond is wider and sits lower. Actual hit direction, base lamps, low bat angle, fielder size and catch position still depend on the run. Joe still owns the Easy ring decision.

The earlier comparison follows for context.

Sheets: `docs/design/build-sheets-dec-2026/homerun/` (made by `bun scripts/shots/signed-compare.ts homerun`). The tool
shows the earlier full set beside the build; the final look is `look/frames/` (no buttons), and the camera, the batter
and the park are matched to that one. `3d/` holds what players get since 24 December, the signed park drawn live. The top
level is the 2D view, kept for weak phones, reduced motion and Battery saver. Struck items are closed.

Most visible first.

## The whole screen

1. **No Contact and Power buttons**, though the finish, the box and the full set still show them. The build note and the
   final look have none: the swipe is the swing.
2. **In the finish and box pictures the camera sits a little further back** (the plate about 45 px higher at 390x844, 15%
   smaller). Those pictures were made on the earlier full set. The build keeps the final look's camera all through, so
   nothing jumps when the round ends.

## Play screen

3. **There are seven fielders, where the picture shows four.** They stand where the game has them, and the lit gaps lie
   between them, so on many batters the gaps are narrower than the two broad ones signed.
4. **The pitch is lit by its kind.** Its slim trail starts white and takes the pitch's colour. The signed trail runs pink to
   green on its one pitch.
5. **Easy has a thin white ring that closes on the ball** as it nears the plate. The signed pictures do not show it; the
   rules page gives it to Easy.
6. **The batter has poses the pictures do not show:** loading as the pitch comes, a low swing for a low pitch, and the
   wrap after the swing. They are the mockup's own model posed again.

## Finishes

7. ~~The batter stands in his follow-through in the win and the catch.~~ Closed: the swing that ends the round is held, bat
   out over the plate.
8. ~~The pitcher is back in his set in the win and the catch.~~ Closed: he is held at the end of his throw. (Signed, his arm
   is a moment earlier in the same throw.)
9. **The win: the last ball goes where it was hit,** up past the board or into the stands, not always past the right-hand
   base lamp.
10. ~~The win's second run of light along the stands is not drawn.~~ Closed: a run of gold light crosses the stands under
    the upper deck.
11. **The catch is made where the ball comes down,** by the fielder who took it, so he can be small and near the middle.
    Signed, he is large at the right-hand wall, holding the ball in front of him; built, he holds it up over his head.
12. ~~The strikeout ball rests about 20 px smaller.~~ Closed: it comes up at the viewer past the plate, to the signed size, and
    its trail fades to a trace. Where it rests still follows the pitch.
13. **After a time-out the base lamps stay lit** when runners were on. Signed, they are empty.
14. ~~The clock ring reads 0 in every finish.~~ Closed by the foundations: it holds the time left when play ended, and 0 only
    after a time-out.

## Performance box

15. **The result line is in Archivo**, not the signed serif (one font, DESIGN.md).
16. ~~The part names are "Runs" and "Hits and walks".~~ Closed: "10 runs" and "10 hits or walks", as signed, with the stored counts.
17. **The result line says what is stored:** "2 over the wall" and "Time ran out at the plate" as signed. For the last out the
    picture says "Caught at the wall" or "Strike three for the final out"; which of them it was is not stored, so the line
    stays the answer reveal's.
18. ~~The score does not count up in its lamps.~~ Closed: it does, and the sheets are taken once it has finished.

## The 3D view

19. ~~It still shows the older park.~~ Closed: `homerunRev` 9 plays in the signed park, with the mockup's own batter, pitcher,
    fielders, runners and crowd. Older rounds keep the park they were played in.

## What is left, and why

- **Joe's decision:** 5 (Easy's ring, which the rules page asks for and the picture leaves out).
- **By the build note or a rule:** 1 (no buttons), 2 (the final look's camera, all through), 15 (one font), 17 (only stored
  results).
- **The round itself:** 3, 4, 6, 9, 11 and 13.
- **Painted art needed:** none.
