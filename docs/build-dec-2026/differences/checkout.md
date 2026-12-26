# Checkout (`checkout`): differences from the signed pictures

Built on `checkoutRev` 5, the stamp dealt today; older stamps keep their own board, buttons and reveal. Compared with
`scripts/shots/signed-compare.ts checkout` at 375x667 and 390x844; both ends were played in the running app.
Sheets: `docs/design/build-sheets-dec-2026/checkout/`. The strip, board and keys stand within 2 px of the pictures. Most visible first.

1. **The box's words are the stored ones, and there are three on a win, not four.** Win: "Finish", "Bonus" and "Speed",
   so the lower right square of the chalkboard is empty; the picture has "All targets", "Speed", "Fewest darts" and "No busts"
   (the server stores the last two as one "Bonus"). The win's line is the signed one ("5 targets in 8 darts"). Loss: "Progress",
   "Time" and "4 of 5 checkouts" where it has "4 targets", "Early finishes" and "36 left on the board"; what is left is not stored.
2. **The deals differ**: the targets, closed wedges and penalties are the round's own. A bull that is closed is hatched over (the
   pictures have no closed bull).
3. **At 375x667 "5 of 5 targets" and "8 darts" are 22 and 15 px** so they clear the keys (27 and 18 px at 390x844; the
   finish pictures are 390x844 only).
4. **The route under a target with three darts** ("D20 T13 Bull") is 10.5 px so it stays under its own target; the pictures' longest is two darts.
5. **Not in the pictures:** a held touch rings its band and reads its score ("D20 = 40") above the board, as today; a bust
    reddens and shakes the target and drops its darts; out of darts, the two keys pulse.
6. **A closed wedge's number is grey with no line through it** (Joe's note, and the picture).
7. **A dart's lean** still depends on where it lands (up to 41 degrees), so darts near each other do not cross; the picture has one dart.

## Closed in the polish pass (25 December 2026)

Before, after and signed side by side: `docs/design/build-sheets-dec-2026/checkout/polish-before-after.jpg` (same deal and moves).

- Look: the board has its relief, shaded wires, bright rim, bristle grain and dark well, and raised numbers round it; the dart
  leans like the painted one, with flights that catch the light and a soft shadow; Easy's strip has its two thin lines; the
  wood has the painted grain (`art.py oak`).
- Finish: a full flare over the finishing bed, target tiles that turn over and glint, longer streaks behind the flying dart; the
  loss's lamps fall as wide as the picture's, with their glow on the floor of the board.
- Box: the slate, chalk rules, smudges and wooden edge are drawn as painted. The chalk line under the total draws itself in the
  running app only once the box is ready.
