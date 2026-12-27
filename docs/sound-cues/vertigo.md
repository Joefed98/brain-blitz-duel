# Vertigo (18 Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Vertigo plays the existing library only: every moment in `gameSounds.ts` (`vertigoSounds`) is a slot with no file of
its own yet (`url: null`), so it plays the shared sound named in `arcade.md`; replay moments use `replay.moment.mp3`
(`replays.md`); `vertigo.signature` and `vertigo.finish` are the stage 12 identity slots (`stage12-elevenlabs.md`).
Haptics fire only at a boost (`success`) and going over the edge (`impact`). The music is
`music_vertigo` ([music.md](music.md)).

## Loops

| Cue | Game | When | Plays today | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `vertigo.hum` | Vertigo | While the ball rolls (0.32) | its own file | loop | loop |

## Slots that deserve their own recording (a later ElevenLabs batch)

- `vertigo.hum`: a light craft's soft electric hum with wind rushing past, high above the clouds.
- `vertigo.boost`: a short turbine surge that lifts in pitch.
- `vertigo.gem`: a bright crystal chime.
- `vertigo.fall`: a falling whoosh that drops away below.
