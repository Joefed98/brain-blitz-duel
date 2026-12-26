# Ball Tracker (`balltrack`): differences left from the signed pictures

Read from the compare tool's sheets (`docs/design/build-sheets-dec-2026/balltrack/`, 375x667 and 390x844) and from real rounds played to
every end in the running app, Easy and Expert. Most visible first.

1. **Grain** on the board, the bench and the tray is our own drawing: same colours, weight and spacing, not the same lines.
2. **Count.** Bold white on the bench with no pill, by the round 9 rule; the picture still shows the pill.

Closed in the polish pass (25 December 2026): the button's face on its own ledge; the cups' band under the rim, foot, thinner
rim, brighter outline and warm mouth; the marbles' coloured edge and soft shine; the frame's square top corners, cream sides
and orange lower brass; the bench's lighter foot; the violet link's bend at 375x667; the finish's thin sparks, bluer and
tighter cup light, the glow at every cup's feet, and the loss dimming the bench with the board; the tray's knots, darker
wood, outer line, middle track, screws, marbles, figures and button.

## Not in the pictures, so built to match

- **After a Go that misses** the first wrong cup gets a coral ring and that marble's number a coral disc (this replaces the
  "marble 3" tag and the written hint, which are gone from the play screen; a screen reader still hears the line).
- **A round lost with no Go pressed** has no run to show: the marbles go dark one by one where they wait, the cups stay
  unlit and the board dims.
- **Easy, Normal and Hard** use the same drawing; Normal and Hard have no signed picture.

## Box: what the server stores

- **Names.** Win: Finish, Par, Speed (picture: All delivered, Speed, Switch changes). Loss: Progress and Time (picture:
  Improvement and Completion). The names and figures shown are the stored ones.
- **Line.** As signed: "3 home in 1 change", "2 home, no change", from the stored marbles home and changes. On a loss the
  marbles home are the best Go's. With no Go pressed the reveal's own line shows.
