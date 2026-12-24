# Exact (`target`): differences from the signed pictures

Built for today's rounds (`exactParRev` 2); older rounds and the recorded intro demo keep their own screens and reveals. The same
taps (two side sums, an undo, a refused division, Clear, then a solution) send the same answer and score the same, 200, on the old
screen and this one. Compared by eye at 375x667 and 390x844: `docs/design/build-sheets-dec-2026/target/`. The plate, the keys, the
signs and the two buttons stand within 2 px of the pictures. Most visible first.

1. **"Lock in" is gone**, as in the pictures and the agreed controls (`docs/gameplay/games/target.md`). It only ended a round
   early, with nothing extra for the time left; now the clock sends the closest number. Enter still does it on a keyboard. Help
   still tells players about it: see "For Joe".
2. **Today's rounds need more numbers than the pictures show.** Normal's shortest sum takes five, so in the win five or six keys
   leap (the pictures have three). They are smaller and close together at the plate, second row included, and the sum moves down
   onto its cream strip as soon as they rise, so they never cover it.
3. **The box's words are the stored ones**: "Completion", "Speed", "Par" and "Solved in 41.6 s" for the win. For the loss the
   server stores one part, so it has one ruled row where the picture has three (two of them 0).
4. **A number made on the way** stands at the right of the sum in mint, as drawn, and is tapped there to use it. With two or three
   made at once (no picture) they stand side by side, smaller, the picked one mint and the others cream.
5. **Long sums** shrink to stay on one line (28 px down to 12 px).
6. **The deals differ**, so the numbers, the pars and the used keys do too.
7. **The win's light** is drawn in code: the rings, rays and tails are thinner than the painted ones, and the glass has a little
   less light and shade across it.
8. **A loss with no step made** has no picture: the plate keeps its target and par, a dash stands under it and the board dims.
9. **Between two targets** (Hard, Expert; no picture) the plate and the used keys turn gold for the 1.1 s before the next rack.
10. **Hard** has no picture; it is Expert with two dots.

## For Joe (not edited here)

`src/lib/duel/instructions.ts`, Exact's how-to:

- old: "Tap the chosen sign again" / "to drop it. Undo takes a step back. Start again restores the rack."
  new: "Tap the chosen sign again" / "to drop it. Undo takes a step back. Clear restores the rack."
- old: "Lock in" / "your closest number once you have made a step; it turns gold when it can be used."
  new: remove the line.
