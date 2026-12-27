# Landing Lights: sound slots

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Landing Lights (Attention) joined the app on 18 Dec 2026. Each moment has its own slot in `src/lib/fx/manifest.ts` with
`url: null`, so until Joe's file arrives it plays the shared sound named below (`playSlotOr`, src/puzzles/landing.tsx);
then save the file as `public/sounds/<slot>.mp3`, point the slot's url there and re-run `bun scripts/sound-cue-sheet.ts`.

## Cues

| Cue | Trigger | Plays today | Visual length |
|---|---|---|---|
| `landing.land` | A plane touches down on its runway (or a helicopter on the pad) | `shared.celebrate.countTick` | "+1" rises over the runway; the plane rolls out with a light trail (1.5 s) |
| `landing.priority` | A low-fuel plane lands (counts 2) | `shared.celebrate.chime` | "+2 Priority" in amber over the runway (1 s) |
| `landing.warn` | Two planes come inside the warning distance (the red dashed rings) | `shared.celebrate.zap` | The rings, the dotted line between them, "Too close" |
| `landing.divert` | A low-fuel plane's ring empties and it leaves | `shared.celebrate.zap` | The plane fades as it flies off, "Diverted" (1.5 s) |
| `landing.contact` | Two planes touch: the run ends | `shared.celebrate.crackle1` | The flash, fire glow, smoke and crash crews' lights, "Contact" |

## To record

| # | Slot | Prompt for ElevenLabs |
|---|---|---|
| 1 | `landing.land` | A soft tyre chirp on wet tarmac with a short bright runway-light ping, 0.16 s |
| 2 | `landing.priority` | The same chirp with a warm two-note rising chime on top, 0.4 s |
| 3 | `landing.warn` | A gentle cockpit proximity beep, two quick soft pulses, 0.3 s |
| 4 | `landing.divert` | A distant engine swelling and fading away, 0.3 s |
| 5 | `landing.contact` | A muffled metallic crunch with a short low boom, 0.9 s |
| 6 | `landing.signature` | A night-airfield tone: a soft engine pass and a bright beacon chime, 0.8 s |
| 7 | `landing.finish` | A calm dawn chord with runway lights sweeping (a rising airy shimmer), 1.2 s |
| 8 | `music_attention_landing` | (music bed) shares `music_attention_1` until a bed of its own is made |
