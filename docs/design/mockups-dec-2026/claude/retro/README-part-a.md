# Retro mockups, part A

Gold Rush, Touchdown, Blockzone, Breaker, Meteor and Hover. Pictures only: no game code, check or fixture is changed.
Every picture is a canvas render at 2x. The header is the app's own, photographed from the running app, and RUN BANKED is the app's own marquee.

Play area under the header: **390 × 792 px** on a 390 × 844 phone, **375 × 615 px** on a 375 × 667 phone.

## Round 2

Mid-play only for now: my set combined with the features Joe named from Codex. The start, win and loss screens follow once the two picks below are made.

- **Compare all six**: `round-2/compare-sheet.webp` (Codex, round 1 and round 2 side by side).
- **Pick a comet**: `round-2/snake/comet-options-sheet.webp`. A is a fireball with a tail of burning crust; B is a burning rock with a tail of crystal blades.
- **Pick a gate**: `round-2/hover/gate-options-sheet.webp`. A is the arrow gate with its gold lip; B is the glass tube with a docking clamp on each end.

What came from where:

- **Gold Rush**: round 1's mine, sizes and buttons. Codex's four gems (kite, cushion, cut diamond, gold pyramid) and Codex's helmeted miner with the banded drill, redrawn at round 1's size.
- **Touchdown**: round 1's sky, mountains, lander, dials and controls. The pad's three zones are green, gold and red light, tallest in the middle, so they show from the top of the screen. Codex's cut mesas, cloud bands and stony plain. The gradient under the pad is gone.
- **Blockzone**: round 1's screen, kept. Only the white block is changed: it has a blue-grey edge now, because it was washing out.
- **Breaker**: Codex's round 4 screen rebuilt shape for shape, with stronger colour and glow. The falling power-up is drawn larger than Codex's, because the brief asks for a big one.
- **Meteor**: round 1's sky, wormholes and shields, with no grid. Codex's stars, rocks and red incoming rings.
- **Hover**: Codex's violet space with still stars and no streaks. Round 1's ship drawn smooth, its race line at the top and its gold boost line at the bottom.

To settle before Meteor is built: the rules page lets the player cross the newest part of the tail to close a loop and capture stars. Both comets show that part as soft light just behind the head, and everything after it as the part that kills.

## Round 1: start here

- Hover's gate in round 1: Joe picked A, the glass tube, with each end capped by a docking clamp like the one on Codex's gate B. It is best seen in `hover/cruise-390x844.webp`.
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
Round 2 lives in `source/round-2/`: add `--round=2` to `shots.mjs`, then run `sheets-2.mjs` with a folder of Codex's mid-play frames.
