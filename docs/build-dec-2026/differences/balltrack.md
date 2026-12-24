# Ball Tracker (`balltrack`): differences left from the signed pictures

Compared at 390x844 and 375x667 on the signed deal (seed 41), Easy and Expert, most visible first. Pictures: the round 9 look
(count with no pill) for the play screen, `finish/` for the finish, `box/` for the marble tray.

1. **Finish, light beams (both sizes).** The beams' shapes are drawn from the picture by eye. In the picture the wide fans
   are paler and the paddles under them keep a little more navy; ours tint the paddles about 10 % more, greenest on Expert
   round x 195, y 390.
2. **Finish, lit cups.** The picture's blue cup glows a shade more violet (`#2A7BFF`-like); ours is the cup's own `#0A9FFF`.
3. **Expert, 375x667, the violet link.** The picture's dashed line drops 15 px further before turning (its bend is at
   x 135, y 378; ours at x 140, y 365). At 390x844 it is within 2 px.
4. **Bench grain.** The streaks behind the board are our own drawing (an SVG tile): same colours and weight, not the same
   lines.
5. **Walnut grain and vignette on the board.** Same colours to within about 8 levels a channel; the grain lines are the
   game's own seeded ones.
6. **Marble tray.** The wood is a flat grain tile where the picture has painted knots, and the plaque's outer dark line is
   1 px thinner. The part names are the stored ones, so "All delivered" in the picture reads whatever the server calls it.

## Not in the pictures, so built to match

- **After a Go that misses** the first wrong cup gets a coral ring and that marble's number a coral disc (this replaces the
  "marble 3" tag and the written hint, which are gone from the play screen; a screen reader still hears the line).
- **A round lost with no Go pressed** has no run to show: the marbles go dark one by one where they wait, the cups stay
  unlit and the board dims.
- **Easy, Normal and Hard** use the same drawing; Normal and Hard have no signed picture.

## Box: what the server stores

- **A loss** shows "Improvement" and "Completion" in the picture. The server stores one part for an unfinished round (its progress), so
  unless the shared hook finds a second figure the box shows one. It was drawn with one and with two parts; both fill it.
- **A win** stores 150, the speed part and the bonus part, so three parts as drawn. The names shown are the stored ones.
