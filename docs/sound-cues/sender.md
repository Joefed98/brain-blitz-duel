# Return to Sender (27 Dec 2026)

Every moment in `gameSounds.ts` (`senderSounds`) is a slot with no file of its own yet (`url: null` in the manifest), so the
library sound named in `arcade.md` plays. Replay moments use `replay.moment.mp3` (`replays.md`). Haptics fire only at a burst well and a
dome's hit or fall (`impact`). The bed borrows Iron Wall's (`music_bastion`, theme.ts) until `music_sender` has a file.

| Cue | Game | When | Plays today | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `sender.hold` | Return to Sender | The well's hum while it is open (loop) | silent until recorded | loop | 2000 ms |

The two finishes and the performance box are in `round-end.md`; `sender.signature` and `sender.finish` are the stage 12 identity slots
(`stage12-elevenlabs.md`).

## Slots that deserve their own recording

- `sender.hold`: a deep gravity hum that tightens as the ring runs down.
- `sender.lift`: a slingshot of air, a missile whipping away.
- `sender.returnedSunk`: a ship blown apart by its own missile, bigger than a plain kill.
- `sender.dome`: thick glass cracking over a city.
