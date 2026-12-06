# Lane D moments (5 Dec 2026)

Joe's picks for the moments that had no manifest slot (the `N###` rows of the whole-app sound audit). Each group's slots live in
`src/lib/fx/moments/group<n>.ts` (spread into the manifest by `index.ts`), their files in `public/sounds/<slot>.mp3`, their
cue-sheet rows in `docs/sound-cues/moments-group<n>.md`. The table below is filled by each group's pull request: N id, moment,
what was done (new slot + call site / replaced an existing slot's file / held for Joe) and why.

| N | moment | done | slot or file | note |
|---|---|---|---|---|
| N001 | Overcharge build-up (2.4 s before the window) | NEW slot | `moment.overcharge.build` | Plays as `overchargeFrame` enters the `warn` phase on a live board, beside the charge haptic. |
| N002 | "Double points · Ns" header line ticking | NEW slot | `moment.overcharge.tick` | One tick as each new whole second shows while the window is on (5 a run); none as it opens (the start sound plays) and none in its ending (N004 plays). Played from `overchargeFrame`, so it follows the header whichever component shows it. |
| N003 | Points landing inside the window (counted twice) | HELD | none | Each core unit earned in the window already plays the game's own hit or collect sound, so this would be a second sound on every hit in Breaker, Gemstone and High Rise, and no code draws a "counted twice" moment (the sims add `ocExtra` and nothing observes it). Joe decides: a layered sparkle on every doubled hit (the sound observers would watch `ocExtra` rise), or none. |
| N004 | Overcharge ending pulses (last 2.4 s) | NEW slot | `moment.overcharge.ending` | Plays as `overchargeFrame` enters the `ending` phase (the edge's three pulses). `shared.overchargeEnd` still plays when the window closes. |
| N006 | Overcharge points on the reveal breakdown | NEW slot | `moment.overcharge.breakdown` | `RevealBreakdown`: as the gold Overcharge row's bar starts to fill (at once where bars are drawn full); only when the row exists. |
| N013 | Captain Joulz grand lap (200) | REPLACED | `shared.celebrate.heroGrand` (new file `shared.celebrate.heroGrand.mp3`) | Replaces the flourish after the whoosh; `sfx_streak_flourish_big.mp3` had no other slot and is deleted. The whoosh (`shared.celebrate.heroRun`) before it is unchanged: Joe may want it dropped if the pick already carries one. |
| N014 | Solved-board shimmer on the reveal | NEW slot | `moment.reveal.shimmer` | `useSolveFlourish`, as the shimmer runs on a correct puzzle reveal (the verdict's own cue is unchanged). |
| N015 | Reopened reveal from Daily / challenge results | HELD | none | A reopened reveal plays the same `correct` / `wrong` and `reveal_score` as a fresh one; there is no cue of its own to replace. Joe decides whether a reopened reveal (the reveal's `heroRun={false}`) plays the pick in place of that pair (it would silence the verdict cue there). |
| N016 | Arcade "Full clear!" / "New best!" headline | NEW slot | `moment.arcade.headline` | Plays as the headline shows (`CelebrationHeadline`); in practice, where "New best!" already plays its chime, only a plain "Full clear!" plays it. |
| N017 | Practice "Challenge done" card | NEW slot | `moment.practice.challengeDone` | `ChallengeMoments`, once as each card shows. |
| N018 | Buzzer: time's up | REPLACED | `time_up` (file `time_up.mp3`) | Overwrites the buzzer file (1.1 s, was 0.5 s); `voice.timesUp` still starts with it. The old file was a Lovable pin, so it leaves `sources.json` and `src/assets` (see the held check edits). |
| N019 | Other players' "finished" pings | NEW slot | `moment.room.finishedPing` | `useFinishedPings` (the room): once for the finishers who join a ping together. The strip was silent by design (finished-pings-check pins it; see the held check edits). |
| N020 | Friend-challenge rivals' "finished" pings | NEW slot | `moment.challenge.rivalPing` | The same hook with the challenge's cue (`useRivalPings`). |
| N021 | Round results: I took the round (3+ players) | HELD | none | Two picks (N021, N022) for one slot: a winner of the round hears `round_won` (`room.roundWon.mp3`) in both the 3+ and the two-player screen. Joe decides which pick is `round_won`, or whether the 3+ screen gets its own slot. |
| N022 | Two-player round result | HELD | none | See N021; its loss path plays `shared.roundResults`, which already has Joe's pick. |
| N023 | Final round "Scores are in" | NEW slot | `moment.room.scoresAreIn` | `ScoresAreIn`, once as the screen opens. |
| N024 | Round-result row score count-up and tier bolts | HELD | none | The round results already play `round_won` or `shared.roundResults` (and a voice line) as they open, and the final round's rows (`RoundScoreCell`) share the cell with N023's screen: a sound on the count-up would stack on those. Joe decides which row, and whether it replaces the stings or sits under them. |
| N025 | Highlight slow-motion in / out | REPLACED | `shared.slowmo` (file `shared.slowmo.mp3`) | One pick for in and out: wired as the slow-motion's start; `shared.slowmo.end` unchanged. |
| N026 | Game moment cue inside a highlight | REPLACED | the 167 slots that played `replay.moment.mp3` | The file is overwritten (0.4 s) and their `ms` updated; a game's own cues are unchanged. |
| N027 | Highlight skip / end | REPLACED | `shared.highlight.end` (new file `shared.highlight.end.mp3`) | One pick for two moments: wired as the end; the skip stays the small tap. `replay.end.mp3` still serves the time-lapse and play-of-the-game ends. |
| N028 | Puzzle time-lapse and moment card | HELD | none | Puzzle replays are silent by design (`quietForReplay`, Oct 2026: cues named for a game are not played during a time-lapse); wiring a sound reverses that. Joe decides whether the time-lapse start or end plays, and which slot gets the pick. |
| N029 | Full-run player open / speed / seek / close | REPLACED | `shared.replay.open` (new file `shared.replay.open.mp3`) | One pick for four moments: wired as the player opening; speed, seek and close stay the small tap and sheet close. `ui.sheet.open.mp3` goes on the kept-unused list. |
| N043 | Podium / final totals count up | HELD | none | The count-up already has three picked slots (`shared.celebrate.countTick`, `countDing`, `overtake`); a 1.5 s sound over all of them would double them. Joe decides which of the four the pick is. |
| N044 | Podium cosmetic celebration / entrance | NEW slot | `moment.podium.celebration` | `PodiumCelebrations`, once as the strip starts, only when someone equipped a celebration. |
| N045 | Podium bed and crowd | HELD | none | The pick is 4.0 s and not a loop to replace `podium_loop` (2 min) or either 8 s crowd loop (`crowd.murmur`, `crowd.big`). Joe decides which slot it is and whether it loops. |
| N046 | Play of the game (podium) | REPLACED | `shared.playofthegame` (file `shared.playofthegame.mp3`) | Skip and end stay the small tap and `replay.end.mp3`. |
| N047 | Daily streak milestone (3 / 7 / 30 days) | HELD | none | `shared.celebrate.streak` and `streakBig` have their own picks already (wired 5 Dec 2026); this is a third pick for the same moment. Joe decides which one the 3 / 7 / 30 banners play. |
| N048 | Challenge / Daily reveals, round results, standings, podium | HELD | none | "As room" is no moment of its own: those screens play the room's sounds already. Joe decides what the pick is for. |
