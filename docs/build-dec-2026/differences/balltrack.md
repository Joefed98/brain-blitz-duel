# Ball Tracker (`balltrack`): differences left from the signed pictures

Read from the compare tool's sheets (`docs/design/build-sheets-dec-2026/balltrack/`, 375x667 and 390x844) and from real rounds played to
every end in the running app, Easy and Expert. Most visible first.

1. **Finish, lit cups (both sizes).** The blue cup's glow reaches about 15 px further than the picture's and is more cyan. The
   beams now add light to the board as the picture's do, so a gold rail in them goes pale; their edges are a little softer.
2. **Finish, loss.** The picture's deal had every blue marble home, so its blue cup sparks and throws a fan. A cup lights in
   ours on the same terms; when no colour is complete none does. The picture's faint glow under the cups' feet is not drawn.
3. **Expert, 375x667, the violet link.** The dashed line bends at y 365 where the picture's bends at 378. At 390x844 it is
   within 2 px.
4. **Marble tray.** The wood is an even grain; the picture's has painted knots. The outer dark line is 1 px thinner.
5. **Grain** on the board and the bench is our own drawing: same colours and weight, not the same lines.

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
