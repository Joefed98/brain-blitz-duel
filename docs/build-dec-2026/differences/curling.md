# Curl Champ (`curling`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/curling/` (made by `bun scripts/shots/signed-compare.ts curling`). Players get
the 2D view, because the 3D switch is off for every arcade game (`src/config/threeConfig.ts`). Its hall, ice, hero and
stones are pictures of the signed mockup's own 3D scene, taken through the game's cameras.

Most visible first.

## Play screen

1. **The bottom bar is gone.** The signed pictures show In, Out, a power bar and Throw. `curlRev` 7 has none of them, and
   the build note says the code is right. The power shows as a slim upright bar at the right edge, only while the stone
   is pushed and slides out.
2. **While you aim, the camera is over the house**, as the code's camera is. The signed play picture is the moment of the
   slide; the look sheets were taken at the aim. The slide itself matches: the same hall, hero, blue start light and red
   ribbon, about 40 px higher in the frame.
3. **The aim has a blue rail with a white ring at the stone's end, a gold ring at the target and light dots between**
   (whole on Easy, a third on Normal, none on Expert). They are the controls' own marks and have no signed picture.
4. **The hanging house screen has a row of small dots under it**, one a stone, gold or red in the order thrown. It stands
   in for the old "STONE 3/8" and "RED IN" labels.
5. **At 375x667 the screen sits 21 px further in from the left**, because the whole sheet is fitted to the height and the
   hall is painted on past its sides.
6. **A small gold arrow by the start ring shows which way the stone will turn.** Not in the picture.

## Finishes

7. **The camera is where the last stone stopped.** The signed finishes hold it near the red line with the hero in front of
   the house. When the last stone reaches the house, the built camera has followed it there, so the house is larger and
   the red line is out of the picture. The time-out finish has the signed framing.
8. **The win's flood lights are a little cooler** (mostly white, two blue) than the signed gold ones, and the crowd stays
   a shade darker.
9. **Stones are where the round left them**, so the group in the house differs from the picture's.
10. **The clock ring reads 0** in every finish on the sheets; that is the capture's own clock.

## Performance box

11. **The score is in Archivo**, not the signed serif (one font, DESIGN.md).
12. **The part names are the stored ones:** "Stones" and "Final house" where the picture says "Best six" and "In the
    house".
13. **The result line is the answer reveal's own** ("7 thrown, 6 on the button") where the picture says "Last stone on the
    button", "Time ran out before release", "Red held the button".

## The 3D view (off for players)

14. **It still shows the older rink and the Captain**, with the new house screen and power bar over it. The signed arena is
    in the 2D view only.
