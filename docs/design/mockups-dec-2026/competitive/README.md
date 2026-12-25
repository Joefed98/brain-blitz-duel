# Competitive screens: mockups (25 Dec 2026)

Pictures only. Nothing in the app or its checks changed, and this branch is never merged. Open `index.html` for the gallery (it needs `img/` and `clips/` beside it).

## Round 2

Joe passed the event feed (A) and the career page and report (A, apart from its rating box). This round redraws the rest, three directions each, at 390×844 and 375×667.

| Piece | A | B | C | Recommended |
|---|---|---|---|---|
| Watching live | The broadcast, with the real game on screen | Side by side | Full screen | **A**: one game big enough to follow, the other still moving beside it |
| Finding a match | You're the centre | The clock at the centre | The horizon | **B**: the scan crosses the whole page and the wait is the first thing you see |
| In-game event line | The slot (December's choice) | The header | The bench | **A**: never covers or moves the game, and leaves the signed header alone |
| Daily results card | The grid | The wall | The bands | **A**: the category names sit beside the squares |
| Career rating box | The crest | The gold plate | The marquee | **A**: stays top left and is clearly the main thing on the page |

## Round 1

| Screen | A | B | C | Joe |
|---|---|---|---|---|
| Event feed | The wire | Highlights | Rivals | A, passed as drawn |
| Watching live | The broadcast | Split stage | Towers | A as the base for round 2 |
| Career and match report | December's choice, redrawn | The climb | The scouting report | A, passed apart from the rating box |
| Finding a match | The radar | The current | Warm-up | A, redrawn as a full page in round 2 |

Assumptions about data that doesn't exist yet are under each screen in the gallery.

## Files

- `img/<screen><direction>-<n>-<state>-<size>.webp`, twice the size in pixels.
- `clips/4<direction>-found.mp4` (found at 5.6 s) and `-long-wait.mp4` (0:27 to 0:34), 390×844.
- Round 2 names start with `w` (watching), `s` (searching), `e` (event line), `d` (Daily) or `c` (career box), then the direction.
- `source/`: `feed.tsx`, `watch.tsx`, `career.tsx`, `search.tsx` (the pages), `kit.tsx` (the cast), `mock.css`, `jobs.ts` (every picture), `shots.ts`, `film.ts`, `gallery.ts`. Round 2 adds `watch2.tsx`, `radar2.tsx`, `line.tsx`, `daily.tsx`, `round2.css`, `film2.ts`, and the game footage: `runs.json` (runs by the app's own practice bots on one deal), `play.tsx` and `footage.ts` to film them, `rec.tsx` to play them back. The filmed frames aren't kept here.

## Drawing them again

The sources need the tabs build (PR 894, now in the gameplay batch) under them: copy this folder into a worktree of `claude/gameplay-batch-dec22` and run from its root.

```bash
bun docs/design/mockups-dec-2026/competitive/source/serve.ts /tmp/origin
```

```bash
bun docs/design/mockups-dec-2026/competitive/source/shots.ts $(cat /tmp/origin) /tmp/out 2A --at=390x844
```

`shots.ts` also reports cut names, "…", text under 10 px and anything wider than the screen.
