# Retro mockups, part A

Gold Rush, Touchdown, Blockzone, Breaker, Meteor and Hover. Pictures only: no game code, check or fixture is changed.
Every picture is a canvas render at 2x. The header is the app's own, photographed from the running app, and RUN BANKED is the app's own marquee.

Play area under the header: **390 × 792 px** on a 390 × 844 phone, **375 × 615 px** on a 375 × 667 phone.

## Start here

- Hover gates A, B and C: `hover/gate-options-sheet.webp`. The other Hover screens use A until Joe picks.
- One sheet per game: `<id>/<id>-sheet.webp`. Every frame is beside it at full size.

## What changed from today's game, and why

- **Gold Rush** (`goldrush`): the D-pad and number strip are gone and the sky is only the depot roof, so the mine fills the screen; the tiles, digger, drill and gems are all bigger, so it reads at a glance.
- **Touchdown** (`touchdown`): a full redraw with layered neon mountains and a clean sky, pads that show their three zones by light alone, small gauges and glass controls, so the landing is the only thing to look at.
- **Blockzone** (`blockfall`): the same game screen with a bigger well and richer blocks, no "+points"; the win turns the stack gold from the bottom up and flares the frame, and the loss locks it row by row.
- **Breaker** (`breaker`): Codex's signed-off round 4 look, with hits shown by glass, steel, armour and cracks instead of dots, stored powers as lights in the paddle, and a proper last-brick finish.
- **Meteor** (`snake`): the strip is gone and the field is full height; the tail you can cross is a white-hot ribbon and the tail that kills is dim hard beads, so the one rule that matters is visible.
- **Hover** (`hover`): back to the zoomed-out look of dc0b3aef8 at full height, with a slim boost line, a slim progress line and a start gantry, so it feels like a race.

## Where the brief, the rules page and the pictures differ

- **Gold Rush**: drawn swipe-only, though its page still says D-pad. Drawn 9 tiles wide; today's cave is 12, so tiles this big need a narrower cave or a view that scrolls sideways. A round ends on the clock, so the loss is the gold still being carried.
- **Touchdown**: the page says a crash sends you back to the last checkpoint, and only running out of fuel or time ends the round. Both losses are drawn as asked; the crash would play as a short mid-round moment unless that rule changes.
- **Hover**: crashes never end a round, so the loss is the clock running out just short of the line.
- **Meteor**: the grid is stretched to fill the screen, so its cells are taller than they are wide. Building it needs either that or more rows.
- **Touchdown trial**: `claude-trial/touchdown/` is not on `main` or on any pushed branch, so it was not used.

## Drawing them again

`source/` holds one scene file per game. `shots.mjs` draws the frames, `sheets.mjs` lays out the sheets and `webp.py` converts them, in that order from the repo root. `shots.mjs` needs a folder of header photos from the running app (`<id>-<390|375>-<start|mid|win|loss>.png`), which is not stored here.
