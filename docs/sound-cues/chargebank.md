# Charge & Bank's sound cues (Joulz, 18 Dec 2026)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer
(`chargebankSounds`, `src/lib/fx/gameSounds.ts`) plays the library sound named in `arcade.md` in its place. Presentation only.

The live-play cues (what each plays in its place today) are rows in `arcade.md`, with the other arcade games'.
This table holds its two identity slots. Its music bed, `music_chargebank`, is a silent slot in the manifest; the round plays
`music_blockfall` until it has a file (`src/lib/fx/theme.ts`).

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `chargebank.signature` | the game's own short signature: the intro's title and its perfect moment (identity slot) | silent until recorded | 0.8 s |
| `chargebank.finish` | the game's designed finish, after the score is locked (identity slot) | silent until recorded | 1.2 s |
