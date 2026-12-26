# The live server audit: what was fixed, 26 December 2026

The audit is `docs/audit-dec26/live-server.md` on branch `codex/live-audit-dec26`. This is what was done about each finding, on
`claude/live-consolidation-dec26`. **Everything is still switched off, nothing is deployed, and nothing here has been tested on a phone.**

"Before" is the new check run on the joined code before the fixes (commit `3bcca8279`): how many of its lines failed. Every new check then
passed ten times out of ten (`scripts/repeat-check.ts`).

| Check | Findings | Failed before | Now |
|---|---|---|---|
| `live-attempt-check` | 1, 2, 3, 9 | 43 of 45 | passes |
| `live-silence-check` | 4 | 11 of 36 | passes |
| `live-wake-check` | 5 | 11 of 16 | passes |
| `live-log-check` | 6, 16, part of 14 | 20 of 34 | passes |
| `live-secret-check` | 7 | 17 of 27 | passes |
| `live-legal-check` | 8 | 8 of 13 | passes |
| `live-verdict-check` | 10 | 21 of 57 | passes |
| `live-show-line-check` | 12, 13 | 25 of 28 | passes |
| `live-gate-check` | 11, 14, 15, 17 | 18 of 48 | passes |
| `live-rules-check` | Joe's seven rules | see that section | passes |

## What is not finished

- **No live game can be played in the app yet.** Finding 11 has two halves. The connection, the gate and the way back are built and
  checked. The players' screens, the joint replay and the TV's view of a shared match are not: each is a design of its own that needs a
  mockup signed off. Until then the gate's list of games with a screen is empty, so nothing can be dealt, whatever is switched on.
- **No latency envelope** (part of 8). The audit suggests offering unranked play when a line is too slow. The limit has to be measured on
  real phones, and whether a slow player loses the choice of ranked is Joe's rule.

## Must fix

### 1. The room could close before its match

A live round now has one stored attempt (`live_attempts`), opened as the round's play opens, with a deadline to arrive and a deadline to
end. The room, and a rated match's look at who has left, wait for its decision. If none can come (nobody arrived, no answer from the live
server, a result that couldn't be stored) the app ends the round without one.
Code: `src/lib/live/attempt/`, `duel.functions.ts`, `rated.server.ts`, migration `20261226120000_live_attempts.sql`.

### 2. A duplicate wasn't proof of the same match

The decision, all the players' rows and the room's move to its reveal are one database transaction (`settle_live_attempt`). The same result
again gets the same receipt. A different one changes nothing and is kept in `live_quarantine`.

### 3. The live server could throw away its only evidence

A match is erased only after the app's signed receipt for that exact record. Calls have a 15 second limit and repeat with growing gaps, to
once an hour, for as long as it takes. No match opens without the app's address and the secret. A phone is told "pending" until the
app's word comes, so nobody is told they won something that wasn't stored.

### 4. Silence could win

Each player's ten seconds are their own, counted from when they were last heard. They run out at that moment, whoever speaks next and
however late the alarm is, and nothing is played past it. An open socket that says nothing no longer counts as a player.
Ten seconds away forfeits, as before. What happens when both have gone is Joe's rule 1, below.
One side effect: when one player's time has run out and the other has been quiet for 3 to 10 seconds, the match stands still until they
speak or reach their own ten seconds.

### 5. Sleep and restarts lost play

Inputs, arrivals and waits are stored before a phone is told they were taken. Phones number their inputs, so one sent twice counts once. A
wait ends when it was going to, however often the server is put to sleep.

### 6 and 16. More play than a record could hold, and one row for a whole match

One live format for inputs, sized for the longest legal match, with one limit used to accept, store and replay. Storage is a small state row
and the inputs in pieces, so no row comes near 2 MB. The longest and busiest legal match of every game is played, stored, reloaded and
replayed. Old records still read.

### 7. Inputs were shown before they were final

A rival's input is sent only once it can't be answered in time, and nothing of an opener is sent until both have played: not in a frame, a
restart, a preview or a clock.
**Where the audit's fix wasn't followed:** it asks for this in every game. In Hundred Metres one lane can't affect another, so hiding inputs
would only make rivals look jerky. That game says so (`apart`) and shows them at once.
The cost: a rival's paddle in Rally and Puck Rush is drawn up to about 150 ms later than before. Try this on two phones.

### 8. A phone's clock could change legal play

Inputs from before the match opens, from another turn, from the wrong player or from before a runner's entry are refused, and refused the
same way in the match, the record and on the phone. Swapping which player has the slow line no longer changes what the same play is worth.

### 9. Players and rules were worked out again and again

The attempt fixes the players, their seats, the decider, "must have a winner", the level and the deadlines once. Every ticket and the result
must match it exactly.

### 10. Different screens could name different winners

A live match's own result now decides the round everywhere: standings, the draft's early end, the clinch, rated history and header,
tournaments, the pips and the event feed. A live draw with unequal scores is a draw everywhere that counts games.
In a placing-rule draft the points a game pays out still come first, so that rule is as on the batch.
Code: `roundRank.ts`, `matchmaking.ts`, `draft.server.ts`, migration `20261226121000_event_feed_live.sql`.

### 11. The gates didn't complete the player's journey

- **One connection a player** (`src/lib/live/match/line.ts`): comes back by itself, gets a new ticket when its own has run out, goes quiet out of
  sight, gives way to the player's newer screen, and waits for the app's word at the end. It is run against the real match host on a
  simulated network. That caught a fault while it was being written: a reconnect that got no answer waited 8 seconds of the player's ten. It
  is 2.5 now.
- **A gate before dealing** (`match/gate.ts`): switches, live server, game version, a screen for it, the number of players, and every phone.
- **A gentle way back**: the live server's `"drain"` plays what was dealt and tells the app to deal no more. `live-field-worker-check` stops the
  server mid-match, starts it again on "drain", and the match finishes.

## Should fix

- **12. Two screens fighting.** A replaced screen stays down until its player returns to it. A TV is shown nothing until its own code has been
  checked, and a bad code ends only that TV. A phone's ticket lasts 5 minutes, not 12 hours, and is no good once somebody else has the seat.
- **13. TV information.** Nobody can join the race ghosts in a room's last round now, in any room (migration `20261226122000_race_ghosts_last_round.sql`);
  the app never did, so no player sees a difference. Updates carry the game, round and moment, and late or old ones are dropped. The last score always arrives. Old
  scores are cleared by a timer. Nothing live is shown past the round's end. In a shared match the TV takes the score from the match, never
  from a phone. In other rounds a live score is still what the phone reports, as on the race strip; it decides nothing.
- **14. Rules that moved.** Each live game names the solo version it is made of, and fixed matches of every game at every level are recorded
  (`scripts/fixtures/live-golden.json`). The final state and the winner are checked on replay.
  **A different fix for the level:** the audit wants unsupported levels refused. Joe's rule is that Blockzone and Rally live play Normal at every
  room level, so the round is dealt as Normal instead, and no room names a level the match ignores.
- **15. The busiest second.** Limits on sockets, waiting connections, screens, returns and full resends; an index by seat; one log line in ten
  kept. **Not possible in the code:** a Cloudflare object can't see how far behind a slow screen is, so that has to be measured there.
- **17. The countdown.** One runner alone is told when the race is called off. Two are told when it starts. It is said again if one leaves.

## Switched off, it is the batch

`bun scripts/live-off-compare.ts` puts the same rooms and results through this branch and through `580bb7eef`, and compares the answers
character for character. All the same:

- 262 deals, two seeds of every game;
- 1,500 random rooms: standings, places, points, winners, scenes and 9,000 TV views, with older rounds and both placing rules;
- 1,500 rated matches and rated groups;
- six whole rooms (Total score, both placing rules, Knockout; two to five players) played to the end through the real server functions, with
  the database's rows, the TV and the phones' answers at every step.

What it leaves out: drafts, tournaments and full rated matches, which are covered by the batch's own checks, unchanged. The phone screens
were not compared pixel by pixel. Two extra tables and two changed database functions are there
while off: the event feed's, which adds two empty fields, and the one saying who may join a live topic. That one closes the race ghosts in a
room's last round, on purpose. The app never joins them then, so no player sees a difference.

## The checks run

Run in the cloud session on 26 December, one by one, not as the full suite. No check timed out.

**Pass:** `battery-check`, `beta-recording-check`, `ci-shards-check`, `cups-server-check`, `daily-tournaments-play-check`, `design-lint-check`, `event-feed-check`, `final-hold-check`, `final-round-check`, `follow-check`, `game-catalogue-check`, `ghosts-check`, `live-art-motion-check`, `live-attempt-check`, `live-blockzone-check`, `live-bundle-check`, `live-channel-check`, `live-crowd-check`, `live-crowd-settle-check`, `live-crowd-worker-check`, `live-cueball-check`, `live-curlchamp-check`, `live-feed-check`, `live-field-check`, `live-field-worker-check`, `live-gate-check`, `live-host-check`, `live-judge-check`, `live-legal-check`, `live-log-check`, `live-protocol-check`, `live-puck-rush-check`, `live-rally-check`, `live-reactions-check`, `live-rules-check`, `live-score-publisher-check`, `live-secret-check`, `live-settle-check`, `live-show-app-check`, `live-show-check`, `live-show-line-check`, `live-show-tv-check`, `live-show-worker-check`, `live-silence-check`, `live-sprint-check`, `live-standings-check`, `live-verdict-check`, `live-wake-check`, `live-worker-check`, `migrations-check`, `no-side-effect-imports-check`, `place-rule-check`, `place-seats-check`, `public-ids-check`, `puzzle-score-rev-check`, `rated-broken-log-check`, `rated-honest-log-check`, `rated-matchmaking-check`, `rated-multi-check`, `rated-multi-server-check`, `rated-play-check`, `rated-server-check`, `rated-win-count-check`, `replay-access-check`, `reveal-score-check`, `room-16-check`, `room-draft-check`, `room-formats-check`, `room-late-run-check`, `room-moments-check`, `room-rounds-check`, `room-scoring-check`, `room-scoring-default-check`, `room-start-check`, `room-veto-check`, `rooms-tv-fixes-check`, `score-row-check`, `security-fixes-check`, `security-rooms-check`, `server-input-check`, `server-task-check`, `sound-moments-check`, `storm-check`, `tie-break-check`, `tie-display-check`, `tournament-events-check`, `tournament-events-server-check`, `tournaments-check`, `tournaments-screens-check`, `tv-check`, `tv-connect-check`, `winner-name-fit-check`, and the type checks of the app and of `workers/live`.

**Fail:**

| Check | Why | On the batch without this branch |
|---|---|---|
| `room-settings-check` | Its rounds slider isn't found | Fails the same |
| `room-extras-check` | Eight lines: the ping overlaps the play area in Box Six and Double Take | Fails the same |
| `security-hardening-check` | One line: six modules read a window stand-in directly | Fails the same |
| `server-functions-check` | Two lines, now and then: the random game it deals can't always be made into a challenge. Failed once here, then passed six times out of six | Fails the same way now and then: 2 of 21 runs |

## Changed outside the fixes

- `scripts/live-blockzone-bot.ts`: the scripted player no longer presses on the buzzer's own tick, which the server now refuses.
- `scripts/live-crowd-sim.ts` and `scripts/live-show-sim.ts` follow the new hosts. `live-field-worker-check` gained one line and its restart is on "drain".
- **Two check lines changed, both approved by Joe on 26 December.** No line was removed and no limit loosened.
  1. `live-puck-rush-check`, line 175: the scripted match's seed is 1, not 3. **With seed 1 the match is level, 0–0, when its two seconds run
     out**, so the drawn decider is tested again: it plays on and is won 1–0 by a goal at tick 426. With seed 3 somebody had scored by then and
     it ended on time, at tick 120. Both were read from the stored records, replayed to tick 120.
  2. `live-show-app-check`, line 190: `race-ghosts-…:3` is now `race-ghosts-…:2` in the list of answers that must not change. A line was added:
     in five kinds of room, a player still playing, one who has finished, somebody not in the room and the TV can neither read nor send
     on `race-ghosts-…:3`, where both players could before. It fails without the new migration.

## Joe's seven rules

Joe answered the audit's seven questions on 26 December 2026. They hold for new rounds only: a live round dealt from now on carries
`rules: 1` in its stamp, and so in its terms, its tickets and its record (`src/lib/live/match/rules.ts`). A round without it ends and replays
as it did. The live server applies them, and the app checks them again before it stores anything. `live-rules-check` proves all seven, on the
real match code and in rooms on a local database.

| | Joe's answer | How it is built |
|---|---|---|
| 1 | Both players silent: no result, unless one had already won enough to decide the match | The round ends with nothing scored. A match won before their time ran out was over, and stands. So does a lead nobody could still catch: Curl Champ says when that is (its last end, more points ahead than the other side has stones left). In the other games either side can still win until the match is over. A room's race stands once somebody is home. |
| 2 | A connected player who never plays can't win a ranked match on play, only when the rival never came | "Never plays" is no input at all taken by the server. If such a player comes out ahead, or the rival plays and then leaves, the round has no result. Before this, two players who never touched ranked Rally still produced a winner, 5–4. |
| 3 | A ranked no-show loses to whoever came, and counts as leaving. Neither came, or the server is down: nobody scores, nobody is marked | The live server names who never came, and the app marks them as if they had pressed Leave at that moment, once. The usual twenty seconds follow, so a two-player match is then lost. In a ranked race the one who came used to get nothing: now they run after the full 15 second wait, and win. |
| 4 | A live winner on 0 points earns no placing points | Already so. Now checked. |
| 5 | Must have a winner, ends level: store a draw, then the usual tie-breaks | Already so. Now checked on a ranked Curl Champ match level to the end. |
| 6 | A knockout's drawn live round sends the lower score out, then the usual tie-breaks | Already so. Now checked: the lower score, then more time used, then the room's own draw. |
| 7 | Two runners are enough for a ranked race | Already so. Now checked with two of sixteen, through to their stored results. |

With rules 1 and 2 taken out, 10 of the check's 62 lines fail; without the leaving mark, 5; without the lone runner, 3.

**Worth knowing:**

- A pair's no-show is whoever isn't there when the 15 second wait ends. Coming in after that is too late: the match is over, and they still
  count as having left. In a race, somebody who comes after the start just loses the race and isn't marked.
- A tournament's match is not a ranked one here, as before: a no-show there still leaves the round without a result.
- **The ranked rule for both players vanishing isn't on this branch.** Rule 1 covers the live round. After it, the ranked match itself still
  goes by the batch's rule: with everybody gone, whoever was seen last wins. That fix belongs to the ranked economy work
  (`claude/ranked-economy-fixes-dec26`, not pushed yet), so the two must be joined before live ranked play is switched on.

## Only real Cloudflare and two phones can prove

- The deploy, route, secret, clocks and the call back to the app; sleep, restarts and a deploy in the middle of a match.
- An answer from the app lost after it was stored: one decision, one set of results, one rating change.
- Two phones on different networks: Wi-Fi to mobile data and back, delay and jitter, locking, backgrounding, closing and reopening in the
  countdown, in play and at the end. Do both phones show the same shots, saves and finish?
- How Rally and Puck Rush feel with the rival drawn up to 150 ms later.
- A full 16-player race with a TV: late arrivals, a slow TV, everybody reconnecting at once, a new TV code, each last-round setting, and each
  sound once.
- Delay, memory, row sizes, alarm lateness and the bill, for the longest matches and for abandoned rooms.
- That "drain" empties real matches and old records read the same after a rollback.
