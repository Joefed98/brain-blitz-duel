# Hover's own sounds (hoverRev 17, 31 Dec 2026)

Made from sums by `scripts/sound-hover-dec31/build.py`: no recording, no library file, no credits. The cues are in `src/lib/fx/manifest.ts`,
played by `skimSounds` in `src/lib/fx/gameSounds.ts`.

| Cue | When | File | How it is played |
|---|---|---|---|
| `hover.skip` | the ship is thrown off a lit face | `hover.skip.mp3`, 250 ms | a hard tock and a plip; two semitones higher for each skip of the chain |
| `hover.powerSkip` | a skip after a dive driven upside down | `hover.powerSkip.mp3`, 460 ms | a deep knock under a longer ring |
| `hover.roll` | a whole roll comes level | `hover.roll.mp3`, 430 ms | air whipped round and let go |
| `hover.engine` | the engines | `hover.engine.mp3`, 1 s loop | a hum that comes up and rises with the engines held, and stops with the round |

The scrape, the crash, the lights and the finish line use the game's older cues. Phones that can vibrate get a short tap on a skip, a harder
one on a power skip or crash. iPhone browsers have no vibration: there the skip is seen and heard only.
