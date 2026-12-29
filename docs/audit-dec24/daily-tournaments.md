# The Daily, friend challenges and tournaments on the 24 December 2026 batch

Played on `claude/gameplay-batch-dec22` at `70772f0c6`, two ways: scripted players through the real server functions on a
local PostgreSQL 16 with every migration (`scripts/daily-tournaments-play-check.ts`), and a real browser at 390×844 on a
local build of the app. One clock that can be moved let a day pass in seconds. Nothing touched the live database, and
nothing here was tried on a phone.

**In short.** The Daily, challenges and all four tournament kinds can be played from start to final standings. Everyone
gets the same deal, the score shown is the stored one, no retired game is dealt, and rewards are given once. Eight things
went wrong around that and are fixed on this branch. A ninth was a scoring rule, changed here for new rounds only once
Joe decided it. No stored round or result is rewritten, and there is no migration.

| # | Finding | Who meets it | State |
|---|---|---|---|
| F1 | Word Thief has no letters in the Daily, challenges and Score Attack | Everyone dealt it there | Fixed |
| F2 | The winner of a tournament duel can be told they lost, with no way back to the tournament | Arena duels now, Cup and Championship once on | Fixed |
| F3 | The host can walk out of a duel they lead and be given the win | Any duel whose host leaves | Fixed |
| F4 | A Score Attack settles at midnight without the round still being played | Anyone playing over midnight | Fixed |
| F5 | "Your results" after midnight starts the new Daily and shows 0 | Anyone who left the Daily page open | Fixed |
| F6 | In a challenge made from a room, a race goes to the wrong player | Challenges from a room that hold a race | Fixed |
| F7 | A challenge holding a game retired since leaves its players with no result | Part-played challenges on deploy day | Fixed |
| F8 | After midnight cuts a Daily short, the unplayed games say "Loading" for ever | Anyone playing over midnight | Fixed |
| F9 | An arcade round sent with no run puts the player under review | Rare on a real phone | Fixed (Joe, 25 Dec) |
| F10 | Smaller points | | See below |

**The Weekend Cup isn't built.** It is only a plan (`docs/stage9-rooms-tournaments/README.md`), so there was nothing to
play. The code offers the Arena and Score Attack (on, for testers) and the Category Cup and the Joulz Championship, which
is the knockout (both switched off). All four were played.

## What was checked and works

| Question | Answer |
|---|---|
| Is the deal the same for everyone? | Yes, round for round: 4 days of both Dailies on three phones, challenges of 3, 6 and 10 rounds, Score Attack, Arena, Cup and Championship rooms. |
| Is the stored score the one shown? | Yes, on every round's reveal, result, card and board. The one exception is F4. |
| Can a retired game be dealt? | No. None in 4,000 days of each Daily, and every live game came up. An older challenge holding one refuses to deal it (F7 is what happens next). |
| Do the new finish and box appear and lead on? | Yes: finish, box, Continue, reveal, next round, results, in the Daily and in a challenge. |
| Streaks and bests | One streak day per day however often it is read; a missed day resets it. A Daily finished just after midnight counts for the day it began. |
| Rewards | Joules, badges, prizes and trophies are given once. Asking again, or running the tournament timer again, pays nothing more. |
| One go each? | Yes. Starting again returns to the same go, and a second answer to a round changes nothing. |
| Links | Every link is built on `APP_URL`: challenge, one-game challenge, Daily share, room, friend invite, TV and calendar. |
| A no-show | No place in Score Attack. In a duel they score 0 and the player who came never loses. |
| A tie | Score Attack: the faster total, then the first to finish. An Arena duel where nobody scores: a draw, no points. |
| A late entry | Arena: taken while it runs. Score Attack: refused in the last minutes with a reason. Cup: refused. Nobody refused is charged. |
| A challenge after 7 days | Closed, with a plain line and a way to make a new one. |

![The box, the reveal, a Daily's results, a challenge link and its comparison](daily-tournaments/works.jpg)

## Findings, most serious first

Each `--part` below is run as `bun scripts/daily-tournaments-play-check.ts --part="<part>"`.

### F1. Word Thief has no letters outside rooms and Practice

Word Thief's letters reach the phone one at a time from the server. In the Daily, challenges and Score Attack the server
refuses to send them, so the board stays empty and the round is worth 0. The list of games allowed to ask is there twice
in `asyncRoom.functions.ts`, left over from a merge, and the second copy is missing Word Thief.

- **Reproduce:** meet Word Thief in a Daily. Part: `daily: live server calls`.
- **Seen:** 20 seconds in, no letters and "0 / 12". Nothing can be tapped.

- **Fixed:** the second copy is gone. The letters arrive as they do in a room (`asyncRoom.functions.ts`).

![Word Thief 20 seconds into a Daily round, with no letters](daily-tournaments/f1-word-thief.jpg)

### F2. The winner of a tournament duel is told they lost

A tournament duel is won on games. The screen it ends on is an ordinary room's, which goes by total points. A player who
wins two close games and loses one badly reads "You finished 2nd". The same screen offers Rematch and Best of 3, which
the server refuses for a tournament room, and its only way out is Home, while the Arena runs for 45 minutes.

- **Reproduce:** win games 1 and 3 by 150 to 140 and lose game 2 by 0 to 200.
- **Seen:** the duel is stored as a win for Ali, 2 points; Ali's phone says "Bea_B wins by 180".

- **Fixed:** the winner reveal goes by games won, and the finished room then hands both players back to the tournament,
  where the points are already in and Next duel is waiting. The room's own last screen is never drawn for one. The phone
  remembers which event a room belongs to when it opens it (`src/lib/tournaments/tournamentRoom.ts`); the reveal uses the
  rated audit's `src/lib/rated/roomGames.ts`, the same file, so the two branches merge cleanly there.

![The last screen of a duel Ali won 2–1](daily-tournaments/f2-duel-last-screen.jpg)

### F3. The host can leave a duel they lead and win it

One of the two players in a duel is the room's host. When the host leaves, the room closes under the other player, and a
closed room is settled on the games played so far. So a host who is 1–0 up can leave and take the win. The rule is that a
match plays on to its end and a player who has gone scores 0. The Cup and the Championship settle the same way.

- **Reproduce:** as host, win game 1, then press Leave in game 2. Part: `arena: a player leaves mid-duel`.
- **Seen:** the opponent is put out with "Room disbanded", and the duel is stored as the host's win, 2 points to 0.
- **Also:** the request to disband a room does the same. No button offers it in a duel.

- **Fixed:** a tournament's room is never closed early, by Leave or by a disband request. The other player plays on.

![Bea in game 2, then after the host leaves](daily-tournaments/f3-host-leaves.jpg)

### F4. A Score Attack settles without the round still being played

A round begun just before midnight can be finished after it, and its score is stored. But the event is settled at the
first look after midnight. The final standings, the prize and the Joules miss that round, while the page still counts it.

- **Reproduce:** start the last round 20 seconds before midnight and answer it after. Part: `score-attack`.
- **Seen:** the page says Eli is 1st on 800. The final standings have Eli 2nd on 600, and the 300 coins went to Ada on 700.
  In the scripted run the late finisher also got 0 Joules where the others got 150.

- **Fixed:** the event waits while a round begun before midnight can still be answered, then settles once with it in. Each
  round's own clock ends the wait, so it is minutes at most. The Arena already waits for its last duels this way.

![Eli shown 1st on 800, after the prize went to Ada](daily-tournaments/f4-score-attack.jpg)

### F5. The Daily page left open past midnight

The page never notices the day has changed. It stays on yesterday's card at "Closes in 0m". Its "Your results" button
asks the server to start today's Daily, so after midnight it does exactly that.

- **Reproduce:** finish the Daily, leave the page open past midnight, tap Your results.
- **Seen:** 626 points becomes a results page of six new games on 0. The new day's go has been started on the account,
  which also counts as a day played for the streak.

- **Fixed:** the page loads the new day when the old one closes, or as the phone wakes. Your results only reads the Daily
  that was played; it can't start one.

![The Daily page after midnight, then what Your results shows](daily-tournaments/f5-after-midnight.jpg)

### F6. A race in a challenge made from a room goes to the wrong player

In a race (Hover, Apex, Grappler and five more) the earlier finish wins the round. When a room's rounds are sent on as a
challenge, the finish times of the players in the room are dropped on the way to the later player's phone. That phone then
puts its own player first, whatever the times. Level scores aren't split by time either.

- **Reproduce:** Kit finishes Hover at 20 s in a room and sends the challenge; May finishes at 45 s.
  Part: `challenge: made from a room`.
- **Seen:** May's phone says "Round won" for May. The scores shown are right; only the order is wrong.

- **Fixed:** the finish time travels with the score, only once the player's own round is over.

![May's phone gives May the race Kit won](daily-tournaments/f6-race-order.jpg)

### F7. A part-played challenge whose game has been retired

The server is right to refuse a retired game, and the link says the challenge has ended. But a player part way through
can't finish and can't get a result: the server answers "Finish your rounds first" for the rest of the week. The screen
then falls back to the page meant for the challenge's maker.

- **Reproduce:** play round 1 of 3, retire the game in round 3, open the link again. Part: `challenge: one game`.
- **Seen:** the friend who was sent the challenge reads "Your challenge … Now send it to a friend".
- **Also:** every friend who finishes an ordinary challenge sees that page for a moment before the comparison loads.
- **Fixed:** once it is closed, everyone who played gets the comparison on the rounds they did play, and its dead link is no
  longer offered. A friend waits on a loading screen, never on the maker's page. If the comparison can't be loaded it says
  so, with Try again.

![What the friend sees](daily-tournaments/f7-retired-game.jpg)

### F8. A Daily cut short by midnight

The server handles this properly: the round in play is stored, the next can't start, and the total and streak stand for
the day it began. On screen, the games never reached read 0 with no word that the day closed, and opening one says
"Loading" for ever. Read in the code, not photographed: on a run whose last round ends after midnight, the Share button
puts the new day's date on yesterday's result.

- **Reproduce:** play two of six rounds, let midnight pass, open a game that wasn't played.

- **Fixed:** it reads "Closed at midnight", an unplayed game opens to "Not played", and the Share date is the Daily's own.

![Integer Pyramid was never played, and never loads](daily-tournaments/f8-run-across-midnight.jpg)

### F9. A run that was never sent counts as a broken run

If an arcade round ends and the phone has sent nothing of it, the server replays an empty log, finds it doesn't match and
flags it. In a tournament a flagged player is "under review": no place, no prize, no Joules, and a duel goes to the
opponent. 47 games do this. Six Sports games don't, because Joe made an empty run a plain 0 for them on 15 November.

A phone sends its run so far twice a second, so this takes a phone that froze or closed in the first half second of a
game. It is rare, and it is a scoring rule, so it waited for Joe.

- **Reproduce:** send an empty answer to any round of a Strategy Day.
- **Also:** the player's own result on that round can't be sent as a friend challenge ("That result can't be turned into
  a challenge."). It is why `server-functions-check` fails now and then: it sends empty runs in rooms dealt at random, so
  it fails whenever the round it shares is one of these 47 games (2 of 12 runs on the untouched batch).
- **Fixed (Joe, 25 December 2026):** in every game on the arcade engine a round sent with no run is a plain 0, as in the
  six Sports games since 15 November. It isn't under review, isn't a win or a finish, and can never score. That last part
  needed its own rule: with nobody playing, 8 games win and 6 finish by themselves, and two retired ones even score.
  Downhill rolls over the line on its own, so an empty round would have placed above a player who fell short.
- **New rounds only:** the rule is a stamp dealt with the round (`noRunZero`, `src/lib/duel/noRun.ts`). Rounds dealt
  before it are graded as they were, and nothing stored is regraded. Practice bests and recorded runs carry on.
- **Never an opponent:** a round nobody played is never used as a recorded opponent in rated play, as before.
- **Still caught:** a claim, an end tick, a checkpoint or an input makes it a run, judged exactly as before.
- **Proof:** `no-run-check` (every game, every level), and `daily-tournaments-play-check` plays a whole Score Attack day
  where two players send nothing and keep their places on 0, and a third claims points with no run and is under review.

![A player who sent nothing](daily-tournaments/f9-under-review.jpg)

### F10. Smaller points

- A duel won 2–0 goes on to a third game when both players tap Continue. It is the rated audit's F1 and is fixed on
  `claude/rated-audit-dec24` for Arena duels too, so it isn't fixed again here.
- The Score Attack page said "1st of 3 so far" even after the event had finished. The "so far" is dropped then (fixed).

## After the fixes

Word Thief with its letters; Ali named the winner, then back at the Arena; Bea still playing after the host left; the
Score Attack settled with Eli's last round in.

![After: F1, F2, F2, F3, F4](daily-tournaments/after-1.jpg)

The Daily page after midnight; the race with its real winner; the retired game's challenge; the Daily cut short.

![After: F5, F6, F7, F8](daily-tournaments/after-2.jpg)

## Checks

Run on this branch, by name. The full suite was not run. No check line, limit or threshold needed changing.

**New:** `daily-tournaments-play-check` (4 parts), each part 10 of 10. Part 2 first failed 4 runs in 10 on a line of its own
that couldn't read a drawn duel; that was put right, and it then passed 10 of 10.

**New with F9:** `no-run-check` (66 games at 4 levels, about 15 s), 10 of 10. `daily-tournaments-play-check` part 2 has a
new section for it, and is 10 of 10 again; parts 1, 3 and 4 pass. `server-functions-check`, which failed now and then
because of F9, is 10 of 10.

**Pass:** tournaments-check, tournament-events-check, tournament-events-server-check, tournaments-screens-check,
tournament-plates-check, tournament-art-check, daily-check, daily-colour-check, challenge-check,
practice-challenge-fit-check, leaderboards-daily-around-check, leaderboards-daily-around-ui-check,
leaderboards-daily-fit-check, dropout-finish-check, place-rule-check, wordthief-check, room-host-away-check,
room-continue-check, room-late-run-check, room-send-check, reliability-async-check, reliability-rooms-check,
public-ids-check, security-rooms-check, security-fixes-check, server-input-check, net-request-check,
analytics-events-check, share-check, nav-check, home-today-check, compete-strip-check, app-moments-check, tv-check,
brand-copy-check, no-side-effect-imports-check, design-lint-check, ci-shards-check, and no-wrap-check on the Daily,
Score Attack and Arena screens (101 draws).

**Fail, and the untouched batch fails the same way:**

| Check | What fails |
|---|---|
| theme-check | `thief.css` still uses `--th-rail`. The 79 Daily, Score Attack and Arena draws all pass |
| celebrations-check | `reveal150`: the stored markup differs |
| room-extras-check | the ping overlaps the play area (Box Six, Double Take) |
| moments-decisions-check | N176, `AsyncRun.tsx` `runOver` |
| security-hardening-check | 6, three files read a window stand-in directly |
| journeys-fixes-check | the offline page reloads when the signal returns |
| economy-neutral-check | 4 lines |
| practice-challenges-check | 2 lines (`sudoku.speed`, `target.countdown`); seen before any change here |
| safe-area-screens-check | the goal line's place in the room header (Box Six, Don't Break the Chain) |

F9 reaches every arcade game's grade, so the arcade, rated, room and Practice checks that read the grader were run too
(named in PR #939). These fail, with the same lines on the untouched batch: round-engine-parity-check, deal-identity-check
(part 4, "16 whole rooms"), wavefront-expand-check, wavefront-phone-check, wavefront-wide-check,
room-practice-parity-check, scoring-rev3-check, overcharge-o3-check, overcharge-o4-check, presentation-geometry-check,
expansion-e2-check, hover-ladder-check, ink-v11-check, burst-small-check, cards-board-overhaul-check, cards-check and
cross-rev11-check.
