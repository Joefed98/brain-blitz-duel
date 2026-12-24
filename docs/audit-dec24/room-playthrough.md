# Whole-room playthrough, 24 Dec 2026

Whole rooms played by scripted players on the gameplay batch (`claude/gameplay-batch-dec22` at `70772f0c6`), before any fix.
Production build, the real server functions, a throwaway PostgreSQL 16 with every migration, Chromium at 390×844. The database,
Realtime and sign-in are local stand-ins, so real network delay is not in these timings. No phone was used.

| Room | Code | Scoring | Games played | What went on |
|---|---|---|---|---|
| 2 | 6T9M | Placings | Topsy-Turvy, Kakuro, Landing Lights, Safe Cracker, Roundabout, Ascend | Bo closes the tab in round 2, returns in round 3, reloads in round 4; a late joiner in round 2 |
| 4 | 8A6A | Total | Rummy Rush, Pull!, Outpost, Rally, Roofbound, Ringer | Theo closes the tab in round 3, returns on its results, reloads in round 5; Never Ned never answers; late joiner in round 4 |
| 8 | NZN7 | Placings | Matchmaker, Free Cell, Rainbow Bridge, Moon Climb, Forage, Integer Pyramid | Lee leaves in round 3; Dee drops out in round 2, back in round 4; Omar reloads in round 2, closes in round 4, returns in round 5; Never Ned never answers; late joiner in round 3; Play again |
| 16 | | Placings | | **Still playing when this was first pushed; added below when done** |

In room 4 a fault in the test script (not the app) made most puzzle answers wrong, so its scores are low. The other rooms
ran after that was put right.

## Findings, worst first

### 1. The phone goes back to the screen before (fixing)

After Continue, a phone can go back to the screen it just left, stay there about 3 s while the room and the TV move on, and count
the scores up again. It happened in every room: 2 players (3 times), 4 players (3 times), 8 players (once). At worst a player
sees round results through the whole of the standings, or loses the round title.

![Standings, Round 5, standings again](room-playthrough/1-old-screen-comes-back.jpg)
![The TV meanwhile](room-playthrough/1-tv-meanwhile.jpg)

Cause: Continue re-reads the room (`useDuel.ts` `load`). If the last player's Continue moves the room on while that read is on its
way, the new screen arrives first and the older read then overwrites it. It rights itself at the next change of screen. The same
read runs on reconnecting and on coming back to the app.

### 2. Two players: the final screen gives the loser "1st" for the last round (fixing)

Ali scored 200 in the last round and Bo 0, and Bo's row reads "1st +0". The points and totals are right; the place is wrong. It
happens at the end of every two-player Placings room whose last round isn't a draw, and Placings is now the default.

![1st +0](room-playthrough/2-last-round-place.jpg)

Cause: `FinalResult.tsx` never passes the place on, and a missing place prints as 1st.

### 3. "Play of the game" sticks on its first frame when it is a puzzle (fixing)

It stays at "word 0 / 14" for as long as the final screen is open, and never closes itself. An arcade play of the game runs and
closes as it should (room 4).

![Word 0 of 14](room-playthrough/3-play-of-the-game-never-starts.jpg)

Cause: `PlayOfTheGame.tsx` makes a new plan every time the screen redraws, several times a second, which starts its timers over.

### 4. The TV's round scores leave out anyone who sent no answer (fixing)

The phones list every player in the room, with 0 and "No answer". The TV's "Round 3 scores" lists five of seven, and all seven are
back a moment later in its standings. Seen in every room.

![Five rows, then seven](room-playthrough/4-tv-leaves-players-out.jpg)

Cause: `tvRoundScores` (`tv.server.ts`) builds its rows from stored answers only.

### 5. Topsy-Turvy's replay has no board (fixing)

On the round results the time-lapse shows its counter and labels round an empty space. The player's own reveal is fine.

![Board on the reveal, none in the replay](room-playthrough/5-topsy-replay-has-no-board.jpg)

Cause: the new tray draws only once the answer reveal has measured its stage, and a replay panel has no stage.
`replay-board-check` misses it because its stored Topsy-Turvy rounds are from before the new tray.

### 6. The "finished" strip covers the live standings' first line (fixing)

If somebody finishes as your standings come up, "Fast Freya finished" lies over "You finished on 200" for a few seconds.

![Strip over the line](room-playthrough/6-finished-strip.jpg)

## For Joe to decide (rules or wording, left alone)

### 7. When someone leaves, everyone's earlier Placings points change

After round 2 Zara was 5th on 10 points. Lee left in round 3. The next standings gave Zara "4th +4", a total of 18 and "Down 3
places". Earlier rounds are placed again without the leaver, so totals jump by more than the round gave. Going from 9 players to 8,
or 5 to 4, also swaps the points table for a smaller one, so a total can fall. The code does this on purpose
(room-scoring-check: "one left: 15 listed, ranked among themselves").

![10 points, then 18](room-playthrough/7-points-after-a-leave.jpg)

### 8. "1 point behind 4th" above "Level on 10 points"

Left picture above. The 1 point is the total score that split the tie, but it reads as a placings point.

### 9. "7th–7th in the full results"

The winner scene's line under the first six rows, in a room of exactly seven.

![7th–7th](room-playthrough/9-7th-7th.jpg)

### 10. Not answering still earns Placings points

Players level on 0 share a place, and its points. Never Ned never played and finished on 17 points. In a two-player room a round
where both score 0 gives each "1st +1".

## What held up

- **Stored scores.** Every round's scores, places, placings points, ties, totals and the winner were worked out again from the
  stored results and compared with the phone's round results and standings and the TV. Apart from 2 and 4 they agree, on both
  scorings.
- **Same content.** What each player was dealt was compared in every round of all three rooms: no difference.
- **Late joiners** see "This game's already started" during a game, and got into room 8's second game.
- **Returners** came back to the right round every time: a reload mid-round, a closed tab returning in a later round's
  countdown, play or results.
- **Nothing waited for ever.** Rounds closed on time with players missing; no page or server errors.
- **Finish and box** played once each: the finish, then the box for about 6 s while others play, or about 2.5 s when the round is
  closing, then the reveal. None was cut short or shown twice.
- **The TV** changed with the room, up to about 2 s behind when everyone taps Continue early (it asks every 2 s, by design).

Play again in the two-player room is not covered yet: Rematch is an offer the other player must accept and the script didn't. The
offer cleared itself after 15 s as it should.

## Playing it again

```
bun scripts/room-playthrough/stage.ts --state=<file>                           # database, server, stand-ins (needs a build)
bun scripts/room-playthrough/run.ts <2|4|8|16> --stage=<file> --out=<folder>   # one room, about 12 to 15 minutes
```

`rooms.ts` holds who is in each room and what they do. These are tools, not checks.
