# Action mockups, part A

Pictures only. No game code, check or fixture is touched by this folder.

| Game | Where it stands |
| --- | --- |
| Swerve (`swerve`) | Full set: [`sheet.png`](swerve/sheet.png). Start, mid-play, win and loss (three key frames each) at 390 × 844 and 375 × 667 |
| Orbit (`orbit`) | Full set: [`sheet.jpg`](orbit/sheet.jpg), the same frames plus a mid-play crash. A 7.2 second clip of play: [`main.mp4`](orbit/main.mp4) |
| Iron Wall (`bastion`) | Full set: [`sheet.jpg`](bastion/sheet.jpg). The lanes and entry points, marked: [`sheet-map.jpg`](bastion/sheet-map.jpg) |
<!-- next -->

Play area: 390 × 792 px, or 375 × 615 px on the smaller phone. Earlier rounds are in the branch's history: Iron Wall in 2D and Orbit in 2D in `559c284`, Orbit's chase camera in `84c407cc`.

## What changed from today's game, and why

- **Swerve**: the bottom control strip, the words and the shard count are gone and the ship, rocks and Lance are far bigger and more detailed, so you steer by the picture instead of the panel.
- **Orbit**: the flat picture is now a journey in depth toward the sun, with the route, rings and rocks all in view and energy shown by the exhaust and trail, so you read where to go and when to let go from the scene itself.
- **Iron Wall**: the drawn valley is now a real 3D one on the same map, calm and rich in colour, with each tank type in its own clear paint and the labels gone (shells by the breech, the reload ring on the gun, damage on the wall itself), so you read the attack at a glance.

## Iron Wall: the map

From `src/lib/arcade/bastion*.ts` on `claude/gameplay-batch-dec22`. Every frame is a moment of a real simulated run: the start and mid-play on Expert (seed 207), the win a perfect 200 on Normal (seed 9), the loss on Expert (seed 22). The mid-play frame is tick 2022 of its run; every tank is in the lane and at the distance the game has it.

- **4 lanes**, all drawn at every level. Tanks use 2 on Easy, 3 on Normal and Hard, 4 on Expert.
- **3 entry points**: A, far left of centre (Bridge road and Hillside road, which part at the junction); B, the left edge (West road); C, the right edge (Crossing road, Expert only).
- All four lanes cross the river but the game has one bridge. The other three are drawn as two fords (West, Crossing) and a causeway (Hillside).
- The Crossing and Hillside roads cross at two different heights in the game's numbers. The mockup lifts the Crossing road to meet the other.

## Orbit: what the pictures add to the game

- Everything comes from real simulated races on the built course (Normal). The win reaches the sun for 196; the loss runs out of time at world 37 of 40, for 138; the crash is on one of the game's own rocks. Planets, rings, launches and captures are the game's own.
- **Release light. Trial: new aid, not in the game today.** The stretch of the rocket's path from which letting go really reaches a world further on glows in that world's colour, and that world's ring brightens. The stretches are worked out by the game's own physics.
- **Rocks**: the three rocks of each field are the game's own and are the only hazards. The small ones are scenery: dimmer, and far below and behind the course.

## How they are made

Every picture is a render: Blender models and light, laid out in a page and photographed. Nothing is AI-generated.

- **Iron Wall, Orbit**: frames from the repo's own engine (`src/lib/three/host.ts`, `projection.ts`), with textures baked in Blender. The scene and light follow the six-game trial (`claude/mockup-trial-six-games`).
- **Swerve**: sprites rendered in Blender, drawn on a canvas.

`source/assets/` (baked models and textures) is not committed. To rebuild it: `pip install bpy pillow scipy OpenEXR opencv-python-headless`, then run the scripts in `source/art/` (Iron Wall: `valley.py`, `foliage.py`, `binaries.py`, `bastion.py bake <part…>`; then `fx.py`, `orbit.py`, `planetmaps.py`, `swerve.py`). `node source/serve.mjs` serves the pages, `node source/shot.mjs <game> <frame>` photographs one, `source/clip.mjs` photographs a clip, and `sheet.mjs`, `set-sheet.mjs` and `map-sheet.mjs` lay out the sheets.
