# Labyrinth: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts maze`. Most visible first.

1. ~~The gold route of the win was thinner and flatter.~~ Fixed 24 Dec: the signed run of gold with its light edge and glow.
2. ~~The flag was a plain pennant.~~ Fixed 24 Dec: swallow-tailed and waving, with its gold edge.
3. ~~The hedges stayed green in the finishes.~~ Fixed 24 Dec: the night's blue lies on them, and the stars are smaller and fewer.
4. ~~The marble, the passages and the lit trail were a little off.~~ Fixed 24 Dec: shading, halo and widths measured off the picture.
5. ~~The box's sign lacked its vine, flowers and gold frame.~~ Fixed 24 Dec.
6. ~~The win's line was the stored one.~~ The box now says "Flag reached in 58 steps", from the stored steps.

**The polish pass, 24 Dec** (fresh eyes; signed, before and after in `docs/design/build-sheets-dec-2026/maze/390x844.jpg` and
`375x667.jpg`):

7. ~~The hedges were too light, with few large leaves.~~ Darker leaf with a fine grain; pale leaves gather along the
   crown, dark ones along the foot.
8. ~~The sand was coarse and its wooden lip dark.~~ A fine even grain, a lighter lip that catches the light at the top
   left; the ground outside has its own grain.
9. ~~The keys were a third small, square-toothed and edged in brown.~~ Full size with a wide dark bow, round teeth and
   a soft shadow.
10. ~~The marble's halo died away too soon.~~ An even cyan halo with a soft rim.
11. ~~The win's opened gate kept its dark ring and post.~~ Its posts melt to pale gold and its bars lose the dark
    edge.
12. ~~The win's gold route was pale.~~ An amber edge, a yellower body, a round bead on every turn and larger stars.
13. ~~The blossom was round, flat and all one way up.~~ Slimmer petals, a pale eye, a soft shadow, each leaning its
    own way.
14. ~~The loss left the sand light, the flag bright and the glow round the marble small.~~ Deeper dusk, the flag lost
    in its warm light, a wider and stronger cyan glow.
15. ~~The box's score was low and wide, its letters light, its grain a dotted grid.~~ A taller, narrower score,
    heavier names, figures and line, a thicker rule, boards with scattered flecks, blades behind the flower.

**Left, each by a rule already settled:**
- **A gate stands across the middle of its cell**, on the hedges either side of the way through; where the way turns inside
  the cell its bar runs from the turn's inner corner to the outer one, so some bars slant. The picture puts every bar on the
  line between two cells. The code stops the marble at the gate's cell from both sides, so a bar on one line would show the
  wrong place to a player coming back.
- **The mazes are the dealt ones**, so hedges, gates and keys stand elsewhere than in the picture.
- **The loss's line**, "5 steps from the flag", is not stored, so the box shows the stored "91% of the way" (Joe, 24 Dec: only
  what the server stores).
- **Blossom keeps off the outer hedge**, so none is cut by the edge of the screen.

Removed, as the build note and the picture ask: the arrow pad, the joystick, Undo and the menu's arrows or joystick setting; the "Gates open 2.2 s" chip; "Moves" and
"Par" on the goal line (both are still in the reveal, and read out to a screen reader); the "ON PAR" stamp; the seconds drawn
over a shut gate (its ring runs down to the next change instead). On a computer the arrow keys and WASD still walk the marble.

Not in the pictures, so chosen here: the reveal shows the same garden with your trail in cyan and the fastest route in gold
dashes; on tablets and computers a cell is never wider than it is tall (only the reveal on a 375 x 667 phone widens them, so the maze keeps its size there); the marble rolls between cells (display only: the
steps sent are the same); under reduced motion the finish shows its settled last frame. Mazes dealt before the gates keep
their old board and arrows.
