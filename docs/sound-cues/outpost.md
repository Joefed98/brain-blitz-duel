# Outpost (19 Dec 2026)

Outpost plays the existing library only: every moment in `gameSounds.ts` (`outpostSounds`) is a slot with no file of
its own yet (`url: null`), so it plays the shared sound named in `arcade.md`; replay moments use `replay.moment.mp3`
(`replays.md`); `outpost.signature` and `outpost.finish` are the stage 12 identity slots (`stage12-elevenlabs.md`).
Haptics fire only at a special that hits three or more (`success`) and a heart lost (`impact`). The bed borrows
Inkbridge's (`music_inkbridge`, theme.ts).

## Slots that deserve their own recording (a later ElevenLabs batch)

- `outpost.build`: a crystal tower growing out of its socket, a glassy chime with a low stone thud.
- `outpost.chain`: a crackling arc of lightning jumping between targets.
- `outpost.freeze`: a cold shimmer and ice cracking shut.
- `outpost.barrage`: a volley of soft mortar thumps landing in a cluster.
- `outpost.heart`: a crystal cracking, low and short.
- `outpost.fall`: the core crystal snapping and toppling.
