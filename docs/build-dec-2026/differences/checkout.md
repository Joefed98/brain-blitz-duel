# Checkout (`checkout`): differences from the signed pictures

Built on `checkoutRev` 5, the stamp dealt today. Older stamps keep their own board, buttons and reveal. Compared by eye at 375x667 and
390x844 (Easy, Normal, Hard, Expert, win, loss, box): `docs/design/build-sheets-dec-2026/checkout/`. The strip, board and keys
stand within 2 px of the pictures at both sizes. Most visible first.

1. **The deals differ.** The pictures' targets, closed wedges and penalties are their own; the build shows the round it is dealt.
2. **The box's words are the stored ones.** Picture: "All targets", "4 targets", "Early finishes" and "5 targets in 7 darts" /
   "36 left on the board". Build: the stored part names "Completion", "Targets", "Early" and the app's own result line. "Speed",
   "Fewest darts" and "No busts" match.
3. **The double ring's colours** are a little paler under the green glow than the picture's, all round.
4. **The dart leans toward the board's middle** wherever it lands, so its angle differs from the picture's one dart, and its
   flights are drawn flatter than the painted ones. In the finish the darts are drawn the same way.
5. **The win's sparks** are drawn in code: fewer, shorter rays than the picture's painted flare, and no glint on the gold tiles.
6. **The wood** is made in code (`docs/design/number-looks-dec-2026/art.py`): the same planks and light, its own grain.
7. **At 375x667 "5 of 5 targets" and "7 darts" are 22 and 15 px** so they clear the keys (27 and 18 px at 390x844; the
   picture shows 390x844 only).
8. **What the pictures do not show:** a held touch rings its band and reads its score ("D20 = 40") above the board, as today; a
   bust reddens and shakes the current target and drops its darts; out of darts, the two keys pulse. A screen reader hears each.
9. **A closed wedge's number is grey with no line through it** (Joe's note, and the picture).
