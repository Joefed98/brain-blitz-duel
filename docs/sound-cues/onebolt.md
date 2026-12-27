# One Bolt's sound cues (27 Dec 2026)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer (`oneboltSounds`,
`src/lib/fx/gameSounds.ts`) plays the library sound named in `arcade.md` in its place. Presentation only: the observer reads the
sim's state, never writes it.

The live-play cues are rows in `arcade.md`, the round end's in `round-end.md`. This table holds the two identity slots. The music bed,
`music_onebolt`, is a silent slot in the manifest; the round plays `music_bastion` until it has a file (`src/lib/fx/theme.ts`).

Haptics: a bolt that dies and the end of a lost run fire `feel("impact")`, a hall wired `feel("success")`.

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `onebolt.signature` | the game's own short signature: the intro's title and its perfect moment (identity slot) | silent until recorded | 0.8 s |
| `onebolt.finish` | the game's designed finish, after the score is locked (identity slot) | silent until recorded | 1.2 s |
