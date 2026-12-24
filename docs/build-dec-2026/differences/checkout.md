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
3. **The board is smoother and its wires are fainter** than the painted board's: the sisal grain and the pale line round each
   wedge show less at both sizes.
4. **The dart leans toward the board's middle** wherever it lands (the picture's one dart leans to the upper right), and its
   flights are drawn flat, two colours, where the picture's catch the light.
5. **The win's flash** where a finishing dart lands is drawn in code: 14 rays and one star, softer than the painted flare, and
   the gold target tiles do not glint. The flying dart has four short streaks behind it; the picture's has longer ones.
6. **The loss's lamps** fall in two beams about a quarter narrower than the picture's.
7. **On Easy the strip has no thin line** each side of the target being thrown at; the picture shows two.
8. **The wood** is made in code (`docs/design/number-looks-dec-2026/art.py`): the same planks and light, its own grain.
9. **At 375x667 "5 of 5 targets" and "8 darts" are 22 and 15 px** so they clear the keys (27 and 18 px at 390x844; the
   finish pictures are 390x844 only).
10. **The route under a target with three darts** ("D20 T13 Bull") is 10.5 px so it stays under its own target; the pictures' longest is two darts.
11. **Not in the pictures:** a held touch rings its band and reads its score ("D20 = 40") above the board, as today; a bust
    reddens and shakes the target and drops its darts; out of darts, the two keys pulse.
12. **A closed wedge's number is grey with no line through it** (Joe's note, and the picture).
