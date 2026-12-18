# Logic redesign: Regions' new sounds (ElevenLabs)

Regions' lit tiles (14 Dec 2026, the Logic redesign, `fillominoRev 3`). Each new moment has its own slot in
`src/lib/fx/manifest.ts`, playing a library recording as its stand-in until Joe's file arrives; then save it as
`public/sounds/<slot>.mp3` and point the slot's url there. Today's slots keep their sounds: picking a number
(`fillomino.pick`), the first square of a stroke (`fillomino.place`, with the tile dropping in), each later square of a
stroke (`fillomino.stroke`, rising), a square cleared (`fillomino.erase`, with the tile tapping flat), a region made the
right size (`fillomino.region`, pitched by its size, its squares popping and its gold edge appearing), a group past its
number (`fillomino.over`, with the shared shake), Undo (`fillomino.undo`), Reset (`fillomino.reset`) and the solve
(`fillomino.solve`).

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `fillomino.goldSweep` | The round is won on the board | Every region's gold edge lights in turn, top to bottom, its tiles brightening (up to 1.1 s), then sparks off the board |
| `fillomino.wrongSize` | The buzzer with a region of the wrong size on the board | The wrong-size regions' red rings draw in (300 ms) and their tiles shake |

## To record

| # | Slot | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| 1 | `fillomino.goldSweep` | `done.chimeSweep.mp3` | A quick run of bright, soft glassy chimes rising like tiles lighting up one after another, ending on a warm gold shimmer, gentle and satisfying, 1 s |
| 2 | `fillomino.wrongSize` | `checkout.wrong.mp3` | A short muted double tick and a soft low buzz, like ceramic tiles not quite fitting, gentle not harsh, 0.3 s |
