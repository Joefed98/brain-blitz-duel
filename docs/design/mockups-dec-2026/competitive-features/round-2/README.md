# Ranked features, round two

Joe's picks from round one, drawn as one design for each feature (27 Dec 2026). Mockups only; never merge. Open `index.html`. Nothing here is approved yet.

| Feature | What Joe asked for | Pages |
|---|---|---|
| Seasons | B, the story; no graph on the second page; a large emblem; a rich grey, gold and cyan background, tried in the tier's own colour | Season page, last card |
| Rivals | B's cleaner layout with A's record; no bolt, no sets | Before the match, after it |
| Mastery | B's page and "Top 5%", the stars, and A's progress at a glance | One game, all games |
| Best moment | A's clip and B's page of different games | Clip, collection, shared link |

Each page and each place (Home, career page, match report) is drawn at 390 by 844 and 375 by 667, both players with 16-character names.

## What needs storing that isn't stored today

- **Seasons:** one row for each player and season, written at the close: final tier, rating, share of players below, won and lost, longest run, best game, main rival, moment, and when the story was seen. The share is overwritten in `rated_standings`, so it is lost for any season that closes before the row exists.
- **Rivals:** only a live challenge (from, to, when, runs out, how it ended). The record and the games each player wins are a new read over `rated_matches` and `rated_games`.
- **Mastery:** a standing for each player and game (average of the last ten, count, place, share, last week's average), refreshed daily; Proven and Master with wins so far and dates; the trial's goes, if Joe wants the trial. Stars are in `practice_progress`.
- **Best moment:** a kept moment (match, game, kind, start and end, caption, pinned) and a shared link (code, name shown, turned off). The rounds are in `mm_runs`; replaying your own Ranked round needs a new permission. All 46 Ranked arcade games can play back, and 11 of the 57 Ranked puzzles.

## Notes

- `emblems/` is the Flight set, cut from Codex's review sheets (PR 1009, `docs/art/rank-prize-dec27/round-two/`) by `source/cut_emblems.py`. Final files replace them. The app's `--jz-tier-*` colours will need to follow the new emblems.
- Gold is used in the season background because Joe asked for it; elsewhere the gold rule holds.
- Round one's studs and season plate are gone: the emblems now carry three division lights.
- `frames/moment.mp4` is run 406 of `scripts/fixtures/replay-runs.json` (Top Bins, 200), drawn by the app's replay code. Collection pictures are stored test runs too. Ratings, places and shares are made up.

## Files

`source/` holds the pages, `round-2.css`, `mount.tsx` and `jobs.ts`. Pictures: `bun ../source/shots.ts <origin> <out> [ids] --round=2 --scale=2 --at=390x844,375x667 [--long]`, with `../source/serve.ts` running. `gallery.ts` writes `index.html`.
