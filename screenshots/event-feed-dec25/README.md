# The event feed beside its mockup (25 Dec 2026)

Each sheet: mockup then build at 390×844, then at 375×667. Mockups: `1A-*` in PR 959. Redraw:
`bun scripts/shots/event-feed-shots.ts --out=<dir>`, then `scripts/shots/event-feed-sheet.py`.

| Sheet | Screen |
|---|---|
| `home`, `compete`, `page`, `tap` | a player with friends |
| `solo-home`, `solo-compete`, `solo-page` | a player with no friends |
| `long-compete`, `long-page` | 16-character names |

## Every difference

**Because only true things are shown**

1. A friend playing reads "is in a game / Playing now". The mockup's "Game 2 of 3, leading 1–0" isn't readable outside the match.
2. A stranger's row (King of the Hill) has no "1 h ago": the app shows no dated activity of people who aren't your friends.
3. With no friends, yesterday's Daily winner stands where the mockup had a stranger's live match.
4. The badge row gives the badge's own rule, "Win 5 ranked matches in a row", on two lines; the mockup said "5 rated wins in a row".
5. The closing line says "from this week", not "from today", because the feed goes back 7 days. It shows on every full page; the mockup had it only with no friends.

**Because the app's own parts are used**

6. "Ranked", not "Rated" (the wording changed on 25 Dec). At 375 the filter chips are 1.5 px narrower each side, so the wider word fits.
7. The LIVE tag is the app's: capitals and its cut shape.
8. Small game pictures use the app's small-tile crop, closer in than the mockup's.
9. The gold "Play it now" is the app's button, 58 px tall against 44.
10. The page behind a sheet is darker (the app's own dimming); the second line of the sheet's heading is the muted text colour.
11. The rating emblem is 40 px against 38.
12. The challenge tint is slightly less yellow: the app's nearest colour token.
13. The page's title is slightly smaller, and the title, chips and panel sit 2 to 4 px lower (the app's page header).

**Only in these pictures**

14. Compete's rating figures are the test player's; Compete is drawn from the top of the page, and the mockup scrolled it.
15. The tournament's start reads a minute or two past 8:00 in some, because the test clock moves while drawing.

**Not visible in a picture**

16. On a brand-new device Home's line first shows on the second visit, so Home never jumps.
