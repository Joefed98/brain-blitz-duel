# Whole-room playthrough, 24 Dec 2026

Whole rooms played by scripted players on the gameplay batch (`claude/gameplay-batch-dec22` at `70772f0c6`), before any fix.
Production build, the real server functions, a throwaway PostgreSQL 16 with every migration, Chromium at 390×844. The database,
Realtime and sign-in are local stand-ins, so real network delay is not in these timings. No phone was used.

| Room | Code | Scoring | Games played | What went on |
|---|---|---|---|---|
| 2 | 6T9M | Placings | Topsy-Turvy, Kakuro, Landing Lights, Safe Cracker, Roundabout, Ascend | Bo closes the tab in round 2, returns in round 3, reloads in round 4; a late joiner in round 2 |
| 4 | 8A6A | Total | Rummy Rush, Pull!, Outpost, Rally, Roofbound, Ringer | Theo closes the tab in round 3, returns on its results, reloads in round 5; Never Ned never answers; late joiner in round 4 |
| 8 | NZN7 | Placings | Matchmaker, Free Cell, Rainbow Bridge, Moon Climb, Forage, Integer Pyramid | Lee leaves in round 3; Dee drops out in round 2, back in round 4; Omar reloads in round 2, closes in round 4, returns in round 5; Never Ned never answers; late joiner in round 3; Play again |
| 16 | D4XW | Placings | Iron Wall, Curl Champ, Mahjong Solitaire, Heave, Spacewalk, Checkout | Lee leaves in round 2, Lou in round 5; Dee and Dan drop out and return; Priya reloads in round 1, closes in round 5, returns in round 6; two players never answer; late joiner in round 2 |

In room 4 a fault in the test script (not the app) made most puzzle answers wrong, so its scores are low. The other rooms
ran after that was put right.

Two things in these runs were the test's doing, not the app's. The test machine ran out of memory twice, which froze every screen
in the rooms then playing for up to two minutes. And in the 16-player room both followed phones ended on "That one's on us" in
Checkout: the script had sent a winning answer without throwing any darts, which no player can do. Thrown on the board for
real, Checkout finishes as it should (checked alone, and in the 16-player re-run). In one re-run both phones drew the first round's title up to 5 s late, while two
rooms were loading at once.

## Findings, worst first

### 1. The phone goes back to the screen before (fixed)

After Continue, a phone can go back to the screen it just left, stay there about 3 s while the room and the TV move on, and count
the scores up again. It happened in every room: 2 players (3 times), 4 players (3 times), 8 players (once), 16 players (once). At worst a player
sees round results through the whole of the standings, or loses the round title.

![Standings, Round 5, standings again](room-playthrough/1-old-screen-comes-back.jpg)
![The TV meanwhile](room-playthrough/1-tv-meanwhile.jpg)

Cause: Continue re-reads the room (`useDuel.ts` `load`). If the last player's Continue moves the room on while that read is on its
way, the new screen arrives first and the older read then overwrites it. It rights itself at the next change of screen. The same
read runs on reconnecting and on coming back to the app.

### 2. Two players: the final screen gives the loser "1st" for the last round (fixed)

Ali scored 200 in the last round and Bo 0, and Bo's row reads "1st +0". The points and totals are right; the place is wrong. It
happens at the end of every two-player Placings room whose last round isn't a draw, and Placings is now the default.

![1st +0](room-playthrough/2-last-round-place.jpg)

Cause: `FinalResult.tsx` never passes the place on, and a missing place prints as 1st.

### 2b. Two players, one leaves: the standings say "All square", and name one player twice (fixed)

Found in the re-run. Ali won round 1 by 200 to 0 and Bo left. The banner says "You 1 pt, Bo 0 pts"; the standings under it say
"All square" and "1 placing points each", Ali on both sides. This stays wrong for the rest of the game. The header and the round
results also call Bo "Opponent". The final screen is right.

![Opponent, then All square](room-playthrough/2b-all-square-after-a-leave.jpg)

Cause: the standings drop anyone who has left, and the head to head then compares the one player with themselves.

### 3. "Play of the game" sticks on its first frame when it is a puzzle (fixed)

It stays at "word 0 / 14" for as long as the final screen is open, and never closes itself. An arcade play of the game runs and
closes as it should (room 4).

![Word 0 of 14](room-playthrough/3-play-of-the-game-never-starts.jpg)

Cause: `PlayOfTheGame.tsx` makes a new plan every time the screen redraws, several times a second, which starts its timers over.

### 4. The TV's round scores leave out anyone who sent no answer (fixed)

The phones list every player in the room, with 0 and "No answer". The TV's "Round 3 scores" lists five of seven, and all seven are
back a moment later in its standings. In the room of 16 it lists 13. Seen in every room.

![Five rows, then seven](room-playthrough/4-tv-leaves-players-out.jpg)
![Thirteen rows, then sixteen](room-playthrough/4-tv-sixteen.jpg)

Cause: `tvRoundScores` (`tv.server.ts`) builds its rows from stored answers only.

### 5. Topsy-Turvy's replay has no board (fixed)

On the round results the time-lapse shows its counter and labels round an empty space. The player's own reveal is fine.

![Board on the reveal, none in the replay](room-playthrough/5-topsy-replay-has-no-board.jpg)

Cause: the new tray draws only once the answer reveal has measured its stage, and a replay panel has no stage.
`replay-board-check` misses it because its stored Topsy-Turvy rounds are from before the new tray.

### 6. The "finished" strip covers the live standings' first line (fixed)

If somebody finishes as your standings come up, "Fast Freya finished" lies over "You finished on 200" for a few seconds.

![Strip over the line](room-playthrough/6-finished-strip.jpg)

## After the fixes

The four rooms were played again on new deals with fixes 1 to 6 and the batch as it then stood; rooms 2 and 4 once more with 2b.

| Finding | Before | After |
|---|---|---|
| 1 | an old screen came back 8 times in 24 rounds | none in 24 rounds |
| 2 | "1st +0" | "2nd +0" (picture below) |
| 2b | "All square", Ali on both sides | "You lead Bo by 1", 1 to 0, both names right (picture below) |
| 3 | stuck on frame 1 for the 15 s watched | plays to its last move, then closes itself (same finished round on the room screen's test harness; also seen running in the room of 16) |
| 4 | 13 of 16 listed | all 16 (picture below) |
| 5 | no board | the board is there and moves (`replay-board-check`, a Topsy-Turvy round as dealt now; no re-run room dealt one) |
| 6 | the strip over the first line | never over them in 45 reads of the live standings, against 6 of 35 before |

![2nd +0](room-playthrough/after-2-last-round-place.jpg)
![You lead Bo by 1](room-playthrough/after-2b-standings.jpg)
![All 16 on the TV](room-playthrough/after-4-tv-sixteen.jpg)
![The board in the replay](room-playthrough/after-5-topsy-replay.jpg)

Fix 1 was played alone in a room of 4 first. The others were played together, not one room per fix.
The two-player game was played on after Bo left, and the final screen (6 to 2) matches the rounds.

## Joe's answers, 25 Dec 2026: findings 7 to 10 (fixed)

For rooms started from now on (`placeRev: 2`). Older rooms are scored exactly as before: 1,500 seeded rooms on each older rule give
the results recorded on the code before the change. Rated matches are not touched. The two wordings (8 and 9) apply to every room.

| Finding | Before | After |
|---|---|---|
| 7. Five players on 10, 7, 5, 4, 3; the leader leaves | the other four drop to 5, 3, 1, 0 | they keep 7, 5, 4, 3 |
| 7. The room of 8, Zara, round 2 to round 3 as Leaver Lee goes | 10, then "4th +4", total 18 | 7, then "3rd +5", total 12 |
| 10. Five players, nobody answers | 10 points each | 0 each, no place |
| 10. Five players score 0, 80, nothing, 0, 40 | 5, 10, 5, 5, 7 | 0, 10, 0, 0, 7; only the two who scored have a place |
| 10. The room of 16's Bonk round, everyone who answered scored 0 | 15 points each | 0 each, no place |
| 10. Never Ned after six rounds of the room of 8 | 17 points | 0 points |
| 8. Level on points, behind on the total score | "1 point behind 4th" over "Level on 10 points" | "Behind 4th on score" over "Level on 10 points" |
| 9. The winner scene in a room of seven | "7th–7th in the full results" | "7th in the full results" |

The rooms of 8 (two games, a player leaving in each) and 16 were built and played again on the finished rule, after the last merge of
the batch. Places, points and totals were worked out again from the stored rows by separate code. The room of 8 matches on the phone
and the TV in every round and on both final screens (first game 37, 28, 28, 22, 20, 14, 0). The room of 16 matches on the TV in rounds
1 to 5 and on the final screen; the test script lost its link to the followed phone in the lobby, so that phone was compared from its
pictures (rounds 1 to 4 and the final screen, all matching). No page or server errors.

The room of 8 was built and played once more after the later merge of the batch (54645ca2c), again two games with a player leaving in
each: every round and both final screens match the stored rows on the phone and the TV (first game 42, 34, 34, 24, 15, 11, 0; second
20, 20, 15, 15, 0, 0, 0). Nobody scored in either game's last round, and it paid nobody.

How it works: a round is placed among everyone who scored in it, whoever has left since, and pays by the table for the number of
players the game started with. So after a leave the later rounds still pay 10, 7, 5, 4, 3 in a room that started with five.

**A score of 0 is the same as no answer** (Joe, 25 Dec 2026, on the limit first reported here: an untouched phone usually sends a real
run that scores 0, and used to share points with others on 0). Nothing tries to detect an untouched phone: a round score of 0 earns no
points and takes no place, played or not, in races and The Storm too. It is part of `placeRev: 2`, which no released room has used.
A room of 16 was played on it. Kit's phone was open and untouched all game, sent six runs of 0 and finished on 0 points.

![A phone open and untouched: 0 points, no place in the round](room-playthrough/after-10-score-of-0.jpg)

### 7. When someone leaves, everyone's earlier Placings points change

Before: after round 2 Zara was 5th on 10 points. Lee left in round 3. The next standings gave Zara "4th +4", a total of 18 and "Down
3 places". Earlier rounds were placed again without the leaver, and going from 9 players to 8, or 5 to 4, also swapped the points
table for a smaller one, so a total could fall.

![Before: 10 points, then 18](room-playthrough/7-points-after-a-leave.jpg)
![After: 7 points, then 12](room-playthrough/after-7-points-stay.jpg)

### 8. "1 point behind 4th" above "Level on 10 points"; 9. "7th–7th in the full results"

Before: left picture above, and the line under the winner scene's first six rows.

![Before: 7th–7th](room-playthrough/9-7th-7th.jpg)
![After: both wordings](room-playthrough/after-8-9-wording.jpg)

### 10. Not answering still earns Placings points

Before: Never Ned never played and finished on 17 points. In the first re-run's room of 16 nobody scored in the last two rounds, and
all 14 players still in got the full 15 points both times.

![After: a round nobody scored in pays nobody, and Never Ned finishes on 0](room-playthrough/after-10-no-answer.jpg)

`scripts/place-seats-check.tsx` holds all four, 10 passes out of 10, and again 10 out of 10 after the rule on 0 was added; without that rule 12 of its
lines fail.

## What held up

- **Stored scores.** Every round's scores, places, placings points, ties, totals and the winner were worked out again from the
  stored results and compared with the phone's round results and standings and the TV. Apart from 2 and 4 they agree, on both
  scorings.
- **Same content.** What each player was dealt was compared in every round of all four rooms: no difference.
- **Late joiners** see "This game's already started" during a game, and got into room 8's second game.
- **Returners** came back to the right round every time: a reload mid-round, a closed tab returning in a later round's
  countdown, play or results.
- **Nothing waited for ever.** Rounds closed on time with players missing; no page or server errors.
- **Finish and box** played once each: the finish, then the box for about 6 s while others play, or about 2.5 s when the round is
  closing, then the reveal. None was cut short or shown twice.
- **The TV** changed with the room, up to about 2 s behind when everyone taps Continue early (it asks every 2 s, by design).
- **Play again.** In a two-player room Rematch is an offer: ignored, it clears after 15 s; accepted, it starts game 2 on both
  phones. In the room of 8 it reopened the lobby and a second game played through.

## Playing it again

```
bun scripts/room-playthrough/stage.ts --state=<file>                           # database, server, stand-ins (needs a build)
bun scripts/room-playthrough/run.ts <2|4|8|16> --stage=<file> --out=<folder>   # one room, about 12 to 15 minutes
```

`rooms.ts` holds who is in each room and what they do. These are tools, not checks.
