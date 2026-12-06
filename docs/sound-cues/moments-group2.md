# Sound cues: Lane D moments, group 2 (room flow, final round, winner and podium)

Joe's picks of 5 Dec 2026 for the audit's N-numbered moments that had no manifest slot (his files in `docs/sound-picks-dec-2026`, processed MP3s, mono 96k, gapless-tagged). The slots are in `src/lib/fx/moments/group2.ts`, spread into the manifest. Every one is an effects-channel recording (`frequency` 0); mute, the sound-effects volume and the demo hush apply as to any effect, a slot not decoded yet stays silent. The room's own (`room.*`) load with a room, the `shared.celebrate.*` and `moment.rated.*` with the first tap. The table of every N (new, replaced, held) is `docs/sound-picks-dec-2026/moments.md`.

| Cue | Trigger | Length |
|---|---|---|
| `shared.celebrate.meterFill` | N049. The lobby's charge meter eases up on a join (`ChargeMeter`, celebrations on; in place of the rotating `shared.celebrate.crackle1`–`3`, which stay for the games that use them). | 1.0 s |
| `room.playerLeft` | N050. A player leaves or is removed from the lobby, or the host changes (the room route, beside `player_joined`); never for this phone's own leave. | 0.52 s |
| `room.settings.open` | N051. The host opens Room settings (`RoomSettingsSheet` mounts). The one pick for opening and using the sheet: the chips and switches inside keep the UI taps. | 0.25 s |
| `room.dropout` | N052. The dropout banner appears (`DropoutBanner`: everyone else has left or dropped out of a game in progress). Finish now, Disband and Leave keep the UI taps. | 0.74 s |
| `room.round.7` | N055. The title of round 7 starts (rounds 1 to 6 are `room.round.1`–`6`; the room's last round is `room.finalRound`). One recording for rounds 7 to 11. | 1.92 s |
| `room.round.8` | N055. The title of round 8 starts (rounds 1 to 6 are `room.round.1`–`6`; the room's last round is `room.finalRound`). One recording for rounds 7 to 11. | 1.92 s |
| `room.round.9` | N055. The title of round 9 starts (rounds 1 to 6 are `room.round.1`–`6`; the room's last round is `room.finalRound`). One recording for rounds 7 to 11. | 1.92 s |
| `room.round.10` | N055. The title of round 10 starts (rounds 1 to 6 are `room.round.1`–`6`; the room's last round is `room.finalRound`). One recording for rounds 7 to 11. | 1.92 s |
| `room.round.11` | N055. The title of round 11 starts (rounds 1 to 6 are `room.round.1`–`6`; the room's last round is `room.finalRound`). One recording for rounds 7 to 11. | 1.92 s |
| `shared.celebrate.finalGo` | N059. GO of the room's final round (`RoundIntro`, `goStrike("final")`), the strike's one sound for that round. | 1.48 s |
| `room.ready` | N060. Another player taps Ready on the round intro: the ready count rises (not by this phone's own tap; before the countdown). The auto-start ring has no sound of its own. | 0.48 s |
| `shared.celebrate.go` | N061. GO of a round (`RoundIntro`, `goStrike()`), in place of the zap and the thunder (they stay for Create a room and the strikes elsewhere). | 1.2 s |
| `room.podium.medals` | N077. The podium's medals drop bronze, silver, gold (`Podium`, 250 ms in, as the first begins to fall; celebrations on, none under reduced motion). | 1.15 s |
| `room.podium.celebration` | N078. A top-three player's equipped win celebration or podium entrance plays (`PodiumCelebrations`, once however many scenes; none under reduced motion). | 1.22 s **Lane D stack note (6 Dec 2026): not wired in the stack: group 1's N044 `moment.podium.celebration` holds this moment until Joe decides.** |
| `shared.celebrate.vs` | N094. The rated VS screen's slam, 750 ms in (`VsScreen`, `goStrike("vs")`), in place of the room's flash, the zap and the thunder. | 1.48 s |
| `moment.rated.handOver` | N097. A rated match's room hands over to the result (`RatedRoomHandOff` mounts). | 1.47 s |
| `moment.rated.ratingCount` | N098. The rating counts up on a rated result (`RatingCountUp`), once as it starts, in place of the kit's ticks and landing pop. | 1.48 s |
| `moment.rated.placement` | N099. Placement complete, the tier reveal (`PlacementReveal` opens). | 2.28 s |
| `room.scoresAreIn` | N104. The final round's "Scores are in" screen opens (`ScoresAreIn`; it was silent). | 1.48 s **Lane D stack note (6 Dec 2026): not wired in the stack: group 1's N023 `moment.room.scoresAreIn` holds this moment until Joe decides.** |

Replaced in place (the slot and its call site are unchanged; only the recording is Joe's pick; the cue tables of `room.md` and `core.md` describe the moments):

- `room.round.1` to `3` (N053, the Round 1 to 3 title) play `room.round.early.mp3` (before: `room.round.a` to `c`, one each).
- `room.round.4` to `6` (N054, the Round 4 to 6 title) play `room.round.mid.mp3` (before: `room.round.a` to `c` again).
- `round_won` (N071, round results: I won the round) plays the new `room.roundWon.mp3`.
- `time_up` (N068, Time's up: the buzzer; `voice.timesUp` follows as before) plays the new `time_up.mp3`; it left `assets-archive/lovable-sounds/sources.json` and `src/assets/sounds/time_up.mp3.asset.json` (the precedent of the other 5 Dec 2026 picks of Lovable's base files). **Stack note (6 Dec 2026): in the Lane D stack the file is N018's (group 1, 1125 ms) until Joe decides; N068's own file is `docs/sound-picks-dec-2026/effects/N068.mp3`.**.
