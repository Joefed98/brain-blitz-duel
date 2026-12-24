# Strikeout (`strikeout`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/strikeout/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the build on the signed
pictures' own boards, signed left and built right in each pair. Most visible first. "Decided" lines are not work for Codex.

## Play
1. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands under the ground; the picture runs its navy to
   the edge.
2. **Cancel and Share**: the shared Word button's lip; the picture's Cancel has a 1 px lighter outline. Decided (the shared
   button).
3. **Tiles**: the picture's keycaps have a 1 px brighter left and right edge; the build's sides are plain.

## Win
4. **Bursts**: the picture's lamp and rail bursts have a sharper white core and reach about 45 px; the build's reach about 38 px
   and are softer.
5. **Lamp line to the rail**: the picture's gold line is already down the right-hand side at its peak; the build draws it as each
   row lands (from 1.3 s of 3.6 s).
6. **Tiles in the finish**: the finish sheet's older tiles have a thin ledge and 9 px dots; the build keeps the look sheet's 7 px
   ledge and 12.5 px dots. Decided: the look wins.
7. **The keyboard**: the picture shows the shared letter's struck keys (E U I O A, grey); the build shows the letters tried on the
   word in hand, struck in mint (in the word) or coral (not in it).

## Loss
8. **Out of strikes** has no signed picture of its own: it plays the clock's finish (the shutters), with the count at 0 in coral.

## Performance box
9. **Part names and line** are the stored ones: "Finish / Accuracy / Speed" and "Solved in 53.2 s"; on a loss "Progress / Time" (two
   wider cells, the time at 16.5 px) and "2 of 5 words". The picture has "Words / Speed / Accuracy" and "5 words · 9 strikes
   left", and on a loss "Words / Letters / Speed": the server stores the strikes spent, not the strikes left. Decided (24 Dec: only
   what the server stores).
10. **Lamps** sit 6 px right of the picture's.

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left.

Easy keeps the picture's tall letter tiles: five words in a list, not a board of cells, so the square-cells rule for boards does
not apply. Not in any signed picture, chosen here: letters typed for a Solve are cyan; a refusal or strike note ("Not in the
word: strike") covers the Share button for 1.3 s.
