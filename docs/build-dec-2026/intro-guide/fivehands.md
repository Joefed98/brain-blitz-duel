# Five Hands (`fivehands`)

Cards & Board · 90 s clock on Normal · Easy, Normal, Hard, Expert · written for `fiveHandsRev` 5 and the signed December look

## 1. How to play

**Goal:** Fill the grid with poker hands, then pick a column.

**Intro line:** Take one of the two cards. Put it in any square.

**Controls**
- Tap one of the two big cards, then an empty square. Or drag it there. The other card is thrown away.
- When the grid is full, tap a column to add its hand to your score.
- Tap Poker hands to see every hand and its points.

**Score well**
- Each card counts in a row and a column. Both light up while your finger is on a square.
- Look at the next two cards, shown behind, before you choose.
- Only full rows score, so keep moving: you have 20 cards to place.
- Leave time to pick your column. Without it you lose that hand.

**Scoring:** Your five rows and one column, up to 200. Pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50. Not finished: full rows only.

**Levels**
- Easy: 120 s, and the best squares for your card are marked.
- Normal: 90 s, no squares marked.
- Hard: 75 s, and the cards pull between hands.
- Expert: 60 s, and you will have to give some hands up.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Hands". The button now says Poker hands.
   - Old: "straight flush 50, the same at every level. The Hands button shows this in the game."
   - New: "straight flush 50, the same at every level. The Poker hands button shows this in the game."
2. Help line, missing: what counts as a win.
   - Old: none
   - New: "Score 150 or more to win the round."
3. Goal: shorter, to fit the phone.
   - Old: "Draft cards into a grid of poker hands, then pick a column to add."
   - New: "Fill the grid with poker hands, then pick a column."

**Checked against:** `src/lib/arcade/cards/fiveHandsDraft.ts`, `fiveHands.ts` (turns, hands, score); the look branch's `src/puzzles/fiveHands.tsx` and `fiveHandsSigned.renderer.ts` (tap and drag, star tabs, Poker hands button, 150 to win).

## 2. Intro demo

Normal deal, about 18 s, then loops. It uses the saved demo's own cards, which end on the full 200.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Take one | The queen of spades and jack of diamonds are up. A thumb taps the queen, then a square in the bottom row. The jack goes to the discards and the next two cards come up | Take one card, place it | 4 |
| 2. Two lines | The 8 of spades is dragged over the top row. Its row and column light as it moves, and it is dropped in the second square | Each square is in two hands | 4 |
| 3. A full row | Cut to the 8 of clubs going into the last square of the top row: four 8s | Only full rows score | 4 |
| 4. Pick a column | Cut to the last card. The grid is full and the five stars pulse. A thumb taps the fifth column: 8, 9, 10, jack, queen, a straight | Grid full? Pick a column | 6 |

**Needs:** the saved demo (`scripts/fixtures/cards-demos.json`) is on `fiveHandsRev` 5 and holds every move here, but it plays as one run. Record it again with the drag in stage 2 and play it in clips. Easy adds: the marked squares, which need no stage of their own.

## 3. Rules page lines (`docs/gameplay/games/fivehands.md`)

1. At time or failure: the open question about the column is settled in the code.
   - Old: "**Agreed** · Only completed hands qualify. Confirm treatment of an incomplete column at time."
   - New: "**Agreed** · Only completed hands qualify. The column counts only if the grid is full and the player names it before time. Otherwise the full rows score alone."
2. At time or failure: missing, what counts as a win.
   - Old: none
   - New: "**Agreed** · A run that scores 150 points or more is a win. Under 150 is a loss, even with the grid full (Joe, 24 December 2026)."

## For Joe

Nothing.
