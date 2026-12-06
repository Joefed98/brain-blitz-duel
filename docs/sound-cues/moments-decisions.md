# Sound cues: Lane D moments, Joe's decisions of 6 Dec 2026

6 Dec 2026. Joe answered the Sound Decisions page (the held rows of groups 1 to 4). Each "new pick" is a `moment.<area>.<name>` slot in
`src/lib/fx/moments/decisions.ts`, played with `playCueSlot` from the one place its moment is drawn (mute, the sound-effects volume and
the demo hush apply as to any effect; a slot not decoded yet stays silent, and where it stands in for existing sounds those play as
before until it has decoded). They sit in the `core` group. The table of every N, with what stays and why, is
[../sound-picks-dec-2026/moments.md](../sound-picks-dec-2026/moments.md); the proving check is `scripts/moments-decisions-check.ts`.

| Cue | Trigger | Length |
|---|---|---|
| `moment.puzzle.firstMove` | N140: the first move of a puzzle round (`FeedbackStage`), on top of the ordinary `move` tick; once a round. | 0.48 s |
| `moment.menu.switch` | N141: the game menu's Sound effects or Music switch, on or off (`GameMenu`); those two switches opt out of `shared.ui.on` / `off`. | 0.25 s |
| `moment.arcade.runOver` | N176: an arcade run ended by itself with time left (`TimerBar` `runOver`, from `arcadeEndedEarly`), over the game's own ending sound; once a run. | 1.0 s |
| `moment.overcharge.doubled` | N003 (flagged, a better take wanted): a point counted twice inside Overcharge's window, as the game's `ocExtra` rises (`overchargeFrame`), at most one per 120 ms. | 0.38 s |
| `moment.reveal.reopened` | N015: an answer reopened from the Daily, challenge or archive results (`AnswerReveal`, `heroRun` false), in place of `correct` / `wrong` and the score sound. | 0.54 s |
| `moment.daily.results` | N116: the Daily's results open and the score line counts up (`AsyncResults` grid, `FxCountUp` `cue`), in place of the count-up ticks and pop. | 1.0 s |
| `moment.results.countUp` | N043: a challenge's or the Daily archive's results total counting up (`AsyncResults` rows), in place of the ticks and pop. | 1.5 s |
| `moment.podium.countUp` | N076: the podium's totals count up (`Podium`, `AnimatedScore` `countSound`), once for the screen, in place of the ticks and the ding. | 1.5 s |
| `moment.final.countUp` | N081: the two-player final's totals count up (`FinalResult`), in place of the ticks and the ding. | 1.5 s |
| `moment.round.scoresCount` | N024: the round results open and the scores show (`RoundResultsTable`, `RoundResult`), on top of the screen's sting. | 1.1 s |
| `moment.rated.between` | N096: the screen between two games of a rated 4- or 8-player match (`RatedBetween`), once a game. | 0.85 s |
| `moment.podium.endLine` | N075: the podium's spoken draw / photo finish / clean sweep line (`queueEndLine`, `playEndLine`): a sting just before the line. | 1.0 s |
| `moment.final.endLine` | N080: the two-player final's spoken photo finish / clean sweep line: a sting just before the line. | 1.5 s |

## Existing slots that now play a decision (each slot's own file written over)

| N | Moment | Slot(s) | Length |
|---|---|---|---|
| N166 | The clock reaches 0 (N018 and N068 superseded) | `time_up` | 1.2 s |
| N067 | The last three ticks, 3 to 1 (`warning_tick` for 10 to 4 is today's); flagged, a better take wanted | `warning_tick_final` | 0.46 s |
| N143 | Any chrome button tap | `shared.ui.tap`, `shared.ui.confirm` | 0.25 s |
| N169 | A perfect score on the reveal (flagged, a better take wanted) | `shared.perfect` | 1.5 s |
| N047 | A Daily streak banner (3, 7 and 30 days) | `shared.celebrate.streak`, `shared.celebrate.streakBig` | 1.5 s |

Kept as they are (Joe: Today): N167 (`shared.signature.solve` / `.fast`), N171 (the hero's whoosh, dance and N013's flourish), N072
(`shared.roundResults`), N071 (`round_won`), N142 (the sliders), N017 (the Challenge done card), N020 (the rivals' pings), N001 (the
Overcharge build-up).
