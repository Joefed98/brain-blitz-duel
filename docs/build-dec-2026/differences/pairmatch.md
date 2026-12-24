# Matchmaker: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts pairmatch` (pictures cut from the signed sheet stood in for the painted ones). Most
visible first.

1. **The painted pictures are on Codex's branch, not in this one.** All 32 were tried here with their real files and draw as
   signed. Until that branch is merged, every card shows today's drawn symbol, as on the build sheets.
2. **The beams of the fan of light** have slightly harder edges than in the picture, most on the loss.
3. **The win's settled light** at the foot of the table is a little fainter.
4. **The loss's dim** still covers part of the second column at the picture's moment; it has lifted from the whole table by 2.5 s.

Chosen between two signed pictures: the look sheet's small "Win" and "Loss" frames (two fans of cards; hourglasses) are
replaced by the later finish sheet ("The ripple shuffle", "Last light"), which is what is built.

Not in the pictures, so chosen here: the answer reveal shows the whole board on the same cards, pairs never found dimmed
(square cards on a 375 x 667 phone, so the board stays as wide as it was);
on a computer the cards keep a card's shape and stand in the middle of the table.

The last row stops 12 px above the foot of the play area, not the picture's 8 px: `bottom-clearance-check` keeps every
control at least 12 px clear.
