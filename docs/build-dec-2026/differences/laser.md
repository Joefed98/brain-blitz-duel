# Lightbender (`laser`): differences left from the signed pictures

Compared by eye at 375×667 and 390×844 (the compare tool had not landed). Sheets: `docs/design/build-sheets-dec-2026/laser/`.
The signed deals are drawn by hand; the build shows real deals, so the bricks, bombs, gems, lamp and beam path differ. That is not listed below.

## Play screen
1. **Easy's squares** are square: the board fills the width and is as tall as it is wide (signed: stretched to the full height, each square nearly twice as tall as wide). The rule for every puzzle, "Easy boards keep SQUARE cells", wins. The board sits on the game's dark blue ground.
2. **The board is about 40 px shorter** on Normal, Hard and Expert, because the count now sits above it, as in the overview picture.
3. **Count**: "4 mirrors  Par 5  2 shots" above the board, with the mirrors placed. The signed look shows the mirrors left and a row of shot dots at the bottom.
4. **Bottom row**: the mirror with the number left sits bottom left, Fire is in the middle, Reset on the right. On Normal, Hard and Expert the splitter stands beside the mirror, since the player has to choose which to place; the signed row has only the mirror. No Undo.
5. **Gems**: only the gems that must be crossed one way are drawn as the signed arrowhead cut. The others are cut round, so the two kinds can be told apart; the signed picture draws every gem as an arrowhead.
6. **The splitter's two arrows** show the ways out for the beam that last came through it. Before any shot they are drawn as for a beam travelling up, so the arrows give no hint. The signed splitter has no arrows; the build note asks for them.
7. **The last shot's beam** fades once a piece is moved; the signed pictures only show it fresh.

## Win finish
8. **Under the board** is empty: the signed "6 of 6 gems" stands above the board instead, and the six dashes under it are left out (no tallies in a finish).
9. **The colour fans** open toward the longer side of the board, so they point up when the splitter is low. Signed: always down.
10. **Easy has no splitter**, so its flash and fans start from the last gem lit.

## Loss finish
11. **The shot shown** is the player's best safe shot, with the pieces it was fired with. With no safe shot fired, only the lamp glows and the gems stay dark.
12. **A beam that ends on a brick** sends its rings from the brick; the signed one ends at the board's edge.
13. **The header's red 0** in the signed loss is the shared clock and is not drawn by this game.

## Box
14. **Names under the diamonds** wrap only when they need to ("Safe shot" on one line, signed on two).

## Screen edges
15. **The ground darkens** for about 30 px under the header and over the last 16 px of the screen (over a home bar, from about 170 px up), where the signed ground stays one tone. The app's black notch and home-bar strips need it: bottom-clearance-check allows no step in colour there.
