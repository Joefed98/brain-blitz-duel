# Career page and match report: the build beside the mockup (25 Dec 2026)

Mockup: direction A, draft PR 959. Build: `docs/rated/career.md`. Each sheet at 390x844 and 375x667.

- `career-*.webp`: overview and Games. `career-rivals-empty-*.webp`: Rivals and placement. `report-*.webp`: won, lost, placement, 16-character names. `not-drawn-*.webp`: states the mockup didn't draw.
- Redraw: `bun scripts/shots/career-shots.ts --dark`, then `scripts/shots/beside-sheet.ts`.

## Differences

Because of what is stored

1. The chart starts after placement, since placement matches store no rating, and its height fits the player's own ratings. The mockup drew all 40 matches on a fixed scale, so the slope and tier lines sit differently.
2. "All 40" reads "Last 75" once a season holds more matches than the page is sent.
3. "All 9" and "9 of 22" are the sheet's sample player; the app shows the real counts, and the badges are the badge wall's own.

Because the app already has the part

4. The title says "Ranked match", the app's word, not "Rated match".
5. The tabs are the app's own control: 52 px tall (46 drawn), navy (brighter blue drawn), the other tabs in the quieter text colour. What follows sits about 6 px lower and the figure boxes are 7 px shorter.
6. Rematch counts down ("Rematch, 6 s") because it can only be asked for while the window is open; after that Next match stands alone.
7. Losses use the app's red, mixed a step towards the text colour for contrast. The placement boxes' green and red are slightly greyer.
8. The figure boxes' tints and the report's purple and teal are mixed from the app's colours, a little quieter than drawn, mostly on the gold Rating box.

Small layout

9. "3 more matches to your rating" takes one line (two drawn), so that card is about 25 px shorter.
10. "Cards & Board" takes one line (two drawn). "Chroma Lines" takes one line at 375 (two drawn).
11. A match row's day sits about 4 px closer to the name.
12. Long names under the report's discs are drawn slightly larger. The score sits about 4 px higher, and Best moment is about 5 px shorter.
13. Badges show under a placement player's matches (none drawn).

Not drawn, so built in the same style: no matches yet, one stored rating, a new season, another player's page, not available, hidden and deleted opponents, 4 and 8 player matches, the last placement match, a match that wasn't rated, and the light theme.
