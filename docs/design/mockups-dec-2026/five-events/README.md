# Five-event Sports game, mockups

Mockups only: no app code, no stamps, nothing registered. Open `index.html` for the gallery (design, frames, two directions, names).

- `index.html`: the gallery page. Written by `source/page/build.mjs`; change the words there and run it again.
- `frames/`: the finished frames (phones 390 by 844 at two pixels to one, the TV frame 1920 by 1080). `frames/render/` holds the bare renders and the projected points (`.json`) the overlays use.
- `play/`: a rough playable test of the five controls, plain shapes only. Open `play/index.html`. `engine.js` holds the rules, `draw.js` the shapes, `page.js` the page and the second-by-second notes. `node play/measure.mjs` plays 200 deals each as a perfect, great and good player, a tapper and a one-tap player, and prints points and the longest wait. It is not app code and does not follow the app’s engine rules (it uses floats).
- `sheets/`: one picture per section, for reading on GitHub.
- `source/blender/`: everything in the pictures, modelled and lit in Python for Blender. `stadium.py` is the bowl, `props5.py` the equipment, `moves5.py` the poses, `events.py` the shots, `board.py` the performance box, `grade.py` the finish.
- `source/page/`: the overlays. `frames.mjs` holds every number shown, `icons.mjs` the five event signs and thumb signs.

## Making it again

The figures come from the party games rig on `claude/party-games-mockups-dec24` (`docs/design/mockups-dec-2026/party-games/`). It is not copied here. Unpack it with `git archive`, point `RIG` at it, `FONT` at an Archivo Black TTF, `OUT` at a folder, and `SCULPT_CACHE` at a cache folder. Then:

    DRAFT=1 python source/blender/events.py sprint     (quick look)
    python source/blender/events.py sprint             (final)
    python source/blender/grade.py sprint.png frames/render/sprint.webp
    node source/page/shoot.mjs && node source/page/build.mjs

## What to know

- Decided by Joe on 26 December 2026: the meeting, and the hammer. The name is a working title.
- The frames were made before the controls were reworked. In `play/` the vault bar climbs until he plants, and he drives his own run-up.
- The Captain is the signed figure. The other squad figures in the TV frame are not passed yet and only stand in for rivals.
- The marks, timings and scoring lines are design figures. No person has played this; the test page has only been run by made-up players.
- No name has been searched for trade marks.
- No generated pictures.
