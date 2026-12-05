# Lane D moments (5 Dec 2026)

Joe's picks for the moments that had no manifest slot (the `N###` rows of the whole-app sound audit). Each group's slots live in
`src/lib/fx/moments/group<n>.ts` (spread into the manifest by `index.ts`), their files in `public/sounds/<slot>.mp3`, their
cue-sheet rows in `docs/sound-cues/moments-group<n>.md`. The table below is filled by each group's pull request: N id, moment,
what was done (new slot + call site / replaced an existing slot's file / held for Joe) and why.

| N | moment | done | slot or file | note |
|---|---|---|---|---|
| N049 | Lobby charge meter fills on a join | REPLACED (its own kind) | `shared.celebrate.meterFill` (`shared.celebrate.meterFill.mp3`, 1000 ms) | `ChargeMeter` plays it in place of the rotating crackle; `shared.celebrate.crackle1`–`3` are shared with Gemstone, Ball Tracker and the expansion games, so they stay. Needs one check edit (`celebrations-browser`, held). |
| N050 | Player leaves, is removed, or the host changes | NEW slot | `room.playerLeft` (521 ms) | The room route's lobby watch, beside `player_joined`; one cue for a leave, a removal or a host change, never for this phone's own leave. |
| N051 | Open and use Room settings (host) | NEW slot | `room.settings.open` (250 ms) | One pick for opening and using: wired to the sheet opening (the chips and switches inside keep the UI taps). |
| N052 | Dropout banner / Finish now / Disband / Leave | NEW slot | `room.dropout` (739 ms) | One pick for four moments: wired where it plays most clearly, the dropout banner appearing (4 s gap against a flapping connection). Finish now, Disband and Leave keep the UI taps. |
| N053 | Round 1-3 title | REPLACED | `room.round.1`–`3` now `room.round.early.mp3` (1990 ms) | Was `room.round.a`–`c`, one each; the three old files are deleted. |
| N054 | Round 4-6 title | REPLACED | `room.round.4`–`6` now `room.round.mid.mp3` (2000 ms) | Was `room.round.a`–`c` again. |
| N055 | Round 7-11 title | NEW slots | `room.round.7`–`11` (`room.round.late.mp3`, 1917 ms) | The title already dispatches `room.round.<round>`; the room's last round stays `room.finalRound`. |
| N057 | Title screen (nothing else) | HELD |  | The row names no moment beyond the round title screen, whose own sound is N053 to N055 (plus its voice line and music): wiring it would be a second sound on the title. Joe: which moment is it? |
| N059 | Final-round GO | NEW slot | `shared.celebrate.finalGo` (1480 ms) | RoundIntro's GO strike of the room's final round plays it alone, in place of N061's GO sound (`goStrike("final")`). |
| N060 | Other players ready / auto-start ring | NEW slot | `room.ready` (477 ms) | One pick for two moments: wired where it plays most clearly, another player's Ready (the ready count rising, not by this phone's own tap, before the countdown). The auto-start ring has none. |
| N061 | GO | REPLACED (its own kind) | `shared.celebrate.go` (1200 ms) | `goStrike()` sounds it in place of the zap and the thunder, which stay for Create a room and the other strikes. Needs two check edits (`celebrations-check`, `celebrations-browser`, held). |
| N067 | Tick every second, 10 to 1 | HELD |  | `warning_tick` (10 to 4) and `warning_tick_final` (3 to 1) already carry Joe's slot picks (takes 1 and 3), wired on 5 Dec 2026. N067 is a second pick for the same ticks (take 3 of the redo). Joe: does it replace both ticks (one file for 10 to 1), only the final three, or neither? |
| N068 | Time's up (buzzer and voice) | REPLACED | `time_up` now the new `time_up.mp3` (1200 ms) | The buzzer only: `voice.timesUp` follows as before. The file left the Lovable pins (`sources.json`, `.asset.json`). Needs one check edit (`offline-media-refresh-check`, held). |
| N071 | Round results: I won the round | REPLACED | `round_won` now the new `room.roundWon.mp3` (1183 ms) | The sting only: `roundTaken` still follows after it (its delay reads the file's length). |
| N072 | Round results: I did not win | HELD |  | `shared.roundResults` is this moment's only sting and already carries Joe's slot pick (wired on 5 Dec 2026): a second pick for the same file. Joe: which one stays? |
| N073 | Next round auto-start countdown | HELD |  | Unclear when it sounds: Continue (n s) counts down on the results, standings and winner screens, a sound every second would nag and the audit row names no second. Joe: the last three seconds? only the final one? |
| N075 | Podium: end-of-room lines | HELD |  | Those moments are the spoken `voice.draw`, `voice.photoFinish` and `voice.cleanSweep`; a 1.0 s effect on top would double them. Joe: a sting before the voice line, or in place of it? |
| N076 | Podium: totals count up | HELD |  | The count-up sounds are `shared.celebrate.countTick` and `countDing`, which Joe already picked as slots and which Standings shares; the pick is one 1.5 s sound where today there is a tick per number. Joe: replace the ticks on the podium only, or add? |
| N077 | Podium: medals drop | NEW slot | `room.podium.medals` (1154 ms) | `Podium` plays it 250 ms in, as the first medal begins to fall (celebrations on; none under reduced motion, where nothing drops). |
| N078 | Podium: equipped win celebration or podium entrance | NEW slot | `room.podium.celebration` (1215 ms) | `PodiumCelebrations` plays it once as the strip appears, however many scenes (none under reduced motion). |
| N080 | Two-player final: photo finish / clean sweep | HELD |  | As N075: the moments are the spoken `voice.photoFinish` and `voice.cleanSweep`. |
| N081 | Two-player final: totals count up | HELD |  | As N076. |
| N093 | Rated: searching for an opponent | HELD |  | A 3.0 s sound for a screen that lasts 8 s or more: once at the start, or a loop? Joe: which (a loop would also need a stop). |
| N094 | Rated: opponent found, VS screen slam | REPLACED (its own kind) | `shared.celebrate.vs` (1480 ms) | `VsScreen`'s slam, 750 ms in, plays it alone in place of the room's flash, the zap and the thunder (`goStrike("vs")`; with celebrations off the slot alone, as the flash was). |
| N095 | Rated room: Prepare to Duel, titles, rounds, results | HELD |  | "As the room": the row names no moment of its own, a rated room plays the room's sounds, which have their own picks. |
| N096 | Rated 4- and 8-player: between games | HELD |  | The between screen is drawn inside the room's round result and standings, which already sound; a second sound would double them. Joe: at which moment? |
| N097 | Rated: match over, hand-over to result | NEW slot | `moment.rated.handOver` (1468 ms) | `RatedRoomHandOff` plays it as it mounts. |
| N098 | Rated: result, rating counts up | REPLACED (its own sound) | `moment.rated.ratingCount` (1480 ms) | `RatingCountUp` plays it once as the count starts and silences the kit's ticks and landing pop for that count, once the file is decoded. |
| N099 | Rated: placement complete, tier reveal | NEW slot | `moment.rated.placement` (2281 ms) | `PlacementReveal` plays it as the screen opens. |
| N100 | Rated: tier ladder, rank change, forfeit and abort notices | HELD |  | Several different moments (a ladder screen, a rank change, a forfeit line, an abort line) on one pick; the audit does not say which. Joe: which of them sounds? |
| N101 | Tournament and Arena match rooms | HELD |  | "As the room": the same as N095. |
| N102 | Live race strip (rival dots) | HELD |  | Rival dots move all round; a sound on them would be the finished ping Joe removed (N069). Joe: which event on the strip sounds, if any? |
| N103 | Follow a finished player / King of the Hill / live moment pops | HELD |  | Three features on one pick, and a live pop for a finished player is the removed finished ping again. Joe: which of the three? |
| N104 | Final round result: Scores are in | NEW slot | `room.scoresAreIn` (1480 ms) | `ScoresAreIn` plays it as the screen opens (it was silent). |
