# Action mockups, part A

Pictures only. No game code, check or fixture is touched by this folder.

| Game | Where it stands |
| --- | --- |
| Swerve (`swerve`) | Full set: [`sheet.png`](swerve/sheet.png). Start, mid-play, win and loss (three key frames each) at 390 × 844 and 375 × 667 |
| Orbit (`orbit`) | For Joe's pick: [`sheet-orbit.png`](orbit/sheet-orbit.png), with clips of the chase camera ([`chase.mp4`](orbit/chase.mp4)) and the main camera ([`main.mp4`](orbit/main.mp4)), 7.2 seconds each |
| Iron Wall (`bastion`) | For Joe's check: [`sheet-map.png`](bastion/sheet-map.png), the mid-play screen on the built River Valley map |

High Rise, Vertigo and the full sets of Orbit and Iron Wall follow after Joe's answer. Play area: 390 × 792 px, or 375 × 615 px on the smaller phone. The first round's pictures and sources (Iron Wall's 2D look, Orbit from above in 2D) are in commit `559c284`.

## What changed from today's game, and why

- **Swerve**: the bottom control strip, the words and the shard count are gone and the ship, rocks and Lance are far bigger and more detailed, so you steer by the picture instead of the panel.
- **Orbit**: the flat picture is now a journey in depth toward the sun, with the route, rings and rocks all in view and energy shown by the exhaust and trail, so you read where you are going instead of a panel.
- **Iron Wall**: the drawn boxes are now real tanks in a real valley, on the built lanes, with the pills gone: shells by the breech, the reload window on the gun, damage on the wall.

## Iron Wall: the map

From `src/lib/arcade/bastion*.ts` on `claude/gameplay-batch-dec22`. The frame is tick 2022 of a real simulated Expert run (seed 207); every tank is in the lane and at the distance the game has it.

- **4 lanes**, all drawn at every level. Tanks use 2 on Easy, 3 on Normal and Hard, 4 on Expert.
- **3 entry points**: A, far left of centre (Bridge road and Hillside road, which part at the junction); B, the left edge (West road); C, the right edge (Crossing road, Expert only).
- All four lanes cross the river but the game has one bridge. The other three are drawn as two fords (West, Crossing) and a causeway (Hillside).
- The Crossing and Hillside roads cross at two different heights in the game's numbers. The mockup lifts the Crossing road to meet the other.

## Orbit: what the pictures add to the game

- Everything comes from a real simulated race on the built course (Normal, seed 4). Planets, rings, launches and captures are the game's own.
- **Release light**: the stretch of the rocket's path from which letting go really reaches a world further on glows in that world's colour, and that world's ring brightens. The stretches are worked out by the game's own physics. It is an aid the game does not have today, and it can be left out.
- **Rocks**: the game deals three rocks to a field. The trial's formation adds smaller ones beside them, clear of the way through. For them to count as real hazards the game would have to deal them.

## How they are made

Every picture is a render: Blender models and light, laid out in a page and photographed. Nothing is AI-generated.

- **Iron Wall, Orbit**: frames from the repo's own engine (`src/lib/three/host.ts`, `projection.ts`), with textures baked in Blender. The scene and light follow the six-game trial (`claude/mockup-trial-six-games`).
- **Swerve**: sprites rendered in Blender, drawn on a canvas.

`source/assets/` (baked models and textures) is not committed. To rebuild it: `pip install bpy pillow scipy OpenEXR opencv-python-headless`, then run the scripts in `source/art/` (Iron Wall: `valley.py`, `foliage.py`, `binaries.py`, `bastion.py bake <part…>`; then `fx.py`, `orbit.py`, `planetmaps.py`, `swerve.py`). `node source/serve.mjs` serves the pages, `node source/shot.mjs <game> <frame>` photographs one, `source/clip.mjs` photographs a clip, and `sheet.mjs`, `set-sheet.mjs` and `map-sheet.mjs` lay out the sheets.
