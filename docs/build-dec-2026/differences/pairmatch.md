# Matchmaker: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts pairmatch`, and from real plays with `signed-compare.ts`. Most visible first.

1. ~~The painted pictures are on Codex's branch.~~ Merged: all 32 are in and every card is painted.
2. ~~The beams of the fan of light have harder edges.~~ Redrawn: eight soft beams in a wide faint wedge, as signed.
3. ~~The win's settled light is fainter.~~ Matches.
4. ~~The loss's dim still covers part of the second column.~~ Only the first column is dim at the picture's moment.
5. ~~The card back's diamonds were a third too large, its bolt flat.~~ Not listed before; both match.

**The polish pass, 24 Dec** (fresh eyes; signed, before and after in `docs/design/build-sheets-dec-2026/pairmatch/390x844.jpg` and
`375x667.jpg`):

6. ~~The light at rest left a hard white triangle at the foot.~~ A soft lamp at the foot and a glow that spreads over the cards.
7. ~~The win's light was grey-white, the loss's grey.~~ Warm gold and pale cyan, sampled off the signed frames.
8. ~~The cards, backs and table were flat.~~ The signed fine paper grain on all three.
9. ~~The gold glow of two found neighbours ran together.~~ A tighter glow.
10. ~~The pictures' shadow was dark brown and straight down.~~ Tan, down and to the right.
11. ~~The table's light was pinker and stopped half way.~~ The signed warm corner light, brighter at the left edge to the foot.
12. ~~A card never found kept a bright pink edge.~~ The edge goes dim with the card.
13. ~~The box's lattice was tight and all light lines.~~ Wider, a dark line beside each light one, one direction fading to the corner;
    the rim lit from the left, a cream score, the wider ring in the button.
14. ~~On a loss the box's two rows stood at the top of the space.~~ In the middle of it.

**Left: the box's part names are the stored ones**, as decided on 24 Dec. The line under them is the signed one
("All 8 pairs matched", "7 of 8 pairs matched"). Nothing else.

Chosen between two signed pictures: the look sheet's small "Win" and "Loss" frames (two fans of cards; hourglasses) are
replaced by the later finish sheet ("The ripple shuffle", "Last light"), which is what is built.

Not in the pictures, so chosen here: the answer reveal shows the whole board on the same cards, pairs never found dimmed
(square cards on a 375 x 667 phone, so the board stays as wide as it was);
on a computer the cards keep a card's shape and stand in the middle of the table.

The last row stops 12 px above the foot of the play area, not the picture's 8 px: `bottom-clearance-check` keeps every
control at least 12 px clear.
