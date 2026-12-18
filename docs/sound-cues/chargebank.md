# Charge & Bank's sound cues (Joulz, 18 Dec 2026)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer
(`chargebankSounds`, `src/lib/fx/gameSounds.ts`) plays the library sound named below in its place. Presentation only.

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `chargebank.charge` | a counted CHARGE tap (pitch rises with the charge held) | `arc_retro_blip` | 0.12 s |
| `chargebank.bank` | a deposit | `arc_retro_coin` | 0.4 s |
| `chargebank.clutch` | a clutch bank (haptic `success`) | `arc_retro_pickup` | 0.8 s |
| `chargebank.light` | a warning light comes on (pitch rises with each) | `arc_retro_note` | 0.3 s |
| `chargebank.fizzle` | a warning fizzles | `arc_retro_blip` | 0.4 s |
| `chargebank.surge` | a surge hits with nothing held | `arc_retro_hit` | 0.5 s |
| `chargebank.wipe` | a surge wipes held charge (haptic `impact`) | `arc_retro_explode` | 0.9 s |
| `chargebank.buzzer` | the run's end | `arc_retro_pickup` | 1.2 s |
| `music_chargebank` | the round's bed (silent slot; the round plays `music_blockfall` until it has a file) | — | loop |
