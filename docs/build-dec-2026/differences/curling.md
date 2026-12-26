# Curl Champ (`curling`): built against signed

## Polish review, 24 December

For a finish following the last live stone, the view and sweeper now ease back to the far hog line. The stones keep their real positions. A red response or a dead stone still calls for the house view. The stone box sits lower and its two targets sit further inside the rim. This updates item 7 for live throws. The red line is now visible at both sizes, though the house is smaller than signed. Easy shows the aim and the new Expert sheet catches the sweep, later than the signed slide. Play, controls and stored results are unchanged. Joe should review the new framing along with items 4 and 6.

The earlier comparison follows for context.

Sheets: `docs/design/build-sheets-dec-2026/curling/` (made by `bun scripts/shots/signed-compare.ts curling`). `3d/` holds what
players get since 24 December, the signed arena drawn live. The top level is the 2D view, kept for weak phones, reduced motion
and Battery saver; its hall, ice, hero and stones are pictures of the same 3D scene. Struck items are closed.

Most visible first.

## Play screen

1. **The bottom bar is gone.** The signed pictures show In, Out, a power bar and Throw. `curlRev` 7 has none of them, and
   the build note says the code is right. The power shows as a slim upright bar at the right edge, only while the stone
   is pushed and slides out.
2. **While you aim, the camera is over the house.** The signed play picture is the moment of the slide, and the slide matches
   it: the same hall, hero, blue start light and red ribbon. The look sheets are taken at the aim, so they pair two moments.
   ~~The aim's framing was the older one.~~ Closed: it is the signed aim camera, on `curlRev` 7 only.
3. **The aim has a blue rail with a white ring at the stone's end, a gold ring at the target and light dots between**
   (whole on Easy, a third on Normal, none on Expert). They are the controls' own marks and have no signed picture.
4. **The hanging house screen has a row of small dots under it**, one a stone, gold or red in the order thrown. It stands
   in for the old "STONE 3/8" and "RED IN" labels. Kept (Joe, 24 Dec).
5. **2D only, at 375x667, the screen sits 21 px further in from the left**, because the whole sheet is fitted to the height and
   the hall is painted on past its sides.
6. ~~A small gold arrow by the start ring shows which way the stone will turn.~~ **Closed 24 Dec:** gone, with no mark in its
   place. The stone itself waits in the start ring and its handle turns the way it will curl, clockwise to the right and
   anticlockwise to the left, and goes on turning that way up the ice. With reduced motion it lies still, leaning that way.

## Finishes

7. **The camera is where the last stone stopped.** The signed finishes hold it near the red line with the hero in front of
   the house. When the last stone reaches the house, the built camera has followed it there, so the house is larger and
   the red line is out of the picture. The time-out finish has the signed place, a little further back at 375x667.
   Kept (Joe, 24 Dec): a finish never cuts away from what is on screen.
8. ~~The win's flood lights are a little cooler and the crowd a shade darker.~~ Closed in the live arena: gold and blue floods,
   and the crowd is up and out of focus behind the house, as signed. The 2D view keeps its mostly white floods.
9. **Stones are where the round left them**, so the group in the house differs from the picture's.
10. ~~The clock ring reads 0 in every finish.~~ Closed by the foundations: it holds the time left when play ended, and 0 only
    after a time-out.

## Performance box

11. **The score is in Archivo**, not the signed serif (one font, DESIGN.md).
12. ~~The part names are the stored ones.~~ Closed: "Best six" and "In the house", as signed. They are the same two stored parts. (Since `curlRev` 8, 26 Dec 2026, the first reads "All four": every stone pays.)
13. ~~The result line is the answer reveal's own.~~ Closed as far as the server's stored results go: "Time ran out before
    release", and "Red held the button" when a red is left nearest it, as signed. The outdrawn sheet's own round ended with
    the player's stone nearest, so it keeps the reveal's line, as a win does: whether the last stone
    made it is not stored.

## The 3D view

14. ~~It still shows the older rink and the Captain.~~ Closed: `curlRev` 7 plays in the signed arena, with the mockup's own
    models, crowd and lights. Rounds of `curlRev` 5 and 6 keep the rink they were played in.

## What is left, and why

- **Joe's decision:** none.
- **Kept as built (Joe, 24 Dec):** 4 (the row of dots) and 7 (the finish stays where the last stone stopped).
- **By the build note or a rule:** 1 (no bottom bar), 3 (the controls' marks), 11 (one font), 13 (the win's line: only stored results).
- **The round itself:** 2 (the sheet's moment), 9 (where the stones stopped).
- **Only in the weak-phone view:** 5.
- **Painted art needed:** none.
