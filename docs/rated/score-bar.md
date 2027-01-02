# The duel score bar

Signed 13 Dec 2026 (wave-1-galleries round 3), built 2 Jan 2027, and made slim the same day on Joe's word: a game is never smaller
or laid out differently in Ranked than in Practice, because a player practises on one and is rated on the other. So the bar is
**52 px, the live header's own height, in every state and on every phone**. A ranked 1v1's header on phones and tablets, one row:

- both players, each with their avatar, name and score for this game (yours gold);
- between them the games won so far (a dot a game), the gap ("+8", "−6", "Level") and a 6 px gap bar in the two players' colours,
  split by their scores, with a white mark at the middle;
- the round's timer as a 4 px line along the foot, in the timer's own colours, and the 44 px game menu at the right.

**Why not the signed 120 px bar on a tall phone**: it was to be used where it fits above the game. Measured in Practice on 2 Jan
2027, with every ranked game on eight phone sizes from 375 x 667 to 440 x 956, it fits nowhere: a game takes all the height a taller phone has, and the most that
was free above one was 38 px (Swapword), where the signed bar needs 68 more than the header.

**An event** slides over the row and away in 2.6 s, one at a time, the newest: yours from the left, theirs from the right. It never
covers the timer, the menu or the game. Lead changes, finishes and the games' own lines come from the event ticker's tracker
(`docs/live/ticker.md`), so the same things are never told; your combo's word is said here in place of the callout over the game.
Overcharge slides over once as it opens, then "×2 · 8s" counts down where the dots are. In a race the seconds between you stand in
place of the points: "2.1 s behind", "2.1 s ahead". Reduce Motion: the event is there, then gone, and nothing slides.

**The hidden finish**: in a game's last fifth their score reads "?", the gap "Hidden", the gap bar empties and nothing of theirs is
said.

A computer keeps its side panel (`RatedRoomScore`), and rooms, Practice and the Daily keep the live header.

`scripts/duel-bar-room-check.ts` opens every ranked game on one board in Practice and in Ranked, at five phone sizes, and fails if the
play area, the board, a picture or a control differs by more than half a pixel. `--report` prints the sizes.

`src/components/rated/DuelScoreBar.tsx`, `src/polish-layout/duel-bar.css`; figures `useRoomScores` (`RatedFrameScore.tsx`); `GameLayout`'s `bar`.
