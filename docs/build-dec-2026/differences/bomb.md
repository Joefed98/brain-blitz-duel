# Bomb Defusal: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts bomb`. Most visible first.

1. **The clues, wires and steps are the dealt ones.** Cards stand in the picture's order of kinds (what the panel does, what
   goes before what, a step's own place). An odd last card takes the whole row.
2. **The bottom row ends 12 px above the screen's bottom** (the app's rule for every control); the picture has 4 to 5 px. The
   case is 7 px shorter for it, and on a short phone with seven wires each card is 42 to 43 px tall instead of 45.
3. **Two phrases the picture has no example of:** "Cut 1 only while white" and "moves the switch middle".
4. **A failed attempt** isn't in the pictures. The clue it broke and its parts glow coral, its steps stay in the slots with the
   breaking step in coral, and the sentence "Broken at step 3: …" is read to a screen reader but no longer printed.
5. **The box's words are the stored ones.** "Defused with 14 seconds left" and "Wire 2 still connected" are not stored; the box
   shows the line the app already uses. The box hangs a little lower than drawn (the shared layer places it).
6. **The plate's number** is set in Archivo, not a typewriter face (one font), and carries the dealt three digits.
7. **A black wire's number ring on a card is grey**, so it shows on the dark card.
8. **If the next step was a button**, "Power down" closes a round light on that button; the picture only shows a wire.

Removed, as the build note and the picture ask: the icon clue cards and their "done" ticks, "Steps 0/4" on the goal line, the
blast, the smoke and the shake at a loss, and the "Defused" stamp. "Power down" works out the step still needed from the public
clues on the phone; the answer is never sent to it. Bombs from before the changing panel keep their icon cards.
