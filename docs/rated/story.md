# Ranked story: rivals, mastery, seasons and best moments

Built 30 December 2026 from Joe's signed final set (draft PR 1010, `docs/design/mockups-dec-2026/competitive-features/final/`;
the season page's colours from Codex's second opinion, draft PR 1032). It shows where Ranked is open to the player (testers,
until `RATED_PLAY_FOR_EVERYONE`). Nothing here changes a match, a rating, a score or a stored round: no stamps.

## Rules

- **A rival** is someone met three times or more in Ranked, one against one, both live (`RIVAL_MEETINGS`). Friend challenges,
  rooms and recorded runs never count. The player is always on the left and their number is gold. A block takes a rival out, both ways.
- **Five stars a game:** 175 in Practice on Easy, Normal and Hard; Proven, a 175 in Ranked; Master, three Ranked wins with 175
  or more. Only the stars a game can give are asked for.
- **The average** is of the last ten Ranked scores in the version dealt today, from five. With ten, the oldest is hollow: it
  drops out next. A Top N% and a place show from 100 players (`ENOUGH_PLAYERS`), worked out once a UK day.
- **Friends** see each other's average and stars, never a single score. Alone, there is no friends' table.
- **A season's finish** is kept once, at its close and before ratings reset (`season_finishes`). "Above N% of players" needs
  100 who finished. Its story plays once, from Home, then the season opens on its card.
- **One best moment a match** (`rated_moments`), the first of: first 200, a losing run ended, a win from behind, a higher tier
  beaten, a personal best, a fastest solve, the game that swung it. Kept when first read and never rewritten.
- **A shared link** (`/m/<code>`): only a tester makes one; anyone opens it. The opponent is hidden unless the sharer turns the
  name on, and never shown if they are hidden outside their rooms. The page has the moment, the sharer's name and disc and the
  match score: no id, rating, tier or date. `sharedMoment` is the only thing that builds it.

- **A game out of Ranked** (not on the roster, `roster-jan1.md`) keeps its stars, average, scores and place. Its page says "Not in Ranked right
  now. What you earned stays yours." and its button is Play; nothing there asks for a ranked score (`GameMastery.ranked`).

## Where it shows

| Place | What |
| --- | --- |
| Home | One strip (`StoryStrip`): rival online, the season's final week, one step from a star, moment of the week, in that order. It stands in for the old rival line. Challenge is today's friend challenge, for friends only. |
| The room, first round | `RivalMatch` stands where Prepare to Duel does, for exactly as long. If the record isn't there when that begins, Prepare to Duel plays. |
| After a match | The result screen stays first. Its quiet button opens the record (`/rated?match=…&record=true`), with the report behind it. |
| Match report | The rival's band, the season's row, the moment and the stars. |
| Career | Seasons, Mastery and Moments on Overview; every game on Games; the biggest rival on Rivals. |
| `/career?season=…`, `?game=…`, `?moments`, `?moment=…` | The full pages (`StoryPages`), loaded when opened, as clips bring the replay engine. |

The full pages stay dark in the light theme: `holdDarkPage()` (`src/lib/appearance.ts`) holds the whole page dark while one is up,
so theme-check measures them as it does any dark page.

## Files

Pure rules and words `src/lib/rated/story.ts`; server `story.server.ts`, `story.functions.ts`; queries `src/lib/data/story.server.ts`;
phone reads `storyApi.ts` (stand-in `window.__DUELZ_STORY__`); screens `src/components/story/`; styles `src/polish-layout/story.css`;
tier lights `--jz-light-*` and `--jz-story-*` in `tokens.css`. Migrations `20261230100000_ranked_rivals_and_mastery.sql`,
`20261230110000_season_finishes.sql`, `20261230130000_ranked_moments.sql`, all additive.

`GAME_VERSIONS` (`gameVersions.ts`) is what today's deals are stamped with; averages and places start again with a new one.

Checks: ranked-story-check (rules, privacy and migrations on a real PostgreSQL). Screens: `scripts/screens/competitive.ts`;
pictures `bun scripts/shots/competitive-shots.ts`.
