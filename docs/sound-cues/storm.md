# The Storm's sound cues (Joulz, 18 Dec 2026)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer
(`stormSounds`, `src/lib/fx/gameSounds.ts`) plays the library sound named below in its place. Presentation only: the
observer reads the sim's state, never writes it.

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `storm.warn` | a threat's warning starts (any kind) | `arc_retro_blip` | 0.3 s |
| `storm.bolt` | a bolt strikes | `arc_retro_hit` | 0.4 s |
| `storm.lanes` | a lane pattern strikes | `arc_retro_explode` | 0.6 s |
| `storm.closingRing` | a closing ring starts closing | `arc_retro_note` | 0.6 s |
| `storm.sweep` | a sweep starts across | `arc_retro_hit` | 0.5 s |
| `storm.close` | a close call counts | `arc_pickup` | 0.3 s |
| `storm.cell` | a gold cell is taken | `arc_retro_coin` | 0.25 s |
| `storm.hit` | a hit that doesn't end the run (haptic `impact`) | `arc_lose_life` | 0.4 s |
| `storm.rise` | the storm rises a stage (every 18 s) | `arc_retro_note` | 0.7 s |
| `storm.struck` | struck down (haptic `impact`) | `arc_retro_explode` | 1.2 s |
| `storm.outlasted` | the buzzer: outlasted the storm | `arc_retro_pickup` | 1.5 s |
| `music_storm` | the round's bed (silent slot; the round plays `music_bastion` until it has a file) | — | loop |
