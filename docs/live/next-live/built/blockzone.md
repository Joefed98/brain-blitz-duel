# Live Blockzone as built

Sheets: [390 × 844](blockzone-390.webp) (with the TV) and [375 × 667](blockzone-375.webp). Left, the picture drawn in December; right, the built screen. The rules are in [docs/live/games/blockzone.md](../../games/blockzone.md).

**How late the rival is drawn.** Measured on simulated lines by `live-blockzone-feel-check`, from a move on their phone to it on yours:

| Line, there and back | In the middle | At most | A hit is on your walls for at least |
| --- | --- | --- | --- |
| 20 ms | 0.38 s | 0.41 s | 2.60 s |
| 40 ms | 0.39 s | 0.42 s | 2.67 s |
| 80 ms | 0.42 s | 0.44 s | 2.62 s |
| 150 ms | 0.45 s | 0.47 s | 2.52 s |
| 60 ms with stalls | 0.42 s | 0.55 s | 2.63 s |

Your own well answers at once: nothing of it waits for the server. The delay shows only in the rival's small well. It is hidden by holding that well still when news is late, never guessing, so nothing of theirs is taken back. A hit counts three seconds from the clear itself, so the line's time comes out of the warning.

## Every difference from the December pictures

All of them, at both sizes:

1. **Joe's rule changes the play.** The pictures have rows land as they please; here they wait three seconds on the walls, land after a piece locks, four at most at once.
2. **The header has both wells in small** (26 × 45 px), not a tube for each stack's height. It answers "what is the rival doing" and not only "how high". The clock stands between them, and a full well's frame turns red as the tube did.
3. **The walls say how many and how soon.** The height lit is the rows coming, one notch a row, and each drains over its three seconds. The pictures had the same strip at the foot, unlit by time.
4. **A word for the moment rows are sent at you:** "2 coming, from Marlowe", then "2 rows in 3, Clear 2 to cancel". "Clear to cancel" in the picture became "Clear 2 to cancel", because one row takes nothing off.
5. **A streak is said:** "Streak, Clear again: +1".
6. **Small squares fly** from a clear to the rival's small well, and down your walls when a hit arrives.
7. **A rival's well nearly full** is said in words ("Nearly full, Marlowe's well").
8. **A full well stops the match at once,** so "Marlowe's well is full" stands over the well for its last moment, where the picture had "Full" beside the next pieces and play going on.
9. **Your own full well** is greyed and says "Your well is full".
10. **Waiting** shows the first piece and where it would land in the unlit well.
11. **The menu** is the app's own three upright dots.
12. **The result** says "Round 1 of 3" (a friendly room) where the picture had "Rated, game 1 of 3"; its two lower boxes are "Rows sent" with both totals, and "Points this round". The button under the replay is the room's own "Round results".
13. **The replay** has each well's next pieces over it, where it has them in play, and "One well" shows either player's well at full size. The picture's share button is not there: a live match has nothing to share yet.
14. **The TV:** an arrow and a number between the wells in the sender's colour, where the picture had chevrons. Next pieces are at each well's right. The wells stand in the same frame live Rally has. The line under them says what was sent, cancelled, landed, who leads, and who is quiet.
15. **The TV's result** gives the points ("108–59") where the picture had "Full well"; the line under it says whose well filled up and when.

At 375 × 667 only:

16. The next pieces and the held one stand at the well's right, as in Practice at that size. The December pictures were drawn at 390 × 844 only.
17. The words stand in that column and are shorter: "1 off, 2 to come", "2 rows, in 3".

Two players level at 200 points each: the lower stack wins, the result says so, and both are stored as 200, the most a round can give.
