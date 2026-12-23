# Action mockups, part A

Pictures only. No game code, check or fixture is touched by this folder.

| Game | Where it stands |
| --- | --- |
| Swerve (`swerve`) | Full set: [`sheet.png`](swerve/sheet.png). Start, mid-play, win and loss (three key frames each) at 390 × 844 and 375 × 667 |
| Orbit (`orbit`) | Full set: [`sheet.jpg`](orbit/sheet.jpg), the same frames plus a mid-play crash. A 7.2 second clip of play: [`main.mp4`](orbit/main.mp4) |
| Iron Wall (`bastion`) | Full set: [`sheet.jpg`](bastion/sheet.jpg). The lanes and entry points, marked: [`sheet-map.jpg`](bastion/sheet-map.jpg) |
| High Rise (`skyline`) | Full set: [`sheet.jpg`](skyline/sheet.jpg), the same frames plus a floor being trimmed |
| Vertigo (`vertigo`) | Full set: [`sheet.jpg`](vertigo/sheet.jpg), the same frames plus the moving platform and the ball going over the edge |

Play area: 390 × 792 px, or 375 × 615 px on the smaller phone. Earlier rounds are in the branch's history: Iron Wall in 2D and Orbit in 2D in `559c284`, Orbit's chase camera in `84c407cc`.

## Review fix: one object in each of four games

Only the named object changes in each game; everything else is as signed. Pictures in `<id>/review-fix/`, each with `compare.jpg` (the signed mid-play beside the new one at both sizes) and `sheet.jpg`. Play area 390 × 792 px, or 375 × 615 px on the small phone.

- **Iron Wall:** no lane stripe on any tank. The scout and the heavy are new models (`source/art/classes.py`) either side of the signed medium: the scout small, low and light with a short gun; the heavy wide and tall under bolted armour slabs with a long, thick gun. Same paint and white markings; the heavy's two stripes stand wider apart to suit its wider turret. Widths on screen change with the build: scout 14% narrower, heavy 5% wider, medium as it was.
- **Orbit:** a slim bare-metal craft (`source/art/craft.py`) in the rocket's place, the same length and position, its bright side turned to the light that lights the planets.
- **Swerve:** the broken rock is cut from the asteroids' own stone with a glowing break; the crystals are lit, six-sided crystals (`frag`, `gem` in `source/art/swerve.py`).
- **High Rise:** the hearts are gone. Three red warning lamps are bolted into the crane's jib, one for each life, and go dark one by one (`warning` in `source/art/skyline.py`); `lamps.jpg` shows three, two, one and none.

Frames are drawn as `fix-<frame>`; the signed frames still draw from their own names.

## Final 2: Iron Wall on the front line, the full set

[`sheet.jpg`](bastion/final-2/sheet.jpg) is the set at both phone sizes; [`compare.jpg`](bastion/final-2/compare.jpg) puts the new mid-play beside `final/`, which stays in place.

- **Unchanged**: the signed tanks (models, paint, markings, lane stripe, sizes, positions), the camera, and the three roads' width and place. The light on them is now an overcast day's.
- **Ground**: churned mud, craters (some holding water), wire on pickets, duckboards, sandbags, steel hedgehogs, splintered trunks, burnt hulls. No grass, crops, leaves, flowers or lane-coloured posts and banners.
- **Roads**: rutted mud in clay, ash and slate, each lighter than the mud beside it. The river is a flooded ditch under a plank bridge, a log bridge and a steel panel bridge.
- **Far ends**: left, a ruined barn wall; middle, a concrete bunker; right, a snapped pylon.
- **Sky**: heavy overcast, smoke columns on the horizon, no sun.
- **The player's cover**: cast concrete under two courses of sandbags. The loss breaks it into slabs. The gun's shells, sight and flag are dulled to match.
- **Source**: `source/bastion-field.js` (sky, scenery, emplacement, rubble), `source/bastion-reach.js` (`field`), `python3 source/art/field.py` (the ground); frames `fld-*`.

## Final: Iron Wall in campaign colours, the full set

[`sheet.jpg`](bastion/final/sheet.jpg) is the set at both phone sizes; [`compare.jpg`](bastion/final/compare.jpg) puts the new mid-play beside round final 4.

- **Map**: olive and moss fields, mud-brown and khaki roads, dark pine, a grey-green river, dust toward the horizon, a low warm sky. Layout, camera, roads, bridges and landmarks are round final 4's.
- **Tanks**: one camouflage for all three types (olive drab with dark green and earth-brown patches). The type is read from shape and one white marking: heavy, widest, long gun with a heavy muzzle, two stripes; medium, round turret with a white ring; scout, small and low, short gun, one stripe. The lane's colour stays as a small stripe on the hull.
- **Standing out**: the roads are the lightest ground, one thin dark line runs round the whole tank (never round its parts), and light catches the edges.
- **Pictures**: start, mid-play (the nine placed tanks), a second mid-play moment (a cannon charging, a track shot off, a turret blown, the reload mark), and three each for the win and the loss.
- **Numbers**: tanks, wall hits and score follow today's Normal game (30 tanks, 63 hits of armour, four hits on the wall) and the rules page's 150 + 50. The loss ends the round as the wall falls, as the rules page says. The tanks are placed by hand, not taken from a run.
- **For the build**: the heavy's gun is 28% longer than the model, the medium's 12% longer and the scout's 22% shorter. The fourth lane of Hard and Expert is still not drawn.
- **Source**: `source/bastion-set.js` (what stands and happens in each picture), `source/bastion-reach.js` (`war`), `python3 source/art/reach.py war` (the ground).

## Round final 4: Iron Wall, the solid tanks back

One mid-play screen for a yes, beside round final 3: [`sheet.jpg`](bastion/round-final-4/sheet.jpg).

- **Tanks**: drawn as in round final 2. The models never changed; round final 3 had put a dark ink line round every part, which rounded their edges, and looked down on them more steeply. The line is gone, and each tank is tipped toward the eye by the difference (2 to 5 degrees) so it shows the face it had in round final 2.
- **Lane marker**: a band in the lane's colour painted across the lower front plate, in place of the pennant and its pole. Nothing stands over the tank.
- **Unchanged**: the scene, roads, camera, gun, and the same nine tanks at the same places and widths. They are still placed by hand.
- **For the build**: the band is on the front only, so a tank seen from the side would need it carried round the hull.

## Round final 3: Iron Wall, reading the attack early

One mid-play screen for a yes, beside the last one: [`sheet.jpg`](bastion/round-final-3/sheet.jpg).

- **Lanes**: three separate roads with ground between them for the whole depth. They fan apart as they go back, so where tanks enter their middles are 106 px apart (32 px in the last round) and each road is 73 px wide (28 px).
- **Camera**: the eye is 27 m up, not 20.5, and the horizon 50 px higher. The direction, the wall and the gun are unchanged.
- **Tanks**: about a fifth larger than the last round as they enter (scout 46 px, medium 58 px, heavy 69 px wide), with a dark outline and no haze. Colour and shape give the type; a pennant gives the lane: orange, violet or turquoise, the same as the road's edge, its posts, its entry banners and its landmark.
- **Sight lines**: trees, houses, wrecks and traps are turned away if they would stand in front of a road (`blocks` in `source/bastion-reach.js`).
- **Placed by hand**: the nine tanks show every distance in every lane. They are not a moment of a real run.
- **What the build would need**: new lane positions and widths, tank sizes, target areas and camera, so a new stamp. Three lanes fill the width at the wall; the fourth lane of Hard and Expert is not solved here.

## Round final 2 (Joe's picks)

High Rise is signed as it stands in `skyline/round-final/`. These replace the round before for the other two, in a `round-final-2/` folder each.

- **Orbit**, full set: [`sheet.jpg`](orbit/round-final-2/sheet.jpg). Every frame is on camera A, the lower of the two heights; the finishes only move it nearer or further along the same line. The release light, the faint path ahead and the ring that brightened with it are gone. The runs are the same as before; the crash now has its whole course drawn.
- **Iron Wall**, one mid-play screen for a yes: [`sheet.jpg`](bastion/round-final-2/sheet.jpg), beside today's game and the last round. The same tick, camera, direction and tank rectangles as the last round.
  - **Lanes**: brown earth, grey stone and pale sand, each with its own bridge (timber, stone, steel) and its own landmark (windmill, castle, watchtower). A river winds across all three.
  - **Front to back**: bare earth, river meadow, fields, foothills, a pine belt, then three ridges, each paler than the one before.
  - **Colour**: one or two plain colours to a surface, no texture on the ground, the wall or the gun; tanks in plain red, blue and white.
  - **The lanes and the build**: the three lanes are straight from the wall to about 138 m out. The game's tanks first appear about 133 m out (`BT2_FAR`), or a little further when one waits behind another, so the bends beyond are scenery and the tanks' paths need not change.

## Round final (Joe's final review)

Swerve and Vertigo passed. The three that changed are in a `round-final/` folder each; the sets above are the round before.

- **Orbit**, for a pick: [`sheet.jpg`](orbit/round-final/sheet.jpg). One mid-play moment from two higher cameras, each with every world still ahead in view. A is lower (bigger worlds, more depth), B is higher (the course spread out to the sun). The rocket is back to about 60 px, its size in the first 3D set, and keeps its dark outline and contrasting exhaust.
- **Iron Wall**, for a yes: [`sheet.jpg`](bastion/round-final/sheet.jpg). Today's game, the new screen and the River Valley final side by side.
  - `today.jpg` is the live game on `main`, stopped at tick 1988 of a real run (seed 398693691, Normal, wave 4). `mid.jpg` is the same tick: today's own projection (`bastionView.ts`) as a camera, its straight three-lane road, its scenery list, and each tank in the rectangle the game gives it. Only the aim is moved.
  - Normal has 3 lanes, as drawn; Hard and Expert have 4.
  - Left out: drones, glowing weak spots and Overcharge, which the rules page agreed to remove, and the tanks' letters and hit bars.
  - The rules page also agreed to replace the straight lanes with roads that bend. This view goes back to today's straight road, so that line needs changing if this is the one.
- **High Rise**, full set: [`sheet.jpg`](skyline/round-final/sheet.jpg). The tower in today's building colours: silver frames, yellow and dark blue rooms. The scene, the orange supports and the finishes are as they were.

## What changed from today's game, and why

- **Swerve**: the bottom control strip, the words and the shard count are gone and the ship, rocks and Lance are far bigger and more detailed, so you steer by the picture instead of the panel.
- **Orbit**: the flat picture is now a journey in depth toward the sun, with the route, rings and rocks all in view and energy shown by the exhaust and trail, so you read where to go and when to let go from the scene itself.
- **Iron Wall**: the drawn valley is now a real 3D one on the same map, calm and rich in colour, with each tank type in its own clear paint and the labels gone (shells by the breech, wall health and the wave as lamps on the gun's shield, the reload mark beside the crosshair), so you read the attack at a glance.
- **High Rise**: the tower stands on a real street, every floor is a deep slab with lit rooms behind glass, the folded steel supports are bright orange, and the rows above the play area are gone (the next two floors, the wind and the hearts live on the crane), so one glance shows which side is held up and what comes next.
- **Vertigo**: the board and hero are now a polished metal ball on a stone-and-grass road between floating green islands, with the control strip and level label gone, so the height is real and you read the road, not the panel.

## Iron Wall: the map

From `src/lib/arcade/bastion*.ts` on `claude/gameplay-batch-dec22`. Every frame is a moment of a real simulated run: the start (seed 207) and mid-play (seed 589) on Expert, the win a perfect 200 on Normal (seed 9), the loss on Expert (seed 22). The mid-play frame is tick 1461 of its run, an early reload with two shells left; every tank is in the lane and at the distance the game has it.

- `sheet-map.jpg` marks the lanes on an earlier mid-play moment (seed 207, tick 2022), in the paint and tank size of that round.
- **4 lanes**, all drawn at every level. Tanks use 2 on Easy, 3 on Normal and Hard, 4 on Expert.
- **3 entry points**: A, far left of centre (Bridge road and Hillside road, which part at the junction); B, the left edge (West road); C, the right edge (Crossing road, Expert only).
- All four lanes cross the river but the game has one bridge. The other three are drawn as two fords (West, Crossing) and a causeway (Hillside).
- The Crossing and Hillside roads cross at two different heights in the game's numbers. The mockup lifts the Crossing road to meet the other.

## Iron Wall: the start and mid-play, redrawn after the critiques

The win and loss frames are from the round before and wait for their own pass, so they still show the older paint and tank size.

- **Tanks**: 1.4 times the size the game draws today, in the same places. The build would have to grow the target areas with them (`VALLEY_KINDS`), so that what is drawn is what is hit. A heavy at this size is wider than its road and the stone bridge, which would need widening too.
- **Colours**: heavy red, medium blue, scout white, each turret a shade lighter than its hull, the tracks dark.
- **Wall health**: ten stones on the gun's left shield, one for every ten points. **The wave**: five numbered lamps under them, the current one lit.
- **Reload mark**: a crescent beside the crosshair, only while reloading. The dial on the gun no longer carries it.
- **Shells**: five in a row on the right shield, each clear of the next; used ones leave an empty cup.

## Orbit: the start and mid-play, redrawn after the critiques

The rocket is about 1.3 times its last size at the start and 1.5 times in mid-play, inked round with a dark line, and the ring falls dark just around it. Its exhaust and trail are blue on a warm ring and orange on a cool one, so they never match it; energy still shows in their length and brightness. The clip, the crash, the win and the loss still show the rocket of the round before.

## Orbit: what the pictures add to the game

- Everything comes from real simulated races on the built course (Normal). The win reaches the sun for 196; the loss runs out of time at world 37 of 40, for 138; the crash is on one of the game's own rocks. Planets, rings, launches and captures are the game's own.
- **Release light. Trial: new aid, not in the game today.** The stretch of the rocket's path from which letting go really reaches a world further on glows in that world's colour, and that world's ring brightens. The stretches are worked out by the game's own physics.
- **Rocks**: the three rocks of each field are the game's own and are the only hazards. The small ones are scenery: dimmer, and far below and behind the course.

## High Rise and Vertigo: what the pictures take from the game

- **High Rise**: every frame is a moment of a real simulated run (seeds 23, 39 and 50): the floors, their widths and offsets, the wind and the lives are the game's own. 40 floors is the win (200); the loss is the third life gone at 26 floors (130).
- **Vertigo**: every frame is on one real course (seed 9, Normal), laid out by the built game's code: the road's widths, bends, forks, crumbling tiles, amber strips, glass, gaps and moving platform are where the game has them. Mid-play, the fall, the platform and the loss are moments of simulated runs. The win passes the gate for 200; the loss runs out of time a ball's roll short of it, for 147. The two finishes after that instant are staged, because the game's run has ended.
- **New in Vertigo's picture**: the metal ball and tilt steering (Joe's decision; the built game has the Dart, steered by dragging on a lower strip), the gate's lights and the falling portcullis.
- Captain Joulz is in neither game: the brief gives High Rise no hero and makes Vertigo's hero the ball.

## How they are made

Every picture is a render: Blender models and light, laid out in a page and photographed. Nothing is AI-generated.

- **Iron Wall, Orbit**: frames from the repo's own engine (`src/lib/three/host.ts`, `projection.ts`), with textures baked in Blender. The scene and light follow the six-game trial (`claude/mockup-trial-six-games`).
- **Vertigo**: also a frame from the repo's engine, with models from Blender.
- **High Rise**: each scene is rendered whole in Blender over a painted night sky.
- **Swerve**: sprites rendered in Blender, drawn on a canvas.

`source/assets/` (baked models and textures) is not committed. To rebuild it: `pip install bpy pillow scipy OpenEXR opencv-python-headless`, then run the scripts in `source/art/` (Iron Wall: `valley.py`, `foliage.py`, `binaries.py`, `bastion.py bake <part…>`; then `fx.py`, `orbit.py`, `planetmaps.py`, `swerve.py`, `skyline.py <frame>`, `plain.py` (today's road and plain), `lanes.py` (the valley on today's view), `reach.py` (the valley opened up), `vertigo.py <part…>`). `node source/serve.mjs` serves the pages, `node source/shot.mjs <game> <frame>` photographs one, `source/clip.mjs` photographs a clip, and `sheet.mjs`, `set-sheet.mjs` and `map-sheet.mjs` lay out the sheets.
