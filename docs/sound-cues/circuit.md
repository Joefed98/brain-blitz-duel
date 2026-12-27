# Circuit Duel's sound cues (Joulz, 18 Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer (`circuitSounds`,
`src/lib/fx/gameSounds.ts`) plays the library sound named in `arcade.md` in its place. Presentation only.

The live-play cues (what each plays in its place today) are rows in `arcade.md`, with the other arcade games'.
This table holds the overdrive loop and its two identity slots. Its music bed, `music_circuit`, is a silent slot in the manifest; the round plays
`music_blockfall` until it has a file (`src/lib/fx/theme.ts`).

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `circuit.overdrive` | a quiet loop while OVERDRIVE is held with a pulse running | its own file | loop |
| `circuit.signature` | the game's own short signature: the intro's title and its perfect moment (identity slot) | silent until recorded | 0.8 s |
| `circuit.finish` | the game's designed finish, after the score is locked (identity slot) | silent until recorded | 1.2 s |
