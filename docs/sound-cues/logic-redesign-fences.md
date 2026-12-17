# Logic redesign: Loopline's new sounds (ElevenLabs)

Loopline's neon wire on a dark board (14 Dec 2026, the Logic redesign). Each new moment has its own slot in
`src/lib/fx/manifest.ts`, playing a library recording as its stand-in until Joe's file arrives; then save it as
`public/sounds/<slot>.mp3` and point the slot's url there. Today's slots keep their sounds: drawing a line
(`fences.draw`), a ✕ (`fences.cross`), clearing (`fences.clear`), a number met (`fences.numberMet`), a number over
(`fences.over`), a closed loop that isn't the answer (`fences.loopWrong`), Undo, Reset and the solve.

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `fences.branchMade` | A line drawn makes a branch (three or four lines at one stud) | The stud turns red and the board gives a small shake (260 ms; a flicker under reduced motion) |
| `fences.loopCurrent` | The round is won on the board | A white-hot current runs once round the loop (1.1 s), leaving it lit gold, sparks off the studs along it; held |
| `fences.endsSpark` | The buzzer with the loop still open | Each broken end of the wire sparks red, flickering (900 ms), then held; the numbers not met turn red |

## To record

| # | Slot | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| 1 | `fences.branchMade` | `sfx_meter_crackle_2.mp3` | A short dry electrical crackle, a neon wire shorting against another, a small muted buzz that cuts off, 0.35 s |
| 2 | `fences.loopCurrent` | `shared.overchargeStart.mp3` | A bright electric current racing round a neon wire loop, a rising hum with a fast fizzing sweep that closes into a clean warm chime, 1.0 s |
| 3 | `fences.endsSpark` | `burst.fizzle.mp3` | Two small electric sparks popping at the loose ends of a cut neon wire, a sharp snap and a short fizzle, dry, 0.3 s |
