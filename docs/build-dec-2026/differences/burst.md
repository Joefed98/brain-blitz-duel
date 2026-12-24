# Fission (`burst`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/burst/` (signed row over build row, both sizes). Most visible first. CSS px at 390 wide.

1. **Cannon size. Needs a stamp.** Signed: 69 x 80 px in play and 105 x 82 px in the finishes ("drawn at twice its live size", round 3 README). Built: 34 x 36 px, the box an atom strikes. Drawing it at twice that would show atoms passing through it unharmed. Bigger needs a bigger collision box, so a new `burstRev`.
2. **Atom sizes. Needs a stamp.** Signed radii: 44, 32, 21 and 14 px. Built: 35, 24, 15 and 9 px, the sizes the sim collides with (Easy is 125% of these).
3. **Shield dome.** Signed radius 93 px. Built 42 px, just clear of the box it protects.
4. **Life lost.** Signed: a 45 px fireball, four broken pieces of cannon and a 130 px gold dome. Built at the live cannon's size: a 34 px fireball, eight gold pieces and a dome that opens to 96 px.
5. **Beam.** Signed white core about 10 px with a 16 px cyan edge. Built 6 px and 10 px, as a beam strikes on its centre line.
6. **Bounce arrows.** A light or heavy atom keeps a small white arrow (up or down) in its middle. Not in the pictures; it is the only sign of the bounce before it lands.
7. **Boss rings.** The boss's unbroken rings are gold bands round the atom, inside its hit radius. Not in the pictures.
8. **Win finish.** The burst and its spokes sit where the last atom really went, and the gold column leans from the cannon to the middle. The picture has both in the middle.
9. **Time-out finish.** The rings close on the atom nearest the middle, wherever it is; the others fade in 0.4 s.
10. **Box, part names and line.** Stored: WAVES, CLEAR SPEED, ACCURACY and "5 of 5 waves cleared". Signed: WAVE DAMAGE, SPEED BONUS, ACCURACY BONUS; CHAMBER CLEARED, LAST LIFE LOST.
11. **Box, half counted.** All three parts count with the score. In the picture they are full at 64%.
12. **Hearts in the loss.** The signed loss strip draws the hearts cut in half (a fault in the picture). Built: whole hearts, all spent.
