# Cards & Board mockups: Summit, Free Cell, Five Hands, Rummy Rush, Mahjong Solitaire

Pictures only. No game code, check or fixture is changed. Built from Joe's picks between Codex's round 6 (PR 786) and the earlier pass (PR 814).

Each game has a folder: `<game>/<game>-sheet.jpg` is the sheet; beside it are the 16 stills (start, mid-play, `win-1..3`, `loss-1..3` at 390 × 844 and 375 × 667, drawn at 2x). For each finish, 1 is the beginning, 2 the peak and 3 the end.

## Sizes (px)

| Game | 390 × 844 | 375 × 667 |
| --- | --- | --- |
| Summit | peaks 62 × 87, stock and played pile 146 × 204 | peaks 58 × 81, stock and played pile 134 × 188 |
| Free Cell | every card 64 × 90 | every card 62 × 87 |
| Five Hands | grid 73 × 102, choice cards 122 × 171 | grid 59 × 83, choice cards 105 × 147 |
| Rummy Rush | every card 115 × 161 | every card 110 × 154 |
| Mahjong Solitaire | every tile 57 × 82 | every tile 54 × 64 |

## What changed from Codex's round 6, and why

All five: the gold and red frames round the finished screens are gone, Undo and Reset are 66 × 44, and every game sits on the same table, so they read as one set.

- **Summit**: the peaks now stand apart, the front row has a margin, and the stock and played pile are about twice as wide and moved up into the empty felt, because those are the two cards looked at on every move; a cleared peak turns to gold foil up to its summit, so the win and the loss both show what was climbed.
- **Free Cell**: covered cards sit in shadow and the buttons lose "+1 move", so the cards that can move stand out; columns overlap downward in every state, including the run being carried.
- **Five Hands**: kept as signed off, with the grid in the larger, whiter card faces, each next card peeking from behind its own choice card, and stronger red in the slots left empty, so the cause of the loss shows at a glance.
- **Rummy Rush**: the two hand rows now sit together with no felt between them and the turn number is larger, because the hand reads as one group and the turn is what the player steers by.
- **Mahjong Solitaire**: tiles have a little air between them and the bridge is a thinner rail in the gap above the tiles it holds, so no face is covered; the win ends with the whole layout in gold and the loss keeps its playable pair lit where it lay.

## Worth knowing

- **Summit's peak cards are smaller than in round 6** (62 px wide, about 75 there). Gaps between the peaks and a front row of ten that stays on screen both take width. The narrowest tap target is 34 px in the front row at the start and 28 px mid-play (33 and 27 at 375 × 667).
- **Free Cell's columns show 42 to 44 px of each card** to tap; the top row's empty cells show as little as 23 px when a card sits beside them.
- **Mahjong at 375 × 667**: tiles keep nearly their full width but are shorter, so all the rows fit.
- **Every loss shown is time running out.** The boards are positions from real deals, not the same deals as round 6.
- The free cells and the parked card in Summit follow the rules pages in `docs/gameplay/games/`.

## Redrawing

`node source/render.mjs [game…]` draws the stills, the sheets and `source/measure.json`. It stops with an error if a card or tile runs off the table, a free tile is hidden, text is under 10 px or cut, or an "…" appears. Free Cell's bouncing win is the one thing allowed off the edges. `source/felt.py` makes the table; `source/mahjong-order.mjs` works out the legal order the last pairs clear in.
