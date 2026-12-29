# Integer Pyramid (`numpyramid`): differences from the signed pictures

Built for today's rounds (`depthRev` 4, two linked pairs); older rounds keep their own screens and reveals. Undo is gone and
Check stays. Proof (first pass): the same drags, swap, put-back and failed Check send the same answer and score on the old screen
and this one; a stored log with an Undo in it still replays. Compared with `scripts/shots/signed-compare.ts numpyramid` at
375x667 and 390x844; both ends were played in the running app. Sheets: `docs/design/build-sheets-dec-2026/numpyramid/`. The
pyramids, gaps, trays and Check stand within 2 px of the pictures wherever the deal has the picture's own rows. Most visible first.

1. **The trays hold what is dealt**, not always six and six: Easy 4 and 5, Normal 7 and 7, Hard 11 and 7, Expert 19 in one
   tray. Hard and Expert take three tray rows, so their brick rows are lower: 41 px a row against 47 px at 375x667.
2. **Expert's tray stones are all teal** on its one dark shelf. The picture has a teal row and an orange row, but on Easy to
   Hard those colours mean "for the upper pyramid" and "for the lower one", which Expert's shared tray must not say.
3. **The box's words are the stored ones.** Win: "Finish", "Clean", "Speed" and "Solved in n s" where the picture has "Both
   pairs", "Time", "Clean checks" and "49 and 20 at the summits". Loss: two courses, "Progress" and "Time" ("120 s of 120"),
   and "1 of 2 pairs", where it has three and "One summit left open"; the box is one course (43 px) shorter. The summits'
   numbers, and how many are open, are not stored, so both lines are the reveal's own.
4. **A tray stone is never pink or blue before it is placed.** Expert's picture has a pink 6 waiting in the tray: that would
   give away the linked brick's answer. Its empty place in the tray does take the link's colour once it is placed, as drawn.
5. **A small dot in a linked brick's corner** (cyan or orange) says which tray its stone comes out of; the agreed rules ask for
   that mark, and the pictures have none. Expert has one tray and no dot.
6. **The links run down the side their bricks stand on**, so with one link it is often the right. When two links must pass each
   other under the upper pyramid they take a level each and are drawn thinner. The arrows then stand 24 px further in.
7. **In the loss** the light climbs each pyramid's full courses and stops under its first course with a hole, whichever it is.
   The missing stone glows in the tray, as the picture's 20 does, in Practice, the Daily and challenges (one for each line drawn).
   In a room and offline the phone does not have the answers, so nothing glows there.
8. **The arrows** enlarge the lower pyramid; tapping the smaller one swaps them, tapping the arrows again shows both alike.
9. **A failed Check** (no picture) edges every brick of a wrong sum in red until one of its stones moves.
10. **Which pair is up, and how many are left,** is not on the pictures; a screen reader hears it, and the desktop panel shows it.
11. **Hard** has no picture; it is built like Expert, with Normal's two trays.

## Closed in the polish pass (25 December 2026)

Before, after and signed side by side: `docs/design/build-sheets-dec-2026/numpyramid/polish-before-after.jpg` (same deal and moves).

- Look: worn, grained stone faces in the painted sand, teal, clay, blue and pink with lit lips and shaded feet; the sockets, the
  sunk trays, the glow on the lower pyramid's line and the links' colours match.
- Win: gold stones thrown at an angle over lit places, a cloud of gold and fine rays behind each summit, the stars and the struck
  gold numbers. The rays' exact places are not copied.
- Loss: warm light on the courses the light has climbed, sparks at the link's ends, the line of light at the summit, and the
  dimmed trays, arrows and Check. The light round the upper pyramid's shoulders is a little tighter than painted.
- Box: the painted stone, its gold edges, sizes and places.

## For Joe (not edited here)

`src/lib/duel/instructions.ts`, Integer Pyramid's how-to:

- old: "Drag a stone" / "from its tray into an empty brick. Tap the smaller pyramid to enlarge it."
  new: "Drag a stone" / "from its tray into an empty brick. Tap the arrows to enlarge a pyramid."
- old: "The letter on a linked brick" / "is the tray its stone comes from. Clearing it in either pyramid puts it back once."
  new: "The dot on a linked brick" / "has the colour of the tray its stone comes from. Clearing it in either pyramid puts it back once."
