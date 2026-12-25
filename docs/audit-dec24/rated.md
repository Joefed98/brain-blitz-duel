# Rated play on the 24 December 2026 batch

Read and run on `claude/gameplay-batch-dec22` at `70772f0c6`. Matches were played by scripted players through the real
server functions on a local PostgreSQL 16 with every migration applied (`scripts/rated-play-check.ts`), and the result
screens were read through the app's own rated backend (`w3Binding.ts`). Nothing touched the live database, and nothing
here was tried on a phone.

**In short.** Every game rated play can deal starts, plays and is graded on the server, and no retired game is dealt. A
2–1 win, a 0–2 loss that runs on the timers, a drawn match, a no-show and a mid-match leave between two live players all
end right. Six things did not. They are fixed on `claude/rated-audit-dec24`, except that F6 also needs recorded runs that
only play can create. F7 was then fixed on Joe's decision of 25 December:

| # | Finding | Who meets it | State |
|---|---|---|---|
| F1 | A 2–0 match where both players tap Continue goes on to game 3, and then nobody's rating moves | Most 2–0 matches | Fixed |
| F2 | The host's phone can end a rated match: it can throw away a loss, or bank a win from 1–0 up | Any host who sends the request | Fixed |
| F3 | Leaving a match against a recorded run locks the player out of rated play for good | Anyone who does it | Fixed |
| F4 | A match level on games is rated as a draw but shown as "You win" or "You lose" | Every match level on games but not on points | Fixed |
| F5 | Against a recorded run, the screens between games show "Opponent 0" and count every game as won | Every match against a recorded run | Fixed |
| F6 | On deploy day no recorded run fits any game, so a player alone waits for ever while the screen promises one | Everyone searching alone | Screen fixed; runs come from play |
| F7 | A losing phone can freeze its match by sending a broken game log; so can a phone whose game never started | A modified app, or a stalled phone | Fixed |
| F8 | A match the ratings engine refuses shows a result with no rating and no reason | A few matches around a deploy | Fixed |
| F9 | Smaller points | | Report only |

## What was checked and works

| Question | Answer |
|---|---|
| Which games can rated deal? | 108: 48 arcade games and 60 puzzles, best of 3 only. Mixed deals 102 (every live game but the six Number games), Puzzles 60, Arcade 48. |
| Can a retired game be dealt? | No. None in 4,000 seeds for each of Mixed, Puzzles and Arcade; every live game was dealt. A recorded run holding a retired game is refused too. |
| Placings or total? | A rated room is stored as `total`, though ordinary rooms now default to placings. |
| Win and loss | 2–1: both ratings move the right way, once, however often the result is asked for. 0–2 on the timers ends after game 2. |
| Draw | One game each and a drawn third: both overall ratings stay put. |
| No-show | Called off after 20 s, nobody's rating moves, the player who came is put back in the search. |
| Mid-match leave (live) | 20 s of grace, then a loss for the leaver even when ahead, by Leave or by closing the app. Both can search again. |
| Match found screen | Right names, best of 3, live or "Recorded run · …" with its age, placement number. |
| Older stamps | A recorded run on an older stamp is refused. One on today's stamps is met at 8 s, and beating it moves the player up. |
| Can a phone write a rating? | Not directly: no phone role can write the room, match or rating tables, or call their database functions. Scores, times and results come from the server. F2 and F6 are the two ways round. |

## Findings, most serious first

`bun scripts/rated-play-check.ts --part=1/4` plays F1 to F6; the lines quoted are its output before the fixes. It passes in
full after them.

### F1. 2–0 with both players tapping Continue: no rating moves

A best of 3 should stop at 2–0. Only the timer's path asks whether the match is won (`advancePhaseFn`). When both players
tap Continue, `continueFn` moves the room on without asking, so game 3 is dealt. The ratings engine then refuses the
match, because it went on after it was decided (`bad_games`). Drafts and Arena duels stop the same way and miss it too.

- **Reproduce:** win games 1 and 2, then have both players tap Continue on game 2's result.
- **Seen:** `standings, round 2` in place of the winner reveal; result "won 2–1"; no rating for either player.
- **Fixed:** Continue now asks the same question as the timer, for rated matches, drafts and Arena duels.

### F2. The host's phone can end a rated match

`disbandRoomFn` only asks whether the caller is the host, and one of the two players in a rated match is. Finish now and
Play again are refused in a rated room; this is not. No button offers it, so it takes a hand-made request.

- **Reproduce:** as host, call `disbandRoomFn` with the room's id in the middle of a match.
- **Seen, host 0–1 down:** the match ends and nobody's rating moves, so the loss is gone.
- **Seen, host 1–0 up:** answer game 2, then disband before the opponent answers. Stored as a win; the host's Arcade
  rating goes from 1000 to 1096.
- **Fixed:** a rated room refuses it, with the message Finish now gives. Tournament rooms take the same request and were
  not part of this audit; they are unchanged.

### F3. Leaving a recorded match locks the player out

Leave says "You can't rejoin this game". Against a live player the match is then a loss after 20 s. Against a recorded
run nothing ends it, because nobody is left in the room to move it on. The match stays open, and an open match blocks the
next search.

- **Reproduce:** search alone for 8 s, meet a recorded run, press Leave in game 1, search again.
- **Seen:** "You're already in a match", every time, and no result. The app takes them back to "You left this game".
- **Not affected:** closing the app. The next search goes back to the match and it plays on.
- **Fixed:** on Leave, the games left run out unplayed at 0 against the run's scores, as the room's own timers would have
  them, and the match settles at once. Leaving counts as a loss unless the player had already won.

### F4. Level on games: rated a draw, shown as a win

With one game each and a drawn third, the ratings engine rates a draw. The room's own result breaks the tie on total
points, then time, and the result screen and the head-to-head record read that one.

- **Reproduce:** win game 1 by a high score, lose game 2 to a lower one, draw game 3.
- **Seen:** "won" and "lost" on the two phones, a draw in both ratings, and one win in the head-to-head record.
- **Also:** the winner reveal ordered the two players by total points, so it could crown the player who lost on games.
- **Fixed:** the result, the head-to-head and the winner reveal all follow the rating: games won, and a draw when level.
  Stored results are unchanged; the head-to-head reads the rating's own answer from them.

### F5. A recorded opponent shown as "Opponent 0"

A match against a recorded run is a room with one seat. The result and standings screens between games had nobody else to
show, so every game read "Round won" against "Opponent" on 0, and the header counted it as a game won. The final result
was right, so a player could see 2–0 and then be told they lost. Found while fixing F3, after this report was first
pushed.

- **Reproduce:** meet a recorded run, score less than it in game 1, and look at game 1's result.
- **Fixed:** the server gives the run's score for each game whose result is out, never the last game's before the winner
  reveal, and the screens show its owner by name, marked "Recorded run".

### F6. No recorded opponent on deploy day

Rated's recorded opponents come from the live database: rated matches, finished rooms, the Daily and Practice from the
last 14 days, on exactly today's stamps. All 108 games have a different stamp here from `main`, so **no run stored before
the deploy fits any of them**.

- **What a player meets:** someone searching at the same time, or nothing. The search goes on for ever, while the screen
  says "Nobody free after 8 seconds? You'll play a recorded run". New players in placement are hit hardest.
- **Reproduce:** search alone for 9 s with no runs stored: `{"state":"searching"}`, for ever.
- **It fills up by itself:** once anyone practises three different games that fit the choice, or finishes a room or
  Daily with three, the others have a run to meet.
- **`scripts/fixtures/replay-runs.json` plays no part.** Rated never reads it, so adding runs there would not help. None
  were added.
- **Fixed, the screen:** after 8 s with no run that fits, it says "Nobody free yet, and no recorded run to play right now.
  We'll keep looking for a live player." The search still picks up a run as soon as one fits.
- **Still true:** the first runs have to come from play after the deploy.

### F7. A broken log freezes a match

The server replays each arcade log and flags one it can't reproduce, and a flagged run moves nobody's rating (Joe's rule,
11 November). So a player who is losing can send a broken log and turn the loss into nothing. An empty log is enough in
many arcade games (Fission and Breaker, for two). The match is held for review and the flag is kept against the player.

An honest player could do it too. When the time runs out before a game has started, the phone sends an answer with no run
in it, and about 45 of the arcade games flagged that.

- **Reproduce:** answer Fission in a rated room with an empty log; the match settled with `flagged_run`.
- **Fixed (Joe, 25 December), new matches only:** the player who sent a broken log scores 0 for that game, the match
  settles as normal, and the flag is kept against them with no Joules from the match. An answer with no run in it scores 0
  with no flag. Every puzzle of a new rated match carries `logRev: 1`; a match made before it still freezes.
- **Proved:** `rated-broken-log-check` plays whole matches with six kinds of broken log and compares the winner's rating,
  placement and Joules with a match that had none. `rated-honest-log-check` runs every arcade game at the phone's pace
  and finds every log it could send, drafts included, graded at its own score with no flag.

### F8. A refused match says nothing

`checkMatch` refuses a match that holds a game retired since it was dealt, or one that is settled more than 24 hours
after it finished. Nobody's rating moves, which is safe, but the result screen shows the score with no rating and no
reason. This can happen to matches in play during this deploy.

- **Reproduce:** retire a game after the match is dealt, then settle it: `ratings: { ok: false, reason: "bad_games" }`.
  Found by reading, not by running a match.
- **Fixed:** the result says "This match couldn't be rated, so ratings didn't change."

### F9. Smaller points (report only, found by reading)

- A player who presses Leave and comes back within 20 s still forfeits, because the Leave is never cleared.
- The `result_viewed` analytics event counts a draw as a loss.
- A player who stops responding just before the first game can call the match off without a rating change. The growing
  wait before the next search is the existing guard.
- Of the 53 games with a stored test run on today's stamp, some of those runs hold no checkpoints, so the server flags
  them. Real phones send checkpoints; the scripted players now send those runs with theirs.

## Every game rated can deal

"Stored test runs" counts the runs on today's stamp in `replay-runs.json` (tests only). "Opponent run on deploy day" is
whether a recorded opponent from before the deploy fits (F6). Every game was played by both sides in a rated room; where
a stored run exists, the room gave it exactly its stored score.

Retired and never dealt (23): Flash, Eagle Eye, Tally, Gradient, Muggins, Steady, Dual, Scrumper, Blackout, Thirteen,
Slice, Junction, Cryptogrid, Brimful, Operator, Mixed Signals, Bang On, Full House, Golf Solitaire, Rooftop Run, Hot
Floor, Letterfall, Dig.

### Arcade games (48): dealt by Mixed and Arcade

| Game | Id | Category | Today's stamp | Stored test runs on it | Opponent run on deploy day | Verdict |
|---|---|---|---|---|---|---|
| Charge & Bank | `chargebank` | action | `bankRev=2 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Grappler | `swing` | action | `puzzleScoreRev=3 speedPar=1 swingRev=22` | 1 | no | Deals, plays, grades |
| High Rise | `skyline` | action | `puzzleScoreRev=3 skylineRev=15 speedPar=1` | 1 | no | Deals, plays, grades |
| Iron Wall | `bastion` | action | `bastionRev=8 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Moon Climb | `ricochet` | action | `puzzleScoreRev=3 ricoRev=10 speedPar=1` | 1 | no | Deals, plays, grades |
| Night Shift | `nightshift` | action | `puzzleScoreRev=3 shiftRev=2 speedPar=1` | 1 | no | Deals, plays, grades |
| Orbit | `orbit` | action | `orbitRev=21 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Roofbound | `flip` | action | `flipRev=16 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Swerve | `swerve` | action | `puzzleScoreRev=3 speedPar=1 swerveRev=4` | 1 | no | Deals, plays, grades |
| The Divide | `divide` | action | `divideRev=2 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| The Reactor | `reactor` | action | `puzzleScoreRev=3 reactorRev=2 speedPar=1` | 1 | no | Deals, plays, grades |
| The Storm | `storm` | action | `puzzleScoreRev=3 speedPar=1 stormRev=2` | 1 | no | Deals, plays, grades |
| Vertigo | `vertigo` | action | `puzzleScoreRev=3 speedPar=1 vertigoRev=3` | 1 | no | Deals, plays, grades |
| Five Hands | `fivehands` | cards | `fiveHandsRev=5 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Free Cell | `freecell` | cards | `freecellRev=8 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Mahjong Solitaire | `mahjong` | cards | `mahjongRev=6 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Rummy Rush | `rummy` | cards | `puzzleScoreRev=3 rummyRev=2 speedPar=1` | 1 | no | Deals, plays, grades |
| Summit | `tripeaks` | cards | `puzzleScoreRev=3 speedPar=1 tripeaksRev=8` | 1 | no | Deals, plays, grades |
| Blockzone | `blockfall` | retro | `blockfallRev=6 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Breaker | `breaker` | retro | `brkRev=16 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Fission | `burst` | retro | `burstRev=18 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Gold Rush | `goldrush` | retro | `goldrushRev=3 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Hover | `hover` | retro | `hoverRev=16 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Meteor | `snake` | retro | `puzzleScoreRev=3 snakeRev=18 speedPar=1` | 4 | no | Deals, plays, grades |
| Pinball | `pinball` | retro | `pinRev=13 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Rally | `rally` | retro | `puzzleScoreRev=3 rallyRev=17 speedPar=1` | 1 | no | Deals, plays, grades |
| Spacewalk | `cross` | retro | `crossRev=18 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Tempo | `beat` | retro | `beatRev=16 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Touchdown | `touchdown` | retro | `puzzleScoreRev=3 speedPar=1 touchdownRev=2` | 1 | no | Deals, plays, grades |
| Wavefront | `wavefront` | retro | `puzzleScoreRev=3 speedPar=1 wavRev=19` | 1 | no | Deals, plays, grades |
| Apex | `racing` | sports | `puzzleScoreRev=3 racingRev=6 speedPar=1` | 1 | no | Deals, plays, grades |
| Crazy Golf | `minigolf` | sports | `golfRev=7 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Cue Ball | `pool` | sports | `poolRev=9 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Curl Champ | `curling` | sports | `curlRev=7 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Downhill | `downhill` | sports | `downhillRev=3 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Flightpath | `bullseye` | sports | `bullRev=11 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Home Run | `homerun` | sports | `homerunRev=9 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Puck Rush | `puckrush` | sports | `puckRev=3 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Ringer | `alleyroll` | sports | `alleyRollRev=4 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Slipstream | `slipstream` | sports | `puzzleScoreRev=3 slipstreamRev=2 speedPar=1` | 1 | no | Deals, plays, grades |
| Swish | `bintoss` | sports | `binRev=12 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Top Bins | `freekick` | sports | `freekickRev=10 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Circuit Duel | `circuit` | strategy | `circuitRev=2 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Coral Pop | `bubble` | strategy | `bubbleRev=16 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Gemstone | `matchup` | strategy | `matchupRev=16 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Outpost | `outpost` | strategy | `outpostRev=2 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Rainbow Bridge | `inkbridge` | strategy | `inkRev=19 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Tilt | `tilt` | strategy | `puzzleScoreRev=3 speedPar=1 tiltRev=15` | 1 | no | Deals, plays, grades |

### Puzzles (60): dealt by Mixed and Puzzles (Number games by Puzzles only)

| Game | Id | Category | Today's stamp | Stored test runs on it | Opponent run on deploy day | Verdict |
|---|---|---|---|---|---|---|
| Bomb Defusal | `bomb` | attention | `bombVersion=4 depthRev=2 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Common Ground | `commonground` | attention | `commonGroundRev=2 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Double Take | `spotdiff` | attention | `puzzleScoreRev=3 speedPar=1 spotRev=6` | 0 | no | Deals, plays, grades |
| Labyrinth | `maze` | attention | `mazeRev=8 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Landing Lights | `landing` | attention | `landingRev=2 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Matchmaker | `pairmatch` | attention | `pairRev=6 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Three Cups | `cups` | attention | `cupsRev=2 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Ball Tracker | `balltrack` | logic | `btRev=12 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Box Six | `sudoku` | logic | `depthRev=3 puzzleScoreRev=3 speedPar=1 sudokuRev=3` | 0 | no | Deals, plays, grades |
| Codebreaker | `codebreaker` | logic | `codebreakerRev=2 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Colour Flood | `flood` | logic | `depthRev=4 floodDeadlineRev=1 floodRev=4 floodWideRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Crowns | `queens` | logic | `puzzleScoreRev=3 queensRev=2 speedPar=1` | 0 | no | Deals, plays, grades |
| Hanoi | `tower` | logic | `depthRev=3 puzzleScoreRev=3 speedPar=1 towerRev=3` | 0 | no | Deals, plays, grades |
| Island Link | `bridges` | logic | `bridgesRev=2 notesRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Lamplighter | `lightup` | logic | `depthRev=2 lampRev=1 notesRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Loopline | `fences` | logic | `fencesRev=2 notesRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Minefield | `minesweeper` | logic | `minesHoldRev=1 minesRev=9 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Mosaic | `nonogram` | logic | `depthRev=2 mosaicRev=1 nonogramDeadlineRev=1 notesRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Polypotions | `tubes` | logic | `depthRev=3 puzzleScoreRev=3 speedPar=1 tubesRev=4` | 0 | no | Deals, plays, grades |
| Regions | `fillomino` | logic | `fillominoRev=4 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Round Trip | `roundtrip` | logic | `puzzleScoreRev=3 roundTripRev=2 speedPar=1` | 0 | no | Deals, plays, grades |
| Safe Cracker | `safe` | logic | `depthRev=3 puzzleScoreRev=3 safeRev=1 speedPar=1` | 0 | no | Deals, plays, grades |
| Shikaku | `shikaku` | logic | `depthRev=3 puzzleScoreRev=3 shikakuRev=1 speedPar=1` | 0 | no | Deals, plays, grades |
| Tents and Trees | `tents` | logic | `depthRev=2 notesRev=1 puzzleScoreRev=3 speedPar=1 tentsRev=1` | 0 | no | Deals, plays, grades |
| Trail | `trail` | logic | `depthRev=3 puzzleScoreRev=3 speedPar=1 trailRev=1` | 0 | no | Deals, plays, grades |
| Ballpark | `numline` | number (not in Mixed) | `ballparkRev=2 depthRev=3 numberClockRev=1 numlineRev=2 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Checkout | `checkout` | number (not in Mixed) | `checkoutRev=5 depthRev=3 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Counterweight | `balance` | number (not in Mixed) | `balanceRev=6 depthRev=2 numberClockRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Exact | `target` | number (not in Mixed) | `depthRev=4 exactParRev=2 numberClockRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Integer Pyramid | `numpyramid` | number (not in Mixed) | `depthRev=4 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Kakuro | `kakuro` | number (not in Mixed) | `kakuroRev=4 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Blueprint | `blueprint` | pattern | `blueprintRev=2 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Chroma Lines | `flow` | pattern | `flowRev=5 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Gridlock | `unblock` | pattern | `puzzleScoreRev=3 speedPar=1 unblockRev=6` | 0 | no | Deals, plays, grades |
| Heave | `push` | pattern | `patternTimingRev=1 pushRev=5 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Lightbender | `laser` | pattern | `alogRev=1 laserRev=5 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Pipeline | `pipes` | pattern | `pipesRev=6 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Skid | `iceslide` | pattern | `patternTimingRev=1 puzzleScoreRev=3 slideRev=6 speedPar=1` | 0 | no | Deals, plays, grades |
| Tessellate | `blockparty` | pattern | `blockRev=5 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Topsy-Turvy | `gravity` | pattern | `gravityRev=10 patternTimingRev=1 puzzleScoreRev=3 speedPar=1` | 0 | no | Deals, plays, grades |
| Trio | `trio` | pattern | `puzzleScoreRev=3 speedPar=1 trioRev=2` | 0 | no | Deals, plays, grades |
| Turntable | `rings` | pattern | `puzzleScoreRev=3 ringsRev=6 speedPar=1` | 0 | no | Deals, plays, grades |
| Untangle | `untangle` | pattern | `puzzleScoreRev=3 speedPar=1 untangleRev=2` | 0 | no | Deals, plays, grades |
| Ascend | `numhunt` | speed | `ascendRev=2 layoutRev=1 puzzleScoreRev=3 speedPar=1 tapRev=6` | 0 | no | Deals, plays, grades |
| Bonk | `whack` | speed | `puzzleScoreRev=3 speedPar=1 whackRev=8` | 1 | no | Deals, plays, grades |
| Don’t Break the Chain | `chain` | speed | `chainClockRev=1 chainCycleRev=1 chainDepthRev=5 chainTimeRev=1 puzzleScoreRev=3 rulesVersion=2 speedPar=1` | 0 | no | Deals, plays, grades |
| Hundred Metres | `sprint` | speed | `puzzleScoreRev=3 speedPar=1 sprintRev=2` | 0 | no | Deals, plays, grades |
| Pull! | `clayshoot` | speed | `clayRev=15 puzzleScoreRev=3 speedPar=1` | 1 | no | Deals, plays, grades |
| Snap | `snap` | speed | `puzzleScoreRev=3 snapRev=2 speedPar=1` | 0 | no | Deals, plays, grades |
| Tenfall | `tendrop` | speed | `puzzleScoreRev=3 speedPar=1 tenRev=9` | 1 | no | Deals, plays, grades |
| True Colours | `truecolours` | speed | `puzzleScoreRev=3 speedPar=1 trueColoursRev=2` | 0 | no | Deals, plays, grades |
| Forage | `wordhunt` | word | `puzzleScoreRev=3 speedPar=1 wordHuntRev=7` | 0 | no | Deals, plays, grades |
| Interlock | `tilegrid` | word | `puzzleScoreRev=3 speedPar=1 tileGridRev=6` | 0 | no | Deals, plays, grades |
| Lookout | `wordsearch` | word | `puzzleScoreRev=3 speedPar=1 wordSearchRev=8` | 0 | no | Deals, plays, grades |
| Nucleus | `wordsmith` | word | `puzzleScoreRev=3 speedPar=1 wordsmithRev=8` | 0 | no | Deals, plays, grades |
| Roundabout | `letterwheel` | word | `puzzleScoreRev=3 speedPar=1 wheelRev=7` | 0 | no | Deals, plays, grades |
| Slider | `wordslide` | word | `puzzleScoreRev=3 speedPar=1 wordSlideRev=8` | 0 | no | Deals, plays, grades |
| Strikeout | `strikeout` | word | `puzzleScoreRev=3 speedPar=1 strikeoutRev=10` | 0 | no | Deals, plays, grades |
| Swapword | `swapword` | word | `puzzleScoreRev=3 speedPar=1 swapwordRev=9` | 0 | no | Deals, plays, grades |
| Word Thief | `wordthief` | word | `puzzleScoreRev=3 speedPar=1 thiefRev=2` | 0 | no | Deals, plays, grades |
