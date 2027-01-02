# The duel score bar

Signed 13 Dec 2026 (wave-1-galleries round 3, "B's bar with the sided line over round 2's 30 px slot, always reserved"), built
2 Jan 2027. A ranked 1v1's header on phones and tablets, in the live header's place:

- both players, each with their avatar, name and score for this game (yours gold), "Game 2 of 3" and the series' dots between them;
- a 12 px gap bar in the two players' colours, split by their scores, with a white mark at the middle;
- the round's timer as a 4 px line, in the timer's own colours;
- one 30 px event line that is always there, so the game under it never moves and nothing is drawn over it.

**The event line** says one thing at a time, the newest: yours from the left, theirs from the right, for 2.6 s. Lead changes, finishes
and the games' own lines come from the event ticker's tracker (`docs/live/ticker.md`), so the same things are never told; your combo's
word stands here in place of the callout over the game. Overcharge holds the line while it lasts. In a race the seconds between you
stand there when nothing else does.

**The hidden finish**: in a game's last fifth their score reads "?", the gap bar empties and nothing of theirs is said.

The game menu keeps its 44 px button at the right; the signed picture drew none, and it is the only way to sound, help and leaving.
A computer keeps its side panel (`RatedRoomScore`), and rooms, Practice and the Daily keep the live header.

The bar is 118 px tall against the live header's 52, so a game that fills the phone is drawn smaller:
`scripts/duel-bar-room-check.ts --report` prints each ranked game's size under both, and the check proves no 44 px target drops below 44.

`src/components/rated/DuelScoreBar.tsx`, `src/polish-layout/duel-bar.css`; figures `useRoomScores` (`RatedFrameScore.tsx`); `GameLayout`'s `bar`.
