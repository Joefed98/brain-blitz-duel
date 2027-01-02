# Hover's own sounds (hoverRev 17, 31 Dec 2026)

Made from sums by `scripts/sound-hover-dec31/build.py`: no recording, no library file, no credits. The cues are in `src/lib/fx/manifest.ts`,
played by `skimSounds` in `src/lib/fx/gameSounds.ts`.

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `hover.engine` | Hover | An engine held (0.15 for one, 0.3 for both), up to 1.4 times the pitch with the most momentum; stops with the engines | `hover.engine.mp3` | loop | loop |

The skip (`hover.skip.mp3`, a hard tock and a plip), the power skip (`hover.powerSkip.mp3`, a deep knock under a longer ring) and the
roll (`hover.roll.mp3`, air whipped round and let go) are listed with the arcade moments in [arcade.md](arcade.md).

The scrape, the crash, the lights and the finish line use the game's older cues. Phones that can vibrate get a short tap on a skip, a harder
one on a power skip or crash. iPhone browsers have no vibration: there the skip is seen and heard only.
