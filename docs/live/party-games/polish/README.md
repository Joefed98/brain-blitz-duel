# Party games on the live consolidation branch

Browser captures only. No device testing. The baseline is d4e6b7c705 from claude/live-consolidation-dec30. Each game folder has 1920×1080 comparisons (before-4.jpg, after-4.jpg and the sixteen-player equivalents), separate native frames and two clips of the revised game. The phone is portrait at 390×844 inside the landscape composition. Clips are rendered at 12 fps from scripted play. They do not measure speed.

## How to read the timings

The theatre plays the server simulation in advance, seed 3, seat 0, scripted thumb inputs. Chromium uses SwiftShader in the software tier. The TV viewport is 1920×1080 and the controller is 390×844. DevTools applies 4× CPU throttling only during sampling. After eight warm-up frames, each sample runs theatre.draw and waits for the next requestAnimationFrame. Times include waiting for that callback. The controller also reads settled state on its own interval. These are browser frame intervals, not continuously sampled hardware GPU timings, network latency or proof of smooth play. Do not use the pre-rendered clips to infer frame rate.

## Off Balance

The camera includes block riders. The pool has broken light on the water and the plate has shaded boards. Compared with the signed picture, Captains still replace the mixed cast. Overhead labels remain and the crowd uses fewer rows on software renderers. The pad uses the player's colour and a larger portrait, centred on tall phones. The TV shows tied places from the party engine during the finish.

The first TV pass was slower. Switching static scenery to the app's light materials on software WebGL brought the median below baseline. The first short phone sample rose at both sizes. The follow-up covers 120 frames after promoting the moving knob to its own layer. The TV samples use 24 frames. No game rule changed.

## Ring Out

The painted ring has a light centre, darker corners, a bolt and round marks. The air above the stands is violet. The signed cast remains replaced with Captains, with overhead name plates and a player-coloured action button. The shot widens for the falling Captain. A release, a hit and a scored shove have separate feedback. No rule changed.
