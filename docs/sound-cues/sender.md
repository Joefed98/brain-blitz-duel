# Return to Sender (27 Dec 2026; senderRev 3, 1 Jan 2027)

Every moment in `gameSounds.ts` (`senderSounds`) is a slot with no file of its own yet (`url: null` in the manifest), so the
library sound named in `arcade.md` plays. The well's hum borrows Vertigo's file. Replay moments use `replay.moment.mp3` (`replays.md`). Haptics fire only at a full house (`celebrate`)
and a dome's hit or fall (`impact`); on senderRev 1 and 2 at a burst well too. The bed borrows Iron Wall's (`music_bastion`, theme.ts) until `music_sender` has a file.

| Cue | Game | When | Plays today | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `sender.hold` | Return to Sender | The well's hum while it is open (loop): it climbs a step a lap and drops while the thumb is off | `vertigo.hum.mp3` (0.32, rate 0.55 to 1.65) | loop | 2000 ms |

The two finishes and the performance box are in `round-end.md`; `sender.signature` and `sender.finish` are the stage 12 identity slots
(`stage12-elevenlabs.md`).

## Slots that deserve their own recording

- `sender.hold`: a deep gravity hum that tightens as the ring runs down.
- `sender.lift`: a slingshot of air, a missile whipping away.
- `sender.returnedSunk`: a ship blown apart by its own missile, bigger than a plain kill.
- `sender.dome`: thick glass cracking over a city.
