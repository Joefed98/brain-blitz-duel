# Sound cues: Roofbound, the lava sprint (flipRev 19, 1 Jan 2027)

The sprint's sounds (src/lib/fx/gameSounds.ts `flipRaceSounds`, an observer: nothing here writes to the sim). The moments that
fall back on a shared arcade sound are in [arcade.md](arcade.md) under Roofbound; those on a file of their own, and the three loops, are here. Everything is a stand-in from the library until Joe records the sprint's own:
each has its own manifest entry, so a recording drops in by changing that entry's url alone.

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `flip.wind` | Roofbound | Air past his ears over 12 m/s (loop; its note climbs with his speed) (a library stand-in until Joe's recording) | `racing.speedRush.mp3` | loop | 1307 ms |
| `flip.crystalRun` | Roofbound | Running on crystal while the charge fills (loop; its note climbs with the charge) (a library stand-in until Joe's recording) | `vertigo.hum.mp3` | loop | 1988 ms |
| `flip.slideScrape` | Roofbound | The slide (loop) (a library stand-in until Joe's recording) | `curling_slide_loop.mp3` | loop | 2177 ms |
| `flip.lastStride` | Roofbound | The sprint: the last stride before the danger ahead of him begins (a library stand-in until Joe's recording) | `flip.sweetGold.mp3` | 20–60 | 405 ms |
| `flip.lateLeap` | Roofbound | The sprint: a late leap pays its speed (a library stand-in until Joe's recording) | `flip.sweetLanding.mp3` | 5–45 | 388 ms |
| `flip.charged` | Roofbound | The sprint: the crystal charge is full (a library stand-in until Joe's recording) | `chargebank.surge.mp3` | 2–8 | 468 ms |
| `flip.smashRock` | Roofbound | The sprint: the pieces of it fall, under the break (a library stand-in until Joe's recording) | `cave.rockCrumble.mp3` | 0–8 | 528 ms |
| `flip.underBar` | Roofbound | The sprint: a low bar goes by over a slide (a library stand-in until Joe's recording) | `flip.nearMiss.mp3` | 0–10 | 238 ms |

## What the sprint's own recordings should be

- `flip.wind`: hot air rushing down a tunnel. A seamless loop of about 2 s with no beat in it: the game bends its pitch from 0.6 to 1.45 times.
- `flip.crystalRun`: a clear glassy ring that wants to rise. A seamless loop, about 2 s, bent from 0.8 to 1.6 times as the charge fills.
- `flip.slideScrape`: boots and cloth on stone, with grit in it. A seamless loop, about 1.5 s.
- `flip.leap` (0.3 s): a push off stone and a flap of the cape. Up to 55 a run, so short and soft.
- `flip.lastStride` (0.15 s): one light tick, a nudge and not an alarm.
- `flip.lateLeap` (0.4 s): a bright rising snap, the reward for leaving late.
- `flip.charged` (0.6 s): the crystal comes alight. It should be heard without looking.
- `flip.dash` (0.4 s): a hard rush forward.
- `flip.smash` (0.6 s) over `flip.smashRock` (0.9 s): rock bursting, then the pieces falling away behind.
- `flip.underBar` (0.25 s): stone passing close overhead.
- `flip.stumble` (0.6 s): a body on stone, and the wind gone.
