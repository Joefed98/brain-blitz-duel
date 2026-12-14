# Sound cues: Mosaic, the Logic redesign (14 Dec 2026)

Mosaic's redesign (Joe's logic gallery: today's green ceramic tiles, round 3) adds six moments (the last three for the dock's Fill / Cross, Undo and Reset). Each slot plays a
library recording as its stand-in until Joe's file arrives; then its url in `src/lib/fx/manifest.ts` becomes
`/sounds/<slot>.mp3`. Keep them short, dry and quiet. Today's other Mosaic cues are in [logic.md](logic.md) and
[logic-elevenlabs.md](logic-elevenlabs.md) and are unchanged: a tile filled (`nonogram.fill`), a drag painting tiles
(`nonogram.paint`), a square crossed out (`nonogram.mark`), cleared (`nonogram.clear`), Easy's crossed gaps
(`nonogram.autoCross`), a line matching its numbers (`nonogram.line`), two or more at once (`nonogram.combo`) and the
solve (`nonogram.solve`).

| Cue | Trigger | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| `nonogram.lineOver` | A row or column now holds more than its numbers allow: its clue turns red with a small shake | `shikaku.invalid.mp3` | A small dull ceramic clack, two glazed tiles knocking together a little wrongly, dry, 0.15 s |
| `nonogram.pictureColour` | The win: the picture fills in full colour across the board, corner to corner, with sparks | `done.chimeSweep.mp3` | A bright rising sweep of tiny glass and ceramic chimes, like a mosaic catching the light tile by tile, warm, 1 s |
| `nonogram.pictureLost` | The buzzer with the picture unfinished: wrong tiles ringed red, the picture shown faintly | `tents.lonely.mp3` | A soft low clay tile set down on stone with a quiet falling note, a little sad, dry, 0.4 s |
| `nonogram.modeSwitch` | The dock's Fill / Cross switch picks the other mark | `checkout.switch.mp3` | A tiny dry ceramic click, a glazed tile turned over on stone, 0.08 s |
| `nonogram.undoStroke` | Undo takes back the last stroke (a tap or a drag) | `fences.undo.mp3` | A short soft lift, a tile slid back out of its well, dry, 0.12 s |
| `nonogram.resetBoard` | Reset clears every tile and × from the board | `fences.reset.mp3` | A quick sweep of small ceramic tiles gathered off a tray, light, dry, 0.4 s |
