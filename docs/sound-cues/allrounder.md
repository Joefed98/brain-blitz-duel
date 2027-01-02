# All-Rounder's sound cues (2 Jan 2027)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer (`rounderSounds`,
`src/lib/fx/gameSounds.ts`) plays the library sound named in `arcade.md` in its place. Presentation only: the observer reads the
sim's state, never writes it.

The live-play cues are rows in `arcade.md`, the round end's in `round-end.md`. This table holds the two identity slots. The music bed,
`music_allrounder`, is a silent slot in the manifest; the round plays `music_slipstream` until it has a file (`src/lib/fx/theme.ts`).

**The clap is the build-up.** The stand claps through every run-up and spin: every 40 ticks in the first event, 5 ticks sooner and a
little louder in each one after, so the pole vault, always last, is the quickest and the loudest. The sprint has none: its beat is the player's.

Haptics: a bar cleared fires `feel("success")`, a landing and a throw `feel("impact")`, a false start, a trip and a foul
`feel("error")`, a meeting of 120 or more `feel("celebrate")`.

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `allrounder.signature` | the game's own short signature: the intro's title and its perfect moment (identity slot) | silent until recorded | 0.8 s |
| `allrounder.finish` | the game's designed finish, after the score is locked (identity slot) | silent until recorded | 1.2 s |
