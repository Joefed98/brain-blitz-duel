# Competitive screens: mockups (25 Dec 2026)

Pictures only. Nothing in the app or its checks changed, and this branch is never merged. Open `index.html` for the gallery (it needs `img/` and `clips/` beside it).

## Final sheets

| Screen | Final | Pictures |
|---|---|---|
| Watching live | View D with Codex's plainer named tabs, and the cyan and red momentum bar | `wD-*`, `clips/wD-*` |
| Daily share card | A, the score alone and centred, plus a small "40 per square" | `dA-*` |
| The wire | A, every line rewritten with the thing first: "Gemstone challenge" | `fW-*`; the table is in `wire-lines.md` |
| Event line | The ticker, standing still | `kS-*`, `clips/kS-*` |

**For the event feed build:** `wire-lines.md` lists every line before and after, and `source/wire.patch` applies to `claude/gameplay-batch-dec22` at `5f6ec7444`. With it applied, three lines of `scripts/event-feed-check.tsx` fail because they pin the old words; changing them needs Joe's yes.

**The ticker covers nothing that's played**, on Breaker and on Chroma Lines (the game with the "Pairs" counter). `source/prove.ts` opens the app's own live round in a room of 16, puts the 30 px strip between the header and the game, freezes the game and compares 96 pictures at each size with and without the lines. Ticker at 52 to 82 px, game from 82 px, 0 pixels changed outside the ticker. First brick at 125 px and first row of dots at 132 px on a 375 screen. The pictures are `fP-*`. Other games aren't proved.

## Round 4

Passed: spectator view D, the full-page radar B with the time, Daily card A (now with the score alone, centred) and the lines by game, all rewritten as name, verb, thing.

| Piece | Drawn | Recommended |
|---|---|---|
| Event line as a ticker in A's slot | 1, standing still: steps left only when a line lands; 2, drifting: slides left all the time. Each in a room of 4 and of 16, beside A as it was | **1**: every line whole and still, and it moves only when there's news |

Joe picked standing still (`kS`). Everything turned down in rounds 2 to 4 is in this branch's history. The sources added are `line4.tsx` and `round4.css`.

## Round 3

Joe passed the full-page radar (B, now with the time small and quiet), the career rating box (C) and all three Daily cards, with one rule: a part-filled square fills in proportion to the score.

| Piece | Drawn | Recommended |
|---|---|---|
| Spectator view | D, live tabs; E, opens up (both combine round 2's A and C) | **D**: nearly the full-size game with the other player's still moving in view, and no modes |
| In-game event line | A kill feed at the top beside A's slot, same moments, room of 16 at its busiest | **A**: never sits on the game |
| Lines by game | 100 lines across 78 of the 108 games, in the gallery and in `source/lines.json` | Start with the 14 other phones could show today |
| Daily results card | A, B and C with exact fills | **A**: names each category, so anyone can read it |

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
- Round 3 names start with `wD`, `wE` (spectator), `kF` (feed) and `kA` (the slot at the same moments). The radars, rating boxes and header line turned down in round 2 are in this branch's history.
- `source/`: `feed.tsx`, `watch.tsx`, `career.tsx`, `search.tsx` (the pages), `kit.tsx` (the cast), `mock.css`, `jobs.ts` (every picture), `shots.ts`, `film.ts`, `gallery.ts`. Round 2 adds `watch2.tsx`, `radar2.tsx`, `line.tsx`, `daily.tsx`, `round2.css`, `film2.ts`; round 3 adds `watch3.tsx`, `line3.tsx`, `round3.css` and `lines.json`. The game footage is `runs.json` (runs by the app's own practice bots on one deal), `play.tsx` and `footage.ts` to film them, `rec.tsx` to play them back. The filmed frames aren't kept here. The final sheets add `wire.ts`, `wire.json`, `wire.patch` and `prove.ts`.

## Drawing them again

The sources need the tabs build (PR 894, now in the gameplay batch) under them: copy this folder into a worktree of `claude/gameplay-batch-dec22` and run from its root.

```bash
bun docs/design/mockups-dec-2026/competitive/source/serve.ts /tmp/origin
```

```bash
bun docs/design/mockups-dec-2026/competitive/source/shots.ts $(cat /tmp/origin) /tmp/out 2A --at=390x844
```

`shots.ts` also reports cut names, "…", text under 10 px and anything wider than the screen.
