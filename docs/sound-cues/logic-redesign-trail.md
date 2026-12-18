# Logic redesign: Trail's new sounds (ElevenLabs)

Trail's glowing path over stepping stones (14 Dec 2026, the Logic redesign). Each new moment has its own slot in
`src/lib/fx/manifest.ts`, playing a library recording as its stand-in until Joe's file arrives; then save it as
`public/sounds/<slot>.mp3` and point the slot's url there. Today's slots keep their sounds: each step
(`trail.step`, climbing a major scale), a fixed number reached on its step (`trail.fixed`), a step back (`trail.undo`),
a refused step (`trail.refused`, with the shared shake), Reset (`trail.reset`) and the glow's run on completion
(`trail.solve`).

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `trail.goldCrown` | The round is won on the board | The last stone's gold crown ring and sparks along the gold path (900 ms), then held |
| `trail.pathBreak` | The buzzer before the path reaches the end | The break, where the path stops, rings red with sparks, pulsing twice (840 ms); the right route fades in faint; held |

## To record

| # | Slot | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| 1 | `trail.goldCrown` | `brand.chime.mp3` | A warm bright shimmer rising to a clear bell chime with a few small glassy sparkles, like a glowing path lighting up and a gold crown settling, magical and soft, 0.8 s |
| 2 | `trail.pathBreak` | `burst.fizzle.mp3` | A short electric fizzle and a soft stony crackle as a glowing line cuts out, muted and low, not harsh, 0.3 s |
