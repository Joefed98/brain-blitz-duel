# Ranked features, round two

> Replaced by [`final/`](../final/README.md) where the two differ. The daily trial is undecided again, and a shared clip hides the opponent by default.

Joe's picks from round one, drawn as one design for each feature. **Passed by Joe on 27 Dec 2026**, with three Mastery changes since made (below). Mockups only; never merge. Open `index.html`.

**Build first: the list of games under Career** (the career page's Games tab, pictures `3d` and `3b`). It needs no new table.

This folder stays as it is from this push until the build. A Codex session reviews the round and draws alternatives elsewhere.

| Feature | What Joe asked for | Pages |
|---|---|---|
| Seasons | B, the story; no graph on the second page; a large emblem; a rich grey, gold and cyan background, tried in the tier's own colour | Season page, last card |
| Rivals | B's cleaner layout with A's record; no bolt, no sets | Before the match, after it |
| Mastery | B's page and "Top 5%", the stars, and A's progress at a glance | One game (both states), the games list (first day, later) |
| Best moment | A's clip and B's page of different games | Clip, collection, shared link |

Each page and each place (Home, career page, match report) is drawn at 390 by 844 and 375 by 667, both players with 16-character names.

## What needs storing that isn't stored today

- **Seasons:** one row for each player and season, written at the close: final tier, rating, share of players below, won and lost, longest run, best game, main rival, moment, and when the story was seen. The share is overwritten in `rated_standings`, so it is lost for any season that closes before the row exists.
- **Rivals:** only a live challenge (from, to, when, runs out, how it ended), and a mark on its match that it is friendly, so no rating moves. The record and the games each player wins are a new read over `rated_matches` and `rated_games`.
- **Mastery, the games list and the game page without a percentage:** nothing new. Practice stars are in `practice_progress`; Proven, Master, the average, the last ten scores and the place among friends are a new read over `rated_games.scores` (as `rated_career` already reads `best`, leaving flagged runs out). The first version of this file listed a table for Proven and Master; it isn't needed.
- **Mastery, the percentage:** one row for each player and game, refreshed daily: average of the last ten, number of scores, place, players counted, last week's average.
- **Mastery, the daily trial (stage two):** one row for each go (player, game, day, score), one a day; and the day's deal for each game, the same for everyone, made on the server.
- **Best moment:** a kept moment (match, game, kind, start and end, caption, pinned) and a shared link (code, name shown only if the two are friends, turned off). The rounds are in `mm_runs`; replaying your own Ranked round needs a new permission. All 46 Ranked arcade games can play back, and 11 of the 57 Ranked puzzles.

## Mastery: the three changes

1. **One ladder.** Easy, Normal, Hard, Proven and Master are the same star in the same ring. Full ring: earned. Part ring: how far the next one is (Master at one win of three is a third full). The small row under a game's name is the same five stars. Each step is earned by itself and kept, so a player can be Proven before Hard; "Next" names the first one missing.
2. **A percentage only when it means something.** Threshold, agreed by Joe: **100 players with five Ranked scores each in the game, since its scoring last changed**. Below 100 one player is more than 1%, so "Top 1%" could not be true. Until then: the place among friends and "84 of 100 players needed for a Top %". With no friend who has five scores, only the count shows. With fewer than five scores of their own, the player sees "2 of 5 scores".
3. **The last ten scores chart stays**, in both states.

Pace: one game comes up about once in 34 Mixed matches, so five scores from Mixed alone take about 170 matches. Most games will show friends for a long time. Trial scores count toward Mastery, so stage two speeds this up.

## Joe's answers (27 Dec 2026)

The gallery and its pictures were made before these; where they differ, this list wins.

1. **Seasons:** the background takes the player's tier colour.
2. **Rivals:** a match started with Challenge is friendly and never moves a rating.
3. **Daily trial:** yes, as a second stage after the games list. Its scores count toward Mastery. One try a day, on the same deal for everyone.
4. **Standings:** 100 players is right. Friends can see each other's average and stars for a game, never single scores.
5. **Best moment:** a shared clip hides the opponent's name unless the two are friends.

What follows for the build:

- The last ten scores chart shows only on the player's own page, never to a friend.
- "Show their name" on the clip page (`4a`) is offered only when the opponent is a friend; otherwise the name is hidden with no switch.
- The games list ships without the trial, so "Today's trial" is left off the game page until stage two.

Not covered by the answers, to settle when each part is built: whether a friendly Challenge match counts in the rivals record and toward Mastery, and whether a trial at 175 or better counts as one of Master's three wins (a trial has no opponent).

## Notes

- `emblems/` is the Flight set, cut from Codex's review sheets (PR 1009, `docs/art/rank-prize-dec27/round-two/`) by `source/cut_emblems.py`. Final files replace them. The app's `--jz-tier-*` colours will need to follow the new emblems.
- Gold is used in the season background because Joe asked for it; elsewhere the gold rule holds.
- Round one's studs and season plate are gone: the emblems now carry three division lights.
- `frames/moment.mp4` is run 406 of `scripts/fixtures/replay-runs.json` (Top Bins, 200), drawn by the app's replay code. Collection pictures are stored test runs too. Ratings, places and shares are made up.

## Files

`source/` holds the pages, `round-2.css`, `mount.tsx` and `jobs.ts`. Pictures: `bun ../source/shots.ts <origin> <out> [ids] --round=2 --scale=2 --at=390x844,375x667 [--long]`, with `../source/serve.ts` running. `gallery.ts` writes `index.html`.
