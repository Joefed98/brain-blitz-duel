# The event feed beside its mockup (25 Dec 2026)

Each sheet: mockup then build at 390×844, then at 375×667. Mockups: `fW-*` on `claude/competitive-mockups-dec25`
(the shorter lines, `wire-lines.md` there). Redraw: `bun scripts/shots/event-feed-shots.ts --out=<dir>`, then
`scripts/shots/event-feed-sheet.py`.

| Sheet | Screen |
|---|---|
| `home`, `compete`, `page`, `tap` | a player with friends |
| `solo-home`, `solo-page` | a player with no friends |
| `long-home`, `long-compete` | 16-character names |

## Every difference

Words, sizes and colours are the same. The first two are only how the pictures were taken.

1. Compete is drawn from the top of the page; the mockup is scrolled, by 4 px at 390 and to the panel at 375.
2. The tournament's start, and some "2 min" times, are a minute or two apart, because the test clock moves while drawing.
3. At 375, the one real one: the filter chips are 1.5 px narrower each side, so "Ranked" fits (the build's own fix, from PR 964).
