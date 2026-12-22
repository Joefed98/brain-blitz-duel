# Cards & Board mockups, round 5 (22 December 2026)

All five games drawn again to Joe's notes on Codex's round 4 and the Opus pass. Pictures and clips only: no game code or check changed. **Nothing here was tested on a phone.** Everything was drawn, measured and filmed in Chromium at 390 × 844 and 375 × 667. No picture is AI-generated.

Names in files: `tripeaks` is Summit, `freecell` Free Cell, `fivehands` Five Hands, `rummy` Rummy Rush, `mahjong` Mahjong Solitaire.

## Files

- `screens/`: `<game>-<start|mid|win|loss>-<390x844|375x667>.jpg` for each game, and `freecell-mid-tucked-<size>.jpg`, at 2×. The win and loss stills are single moments from the clips.
- `sheets/`: `<game>.jpg`, the four 390 × 844 states in a row, and `freecell-choice-<size>.jpg`, layouts (a) and (b) side by side.
- `clips/`: `<game>-<win|loss>-390x844.mp4`, 10 to 11.2 seconds, 30 frames a second, no sound. Each plays the last moves and then the whole finish.
- `source/`: the pages and tools. `states.ts` plays every position out from a real deal with the gameplay build's own rules (PR 800) and writes the `states-<game>.js` files. `page.html`, `table.css`, `weave.py`, `weave.png`, `stage.js`, `deck.js`, `tiles.js` and one file per game draw them. `render.mjs` makes the stills, the sheets and `measure.json`; `clips.mjs` films the clips; `shot.mjs` takes a quick preview.

## Sizes

Card or tile, width × height in px. The smallest target is what still shows of the most covered piece a player can tap, at the start and mid-play.

| Game | 390 × 844 | 375 × 667 | Smallest game-piece target, 390 | 375 |
|---|---|---|---|---|
| Summit | 64 × 90 | 50 × 70 | 36 × 90, a front card | 36 × 70, a front card |
| Free Cell (a) | 47 × 66 | 45 × 63 | 47 × 65, a column card | 45 × 63, a column card |
| Free Cell (b) | 62 × 87 | 59 × 83 | 45 × 87, a column card | 43 × 82, a column card |
| Five Hands, grid | 69 × 97 | 57 × 80 | 69 × 97, a square | 57 × 80, a square |
| Five Hands, choices | 118 × 165 | 106 × 148 | 118 × 165 | 106 × 148 |
| Rummy Rush | 115 × 161 | 110 × 154 | 83 × 161, a hand card | 79 × 154, a hand card |
| Mahjong Solitaire | 62 × 86 | 59 × 66 | 56 × 86, a free tile | 54 × 67 at the start, 59 × 56 mid-play |

Every button is 44 px high.

## Where the drawings differ from the notes, and why

**All five.** The header is the live game's, so its score and timer stay. The counters kept are Summit's draws against par, Free Cell's moves against par and Rummy's turns against par, because each one costs points.

**Summit**
- Cards are 64 px wide at 390, narrower than Codex's (about 74). Ten in one tidy row leave each card a 36 px step, and a wider card would leave its neighbour under Joe's 36 px minimum.
- So the board still leaves some felt around the played card and the stock on the tall phone. Width sets the card size, not height.
- Each peak's covered cards draw in towards its middle so the three stand apart. Once a card in one of a peak's rows is free, that row opens so every card a finger can want shows 36 px. No rule changes.
- The run is the row of cards just played, laid out on the table, in place of a number.
- Win: the cleared cards fly back and rebuild the three peaks, then gold light climbs each one. The notes left this finish open.

**Free Cell**
- The columns stretch to the buttons as asked, so at the start and late in the game (five cards or fewer) felt shows between a column's cards. A faint lane ties each column together. A column shorter than five spreads as if it had five.
- The held run lifts a few pixels over the Undo button when it is the longest column.
- (b) at 375 has 59 px cards, not 62, to keep the 16 px tuck. In (b) a card in a free cell or on a foundation overlaps the next place by the same 16 px, because eight 62 px places don't fit across.
- The win cascade covers Undo, the counter and Reset while it plays; play is over by then.

**Five Hands**
- The game has four card sizes: grid, choices, next pair and discards. The notes ask for large choices and a small next pair, so one size can't hold.
- At 375 × 667 the grid cards are 57 px, not 69: five rows and the choices have to share 615 px of height.
- The plates show points ("+20"), as the Opus version's did. They are part of the finish, not pop-ups during play.
- The choice cards, the pile and the Poker hands button leave the table on the win, to make room for the chosen column and its plate.
- On the loss, empty squares are ringed red to show what was missing.

**Rummy Rush**
- Win: each group gathers and fans open, then light passes along it. Loss: the loose cards turn face down one by one and the group stays lit. The notes left both open.
- There is felt between the piles and the rows on the tall phone. Four cards across set the card size.

**Mahjong Solitaire**
- At 375 × 667 the tiles are 59 × 66, squarer than at 390, because eight rows and the buttons share the height.
- The sweep of light shows the outline of the whole stack on the felt and leaves it there, so the win doesn't end on an empty table.
- The rail and the two caps wear the same diamond. The build marks them with the bridge's letter instead. Normal has one bridge, so no letter is needed here; Hard has three and Expert four, and would need a mark each.

## Rules: page against build

- The five rules pages are the same on `main` and on the gameplay build.
- **Five Hands.** The page leaves an unfinished column at time open. Joe's note settles it: it never scores.
- **Mahjong Solitaire.** The page doesn't say whether a keystone may start covered. In the build's Normal deal drawn here one does, and it is drawn that way.

Only Normal is drawn for each game.
