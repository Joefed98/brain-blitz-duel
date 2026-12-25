# Exact (`target`): differences from the signed pictures

Built for today's rounds (`exactParRev` 2); older rounds and the recorded intro demo keep their own screens and reveals. Proof
(first pass): the same taps (two side sums, an undo, a refused division, Clear, then a solution) send the same answer and score the same,
200, on the old screen and this one. Compared with `scripts/shots/signed-compare.ts target` at 375x667 and 390x844; both ends
were played in the running app. Sheets: `docs/design/build-sheets-dec-2026/target/`. The plate, keys, signs and the two buttons stand
within 2 px of the pictures. Most visible first.

1. **The box's words are the stored ones.** Win: "Finish", "Par" and "Speed" where the picture has "Target hit", "Time"
   and "Par"; the line is the signed one ("790 in 4 steps") with one target, the reveal's own with two or three. Loss: two ruled
   rows, "Progress" and "Time" ("75 s of 75"), where it has three (two of them 0). Its line is the signed one ("400 was 390
   short"), for the closest number made; with nothing made it is the reveal's own. Two rows stand 30 px apart; the picture's three 20 px.
2. **Today's rounds need more numbers than the pictures show.** Normal's shortest sum takes five, so in the win five or six keys
   leap (the pictures have three). They are smaller and close together at the plate, second row included, and the sum moves down
   onto its cream strip as soon as they rise, so they never cover it.
3. **"Lock in" is gone**, as in the pictures and the agreed controls (`docs/gameplay/games/target.md`). It only ended a round
   early, with nothing extra for the time left; now the clock sends the closest number. Enter still does it on a keyboard. Help
   no longer mentions it.
4. **A number made on the way** stands at the right of the sum in mint, as drawn (38 to 40 px), and is tapped there to use it.
   With two or three made at once (no picture) they stand side by side at 28 px, the picked one mint and the others cream.
5. **Long sums** shrink to stay on one line (28 px down to 12 px).
6. **The deals differ**, so the numbers, the pars and the used keys do too.
7. **A loss with no step made** has no picture: the plate keeps its target and par, a dash stands under it and the board dims.
8. **Between two targets** (Hard, Expert; no picture) the plate and the used keys turn gold for the 1.1 s before the next rack.
9. **Hard** has no picture; it is Expert with two dots.
10. **The number on the chosen key stands 9 px higher than drawn** while it is held: that is the app's shared pick-up lift, the same
   in every game, so it stays.

## Closed in the polish pass (25 December 2026)

Before, after and signed side by side: `docs/design/build-sheets-dec-2026/target/polish-before-after.jpg` (same deal and moves).

- Look: three slanted bands of light and a dark foot in the glass; the brass frame's lit and shaded lips; the slanted fold on the
  gold, mint, blue and teal metal, with softer grain; deeper two-tone sides; heavier sum; brighter mint; every number, sign and
  word within 1 to 2 px.
- Win: small bright tiles with a deep amber side and brown numbers, wide rings that open round the par, a flash behind the
  number, longer tails, finer rays, thin stars, the glowing bars, lighter gold on the unused keys and a glow over the used ones.
- Loss: bigger numbers on the plate, the two lights on the painted slope and place, a wider glow on the line and its star.
- Box: the brass edge in four steps with a deep foot, the inner line, lit screws, wider numbers, the button's dark lip; places
  within 1 px.

## Help, corrected with Joe's yes (24 Dec 2026)

`src/lib/duel/instructions.ts`, Exact's how-to: "Start again restores the rack." is "Clear restores the rack.", and the "Lock in" line is gone.
