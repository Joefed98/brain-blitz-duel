# Charge & Bank's sound cues (Joulz, 18 Dec 2026)

Every slot is in `src/lib/fx/manifest.ts` with `url: null` until Joe's recordings; the observer
(`chargebankSounds`, `src/lib/fx/gameSounds.ts`) plays the library sound named in `arcade.md` in its place. Presentation only.

The live-play cues (what each plays in its place today) are rows in `arcade.md`, with the other arcade games'.
This table holds its two identity slots. Its music bed is `music_chargebank` ([music.md](music.md)).

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `chargebank.signature` | the game's own short signature: the intro's title and its perfect moment (identity slot) | silent until recorded | 0.8 s |
| `chargebank.finish` | the game's designed finish, after the score is locked (identity slot) | silent until recorded | 1.2 s |

## The beat (bankRev 4, 1 Jan 2027)

The beat changes pace with the multiplier, so it can't be a recording: `src/lib/fx/chargebankBeat.ts` makes it on the audio clock. It has no slots
in the manifest.

- **The pulse** on every beat, booked ahead so it lands as the ring closes, and climbing a step with the multiplier.
- **The answer** to a tap: a bright hit (brighter when perfect) or a dull miss, played with the tap.
- **The bolts:** the pulse stops, a climb runs to the instant they meet, with a short hush just before it.
- **The catch:** a boom over `chargebank.clutch`. Banks, wipes, lights, false alarms and the two finishes keep their own recordings.
- **The round's music** goes quiet while the beat plays and comes back after it.
