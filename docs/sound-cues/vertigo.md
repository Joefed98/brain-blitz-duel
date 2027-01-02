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

## The rolling race (`vertigoRev` 4, 31 Dec 2026)

`vertigoRollSounds` in `gameSounds.ts`. The hum's rate follows the ball's speed, so its weight is heard. New slots, each silent of its
own file (`url: null`) and playing the shared sound named in `arcade.md` until one is made:

- `vertigo.shot`: the ball springing off a stone kerb, a clean, bright knock that lifts.
- `vertigo.square`: the same ball meeting the kerb too squarely, a dull stone thud.
- `vertigo.spin`: a quick whirr as the ball is spun in the air.
- `vertigo.bite`: back spin gripping the stone, a short scrape that catches.
- `vertigo.hook`: side spin pulling the ball round, a curling swish.
- `vertigo.run`: forward spin running on, a low rush that opens up.

Haptics fire at a kerb shot (`success`) and a fall (`impact`).
