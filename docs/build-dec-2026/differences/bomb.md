# Bomb Defusal: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts bomb`. Most visible first.

1. ~~The settled win's cards had a rim but no inner light.~~ Fixed 24 Dec.
2. ~~The step slots stayed black in both finishes.~~ Fixed 24 Dec: a breath of green on the win, cyan on the loss.
3. ~~The win's beams peaked too bright and settled too dim; its sparks were long.~~ Fixed 24 Dec.
4. ~~The Continue button's corners were cut twice as deep.~~ Fixed 24 Dec.
5. ~~The win's line was "Defused".~~ It is the signed one, to the stored tenth: "Defused with 14.3 seconds left".

**The polish pass, 24 Dec** (fresh eyes; signed, before and after in `docs/design/build-sheets-dec-2026/bomb/390x844.jpg` and
`375x667.jpg`):

6. ~~The box's plugs were round studs, its wires thin and straight, its tracks bunched and unlit.~~ Brass plugs
   clipped over the case's sides, thicker wires that dip under their names with a spark on each, wide tracks ending in
   glowing pads.
7. ~~The box's score was low and wide, its plates purple and round, its case edged in black.~~ A taller, narrower
   score, slate plates with cut corners, a steel rim, a dark gutter, slotted screws and finer hazard stripes.
8. ~~The box's Continue was flat and light in weight; a two-part box pulled its line and button up.~~ A lit button in
   a dark seat, heavier letters; two parts sit in the middle of the three rows' room and nothing else moves.
9. ~~The win's lamp was small with a white core, its beams began under the switch.~~ A wide green light round the
   lamp; the beams start at it and part below the switch.
10. ~~The win's traces and lamps were washed out by the beams, one pad had no end light.~~ Traces and white lamps over
    the beams, a light at both ends; the sparks are finer, in a teal glow.
11. ~~The loss dimmed the display's glass, the moved switch and the kept wires' rows.~~ All three stay lit as the rest
    goes dark; the lights at the wire's ends are no longer cut off square.
12. ~~At the loss every kept button had a ring.~~ Only the last kept button and the moved switch, as in the picture.
13. ~~The clue still open at the loss was pale and flat, a kept clue's gold and green were flat.~~ Light falls from
    the top edge into the card's own colour.
14. ~~A pressed button had no light in it; the switch's rings were large and its arrow low.~~ Pressed buttons glow
    from inside; rings and arrow are the picture's size and place.
15. ~~The cards' small buttons, wires and switches were plain, the Reset arrow small.~~ Pale rims, shaded wires, a
    slotted switch knob; a lighter Reset with the picture's arrow.

**Left, each by a rule already settled:**
- **The clues, wires and steps are the dealt ones.** Cards stand in the picture's order of kinds (what the panel does, what
  goes before what, a step's own place). An odd last card takes the whole row.
- **The bottom row ends 12 px above the screen's bottom** (the app's rule for every control); the picture has 4 to 5 px. The
  case is 7 px shorter for it, and on a short phone with seven wires each card is 42 to 43 px tall instead of 45.
- **Two phrases the picture has no example of:** "Cut 1 only while white" and "moves the switch middle".
- **A failed attempt** isn't in the pictures. The clue it broke and its parts glow coral, its steps stay in the slots with the
  breaking step in coral, and the sentence "Broken at step 3: …" is read to a screen reader but no longer printed.
- **The loss's line**, "Wire 2 still connected", is not stored, so the box shows the stored "Defused 3 of 6 steps" (Joe, 24 Dec).
- **The plate's number** is set in Archivo, not a typewriter face (one font), and carries the dealt three digits.
- **A black wire's number ring on a card is grey**, so it shows on the dark card.
- **If the next step was a button**, "Power down" closes a round light on that button; the picture only shows a wire.

Removed, as the build note and the picture ask: the icon clue cards and their "done" ticks, "Steps 0/4" on the goal line, the
blast, the smoke and the shake at a loss, and the "Defused" stamp. "Power down" works out the step still needed from the public
clues on the phone; the answer is never sent to it. Bombs from before the changing panel keep their icon cards.
