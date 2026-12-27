# Puck Rush (18 Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Puck Rush plays the existing library only: every moment in `gameSounds.ts` (`puckRushSounds`) is a slot with no file of
its own yet (`url: null`), so it plays the shared sound named in `arcade.md`; replay moments use `replay.moment.mp3`
(`replays.md`); `puckrush.signature` and `puckrush.finish` are the stage 12 identity slots (`stage12-elevenlabs.md`).
Haptics fire only at a goal (`success`) and a save (`impact`).

## Loops

| Cue | Game | When | Plays today | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `puckrush.glide` | Puck Rush | While the puck slides after a shot (0.32) | its own file | loop | loop |

## Slots that deserve their own recording (a later ElevenLabs batch)

- `puckrush.shot`: a hard plastic mallet striking a puck on an air table.
- `puckrush.glide`: the soft hiss of a puck riding an air cushion.
- `puckrush.save`: the keeper's paddle stopping the puck, a dull plastic block.
- `puckrush.goal`: the puck dropping into the goal slot, with a short arena horn.
