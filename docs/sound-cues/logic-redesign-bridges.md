# Logic redesign: Island Link's new sounds (ElevenLabs)

Island Link's sea, sand islands and plank bridges (14 Dec 2026, the Logic redesign). Each new moment has its own slot in
`src/lib/fx/manifest.ts`, playing a library recording as its stand-in until Joe's file arrives; then save it as
`public/sounds/<slot>.mp3` and point the slot's url there. Today's slots keep their sounds: laying a bridge
(`bridges.build`), doubling it (`bridges.double`), taking it away (`bridges.remove`), an island completed
(`bridges.islandMet`), a drag let go short (`bridges.snapBack`), Undo, Reset and the solve. A bridge refused for crossing
another plays the shared rejection's muted tone with its small shake.

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `bridges.carsCross` | The round is won on the board | The planks turn gold (400 ms) and gold Joulz cars drive over the bridges, sparks off the islands; held |
| `bridges.islandsShort` | The buzzer with islands still short | Each short island rings red, pulsing twice (840 ms), then held |

## To record

| # | Slot | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| 1 | `bridges.carsCross` | `pz_car_escape.mp3` | Small toy cars rolling over a wooden plank bridge, a light wooden rumble with two cheerful short horn toots, then a soft bright shimmer, seaside and playful, 2.0 s |
| 2 | `bridges.islandsShort` | `lightup.dark.mp3` | A low soft wooden knock with a gentle wave wash falling away, muted and short, like a buzzer heard across water, 0.4 s |
