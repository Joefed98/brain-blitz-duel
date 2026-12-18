# Circuit Duel's sound cues (Joulz, 18 Dec 2026)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer (`circuitSounds`,
`src/lib/fx/gameSounds.ts`) plays the library sound named below in its place. Presentation only.

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `circuit.turn` | a tile is turned | `arc_retro_blip` | 0.15 s |
| `circuit.refused` | a turn is refused (the pulse's own tile) | `arc_retro_hit` | 0.2 s |
| `circuit.fresh` | the pulse runs a fresh tile (pitch rises with the streak) | `arc_retro_coin` | 0.2 s |
| `circuit.overdrive` | a quiet loop while OVERDRIVE is held with a pulse running | — (silent until a file) | loop |
| `circuit.burn` | a burn-out with sparks left (haptic `impact`) | `arc_lose_life` | 0.6 s |
| `circuit.launch` | a source releases the pulse | `arc_retro_note` | 0.4 s |
| `circuit.dead` | the last spark burns out (haptic `impact`) | `arc_retro_explode` | 1.2 s |
| `circuit.stillLive` | the buzzer with the pulse still live | `arc_retro_pickup` | 1.5 s |
| `music_circuit` | the round's bed (silent slot; the round plays `music_blockfall` until it has a file) | — | loop |
