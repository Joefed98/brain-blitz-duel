# The Daily results card and the ranked search (25 Dec 2026)

Two screens Joe signed on `claude/competitive-mockups-dec25` (`docs/design/mockups-dec-2026/competitive/`): the Daily results card, version A, and finding a ranked match, version B. Neither changes a score, a stored round or how players are matched.

## Pictures

| File | What it shows |
|---|---|
| `daily-375x667.webp`, `daily-390x844.webp` | Four days, signed beside built |
| `shared-picture.webp` | The shared picture on three days, and in a chat at small size, signed beside built |
| `chat-375x667.webp`, `chat-390x844.webp` | The real picture and the real shared words in a stand-in chat |
| `search-375x667.webp`, `search-390x844.webp` | Seven moments of the search, signed beside built |
| `states-375x667.webp`, `states-390x844.webp` | The states the signed sheets don't draw |
| `search-found.mp4` | A search that finds a player, 7 seconds |
| `search-long-wait-cancel.mp4` | A long wait, then Cancel, 12 seconds |

The pictures come from `scripts/shots/daily-card-search-shots.ts` and `scripts/shots/radar-film.ts`, drawn by the app's own screens on sample days and players.

## Where it lives

- **Daily page:** `src/components/daily/DailyCardPage.tsx`, `src/polish-layout/daily-card.css`, `--jz-day-*` in `src/design/tokens.css`. The fills are `squareFills` in `src/lib/share/dailySquares.ts`: 92 is 1, 1, 0.3, 0, 0.
- **Shared picture and words:** `src/lib/share/cards/dailyPicture.ts`, `src/lib/share/dailyShare.ts`.
- **Search:** `src/components/rated/SearchRadar.tsx` (the page and its states), `src/lib/rated/radar.ts` (the drawing), `src/components/rated/VsFace.tsx` (the match found page, shared with the VS screen), `src/polish-layout/rated-radar.css`.
- **Screens for the page checks:** `scripts/screens/daily-card-search.ts`.

## The search's states

| State | What the player sees |
|---|---|
| Searching | The arm sweeps, the open range glows out to the rating band the server is using, the clock counts |
| A long wait | "Longer than usual. Nobody's free yet and there's no recorded run in range. Still looking." Only once the server has said so |
| Cancel | The search is cancelled at once; the radar shuts down in 0.42 s, then the page goes back. Cancel does nothing once a match is made |
| Found | The arm meets one blip, the opponent, at their real rating distance; their card lands on the match found page |
| Failed | The radar goes dark: "No match this time", the reason, Try again and Back home |
| Reduce Motion | A still radar with the clock counting; the match found page appears in place |
| Battery saver | The same page, drawn at half the frames |

Nothing is drawn on the radar for a player who isn't matched: the blip is made from the match the server sent.

## Differences from the signed sheets

### Daily results card

1. Tapping a row opens its breakdown and "See the reveal", as the old tiles did. Nothing on the row says so.
2. Send feedback stays, under the first screen.
3. Where the pass is on, the Joules earned are a third chip.
4. The back arrow replaces the old Home button.
5. For an earlier day the second button says "Leaderboard", not "Today's board".
6. A guest has no place chip. A day cut off by midnight says "Closed at midnight" there and has no Share button, as before.
7. A game finished on 0 shows 0; only a missed game says "Missed".
8. Share is the app's flat gold button; the sheet draws a gradient.
9. The quiet text ("Missed") uses the app's own grey, a little dimmer than the sheet.
10. The star sound still plays for a row of 175 or more, though no star is drawn.
11. The light theme isn't on the sheets. It uses the same layout with darker category names so they can be read.
12. On tablets and computers the card stays 480 px wide in the middle.

### Shared picture and words

13. The link in the words is the full `https://joulz.uk/daily?kind=puzzle&ref=daily`; the sheet shortens it to `joulz.uk/daily`. The picture shows the short one.
14. A blank line stands above and below the squares in the words.
15. Emoji have no part-filled square, so a circle stands for one, as on the sheet, however full it is.

### Finding a ranked match

16. "Searching" and "Mixed, Best of 3" sit about 6 px lower than the sheet, so they stand exactly where "Match found" lands.
17. At 390×844 the centre and both cards sit 8 to 10 px higher.
18. At 375×667 the match found page's foot sits about 14 px higher.
19. The clock, range and Cancel use the app's text sizes and weights, a touch larger or bolder than the sheet.
20. The match found page stands still for about a tenth of a second before it fades to the room: the server gives 1.5 s from match to room, and that timing is unchanged.
21. Cancel goes grey up to a second or so before the blip: the server has made the match by then and tells both phones early, so the blip appears on both together. The clock runs on until the blip.
22. A lower-rated opponent also lights up in the upper half, at their true distance. An opponent with no rating lights up at the edge of the open range.
23. In placement there is no rating to show, so the range reads "Within 150 of your rating".
24. The glass stays dark in the light theme.
25. The failed page, Reduce Motion and battery saver aren't on the sheets; they are described above.
26. On a computer your card is on the left and the opponent's on the right, as on the VS screen, so your card covers part of the radar.

## Left as it was

- The Daily Arcade: its results grid, picture and words.
- The page before you've played. The sheet `dA-9-empty` draws a "Not played yet" page, but Joe kept today's `/daily` page (26 Dec 2026), since it holds both Dailies.
- The rematch moment, and searches for 4 and 8 players (switched off).

## Check lines changed

All four follow the signed designs. Approved by Joe, 26 Dec 2026.

`scripts/brag-check.ts`, the Daily's shared words:

```
before  const want = `Joulz Daily Puzzle 30 Nov · 730\nDay 12 streak\n\n${grid}\n\nCan you beat 730?`;
after   const want = "Joulz Daily Puzzle 30 Nov, 730\nDay 12 streak\n\n🟦🟦🔵⬛⬛\n🟩🟢⬛⬛⬛\n🟧🟧🟧🟠⬛\n🟥🟥🔴⬛⬛\n🟪🟪🟪🟣⬛\n🟨🟨🟨🟨🟡\n\nCan you beat 730?";
```

`scripts/rated-screens-check.tsx`, the search:

```
before  check(!!$("[data-pulse] [data-player-card]"), "searching: your player card, pulsing");
after   check($$("[data-player-card]").length === 1 && !!$("[data-vs-side='me'] [data-player-card]"), "searching: your player card, and nobody else's");

before  check(text("[data-search-clock]") === "0:04" && text("[data-search-range]") === "±60", "searching: the clock and the range");
after   check(text("[data-search-clock]") === "0:04" && text("[data-search-range]") === "Rated 1,218 to 1,338", "searching: the clock and the range");

before  check(/Mixed, best of 3, near your 1,278/.test(document.body.textContent ?? ""), "searching: what and near what");
after   check(/SearchingMixed, best of 3/.test(document.body.textContent ?? ""), "searching: what for");
```

Added, with nothing removed: in `brag-check` the exact fills, the rows' order, a missed game, every word on the picture, and the Daily Arcade's words as before; in `rated-screens-check` the start, a refused Cancel, the shutdown, the long wait, placement, found, the clock stopping at the found moment, failed, the blip's distance and the arm meeting it.
