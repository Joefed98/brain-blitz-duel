# Strikeout (`strikeout`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/strikeout/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the signed picture, the
build before the polish and the build after it side by side on the signed pictures' own boards. Most visible first. "Decided"
lines are not work.

## Left
1. **Tiles in the finish**: the finish sheet's older tiles have a thin ledge and 9 px dots; the build keeps the look sheet's
   7 px ledge and 12.5 px dots, now under the finish's own light. Decided: the look wins.
2. **Cancel and Share**: the shared Word button's lip; the picture's Cancel has a 1 px lighter outline. Decided (the shared
   button).
3. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands under the ground. The app's rule.
4. **The keyboard in the finish**: the picture shows the shared letter's struck keys in grey; the build shows the letters tried
   on the word in hand, struck in mint (in the word) or coral (not in it). That is the game's own information.
5. **Out of strikes** has no signed picture of its own: it plays the clock's finish, with the count at 0 in coral.
6. **Part names and the line** come from the server's stored parts. Decided (24 Dec: only what the server stores).
7. **Header clock**: in Practice it drops to a red 0 as soon as a finish is held (`src/routes/practice.tsx`, shared).

## Closed by the polish (24 Dec)
- Tiles: rounded faces with a seam of light at the corners, a three-step ledge, letters in the picture's size and height.
- Ground, lit rows, keypad (colour, edges, narrower keys, thinner strikes), the Solve key's bright rim, vowel dots that shrink
  to fit four in a short row.
- Win: the picture's glow behind the words, faces lit from above, four-pointed glints, white-hot bursts, soft lamps, the gold
  line down the side before the first burst and thickening with each row, a rounded rail that fills to each lamp in turn.
- Loss: the picture's band behind the count, five even shutter bars that fade to a trace, a slower dusk over the keys.
- Box: the plate's size, corners, own thickness, inner line, rivets, ringed lamps, taller cells, larger figures and the button.

Easy keeps the picture's tall letter tiles: five words in a list, not a board of cells, so the square-cells rule for boards does
not apply. Not in any signed picture, chosen here: letters typed for a Solve are cyan; a refusal or strike note ("Not in the
word: strike") covers the Share button for 1.3 s.
