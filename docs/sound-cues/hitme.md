# Hit Me's sound cues (27 Dec 2026)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer (`hitmeSounds`,
`src/lib/fx/gameSounds.ts`) plays the library sound named in `arcade.md` in its place. Presentation only: the observer reads the
sim's state, never writes it.

The live-play cues are rows in `arcade.md`, the round end's in `round-end.md`. This table holds the two identity slots. The music bed,
`music_hitme`, is a silent slot in the manifest; the round plays `music_wavefront` until it has a file (`src/lib/fx/theme.ts`).

Haptics: a jammed gun fires `feel("error")`, a two-card 21 `feel("success")`, a ship landing and the last life `feel("impact")`.

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `hitme.signature` | the game's own short signature: the intro's title and its perfect moment (identity slot) | silent until recorded | 0.8 s |
| `hitme.finish` | the game's designed finish, after the score is locked (identity slot) | silent until recorded | 1.2 s |
