# Ratings interface (wave 3, session W3a)

What W3b (matchmaking and the match engine), W3c (the screens) and W3d (4 and 8 players) build on. Kept current with
the code: the types are `src/lib/data/ratings.ts`, the server's functions `src/lib/rated/ratings.server.ts`, the pure
rules `src/lib/rated/`, the constants `src/lib/rated/glicko.config.ts`. How it works and why: `docs/rated/README.md`.

Every rating is the server's. The phone never sends a rating, a result or a change; it reads them through the four
server functions in `src/lib/rated/ratings.functions.ts`. Status: built and checked (`scripts/ratings-check.ts`).

## Server only: `finishRatedMatch(client, result)` / `recordRatedMatch(client, result)`

```ts
import { finishRatedMatch } from "@/lib/rated/rewards.server";
const outcome: RatedMatchOutcome = await finishRatedMatch(await adminDb(), result);
```

The match engine (W3b) calls **`finishRatedMatch`** once a rated match has finished, with the service-role client:
it is `recordRatedMatch` (`src/lib/rated/ratings.server.ts`: ratings, placement, tiers, history, events, Joules
amounts) followed by the competitive badges each live player's record now earns (each player's `badges`). The two
are split so the ratings engine itself reaches no economy module (a Legendary badge pays coins): code named as
matchmaking that imports `recordRatedMatch` stays clear of economy-neutral-check. Neither is a server function: no
`*.functions.ts` names them, and the database functions they call are executable by the service role only
(`ratings-check` proves both). An optional third argument, `nowMs`, is the server's time (checks only).

`result: RatedMatchResult`:

| Field | Meaning |
| --- | --- |
| `matchId` | uuid; **idempotent**: the same id again answers `status: "duplicate"` with the stored changes, moving nothing |
| `format` | `{ kind: "duel", bestOf: 3 \| 5 \| 7 }` or `{ kind: "placings", players: 4 \| 8 }` |
| `choice` | `"mixed"`, `"puzzles"` (All puzzles) or `"arcade"` (All arcade) |
| `players` | `{ playerId, side: "live" }` or `{ playerId, side: "recorded", run: { runId, ownerId, source, flagged? } }`; `ownerId` must be `playerId`; `source` is `"rated" \| "room" \| "daily" \| "practice"`; `flagged: true` is a backstop (a run flagged as a whole) |
| `games` | in the order played; a 1v1 stops once decided (2–0, 2–1 in a best of 3; a game after the decision or an undecided short match is `bad_games`): `{ type, pool, category, version: "classic", signature, scores: { [playerId]: number } }`; `pool` and `category` must be what the server works out from `type` (else `pool_mismatch`); every player has a score |
| `games[].gradeExtras` | optional, **the server's stored grade `extra` for each player in this game** (keyed by playerId), passed as stored: the engine reads the server's flag from it (`extra.flagged === true`, reason `extra.flagReason` or `server_replay`). A flag on a grade that already scored 0 for it (`extra.brokenLog`, every match made from 25 Dec 2026): the match is rated as any other, the flagged player gets no Joules, and the flag is logged. Any other flag: nobody's rating moves, nothing counts for placement, streaks or badges, the flagged player gets no Joules, and the flag is logged in `moderation.rated_flags` for Joe (`moderation.rated_flag_queue()`) |
| `placings` | 4 and 8 players only: `{ [playerId]: place }`, 1 = first, level players share a place |
| `rematchOf` | optional: the match this one is a rematch of (Revenge) |
| `finishedAt` | optional ISO time; the server's now when left out (the UK day of the 4th-match rule is taken from it) |
| `forfeit` | optional `{ leavers: string[] }` (W3b, Joe 12 Nov 2026): the live players away for more than 20 s before the match was decided. Each leaver takes a full loss and every player who stayed a full win, at the normal weight, whatever the games' scores (a 1v1 carrying a forfeit may end undecided: 1–0, 1–1); it counts as a placement match and for streaks and badges like any result; a leaver earns no Joules, a stayer the normal win Joules. In 4 and 8 players the `placings` put every leaver below every player who stayed (else `bad_placings`). Leavers must be distinct live players and at least one player must have stayed (else `bad_match`). A flagged run still comes first: nobody moves. An abort (a player left before the first game's intro) never reaches `finishRatedMatch`. Touched for it: `src/lib/data/ratings.ts` (the field), `src/lib/rated/match.ts` (`checkMatch`, `applyMatch`); ratings-check section "a forfeit". |

What it does, in one transaction per match (retried on a concurrent change to any player's row):

1. **Comparisons.** A 1v1: each game is one result (higher score wins the game, level is a draw) against the
   opponent. 4 and 8 players: the final placings, a placing counting as a win against everyone below and a loss
   against everyone above; each game's weight is spread over the other players, so the whole match moves a rating
   about as much as one 1v1 (W3d's rule).
2. **Weights.** Each game weighs `GAME_WEIGHT` (½: a best-of-3 won 2–0 weighs one match) in its pool for All puzzles
   / All arcade, half that for Mixed; its category's rating moves at the full game weight.
3. **Who moves.** Live players fully. A recorded run's owner exactly half (`RECORDED_OWNER_FACTOR`), only when the
   run came from a rated game, and not past `RUN_USES_PER_DAY` (5) uses of that run in a UK day (W3b enforces the 5;
   every use is recorded here, in `rated_run_uses`, read back by `rated_state`'s `runs`). Room, Daily and Practice runs never move their owner. From the
   4th rated match between the same two live players in a UK day, the match plays but neither moves against the other
   (`frozen: "same_opponent_today"`), and neither earns Joules (Joe, 26 Dec 2026).
4. **Glicko-2** per rating (`src/lib/rated/glicko2.ts`), with the match as the rating period, the RD floor schedule,
   idle time and the 100 floor (README).
5. **Placement, Joulz Rating, tier, history, events, Joules, badges** (below).

`RatedMatchOutcome`: `{ ok: true, status: "recorded" | "duplicate", matchId, players: RatedPlayerChange[] }`, or
`{ ok: false, reason, message }` with `reason` one of `bad_match`, `bad_format`, `bad_players`, `bad_games`,
`bad_placings`, `pool_mismatch`, `busy`, `error` (nothing stored).

`RatedPlayerChange`: `playerId`, `side`, `moved`, `frozen` (`same_opponent_today` | `recorded_unrated_source` |
`recorded_daily_limit` | `flagged_run` | null), `changes` (each rating moved: `key`, `before`, `after`, `delta`, `rdBefore`,
`rdAfter`), `flagged` (this player's run was flagged), `joulz` (before / after, null in placement), `placement` (`played`, `of: 5 | 3` (3 after a season reset, docs/seasons/README.md), `done`, `label`,
`results` (the boxes so far, this match's included; after a reset only that placement's, numbered 1–3), `justFinished`: show the reveal), `tier` (before / after `TierView`, null in placement), `result` (`win` / `loss` /
`draw`; first place is a win), `place` (4 and 8 players), `joules`, `badges` (competitive badges newly awarded).

## Read by the phone (server functions, `src/lib/rated/ratings.functions.ts`)

| Function | Answers |
| --- | --- |
| `getMyRatingsFn()` → `getMyRatings(client, userId)` | `PlayerRatings` for the signed-in device |
| `getRatingsForFn({ playerId })` → `getRatingsFor(client, playerId)` | another player's `PlayerRatings` (the same hiding) |
| `placementStatusFn()` → `placementStatus(client, userId)` | `PlacementStatus`: `{ played, of: 5 | 3, done, label, results }` ("Placement 1 of 5"; "Placement 2 of 3" after a season reset); `results` is each placement match so far, in order: `{ n: 1–5, matchId, result: "win" \| "loss" \| "draw", at }` (the five boxes, the same on any device) |
| `getTierLadderFn()` → `getTierLadder(client)` | `TierLadderRung[]` with each tier's live share of rated players |

`PlayerRatings`: `placement`; `joulz`, `tier`, `pools`, `categories` are null while in placement (every rating hidden).
A pool or category is `{ status: "not_played" }` ("Not played yet", never counted against you) or
`{ status: "rated", rating, rd, matches, provisional }`.

## Each game's own rating (2 Jan 2027; README "A rating for every game")

- Server: `rateMatchGames(client, matchId)` (`src/lib/rated/gameRatings.server.ts`; `finishRatedMatch` calls it) answers
  `recorded` | `duplicate` | `not_counted` (4 or 8 players, or stored before counting began) | `failed` (owed: the
  standings job's `rateOwedGames`). It reads the stored match only, so it takes no result from its caller.
- Phone: `myRankedRosterFn()` (`gameRatings.functions.ts`; `useRankedRoster` in `rosterApi.ts`), the signed-in player's
  own and nobody else's: `{ ok, roster: { season, placement, sinceMs, puzzles, arcade } }`, each side
  `{ rating, played: [{ type, rating, wins, losses, draws }], rest }`. Every `rating` is null in placement.
- Pure: `rateGames(match, outcome, finishedMs, pre)` and `strongestFirst` (`gameRatings.ts`).
- Database (service role only): `public.rated_game_ratings`, `rated_game_matches`, `rated_game_start`; functions
  `rated_game_state`, `rated_game_apply`, `rated_game_owed`, `rated_game_list` (`src/lib/data/gameRatings.server.ts`).

## Pure (phone and server, `src/lib/rated/tiers.ts`)

- `shownTierFor(prev, rating, standing, advance)` → `{ view, floorGrace }`: the tier shown, through the tier floor
  grace (kept 3 more counted matches below the floor; `view.floorGrace.matchesLeft`). Every `TierView` the server
  answers comes from it.
- `tierFor(rating, standing?)` → `TierView` (no grace). `standing: TierStanding` = `{ capsActive, stormOk, top500Ok, rank, share }`
  from the standings job (`capsActive` once there are 1,000 rated players; `stormOk` / `top500Ok` in the share or
  within its 3-day grace); without it, or with the caps not active, the tier goes by rating alone. Labels: "Volt II", "Top 500 #37";
  `heldBack.label` "Storm-rated, top 4%"; `next` the next step up and the points to it.
- `TIER_DEFS` (the thresholds), `tierFromRating(rating)` (rating alone), `tierLadder(shares)`, `tierRank(tier)`.
- `src/lib/rated/match.ts`: `gamePool(type)`, `gameCategory(type)` (the server's pool and category for a game),
  `placementOf(played)`, `joulzRating(pools, recentGames)`.

## Guests

Guests play rated matches (placement included) once rated play is on for everyone: W3b gates a guest's queue on
`guestsMayPlayRated()` (`src/config/ratedConfig.ts`). `recordRatedMatch` takes a guest's `playerId` (their auth user id)
like an account's; the ratings carry to the account at sign-up unchanged, because wave 1's linking keeps the same id.
Guests earn no badges (C2's are for accounts); the account's first badge sync awards what its rated record earned.

## For D2 (Joules) and the weekly challenges

- `ratedMatchJoules(format, result)` (`src/lib/rated/joules.ts`): best of 3, 150 a win and 100 a loss; best of 5 or 7,
  and 4 or 8 players, 1.5 times that (D2's own amounts). Each live player's amount is stored on their row of the match
  (`rated_match_players.joules`) and in the outcome, and credited through D2's hook under `ratedJoulesKey(matchId, playerId)`
  (`rated_match:<match>:<player>`): `finishRatedMatch` calls D2's `creditRatedMatchJoules` with it, so it pays once.
  Recorded runs' owners earn none.
- `RATED_PLAY_FOR_EVERYONE` (`src/config/ratedConfig.ts`, false): the one switch W3b and the weekly challenges share;
  `ratedChallengesDrawable()` answers it, and D2's weekly draw takes R challenges only while it is on; their progress
  reads `readRatedWeekMatches` (`public.rated_week_matches`).

## Analytics (`src/lib/data/events.server.ts`)

`rated_match_finished` (one per live player; props `format`: bo3 / bo5 / bo7 / 4p / 8p, `choice`, `result`,
`opponent`: live / recorded), `placement_finished` (`tier`), `tier_changed` (`from`, `to`; after a match or from the
standings job).

## The standings job

`runStandingsAndBadges(client)` (`rewards.server.ts`; `runStandingsJob` in `ratings.server.ts` without the badges),
hourly at :23 UTC on a Cloudflare Cron Trigger (`src/lib/rated/tasks/standings.task.ts`, `vite.config.ts`
`RATED_TASKS`). Answers `{ ratedPlayers, capsActive, changed: [{ playerId, from, to }] }`.

## Seasons (wave 4 W4d, docs/seasons/README.md)

- `finishRatedMatch` notes each live player's match in the season they are in (`noteRatedMatchInSeason`, with the tier
  shown after it), and `runStandingsAndBadges` each tier change (`noteTierInSeason`); a failed note never fails the match.
- At a season's end Joe's close runs `public.ratings_season_reset`: every placed player's ratings a third of the way back
  to the average, wider uncertainty, and placement back to 2 of 5 (`rated_profiles.placement_from` 2), so the new
  season's placement is 3 matches (`placementOf(played, from)`, `of: 3`) and the Joulz Rating is worked out again when
  it finishes.
