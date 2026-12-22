# Claude trial: six games, drawn to a studio standard (Dec 2026)

Pictures only: no game code and no checks changed. Every frame is 390 × 844 (saved at twice that size) and is a real render, from Blender or the browser; none is AI-generated. One `sheet.jpg` per game holds everything.

| Game | Sheet | What changed from today, and why |
|---|---|---|
| Orbit | [sheet](orbit/sheet.jpg) | Flat discs became painted worlds with their own light, air and shadow, and the fuel and dust panels went, so you read the route instead of the readouts. |
| Swerve | [sheet](swerve/sheet.jpg) | The ship is 60 px and fully detailed, the rocks have craters, iron and crystal, and the lance is the brightest thing on screen, so the big moment looks big. |
| Iron Wall | [sheet](bastion/sheet.jpg) | The tanks are modelled down to hatches and track links, and the strips and weak-spot marks went: you see the heavy's gun charging, your shells and your wall. |
| Touchdown | [sheet](touchdown/sheet.jpg) | Same moon and saucer, with a clean sky and a landscape in depth; each pad's three zones are light alone, and the row of boxes became two small speeds beside the craft. |
| Coral Pop | [sheet](bubble/sheet.jpg) | The same five creatures are glass, the roots holding each section show through the reef, and both strips went: next bubbles and speed sit on the launcher, rescued chests on the sand. |
| Kakuro | [sheet](kakuro/sheet.jpg) | Same emerald and ivory as crisp tiles with real light, a 383 px grid and no header strip; the digit that is out has lost its key, and the one 6 wears a small badge. |

Preferred looks, which carry the win and the loss: **Orbit B** (3D) and **Iron Wall B** (3D).

## The finishes against the rules pages

| Game | Win | Loss |
|---|---|---|
| Orbit | The last launch reaches the sun; the camera pulls back over the lit route. | The 90 seconds end short of the sun; the worlds reached stay lit. |
| Swerve | Sixty seconds survived: out through the last gap. | The third shield goes on iron; the ship breaks into three and the pod gets out. |
| Iron Wall | The last heavy's shells go up and its turret flies; our flag on the wall. | The wall is destroyed; the tank already knocked out still burns. |
| Touchdown | The fifth pad: the pads link and the base wakes. | Stranded without fuel, down off the pad; landed pads stay lit. |
| Coral Pop | The last hold is cut and all six chests burst open. | The reef reaches the rope and comes down; the two rescued chests stay open and glowing. |
| Kakuro | Each square rises as a stack as tall as its digit. | The 120 seconds end: empty squares fall through, finished runs rise and stay lit. |

## Worth knowing before picking

- **Iron Wall B is part live, part baked.** The tanks, gun, shells, fire and their shadows run live in the repo's 3D engine. The valley and the wall are a picture whose light was baked in Blender, which works because the turret never moves. A valley the camera could travel through would be more work.
- **3D costs.** Orbit B, Iron Wall B and Kakuro's finishes use a glow pass and detailed models. Nothing here has been timed or tried on a phone.
- **Kakuro's deal is real.** A solver finds 12 answers from the sums alone, and one when 2 is out and 6 may be used once.
- **Coral Pop, Iron Wall and Kakuro follow the agreed next designs** on their rules pages (roots, damage to the wall, limited digits), some of which today's game does not have yet.

## How they were made

`source/` holds the pages and `source/art/` the Blender scripts that made every model and texture. From `source/`: `node serve.mjs`, then `node shot.mjs <game> <frames>` and `node sheets.mjs <games>`. The Blender scripts need the `bpy` package.
