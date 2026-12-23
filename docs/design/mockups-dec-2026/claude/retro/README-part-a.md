# Retro mockups, part A

Gold Rush, Touchdown, Blockzone, Breaker, Meteor and Hover. Pictures only: no game code, check or fixture is changed.
Every picture is a canvas render at 2x. The header is the app's own, photographed from the running app, and RUN BANKED is the app's own marquee.

Play area under the header: **390 × 792 px** on a 390 × 844 phone, **375 × 615 px** on a 375 × 667 phone.

## Design review fixes

`review-fix/<id>/`: mid-play at both phone sizes, current beside fixed. Only mid-play is redrawn; the start, win and loss pictures in `round-3/` still show the older buttons and dials.

- **Gold Rush**: Recover, TNT and the count dots are pixel art on the mine's own grid, same size and place. The TNT crate is as big and detailed as the other finds, glows, and holds the same dynamite as the button.
- **Touchdown**: the turn and thrust buttons are pixel cockpit keys at the same size. The three dials are about 60 px wide with symbols of 15 px or more, centred along the top. The five pad lights move from the top right corner to a row under the dials, because the wider dials need that space. The landing pad is unchanged.

## Round 3: back to retro

Joe has signed Hover, Gold Rush, Breaker and Meteor as drawn here, and passed Blockzone in round 2.

Joe passed Blockzone and asked for more pixel character in the other five. Small objects now have stepped edges, the stars are square, and explosions throw a few chunky square sparks. The glow and depth stay.

- **Round 2 beside round 3, all five games**: `round-3/compare-sheet.webp`.
- **One sheet per game**: `round-3/<id>/<id>-sheet.webp`, start, mid-play, win and loss at both phone sizes. Every frame is beside it at full size.
- **Gold Rush's whole level beside its mid-play screen**: `round-3/goldrush/depth-sheet.webp`.

What changed:

- **Hover**: today's pixel UFO is back, copied block for block from the game's own drawing code. The gates glow more, on the brick columns and on the glass tubes.
- **Gold Rush**: the hero is a digger built round a big steel spiral drill, with no person. Drawn to the numbers now set:
  - Caves are 60 to 100 rows deep. This is Normal, at 80: about four and a half screens.
  - Finds stand about six tiles apart, 20 in the whole level, small ones near the top and most of the large nuggets in the last layer.
  - Four layers of ground, each harder to dig and each looking it: loose soil, stony clay, slate, hard rock. They are drawn 20 rows each.
  - A readout, "Depth 43 of 80", at the top left. Under it a slim gauge of the four layers shows the digger's depth and never the finds.
  - On a loss the digger is still far below the depot, and the gauge shows how far it had to go.
- **Touchdown** (redrawn once more at Joe's word): no beams. The landing pad is painted in its three zones again, green in the middle, yellow each side and red at the ends, with small soft lamps set inside each zone. The paint throws no light upward. The background is the pixel sky, mountains and moon base from the earlier Claude trial, without its planet. On the win every pad turns gold and sends up one bright square star in place of a beam.
- **Breaker**: the paddle sits 36 px higher, the falling perk is 27 × 18 px, and the bricks are those of Codex's rounds 3 and 4, redrawn pixel for pixel.
- **Meteor**: the field is 26 × 48 cells in place of 19 × 34, and the comet, stars, rocks, wormholes, shields and warning rings are all drawn smaller to suit. The rocks are pixel art in a few flat tones. The stars are those of Codex's round 4.

Two mistakes from round 2 are put right: Touchdown's crash frames show 64, which two pads can earn, and Meteor's win no longer draws a closed loop.

For the build: Gold Rush's depth and Meteor's finer field are both rule changes. Today's Gold Rush levels are 14 to 26 rows deep, by difficulty. Where each of the four layers begins is still to be set; the pictures split them evenly. Meteor's cells are now close to square (15 × 16.5 px on the larger phone).

## Round 2: play-screen fixes

- **Meteor, mid-play**: now the beat the loop closes. The head has just crossed its recent tail, the completed loop burns gold and breaks up from the crossing outward, the star it held flies to the head, and the comet goes on without those beads.
- **Meteor, start**: a gold-centred group of stars to enclose, in place of the single star.
- **Touchdown, mid-play**: the score is 64, two perfect pads (landings 40, precision 24), to match the two green lights.
- Wins and losses are left for their own pass. Two things there need the same fix: Touchdown's three crash frames still show 84 with two pads done (the out-of-fuel frames have three pads, so 84 is possible there), and Meteor's first two win frames still draw a finished loop.

## Round 2: Joe's picks, all drawn in

Joe signed Meteor, Blockzone, Breaker, Touchdown and Gold Rush (with the raw finds). Their wins and losses get a separate review later. Hover's full set is redrawn with his last pick:

- **Rising and falling gates** are today's live gate, from the game's own drawing code, sharper and lit: a 40 px brick column with a bright lip. Pink is rising, orange is falling.
- **Level gates** are the glass tube: a 20 px tube lit from inside, with steel joints and a solid 32 px docking cap with a gold face.
- **Every gate** has one small arrow in the gap: up, down or flat. On a correct pass it turns gold, the gate brightens and the boost line charges.
- The game tests every gate for a hit at 40 px wide. The live gates already match; the tube needs its own thinner hit width, which is a stamped gameplay change.

The sheets Joe picked from are kept: `round-2/ab-sheet.webp`, `round-2/hover/gate-ab-sheet.webp` and `round-2/hover/gate-cd-sheet.webp`.

## Round 2

My set combined with the features Joe named from Codex: start, mid-play, win and loss for all six, at both phone sizes. Touchdown has two losses, a crash and running out of fuel.

- **One sheet per game**: `round-2/<id>/<id>-sheet.webp`. Every frame is beside it at full size.
- **Compare all six**: `round-2/compare-sheet.webp` (Codex, round 1 and round 2 side by side).
- **The options Joe picked from**, kept as they were: `round-2/snake/comet-options-sheet.webp` (neither: he chose today's comet) and `round-2/hover/gate-options-sheet.webp` (he first chose A, the arrow gate, then the mix above).

What each game is made of:

- **Gold Rush**: round 1's mine, sizes and buttons. Four raw finds in Codex's gem colours (rough green ore, uncut blue crystal, a broken pink geode, a large gold nugget), each gripped by broken stone, and Codex's helmeted miner with the banded drill, redrawn at round 1's size, and drawn from above and below for the shaft.
- **Touchdown**: round 1's sky, mountains, lander, dials and controls. The pad's three zones are green, gold and red light, tallest in the middle, so they show from the top of the screen. Codex's cut mesas, cloud bands and stony plain. The gradient under the pad is gone. The finish's valley of five pads is drawn in the same world.
- **Blockzone**: round 1's screens, kept. Only the white block is changed: it has a blue-grey edge now, because it was washing out.
- **Breaker**: Codex's round 4 screen rebuilt shape for shape, with stronger colour and glow. The falling power-up is drawn larger than Codex's, because the brief asks for a big one. The finishes use the same bricks and striped paddle.
- **Meteor**: round 1's sky, wormholes and shields, with no grid. Codex's stars, rocks and red incoming rings. The comet is today's live one: the gold ball for a head and one round bead per cell behind it, in the live colours. The recent tail glows gold to pink to violet; the older tail is dark indigo with a hard edge.
- **Hover**: Codex's violet space with still stars and no streaks. Round 1's ship drawn smooth, its race line at the top and its gold boost line at the bottom. Brick gates for rising and falling, glass tubes for level, as above. Mid-play shows a correct pass: the arrow turns gold, a ring opens through the gap, and new light runs into the boost line.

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

- **Gold Rush**: drawn swipe-only, though its page still says D-pad. Drawn 9 tiles wide; today's cave is 12, so tiles this big need a narrower cave or a view that scrolls sideways. Round 3's level is also deeper than today's. A round ends on the clock, so the loss is the gold still being carried.
- **Touchdown**: the page says a crash sends you back to the last checkpoint, and only running out of fuel or time ends the round. Both losses are drawn as asked; the crash would play as a short mid-round moment unless that rule changes.
- **Hover**: crashes never end a round, so the loss is the clock running out just short of the line.
- **Meteor**: rounds 1 and 2 stretch the grid to fill the screen. Round 3's finer field has nearly square cells, but that is a new field size.
- **Touchdown trial**: rounds 1 and 2 did not use `claude-trial/touchdown/`. Round 3 takes its background from it.

## Drawing them again

`source/` holds one scene file per game. `shots.mjs` draws the frames, `sheets.mjs` lays out the sheets and `webp.py` converts them, in that order from the repo root. `shots.mjs` needs a folder of header photos from the running app (`<id>-<390|375>-<start|mid|win|loss>.png`), which is not stored here.
Round 2 lives in `source/round-2/`: add `--round=2` to `shots.mjs` and `sheets.mjs`, then run `sheets-2.mjs` with a folder of Codex's mid-play frames for the compare sheet. `sheet-ab.mjs` lays out the gate C / D sheet.
Round 3 lives in `source/round-3/`: add `--round=3` to both, then run `sheets-3.mjs`. Touchdown also needs a `crash` header photo.
The design review fixes live in `source/review-fix/`: `shots.mjs … goldrush touchdown --set=review-fix --only=mid`, then `sheet-fix.mjs`.
