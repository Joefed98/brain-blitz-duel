# The career page and the match report (25 Dec 2026)

Direction A of the competitive mockups (draft PR 959), passed by Joe. Sheets beside the mockup and every difference: `docs/design/career-report-build/README.md`.

## Files

- `supabase/migrations/20261225200000_rated_career.sql`: `rated_career`, one read-only function the server alone may run. It writes nothing.
- `src/lib/data/career.server.ts`: the typed read. `src/lib/rated/career.server.ts`: who may see what. `career.functions.ts`: the server function. `careerApi.ts`: the hook.
- `src/lib/rated/career.ts`: types, words and the line's arithmetic (pure).
- `src/components/career/`: `CareerScreen`, `MatchReport`, `CareerParts` and `CareerRatingBox` (the top-left box on its own; it is given the rating, tier and season, so a chosen treatment replaces that one file).
- `src/routes/career.tsx` (`/career`, `/career?player=<public id or player number>`), `src/routes/match-report.tsx` (`/match-report?match=<id>`), and `?report` on `/rated`.
- `src/polish-layout/career.css`. Screens: `scripts/screens/career.ts`, fixture `scripts/career-fixture.tsx`, shots `scripts/shots/career-shots.ts`.
- Checks: `career-check` (PostgreSQL: the answer), `career-ui-check` (happy-dom: the page).

## What each part reads

| Part | Read from | Scope |
| --- | --- | --- |
| Rating, tier, placement, this week, category ratings | the ratings read the You tab already uses | now |
| The line | `rated_matches.outcome`: the Joulz Rating stored after each match, newest 500 | this season |
| Peak | the highest of those, never under the rating now | this season |
| Win rate, matches | `rated_match_players`, counted matches only | this season |
| Recent matches | the same rows with the stored game scores, newest 75 | this season |
| Best scores | the highest stored score in each game over ranked matches, flagged runs left out | every season |
| Rivals | live 1v1 results by opponent, 20 most played | every season |
| Badges | the badge wall's own data | all |
| Match report | the settled result (`mm_matches.result`) through the ranked result's own read | one match |

With no season running, "this season" is every match.

## What is not there, and what the page does

- **Placement matches store no rating**, so the line starts after placement. A match with no stored rating is listed with no change and is not on the line. Nothing is filled in.
- **Single games have no rating**, so strengths are by category.
- **Being the owner of a recorded run** can move a rating without a match of your own; those moves are not points, so a point's change can differ from the step before it.
- **A match that didn't count** is listed with no change, and is left out of the win rate and the match count.
- **A report** needs the settled result, a 1v1 and an opponent you may see. Otherwise the row opens nothing. The report's solve time is the stored one; with none, no time is given.
- **A level game** whose winner isn't stored gives the match no games score.

## Another player

Name, look, tier, Joulz Rating, Puzzles, Arcade and category ratings (all on the leaderboards already), the badges on their card, and your own record against them. Never their history, win rate, matches, best scores or rivals. A block either way, a player hidden outside their rooms (unless a friend), a guest and an unknown id all get the same "Not available". Only public ids and player numbers are taken and sent; a leaderboard row still carries no id (`leaderboards-check`), so its card opens the career by the number the row shows.

## Reached from

- Career: You tab ("Your record"), the card a leaderboard name opens, a friend's profile, a rival, a name on the match report.
- Match report: the ranked result ("Match report"), a match in Recent matches.
