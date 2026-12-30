# Ranked features, the final set

Joe keeps Claude's four designs (`round-2/`) and adds parts of Codex's second opinion ([PR 1032](https://github.com/Joefed98/brain-blitz-duel/pull/1032), branch `codex/competitive-features-opinion-dec27`). This folder draws the result. **Approved by Joe on 27 Dec 2026**, with two last changes made (below). The build comes after the deploy. Mockups only; never merge. Open `index.html`. It replaces `round-2/` where the two differ.

`sheets/` holds one sheet for each feature: Claude's round two, Codex's and the final, side by side at 390 by 844 and 375 by 667.

## Joe's two last changes

1. **Rivals, before the match (`2a`):** round two's screen again, with both player cards filling it. The player's card comes first and sits to the left, the rival's to the right, on the tier-colour background. The season split is not on this page; it is on `2b` and the Rivals tab.
2. **Seasons, while it runs (`1a`):** the final's top half, with round two's "Still to play for" list in place of the single line.

## Facts for the build

1. **A season's closing figures must be saved at the close, before the next season starts.** The share of players below is overwritten in `rated_standings`, so it is lost for any season that closes before the row exists. Freeze the field, ties and finish together. This can ship ahead of any screen.
2. **The daily trial is undecided.** Nothing here depends on it, and "Today's trial" is off the game page. This overrides the "yes, as a second stage" in `round-2/README.md`.
3. **Order (Codex's suggestion): Rivals and the Mastery games list first, then Seasons, then Best moment.**

## What came from Codex

| Feature | Taken | Pages |
|---|---|---|
| All four | A rich gradient in the player's tier colour: gold for Volt, green for Surge, purple for Storm and so on | All; `tier-*` shows each tier |
| Seasons | Its finish card, with one large emblem, as the story's last page and the season's home afterwards. The story plays once | `1a` while it runs, `1s1` to `1s4` the story, `1b` its last page, `1c` afterwards |
| Rivals | The player always on the left; the record season by season as well as overall (after the match and in the Rivals tab); the game that swung the match | `2a` before, `2b` after, `2career` |
| Mastery | The next goal in words as the headline; which score drops out next; no friends row when the player is the only one in it | `3a`, `3c` (under 100 players), `3e` (no friends), `3d` and `3b` the games list |
| Best moment | The opponent hidden by default; each moment says why it mattered; a result card with no play button for puzzles with no replay | `4a` clip, `4b` collection, `4c` shared link, `4d` result card |

`*home`, `*career` and `*report` show where each appears; `all` has all four on one report. A file ending `-s` is 375 by 667.

## Rules behind the words

- **"Still to play for"** on the season page has three rows, each with the points needed: the next tier, a new best, and the next friend to pass. A new best is one more point than the best, so 1,490 against 1,494 shows 5 (round two showed 4). A row that can't apply is left out, such as the friend row when no friend is ahead.
- **The one-line target** stays on Home and the match report ("5 more points for a new best"), where there is room for only one: the nearest of the next tier and a new best.
- **The share of players:** leave the line out when too few finished the season for it to be fair (suggested: under 100, as in Mastery).
- **The swing:** if the match went to a last game, that game; otherwise the game the winner won by most. Nothing is said about a match won by forfeit.
- **The record** counts Ranked match wins only, over all seasons ("All seasons" under the score on `2b`). Seasons newest first, three at most, the rest behind the record page.
- **The next goal:** the first star not yet earned, in the ladder's order. Practice stars need 175 on Easy, Normal and Hard. Proven needs 175 in Ranked, win or lose. Master needs three Ranked wins at 175 or more.
- **What drops out next:** the oldest of the last ten scores. With fewer than ten, the line isn't shown.
- **Why it mattered,** the first that is true: a first 200 in that game; ended a losing run of three or more; won from behind; beat a higher tier; a new personal best; the fastest solve; otherwise the game that swung the match. The wording is per game ("First 200 in Top Bins"), as a player can have a first in every game.
- **Opponent hidden** covers the frames, captions, end card, preview picture and the page a link opens. The switch to show the name is offered only when the two are friends (Joe's earlier answer), and starts off. The shared finish card leaves the rival's name out.
- **No replay:** 46 of the 57 Ranked puzzles have none (Crowns is the one drawn). Their card uses the stored score, finish time and match result, with the game's own poster, and never shows a play button.

## What needs storing that isn't stored today

- **Rivals:** nothing for the record, the season split, the games each player wins or the swing: a new read over `rated_matches` and `rated_games`. A live challenge needs a row (from, to, when, runs out, how it ended) and a mark on its match that it is friendly, so no rating moves.
- **Mastery, the games list and game page:** nothing. Stars are in `practice_progress`; Proven, Master, averages, the last ten, the next to drop out and places among friends are a new read over `rated_games.scores`.
- **Mastery, a Top %:** one row for each player and game, refreshed daily: average of the last ten, number of scores, place, players counted, last week's average. Shown from 100 players with five Ranked scores each, since the game's scoring last changed.
- **Seasons:** one row for each player and season, written at the close: final tier and division, points, best points, share of players below and how many were counted, won and lost, points since placement, longest run and its week, main rival and that season's record, moment, and when the story was seen (this is what makes it play once).
- **Best moment:** a kept moment (match, game, kind, why it mattered, start and end, pinned; no start and end for a result card) and a shared link (code, whether the name is shown, turned off). The rounds are in `mm_runs`; replaying your own Ranked round needs a new permission. No video is stored.

## Joe's earlier answers, still in force

A Challenge match is friendly and never moves a rating. 100 players is the threshold for a percentage. Friends can see each other's average and stars for a game, never single scores, so the last ten chart is only on the player's own page.

Still open: whether a friendly match counts in the rivals record or toward Mastery (suggested: neither).

## Drawn here and not asked for

- The story's first four pages, which earlier rounds only described.
- The rival's tier colour at the right of the page before a match.
- Home and the match report keep the app's signed backgrounds; the career page takes the tier colour.
- Some example scores changed so that the pages agree with each other.

## Files

- `source/`: the pages, `final.css` (over `round-2/source/round-2.css`), `mount.tsx`, `jobs.ts`. Pictures: `bun ../source/shots.ts <origin> <out> [ids] --round=final --scale=2 --at=390x844,375x667 [--long]`, with `../source/serve.ts` running.
- `sheets.ts` draws the sheets; `gallery.ts` writes `index.html`.
- `emblems/`: the final emblems from [PR 1009](https://github.com/Joefed98/brain-blitz-duel/pull/1009). `codex/`: Codex's pictures from PR 1032, unchanged apart from the file format. `claude/`: round two's, copied for the gallery.
- `frames/moment.mp4`: run 406 of `scripts/fixtures/replay-runs.json` (Top Bins, 200), drawn by the app's replay code, with the opponent hidden. Ratings, places and shares are made up.
