# Lane D moments (5 Dec 2026)

Joe's picks for the moments that had no manifest slot (the `N###` rows of the whole-app sound audit). Each group's slots live in
`src/lib/fx/moments/group<n>.ts` (spread into the manifest by `index.ts`), their files in `public/sounds/<slot>.mp3`, their
cue-sheet rows in `docs/sound-cues/moments-group<n>.md`. The table below is filled by each group's pull request: N id, moment,
what was done (new slot + call site / replaced an existing slot's file / held for Joe) and why.

| N | moment | done | slot or file | note |
|---|---|---|---|---|
| N001 | Overcharge build-up (2.4 s before the window) | NEW slot | `moment.overcharge.build` | Plays as `overchargeFrame` enters the `warn` phase on a live board, beside the charge haptic. **Joe, 6 Dec 2026:** stays (N001 over N185). |
| N002 | "Double points · Ns" header line ticking | NEW slot | `moment.overcharge.tick` | One tick as each new whole second shows while the window is on (5 a run); none as it opens (the start sound plays) and none in its ending (N004 plays). Played from `overchargeFrame`, so it follows the header whichever component shows it. |
| N003 | Points landing inside the window (counted twice) | NEW slot (decision) | `moment.overcharge.doubled` | Joe picked the new sound: it plays from `overchargeFrame` (lib/feel/overcharge.ts) whenever the game's `ocExtra` rises inside the window, over the game's own hit sound (Breaker, Gemstone, High Rise), capped at one per 120 ms. **FLAGGED: Joe: "doesn't sound great for a doubled point - should be sparkly and golden"; wired as picked, he wants a better take later.** |
| N004 | Overcharge ending pulses (last 2.4 s) | NEW slot | `moment.overcharge.ending` | Plays as `overchargeFrame` enters the `ending` phase (the edge's three pulses). `shared.overchargeEnd` still plays when the window closes. |
| N006 | Overcharge points on the reveal breakdown | NEW slot | `moment.overcharge.breakdown` | `RevealBreakdown`: as the gold Overcharge row's bar starts to fill (at once where bars are drawn full); only when the row exists. |
| N013 | Captain Joulz grand lap (200) | REPLACED | `shared.celebrate.heroGrand` (new file `shared.celebrate.heroGrand.mp3`) | Replaces the flourish after the whoosh; `sfx_streak_flourish_big.mp3` had no other slot and is deleted. The whoosh (`shared.celebrate.heroRun`) before it is unchanged: Joe may want it dropped if the pick already carries one. |
| N014 | Solved-board shimmer on the reveal | NEW slot | `moment.reveal.shimmer` | `useSolveFlourish`, as the shimmer runs on a correct puzzle reveal (the verdict's own cue is unchanged). |
| N015 | Reopened reveal from Daily / challenge results | NEW slot (decision) | `moment.reveal.reopened` | Joe picked the new sound: `AnswerReveal` plays it once in place of the verdict's `correct` / `wrong` and the score sound on a reveal reopened from the results (heroRun false); their visuals still show. Until its file decodes the old pair plays. |
| N016 | Arcade "Full clear!" / "New best!" headline | NEW slot | `moment.arcade.headline` | Plays as the headline shows (`CelebrationHeadline`); in practice, where "New best!" already plays its chime, only a plain "Full clear!" plays it. |
| N017 | Practice "Challenge done" card | NEW slot | `moment.practice.challengeDone` | `ChallengeMoments`, once as each card shows. |
| N018 | Buzzer: time's up | REPLACED, superseded | `time_up` | Superseded by N166 (Joe, 6 Dec 2026: "time_up: N166 pick"); `time_up.mp3` is N166's file. |
| N019 | Other players' "finished" pings | NEW slot | `moment.room.finishedPing` | `useFinishedPings` (the room): once for the finishers who join a ping together. The strip was silent by design (finished-pings-check pins it; see the held check edits). |
| N020 | Friend-challenge rivals' "finished" pings | NEW slot | `moment.challenge.rivalPing` | The same hook with the challenge's cue (`useRivalPings`). |
| N021 | Round results: I took the round (3+ players) | HELD, closed | none | **Joe, 6 Dec 2026:** `round_won` stays today's N071; N021 is not used. |
| N022 | Two-player round result | HELD, closed | none | **Joe, 6 Dec 2026:** `round_won` stays today's N071; N022 is not used. |
| N023 | Final round "Scores are in" | NEW slot | `moment.room.scoresAreIn` | `ScoresAreIn`, once as the screen opens. |
| N024 | Round-result row score count-up and tier bolts | NEW slot (decision) | `moment.round.scoresCount` | Joe picked the new sound, on top of the sting (his N072 keeps `shared.roundResults`): `RoundResultsTable` and `RoundResult` play it once as the results open, with the sting and `round_won`. The rows have no visible count-up today (`RoundScoreCell` shows the score at once), so it sounds as the scores appear. |
| N025 | Highlight slow-motion in / out | REPLACED | `shared.slowmo` (file `shared.slowmo.mp3`) | One pick for in and out: wired as the slow-motion's start; `shared.slowmo.end` unchanged. |
| N026 | Game moment cue inside a highlight | REPLACED | the 167 slots that played `replay.moment.mp3` | The file is overwritten (0.4 s) and their `ms` updated; a game's own cues are unchanged. |
| N027 | Highlight skip / end | REPLACED | `shared.highlight.end` (new file `shared.highlight.end.mp3`) | One pick for two moments: wired as the end; the skip stays the small tap. `replay.end.mp3` still serves the time-lapse and play-of-the-game ends. |
| N028 | Puzzle time-lapse and moment card | HELD | none | Puzzle replays are silent by design (`quietForReplay`, Oct 2026: cues named for a game are not played during a time-lapse); wiring a sound reverses that. Joe decides whether the time-lapse start or end plays, and which slot gets the pick. |
| N029 | Full-run player open / speed / seek / close | REPLACED | `shared.replay.open` (new file `shared.replay.open.mp3`) | One pick for four moments: wired as the player opening; speed, seek and close stay the small tap and sheet close. `ui.sheet.open.mp3` goes on the kept-unused list. |
| N043 | Podium / final totals count up | NEW slot (decision) | `moment.results.countUp` | Joe picked the new sound. Resolved with N076 and N081 (one sound a moment): the podium plays N076, the two-player final N081, and N043 plays for the remaining final-totals count-up, a challenge's or the Daily archive's results (`AsyncResults`, rows), in place of the kit's ticks and pop. The Daily's own results are N116. |
| N044 | Podium cosmetic celebration / entrance | NEW slot, superseded | `moment.podium.celebration` | **Joe, 6 Dec 2026: N078 is the pick for this moment; N044's slot and file stay defined and unwired** (`PodiumCelebrations` plays `room.podium.celebration`, N078). |
| N045 | Podium bed and crowd | HELD | none | The pick is 4.0 s and not a loop to replace `podium_loop` (2 min) or either 8 s crowd loop (`crowd.murmur`, `crowd.big`). Joe decides which slot it is and whether it loops. |
| N046 | Play of the game (podium) | REPLACED | `shared.playofthegame` (file `shared.playofthegame.mp3`) | Skip and end stay the small tap and `replay.end.mp3`. |
| N047 | Daily streak milestone (3 / 7 / 30 days) | REPLACED | `shared.celebrate.streak`, `shared.celebrate.streakBig` | Joe picked the new sound: both banners play N047 (each slot's own file, 1476 ms, volume and caps unchanged). The two earlier picks are replaced. |
| N048 | Challenge / Daily reveals, round results, standings, podium | HELD | none | "As room" is no moment of its own: those screens play the room's sounds already. Joe decides what the pick is for. |
| N105 | Volume slider dragged | HELD, closed | none | **Joe, 6 Dec 2026:** the sliders play N142 (`moment.menu.slider`); N105 is not used. |
| N106 | Sheet opens / closes | NEW slot | `moment.ui.sheet` | In the design `Sheet`: on open, and a little quieter on close (not when another effect has just started, so a purchase or save keeps its own). The room settings sheet (N051, group 2) and the save-progress prompt (N112) are `quiet`; if N051 gets no open sound, remove `quiet` in `RoomSettingsSheet`. |
| N107 | Share: "Copied" | NEW slot | `moment.ui.copied` | `ShareResultButton`, as the label turns to "Copied". The lobby's own "Copy" in the room route is not wired (other groups edit that file). |
| N108 | Inline error message | NEW slot | `moment.ui.error` | Once as the line appears: shop confirm, bundle and coin-pack sheets, pass claim refused or test purchase refused, the sign-up flow (a wrong code too) and Settings → Account. |
| N109 | Friends notice | NEW slot | `moment.friends.notice` | Request sent, you are friends (both places), unblocked, new link made. Other Friends notices (declined, removed, blocked, link copied, invite sent) stay silent. |
| N110 | Back-in-shop notice | NEW slot | `moment.shop.backInShop` | `ShopBackNotice`, once per fresh batch. |
| N111 | Code sent / accepted / wrong code | NEW slot (one of the three) | `moment.account.codeSent` | One sound for a row of three: played where the code is sent (the inbox screen appears). A code accepted already has the brand logo / chime; a wrong code is N108's error line, so neither is doubled. |
| N112 | Save your progress prompt appears | NEW slot | `moment.account.savePrompt` | When the prompt is taken, sheet or pop-up; the prompt's sheet is quiet. |
| N113 | First-open onboarding swipes | NEW slot | `moment.onboarding.swipe` | `FirstOpen` `go()` on a real move (swipe, Next, arrow key). The onboarding itself is off until wave 3 (`FIRST_OPEN_ONBOARDING`). |
| N114 | Practice challenge completed | HELD, closed | none | **Joe, 6 Dec 2026:** the card plays N017 (`moment.practice.challengeDone`); N114 is not used. |
| N115 | Gem unlocked / star total milestones | HELD | none | Nothing draws a gem unlock or a star-total milestone today (the server records `gem_unlocked`; the run's `gemsUnlocked` is not shown anywhere; "Star earned" is the reveal's, group 4). Joe: where it should show first. |
| N116 | Daily results appear / score line | NEW slot (decision) | `moment.daily.results` | Joe picked the new sound: the Daily's results (`AsyncResults` with the grid) play it once as the score line starts counting, and the count-up's own ticks and pop go quiet (`FxCountUp` `cue`); until the file decodes the ticks play as before. |
| N117 | Friend challenge: rival 'finished' pings | HELD, closed | none | **Joe, 6 Dec 2026:** the pings play N020 (`moment.challenge.rivalPing`); N117 is not used. |
| N118 | Badge collection / title equipped | NEW slot (title part) | `moment.customise.title` | Customise's Save when only the card's badges or the title changed. The badge collection page is static (no moment). |
| N119 | Avatar / card / frame saved in Customise | NEW slot | `moment.customise.saved` | Customise's Save, when an avatar, card art, frame, name colour or game look saved without a refusal. |
| N120 | Item equipped with a loadout slot refused | NEW slot | `moment.customise.refused` | Customise's Save when anything is refused (its message shows). One sound a save: refused, else saved (N119), else title (N118). |
| N121 | Premium track unlocked (test purchase) | NEW slot | `moment.pass.premium` | `PassScreen` test purchase success. |
| N122 | Weekly challenge completed | HELD | none | No completion moment is drawn: the client only ever shows a finished row ("Done") when the pass is read. Joe: where it should sound (a toast when a pass read shows a newly completed row?). |
| N123 | Joules earned line | NEW slot | `moment.pass.joules` | `JoulesLine`, once as the "+170 Joules" line appears (testers only until the pass opens). |
| N124 | Item bought | NEW slot | `moment.shop.itemBought` | `ShopFront` as the purchase completes (the confirm sheet then closes quietly). |
| N125 | Bundle bought | NEW slot | `moment.shop.bundleBought` | `ShopFront`, before the bundle sheet closes. |
| N126 | Coin pack added (test purchase) | NEW slot | `moment.shop.coinPack` | `ShopFront` after the test pack is credited. |
| N127 | Coin balance changes | HELD | none | The balance changes on every purchase (N124-N126), sign-up reward, pass reward and prize, each with a sound of its own; a balance sound would double all of them, and the counter first draws a cached value. Joe: which changes (credits only?) get it. |
| N128 | Joulz Plus perk granted / Daily archive play | NEW slot (perk part) | `moment.plus.perk` | `PlusPart` test purchase success (the perks: 200 coins, 2 freezes). Starting an archive play is a round start and is not wired. |
| N129 | Tournament entered / prize paid | NEW slot (entered part) | `moment.tournament.entered` | `TournamentEvent` after a successful entry. A prize paid shows as the trophy moment (`TournamentHub`, the kit's sound), left as it is. |
| N130 | Leaderboards / tiers / board pages | HELD | none | A page, not a moment: nothing is drawn or changes at a point a sound can follow. Joe: what on those pages should sound (a rank change? opening a board?). |
| N131 | Friend request, accepted, challenge or room invite arrives | HELD | none | These arrive as web push notifications, which play the device's own notification sound (a page can't set it); nothing is drawn in the app when one arrives. Joe: an in-app toast for it, or leave it to the OS. |
| N132 | Daily streak / tournament starting reminders | HELD | none | Same: web push reminders, the OS plays its own sound. |
| N133 | Notification permission ask | NEW slot | `moment.push.ask` | `NotificationAsk` as it appears (or the iPhone how-to). Off until notifications are on (`PUSH_PUBLIC_KEY`). |
| N134 | Offline banner / back online | NEW slot | `moment.offline.change` | One file for both: when the browser reports the connection dropped or back (`installOfflinePractice`), never over a game or arcade play screen; 1 s play cap. |
| N135 | Error screen: "That one's on us" | NEW slot | `moment.error.screen` | `RouteErrorScreen`, once per error (silent if sound hasn't been unlocked by a tap yet). |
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
| N067 | Tick every second, 10 to 1 | REPLACED | `warning_tick_final` | Joe: for the last three ticks only. `warning_tick_final.mp3` (3, 2, 1) is N067; `warning_tick` (10 to 4) is today's. **FLAGGED: Joe asked "Does this sound good as a countdown for a game?": wired as picked, he wants a better take later.** |
| N068 | Time's up (buzzer and voice) | REPLACED, superseded | `time_up` | Superseded by N166 (Joe, 6 Dec 2026). The stack note about N018 / N068 / N166 is settled: `time_up.mp3` is N166's file. |
| N071 | Round results: I won the round | REPLACED | `round_won` now the new `room.roundWon.mp3` (1183 ms) | The sting only: `roundTaken` still follows after it (its delay reads the file's length). **Joe, 6 Dec 2026:** stays. |
| N072 | Round results: I did not win | HELD, closed | none | **Joe, 6 Dec 2026:** Today stays: `shared.roundResults` keeps its earlier pick; N072 is not used. |
| N073 | Next round auto-start countdown | HELD |  | Unclear when it sounds: Continue (n s) counts down on the results, standings and winner screens, a sound every second would nag and the audit row names no second. Joe: the last three seconds? only the final one? |
| N075 | Podium: end-of-room lines | NEW slot (decision) | `moment.podium.endLine` | Joe picked the new sting: `queueEndLine` / `playEndLine` (lib/fx/endLines.ts) play it just before the spoken draw / photo finish / clean sweep line, which keeps its voice and waits for the sting to end (until the file decodes the line plays as before). |
| N076 | Podium: totals count up | NEW slot (decision) | `moment.podium.countUp` | Joe picked the new sound: `AnimatedScore` plays it once as the podium's totals start counting (every plinth and row counts together; its play cap keeps it to one), in place of the ticks and the ding. |
| N077 | Podium: medals drop | NEW slot | `room.podium.medals` (1154 ms) | `Podium` plays it 250 ms in, as the first medal begins to fall (celebrations on; none under reduced motion, where nothing drops). |
| N078 | Podium: equipped win celebration or podium entrance | NEW slot | `room.podium.celebration` (1215 ms) | `PodiumCelebrations` plays it once as the strip appears, however many scenes (none under reduced motion). **Joe, 6 Dec 2026: N078, not N044, is the pick (wired again over the stack's temporary choice).** |
| N080 | Two-player final: photo finish / clean sweep | NEW slot (decision) | `moment.final.endLine` | As N075, for `FinalResult` (its draw line has no sting). |
| N081 | Two-player final: totals count up | NEW slot (decision) | `moment.final.countUp` | As N076, for `FinalResult`. |
| N093 | Rated: searching for an opponent | HELD |  | A 3.0 s sound for a screen that lasts 8 s or more: once at the start, or a loop? Joe: which (a loop would also need a stop). |
| N094 | Rated: opponent found, VS screen slam | REPLACED (its own kind) | `shared.celebrate.vs` (1480 ms) | `VsScreen`'s slam, 750 ms in, plays it alone in place of the room's flash, the zap and the thunder (`goStrike("vs")`; with celebrations off the slot alone, as the flash was). |
| N095 | Rated room: Prepare to Duel, titles, rounds, results | HELD |  | "As the room": the row names no moment of its own, a rated room plays the room's sounds, which have their own picks. |
| N096 | Rated 4- and 8-player: between games | NEW slot (decision) | `moment.rated.between` | Joe picked the new sound: `RatedBetween` plays it once a game. That screen takes the place of the room's round result (`RoundResultsTable` is not drawn), so no sting plays under it. |
| N097 | Rated: match over, hand-over to result | NEW slot | `moment.rated.handOver` (1468 ms) | `RatedRoomHandOff` plays it as it mounts. |
| N098 | Rated: result, rating counts up | REPLACED (its own sound) | `moment.rated.ratingCount` (1480 ms) | `RatingCountUp` plays it once as the count starts and silences the kit's ticks and landing pop for that count, once the file is decoded. |
| N099 | Rated: placement complete, tier reveal | NEW slot | `moment.rated.placement` (2281 ms) | `PlacementReveal` plays it as the screen opens. |
| N100 | Rated: tier ladder, rank change, forfeit and abort notices | HELD |  | Several different moments (a ladder screen, a rank change, a forfeit line, an abort line) on one pick; the audit does not say which. Joe: which of them sounds? |
| N101 | Tournament and Arena match rooms | HELD |  | "As the room": the same as N095. |
| N102 | Live race strip (rival dots) | HELD |  | Rival dots move all round; a sound on them would be the finished ping Joe removed (N069). Joe: which event on the strip sounds, if any? |
| N103 | Follow a finished player / King of the Hill / live moment pops | HELD |  | Three features on one pick, and a live pop for a finished player is the removed finished ping again. Joe: which of the three? |
| N104 | Final round result: Scores are in | NEW slot | `room.scoresAreIn` (1480 ms) | `ScoresAreIn` plays it as the screen opens (it was silent). **Lane D stack note (6 Dec 2026): not wired in the stack (group 1's N023 plays as the screen opens); slot and file stay.** |
| N136 | Intro demo plays (the looping how-to demo) | HELD | none | Demos are hushed on purpose (`hushForDemo`, so the intro bed is not fought) and most are stopped until re-recorded; a sound at each loop start is a product choice. Joe: should a demo play any sound, and once or each loop? |
| N137 | GO | NEW slot | `moment.go.strike` | Plays alone instead of `shared.celebrate.zap` + `shared.celebrate.thunder` (those two slots are shared with Create a room and Prepare, untouched) once decoded; the old pair plays until then. **Lane D stack note (6 Dec 2026): not wired in the stack: group 2's N061 `go` plays at GO; the slot and file stay for Joe's decision.** |
| N140 | No first-move / first-tap sound for puzzles | NEW slot (decision) | `moment.puzzle.firstMove` | Joe picked the new sound, on top of the normal tick: `FeedbackStage` plays it once, on the round's first move, beside `fx.onMove`. |
| N141 | Game menu: sound / music switches | NEW slot (decision) | `moment.menu.switch` | Joe picked the new sound: one sound for on and off, in the game menu only (`GameMenu`'s Sound effects and Music switches opt out of `shared.ui.on` / `off` with `data-no-ui-sound`); every other switch keeps its on / off sounds. |
| N142 | Game menu: Sound effects and Music sliders | NEW slot | `moment.menu.slider` | A tick at each slider step (play cap 70 ms), both sliders, in the game menu and Settings (`VolumeSliders`). **Joe, 6 Dec 2026:** stays (N142 over N105). |
| N143 | Any chrome button tap | REPLACED (decision) | `shared.ui.tap`, `shared.ui.confirm` | Joe picked the new sound: it takes over from Today's two, so both slots' own files are N143 (250 ms; each keeps its volume and gap; the gallery figures in `laneDSounds.ts` follow). |
| N144 | Word check valid / invalid | NEW slot | `moment.word.valid` | The pick (a "valid word" ding) plays for a valid check, in place of `correct`; the invalid check keeps `wrong` (Joe's pick, already wired). |
| N146 | Undo / reset with a borrowed sound | REPLACED | `checkout.undo`, `target.undo`, `target.reset`, `fillomino.undo`, `blockparty.reset` -> `moment.undo.swipe.mp3` | See docs/sound-cues/moments-group4.md. |
| N147 | Undo / reset with a placeholder sound | REPLACED | `tubes.undo`, `tubes.uncover`, `measure.reset`, `wordslide.resetArm` (own files overwritten) | The pick is a reset swish; it now plays for Polypotions' undo and uncover too, as the row listed them. |
| N148 | Hint used or offered (Cards & Board) | REPLACED | `cards.hint`, `cards.hintIdle` (-> `cards.hint.mp3`, half volume) | `cards.deadEnd` is N183's. |
| N149 | Level / difficulty changed or new level begins | HELD | none | No real call site: no level-up moment exists (the level is picked on the game page and nothing fires). Joe: which moment should it play at (picking a level on the game page, or a level's round intro)? |
| N151 | Stage skipped (Number stage games) | REPLACED | six `.skip` slots -> `moment.stage.skip.mp3` | Includes `equation.skip` and `numpyramid.skip`, which had their own recordings. |
| N152 | Stage failed (Number stage games) | REPLACED | six `.fail` slots -> `moment.stage.fail.mp3` | `checkout.bust` untouched. |
| N153 | Out of moves / dead end in Pattern and Logic | REPLACED | `fences.over`, `push.stuck`, `tubes.outOfPours`, `swapword.out` | The slots that borrowed or were placeholders; Gravity, Lightbender, Colour Flood, Regions and Labyrinth keep their own; `strikeout.lastStrike` is a "one strike left" warning, not an out of moves, so it stays. |
| N154 | Word solved: Nucleus, Roundabout | REPLACED | `wordsmith.finish`, `letterwheel.finish` -> `moment.finish.word-a.mp3` | |
| N155 | Word solved: Interlock, Lookout, Swapword, Forage, Letterfall | REPLACED | five `.finish` slots -> `moment.finish.word-b.mp3` | |
| N156 | Word solved: Strikeout, Cryptogrid | REPLACED | `strikeout.finish`, `codeword.finish` -> `moment.finish.word-c.mp3` | `strikeout.solve` (one word solved) untouched. |
| N157 | Number solved | REPLACED | eight `.solve` slots -> `moment.finish.number.mp3` | Exact's `target.solve` (Joe's own pick) untouched. |
| N158 | Speed finish: Flash | REPLACED | `reaction.done` (own file overwritten) | `reaction.goldPulse` (borrowed `done.goldPulse`, runs of 120+) still plays on top as before. Joe: silence it? |
| N159 | Speed finish: Ascend, Bonk, Chain | REPLACED | `numhunt.discsPop`, `whack.finale`, `chain.finishShine` -> `moment.finish.speed.mp3` | |
| N160 | Speed finish: Pull! | REPLACED | `clayshoot.finalBurst` (own file overwritten) | |
| N161 | Attention finish | REPLACED | `spotdiff.allFound` (the one that borrowed) | Labyrinth, Matchmaker and Eagle Eye keep their own recordings; Joe: extend the pick to them? |
| N162 | Attention finish: Tally, Bomb Defusal | REPLACED | `countup.countersLock` (Tally) | Bomb Defusal keeps its own. |
| N163 | Pattern finish (own recordings) | HELD | none | Seven games' own recordings (Gridlock's car, Tessellate, Pipeline, Chroma Lines, Skid, Heave, Lightbender) would all become one generic sound. Joe: replace all seven, or none? |
| N166 | Time-out on an unsolved puzzle | REPLACED (decided) | `time_up` (own file overwritten) | `time_up` is the one clock-out sound for puzzles and arcade; the voice line plays with it. **Joe, 6 Dec 2026:** N166 is the pick: `time_up.mp3` is N166's file (1200 ms), N018 and N068 are superseded. |
| N167 | Signature beat after a solve | HELD, closed | none | **Joe, 6 Dec 2026:** Today stays (`shared.signature.solve` / `.fast`); N167 is not used. |
| N168 | Reveal verdict: solved / zero | NEW slot | `moment.reveal.solved` | Solved only (the pick is a "solved" ding); a zero keeps `wrong`. |
| N169 | Perfect score on the reveal | REPLACED (decision) | `shared.perfect` | Joe picked the new sound: `shared.perfect.mp3` is N169 (1476 ms). **FLAGGED: Joe: "could be better, more golden and bright": wired as picked, he wants a better take later.** |
| N171 | Hero moment: run, dance, grand | HELD, closed | none | **Joe, 6 Dec 2026:** Today stays (150+ the whoosh, 190+ `heroDance`, 200 the whoosh and N013's flourish), "provided all of it is heard". Both sounds play at 200 (separate slots, no cap between them); note they start together, as before, where the page played the flourish after the whoosh. |
| N172 | Named perfect moment drawn | HELD | none | Nothing draws these moments yet (Stage 12 family PRs not on main), no call site. |
| N173 | Per-game signature | HELD | none | The 80+ `<game>.signature` slots have no file and nothing fires them (Stage 12); one pick for 80 slots is Joe's call. |
| N174 | Per-game designed finish sound | HELD | none | Same: `<game>.finish` slots are silent and unfired (Stage 12). |
| N175 | Family template time-out finish | HELD | none | The visual does not exist yet; no call site. |
| N176 | 'Time's up' voice on an arcade run that ended itself | NEW slot (decision) | `moment.arcade.runOver` | Joe picked the new sound on top of the game's own ending sound: `TimerBar` plays it once when an arcade run's `runOver` turns true (the arcade clock's `arcadeEndedEarly`; practice, rooms, the Daily). No "Time's up" voice or cue plays then, as before. |
| N179 | Retro payoffs | REPLACED | `snake.allEaten`, `burst.flawlessFinish`, `wavefront.bossDown`, `hover.allBarriers` -> `moment.finish.retro.mp3` | `breaker.wallCleared`, `beat.fullCombo` keep their own. |
| N180 | Action run end | HELD | none | The row mixes crashes (falling back to `arc_crash`) and finishes (borrowing `banner.fullClear`); the pick ("impact then rising flourish") fits neither alone. Joe: crash, finish, or both? |
| N181 | Strategy run end | REPLACED | `tilt.allMazes`, `bubble.reefCleared`, `inkbridge.allLevels`, `balltrack.allHome` -> `moment.finish.strategy.mp3` | The pick is a success chime, so the fails (pit, reef lost, ink out, marbles lost) keep theirs. |
| N182 | Cards & Board clear | REPLACED | `mahjong.shower`, `freecell.bounce`, `tripeaks.peaksLight`, `pyramid.outline`, `fivehands.final` -> `moment.finish.cards.mp3` | These are the sounds that really play at the clear (the old `.clear` / `.win` slots are only their fallback). |
| N183 | Cards & Board stuck / buzzer | REPLACED | `cards.deadEnd`, `tripeaks.stuck` -> `moment.cards.stuck.mp3` | |
| N184 | Sports run end | REPLACED | `homerun.inningsEnd` (own file overwritten) | `freekick.net` only plays when the goal's own recording is missing (never), and Apex, Cue Ball and Curl Champ have their own; Joe: more? |
| N185 | Overcharge build-up (2.4 s before) | NEW slot, superseded | none | **Joe, 6 Dec 2026:** N001 stays the build-up; N185 is not used (its file stays on claude/lane-d-10-sound-picks). |


## Joe's decisions of 6 Dec 2026 (the Sound Decisions page; wired by `claude/lane-d-17-joe-decisions`)

Every row above marked "decision" is wired exactly as Joe answered; the closed rows say what stays. New slots are in
`src/lib/fx/moments/decisions.ts`, their cue docs in `docs/sound-cues/moments-decisions.md`, the proving check is `scripts/moments-decisions-check.ts`.

**Flagged: Joe wants better takes later (wired as picked):** N003 (a doubled point: "should be sparkly and golden"), N169 (perfect score:
"could be better, more golden and bright") and N067 (the last three ticks: "Does this sound good as a countdown for a game?").

**One sound a moment, how the count-up picks were resolved:** the podium plays N076, the two-player final N081, the Daily's results N116,
and N043 plays for the remaining final-totals count-up (a challenge's and the Daily archive's results); the end-of-room lines are N075
(podium) and N080 (two-player final).

**Collisions decided by Joe (6 Dec 2026):** GO plays N061 (`shared.celebrate.go`; N137's `moment.go.strike` stays defined and unwired), "Scores are in" plays N023 (`moment.room.scoresAreIn`; N104's `room.scoresAreIn` stays defined and unwired), and the podium celebration strip plays N078 (`room.podium.celebration`; N044's `moment.podium.celebration` stays defined and unwired).
