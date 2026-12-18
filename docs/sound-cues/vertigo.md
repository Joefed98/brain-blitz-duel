# Vertigo (18 Dec 2026)

Vertigo plays the existing library only: every moment in `gameSounds.ts` (`vertigoSounds`) is a slot with no file of
its own yet (`url: null`), so it plays the shared sound named in `arcade.md`; replay moments use `replay.moment.mp3`
(`replays.md`); `vertigo.signature` and `vertigo.finish` are the stage 12 identity slots (`stage12-elevenlabs.md`).
Haptics fire only at a boost (`success`) and going over the edge (`impact`). The bed borrows Orbit's
(`music_orbit`, theme.ts).

## Loops

| Cue | Game | When | Plays today | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `vertigo.hum` | Vertigo | While the Dart flies (0.32) | silent until recorded | loop | loop |

## Slots that deserve their own recording (a later ElevenLabs batch)

- `vertigo.hum`: a light craft's soft electric hum with wind rushing past, high above the clouds.
- `vertigo.boost`: a short turbine surge that lifts in pitch.
- `vertigo.gem`: a bright crystal chime.
- `vertigo.fall`: a falling whoosh that drops away below.
