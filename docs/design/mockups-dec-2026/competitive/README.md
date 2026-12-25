# Competitive screens: mockups (25 Dec 2026)

Pictures only. Nothing in the app or its checks changed, and this branch is never merged. Open `index.html` for the gallery (it needs `img/` and `clips/` beside it).

Four screens, three directions each, at 390×844 and 375×667, drawn in a real browser with the app's own components, tokens and art. Home and Compete come from the tabs build (PR 894); Match found is the signed screen from rooms and lobby (PR 931).

| Screen | A | B | C | Recommended |
|---|---|---|---|---|
| 1 Event feed | The wire | Highlights | Rivals | **A**: every kind of event in one line of Home, and just as full with no friends |
| 2 Watching live | The broadcast | Split stage | Towers | **A**: the only one that shows the game, and the board says who's ahead at full name size |
| 3 Career and match report | December's choice, redrawn | The climb | The scouting report | **A for both**: says the most on one screen |
| 4 Finding a match | The radar | The current | Warm-up | **A**: the picture is the search itself (true range, true distance) |

Joe picks. The assumptions about data that doesn't exist yet are listed under each screen in the gallery, and in the pull request.

## Files

- `img/<screen><direction>-<n>-<state>-<size>.webp`, twice the size in pixels.
- `clips/4<direction>-found.mp4` (found at 5.6 s) and `-long-wait.mp4` (0:27 to 0:34), 390×844.
- `source/`: `feed.tsx`, `watch.tsx`, `career.tsx`, `search.tsx` (the pages), `kit.tsx` (the cast), `mock.css`, `jobs.ts` (every picture), `shots.ts`, `film.ts`, `gallery.ts`.

## Drawing them again

The sources need the tabs build (PR 894) under them: copy this folder into a worktree of `claude/home-tabs-build-dec24` and run from its root.

```bash
bun docs/design/mockups-dec-2026/competitive/source/serve.ts /tmp/origin
```

```bash
bun docs/design/mockups-dec-2026/competitive/source/shots.ts $(cat /tmp/origin) /tmp/out 2A --at=390x844
```

`shots.ts` also reports cut names, "…", text under 10 px and anything wider than the screen.
