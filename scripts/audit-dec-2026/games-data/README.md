# Games audit, Dec 2026: raw data

Report only. The figures and measurements behind `docs/audit-dec-2026/games.md`, as the tools in
`scripts/audit-dec-2026/games-*.ts` wrote them (gzipped JSON). Not read by the app or by any check.

- `games.json`: the live games from main, with the audit's groups A, B and C.
- `figures/<game>.json`: games-figures.ts (every level; average, strong and perfect players; server grades).
- `level-texts.json`: games-level-texts.ts (each level's words beside the deals' clocks).
- `sounds.json`: games-sounds.ts. `rooms.json`: games-rooms.ts. `overcharge.log`: games-overcharge.ts.
- `number-human/<game>.json`: scripts/number-human-tune.ts (the Number family's level-aware players).
- `browse-390x844.json.gz`: games-browse.ts results at 390×844 (one entry per game and level); `wordslide-normal-first-run.json.gz` the first Slider Normal run (see section 1).
- `figures-c/<game>.json`: the group C games at Normal only.
- `browse-375x667.json.gz`: games-browse.ts at 375×667 (Normal for every game, every level for the 32 games whose board
  changes size). `first-seconds.json.gz`: games-first-seconds.ts (section 6).
