# Cards & Board mockups, Opus pass (22 December 2026)

A second opinion beside Codex's round 2 for Summit, Free Cell, Five Hands, Rummy Rush and Mahjong Solitaire, applying Joe's review of 22 December. Mockups only: no game code changed, and **nothing here was tested on a phone**. Everything was drawn and measured in Chromium at 375 × 667 and 390 × 844.

- `screens/`: `<game>-<state>-<size>.jpg` at 2×. Each game has start, mid, win and loss, plus Free Cell `easy` and `expert` (mid-play), Five Hands `pick` (choosing the column), Rummy `drawn` (eight cards in hand), and Mahjong `expert` (88 tiles) and `outline` (the end of the win).
- `sheets/`: one per game, this pass's mid-play beside Codex's and today's live game. The live pictures are near the start of a round, and Five Hands is at its column pick.
- `source/`: the pages.

The positions are real deals. `states.ts` plays them with the live sims where the rule exists there; the rules the live games don't have yet (Summit's reserve, Five Hands' free placement, Mahjong's bridges and keystones) are played by `states.ts` itself. Codex's deck is only in its pictures, so it was redrawn in the same style as SVG.

## Sizes

Smallest visible tap target in px, width × height, over start and mid-play (and the extra play states).

| Game | Card, 375 | Card, 390 | Smallest target, 375 | Smallest target, 390 |
|---|---|---|---|---|
| Summit | 49 × 69 | 53 × 74 | 36 × 69, a front-row card | 37 × 74, a front-row card |
| Free Cell | 45 × 63 | 47 × 66 | 45 × 63, a column card | 47 × 66, a column card |
| Free Cell, Easy | 40 × 56 | 42 × 59 | 40 × 56, a column card | 42 × 59, a column card |
| Five Hands | 54 × 76, choices 106 × 148 | 63 × 88, choices 118 × 165 | 46 high, Poker hands | 46 high, Poker hands |
| Rummy Rush | 100 × 140 | 104 × 146 | 76 × 140, a hand card | 79 × 146, a hand card |
| Mahjong Solitaire | 58 wide | 61 wide | 46 high, Undo and Reset | 46 high, Undo and Reset |

`source/measure.json` holds every figure. No text is under 10 px, cut or off the screen on any page.

## What changed from Codex's screens

**Summit.** No strip and no labels. Run sits beside the waste, draws against par on the stock, and the next card shows behind it. Every card is one size, about a fifth wider than Codex's front row. The three peaks are three mountains behind the cards: snow-lit on a win, dark where not reached on a loss.

**Free Cell.** One top row at column-card size, columns edge to edge, larger corner numbers. No strip, labels, Hint, arrow or sentence. The cells a run needs light gold, or red when it doesn't fit (Expert). Moves against par sit between Undo and Reset.

**Five Hands.** No A to E row, strip or labels. The two choices are more than twice as wide as Codex's, with the next pair small and dim behind them. The five columns light only when the grid is full. The win has a full-width plate per row, then the chosen column's five cards and its own plate.

**Rummy Rush.** No strip or labels. Stock, discard and hand are one size. Each covered card shows three quarters of its width with every pip whole, and a gold line joins each run or set.

**Mahjong Solitaire.** No strip. Thicker tiles with lit tops, visible sides and a shadow under each layer. Blocked tiles are the same tiles in warm shadow. The bridge is a solid wooden beam across the tiles it locks, and its two keystones wear matching gold caps. The second bridge on Expert has two studs instead of one, so the pairs can't be confused.

## Not fully done, and why

- **Summit, 44 px targets.** Ten cards share the front row, so each shows 36 px at 375. A wider card would leave its neighbour under Joe's 36 px minimum.
- **Summit, a fifth bigger than live.** The cards are a fifth bigger than Codex's. The live game's cards are wider (about 80 px) but overlap far more, so less of each one shows.
- **Free Cell, one card size across levels.** Easy has five cells and four foundations, nine across, so its cards are 40 px against 45 px elsewhere. Within a level there is one size.
- **Free Cell, empty felt on the tall phone.** Eight columns fix the card width, so short columns leave felt below them. Late columns need it.
- **Five Hands, one card size.** The choices are larger, and the next pair and discards smaller, because the review asks for that.
- **The motion.** These are stills. Each win and loss is caught partway: some cards already turned, the cascade in flight, the Mahjong pair meeting.

## Open points for Joe

1. **Rummy, the eighth card.** Between drawing and discarding there are eight cards. The mockup lifts the new one into its place in the second row (`rummy-drawn`).
2. **Mahjong, where keystones sit.** The normal stack puts them on the two wings, where they are free from the start. Should a level bury them?
3. **Mahjong, a bridge on a bridge.** On Expert one beam rests on a keystone of the other, so the order is forced. The page says "interconnected" without saying how.
4. **Five Hands, an unfinished column at time.** The page leaves this open. The loss gives it nothing.
5. **Summit, the parked card at time.** It is drawn as not cleared, so it turns face down.
6. **Times and scores** follow the game pages, but par on these deals is only the mockup solver's.

## Drawing them again

From `source/`, with the repo's packages installed:

```bash
bun states.ts mahjong
```

```bash
node render.mjs --measure
```

`sheets.mjs` needs Codex's round-2 folder and pictures of the running game; its header says how.
