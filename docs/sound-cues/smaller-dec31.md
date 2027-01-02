# Sounds saved smaller (31 Dec 2026)

Joe, 31 Dec 2026: the new finish and box sounds and the older short effects are saved at 64 kbps, matched for loudness, so
the offline download fits its 68 MB, which is unchanged.

- **1062 files**, listed in `scripts/sound-smaller-dec31/saved.json`: 9.34 MB down to 6.12 MB. Made by `scripts/sound-smaller-dec31/encode.py`.
- Mono at 64 kbps; the 43 stereo ones at 96 kbps. Each keeps its exact length, its sample rate and its gapless tag.
- Each is within 0.3 LU of its original. 93 went through the library's own limiter (`fix.py`) to stay under the peak.
- **Left as they were:** music, voices and loops; files not in the offline download; 65 that could not be matched (or were too short, or already as small); and those whose exact bytes or 96 kbps a check names
  (`sound-batch6-check`, `sound-nov-2026-check`, `sound-retheme-check`, `sound-manifest-check`, `moments-decisions-check`,
  `brand-sounds-check`, `ui-sounds-check`, `overcharge-sounds-check`).

## Putting an original back

The originals are in git at `c6078a39aa`:

```bash
git checkout c6078a39aa -- public/sounds/<name>.mp3
```

If the sound has a row in `src/lib/fx/newGameSounds.data.ts`, put its old `bytes`, `lufs` and `truePeak` back too, or
`sound-review-fixes-check` fails. Take its name out of `saved.json`.
