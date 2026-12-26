# Pinball (`pinball`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/pinball/` (made by `bun scripts/shots/signed-compare.ts pinball` in the running app: every finish and box is a played round). Most visible first. CSS px; "at 390" is 390x844, "at 375" is 375x667.

1. **Finish and box pictures' older table.** They show ribbed ramps; the signed final look is the right hand table, "Revised ramps and arch", whose smooth ramps are built.
2. **Taller table.** The arch starts 10 px under the header, against about 48 at 390 and 30 at 375, and the parts stand as much higher (the upper bumpers about 55 px at 390). Every part is where the sim has it.
3. **Goal lamps.** A row of eight 18 px lamps above the slingshots; the picture has none. The rules page names them.
4. **Shooter lane.** While a ball waits Z L U O J stand up the lane, the wanted one flashing; the picture has only the spring, about twice as long as the built one.
5. **Under the table.** A plain dark strip of 13 to 16 px at the foot; the picture's table runs to the edge.
6. **Balls left.** Small chrome balls top left under the header. No picture shows lives.
7. **Called ramp's lamp.** Green while that ramp is called, with a bar for a combination's time; the picture has both triangles gold.
8. **Balls in play.** As many as the run has, one outside multiball; the picture has three. Locked balls wait beside LOCK.
9. **Sizes.** Flippers 50 to 62 px by level against 66. On a clock loss they stay as they were held.
10. **Win.** The build starts on the flash at the target: a run can end on any goal; the picture first flies a ball through the jackpot for about 300 ms.
11. **Losses.** The pink line runs along the guides under the flippers; the older table in the clip has it a little steeper. The rings close at the upper bumpers, so about 55 px higher or lower with the table.
12. **Box, bumpers.** Since 25 Dec 2026 the picture's four pairs, each the sum of two stored parts: TABLE + SKILL, LETTERS + DROPS, RAMPS + COMBOS, MULTI + JACKPOTS (55, 45, 60, 40 at most), so they add up to the stored score. The picture says RAMP + COMBO and MULTI + JACKPOT. The one case that does not add up: a played run that earned nothing stores the standard's 1. The three lines are the signed ones.
13. **Level pictures.** The tool sets the level sheets beside an older clock picture (a clock face, red side glow), not `look/pinball-*.png`; they were compared with the latter by hand.
14. **At 375.** The table is squashed in height, as the game already did; bumpers stay round.
15. **Timer after time ran out.** The 0 is red in a dimmed ring; the picture has it white in a bright red ring. Shared header, both sizes. On every other end the ring holds the time left, as signed.
16. **Behind the box.** The build dims the whole board evenly; the picture leaves the board above RUN BANKED at full strength. Shared stage.
17. **Box figures' font.** The app's one font in place of the picture's monospaced one.

## Closed in the 24 Dec 2026 polish pass

- Ramps: shaded glass, bright at the sides and falling away to a dark hollow, in place of flat black.
- Balls are dark polished chrome with a bright spot; bumpers sit in the signed warm glow.
- Win: the letters stay lit to the end, the bumpers and the lock burst gold with cyan and pink rings until 2.65 s, and the gold line reaches the arch at about 2 s.
- Ball lost: the blast opens from 0.45 s, eight rings climb and close one after another, and the pink line meets at the top of the arch at about 2.3 s.
- Time out: the pink bar comes down at the clip's pace with the rails behind it, and the ellipses close in turn.
