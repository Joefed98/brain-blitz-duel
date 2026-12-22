# Retro mockups, part A

Gold Rush, Touchdown, Blockzone, Breaker, Meteor and Hover. Pictures only: no game code, check or fixture is changed.
Every picture is a canvas render at 2x. The header is the app's own, photographed from the running app, and RUN BANKED is the app's own marquee.

Play area under the header: **390 × 792 px** on a 390 × 844 phone, **375 × 615 px** on a 375 × 667 phone.

## Start here

- Hover's gate is decided: Joe picked A, the glass tube, with each end capped by a docking clamp like the one on Codex's gate B. It is best seen in `hover/cruise-390x844.webp`.
- The three gates Joe chose from are kept as they were: `hover/gate-options-sheet.webp`.
- One sheet per game: `<id>/<id>-sheet.webp`. Every frame is beside it at full size.

## What changed from today's game, and why

- **Gold Rush** (`goldrush`): the D-pad and number strip are gone and the sky is only the depot roof, so the mine fills the screen; the tiles, digger, drill and gems are all bigger, so it reads at a glance.
- **Touchdown** (`touchdown`): a full redraw with layered neon mountains and a clean sky, pads that show their three zones by light alone, small gauges and glass controls, so the landing is the only thing to look at.
- **Blockzone** (`blockfall`): the same game screen with a bigger well and richer blocks, no "+points".
- **Breaker** (`breaker`): Codex's signed-off round 4 look, with hits shown by glass, steel, armour and cracks instead of dots, stored powers as lights in the paddle, and a proper last-brick finish.
- **Meteor** (`snake`): the strip is gone and the field is full height; the tail you can cross is a white-hot ribbon and the tail that kills is dim hard beads, so the one rule that matters is visible.
- **Hover** (`hover`): back to the zoomed-out look of dc0b3aef8 at full height, with glass-tube gates ending in solid steel clamps, slim boost and progress lines and a start gantry, so it feels like a race.

## The finishes: Codex's ideas, built on

Joe liked Codex's wins and losses (round 5, and round 4 for Breaker), so each finish keeps that idea. RUN BANKED follows every one, with the field still lit behind it.

- **Gold Rush**: the fountain still pours from the depot and gold floods down the tunnels. Now the gems turn gold as the light reaches them, and VAULT FULL stays up above RUN BANKED. On a loss the carried number turns red and drains as the coins fall down the shaft.
- **Touchdown**: twin beacons fire from each pad in turn with a bright star at the head of each beam, then the lander lifts off over COURSE CLEAR. Out of fuel, the pads go dark one by one and the lander ends STRANDED between them. A crash still breaks into a few large pieces.
- **Blockzone**: the last clear is four gold bars at once, then the stack turns gold from the bottom up and the frame flares. On a loss a red line runs down from the piece that jammed, leaving each row as cold, empty blocks.
- **Breaker**: gold light climbs both walls while the last brick bursts into a few large chunks. On a loss the paddle snaps and the bricks go out from the top row down, leaving only their outlines.
- **Meteor**: gold runs up the tail into the head, which swells and shoots straight off the top. On a loss a red ring closes on the head while the tail folds up behind it (Joe's idea), and the head cools to an ember.
- **Hover**: rows of course lights turn gold as the ship crosses the line and climbs straight up. On a loss the engine sputters and sparks, the lights go out one by one, and the ship sinks to the floor.

The marquee is drawn without Codex's extra line of numbers, because the brief rules out labelled numbers.

## Where the brief, the rules page and the pictures differ

- **Gold Rush**: drawn swipe-only, though its page still says D-pad. Drawn 9 tiles wide; today's cave is 12, so tiles this big need a narrower cave or a view that scrolls sideways. A round ends on the clock, so the loss is the gold still being carried.
- **Touchdown**: the page says a crash sends you back to the last checkpoint, and only running out of fuel or time ends the round. Both losses are drawn as asked; the crash would play as a short mid-round moment unless that rule changes.
- **Hover**: crashes never end a round, so the loss is the clock running out just short of the line.
- **Meteor**: the grid is stretched to fill the screen, so its cells are taller than they are wide. Building it needs either that or more rows.
- **Touchdown trial**: `claude-trial/touchdown/` is not on `main` or on any pushed branch, so it was not used.

## Drawing them again

`source/` holds one scene file per game. `shots.mjs` draws the frames, `sheets.mjs` lays out the sheets and `webp.py` converts them, in that order from the repo root. `shots.mjs` needs a folder of header photos from the running app (`<id>-<390|375>-<start|mid|win|loss>.png`), which is not stored here.
