# Stage 9: rooms and tournaments (plan only)

## Status

- **Done:** plan and gallery v1 (1 Dec 2026). PR 1, room formats' rules and stored setting
  (`claude/stage9-pr1-room-formats`, #606, ready for review; switched off by `ROOM_FORMATS_ON`). PR 2, the veto flow, as a
  draft on `claude/stage9-pr2-veto` (built on PR 1's branch; full-suite batch, not to be merged on its own). PR 3, the
  underdog's pick and the Mystery round, as a draft on `claude/stage9-pr3-underdog-mystery` (#642, built on PR 2's branch;
  full-suite batch).
  PR 4, knockout rooms (#655), and PR 5, the 1v1 draft (#659), as drafts stacked on PR 3; PRs 2–5 go in one full-suite
  batch.
- **Paused (Joe, 6 Dec 2026: usage is low, merging first):** PR 6, the commentator, and the Weekend Cup resume after
  Sunday's batch (PRs 2–5) merges; PR 6 also needs #631 on main. A first build of PR 6 is pushed on
  `claude/stage9-pr6-commentator` (no PR yet). The Weekend Cup (below) is a plan only, with Joe's answers.
- **Current head:** see `git log -1` on `claude/stage9-pr5-draft`.

### Joe's answers (4 Dec 2026)

- Agreed as recommended: questions 1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 19 and 20.
- **Question 2, changed:** a tie at the veto cut goes to a spinning wheel holding the tied games; the game it lands on
  stays in. Seeded from the room, the same for everyone; the Mystery wheel component (`FormatWheel`, built in PR 2).
- **Question 9:** agreed, but the settings page doesn't spell out the drop schedule. Each knockout round's title says
  how many go out that round ("2 players knocked out this round", PR 4). PR 1's settings line ("The lowest scores drop
  out each round until one player is left.") gives no schedule, so it stays.
- **Question 14 and PR 6, the commentator:** yes, with the gallery's nine lines and questions 14 and 19 as
  recommended: never during play, on by default under Settings → Sound, following the voice volume. Built after PR 5,
  on main (client only), leaving out any line whose format isn't on main yet. Placeholder sound slots only, then the
  voice line list for Joe to record.
- Tournament questions 15–18 and 21: wait for a separate discussion.

### Joe's decisions (6 Dec 2026)

- **PR 6, the commentator: one commentator, not two.** It is built on Lane D's commentary lines (`src/lib/sound/commentary.ts`,
  the Duelz v3 voice, recorded in #631). It adds:
  - captions, with the player's name in their colour;
  - the rules: rooms of 3 or more, between rounds only, never during play, queued behind other voice lines;
  - a "perfect round" line;
  - its own Commentator switch in Settings, on by default.

  Where Lane D's lines and this plan's nine cover the same moment, Lane D's line is used. It is quick-side work with no
  server change, and it starts once PRs 2–5 and #631 are on main.
- **Tournaments for the beta.** There may not be enough players online for live hour-long events, so:
  1. **A Weekend Cup** on the Score Attack async engine. It opens Friday 6 pm and closes Sunday 10 pm UK. Each cup is one
     category, players play their games any time in the window, there is one board, and prizes follow today's
     small-field rules. The plan is below.
  2. **Knockout rooms** (PR 4) are the live tournament, promoted as "run a tournament with your group".
  3. **The Arena** runs only on beta nights Joe announces, keeping the 4-entrant minimum and the refund. It is off
     otherwise.
  4. **The Category Cup and the Championship** stay off.
  5. **Tournament PRs 7–11** (the tonight strip, posters and the lobby, the Arena table, Swiss cards and the bracket,
     spectating) move to after the beta. Questions 15–18 and 21 are agreed as recommended, to apply when those PRs are
     built.

### The Weekend Cup: plan (6 Dec 2026, not built)

- **What players see:**
  - A Weekend Cup card on Tournaments, from Friday 6 pm to Sunday 10 pm UK, naming the weekend's category.
  - The cup plays as Score Attack does: enter free, play its 6 rounds at any time in the window, one attempt, one board,
    and the final places 30 minutes after the close.
  - The event page, board, nameplates, prizes and flagged-run rules are today's Score Attack screens and rules.
- **What changes:**
  - A new tournament kind, `weekend_cup`, so the daily Score Attack's rules stay as they are. Its event id is
    `weekend_cup:<Friday>`.
  - In `rules.ts`, its window: Friday 18:00 to Sunday 22:00 UK, using the existing UK-time helpers so clock changes are
    handled.
  - The category rotates weekly through the puzzle categories and arcade groups, from the Friday's date, the same for
    everyone.
  - The deal is once, from the event seed, into an async room of kind `weekend_cup`, on the Score Attack engine.
  - The prizes are the Score Attack table with its small-field safeguard (1st from 5 entrants, 2nd from 8, 3rd from 12,
    4th–10th from 50).
  - It runs through the existing `tournaments:tick` Cron Trigger. `TOURNAMENT_KINDS_ON.weekend_cup` is on for the beta.
  - It does not count towards the Championship's monthly Score Attack totals.
- **Server and migration:**
  - Yes, both. There is one new migration, which adds `weekend_cup` to the `kind` checks on `tournament_events` and
    `async_rooms`, and to the analytics events if needed.
  - It rewrites no stored data.
  - The server reuses `finishScoreAttack` and the entry and refund paths, with kind passed through.
- **Checks:**
  - tournaments-check gets a Weekend Cup section: window, entry, play, standings, the safeguard and flagged runs, on
    PostgreSQL, shard `e`.
  - tournaments-screens-check covers the card and the event page.
  - The new screens go in an area file for theme-check and no-wrap-check.
  - migrations-check and server-functions-check also run.
  - **Full suite: yes** (a migration and a server change).
- **Size:** small to medium, about one session. It is roughly 600–900 lines with checks, mostly the schedule, the kind's
  plumbing and the checks; no new screens beyond a card and the event page's title.
- **Joe's answers (6 Dec 2026):**
  - Entry is free for the beta (no coins or ticket; nothing to refund).
  - 6 rounds.
  - It counts towards the general tournament badges, but not Score Attack Champion.
  - The daily Score Attack stays on beside it.
- **When:** after Sunday's full-suite batch (PRs 2–5) merges, with PR 6.

### PR 1's split, changed from the plan

## What the plan covers

- **Room formats:**
  - Veto: 8 games shown, everyone vetoes one at once, the most-vetoed drop out.
  - Underdog's pick: last place chooses the final round's game from three.
  - Mystery wheel: a reveal only. The Mystery round itself is for rooms only.
  - Knockout rooms: the lowest scores drop out each round, down to one player.
  - 1v1 draft: ban, ban, pick, pick, then the wheel shows the decider.
- **Commentator:** placeholder voice slots, with the player's name in a caption in their colour. Only with 3+ players, and only between rounds.
- **Tournaments:**
  - The tonight strip and the TV-guide week.
  - Event posters and the pre-event lobby.
  - The Arena table with streak flames and a ticker.
  - Swiss round cards and the arc bracket.
- **Never a smaller board:** every new screen sits between rounds.

## PRs

| PR | What | Server, data or migration (full suite essential) |
|---|---|---|
| 1 | Room formats: rules, storage, deal stage, phases, server functions | Yes |
| 2 | Veto screens, settings Format and Extras | No |
| 3 | Underdog's pick, Mystery wheel, Mystery round | Yes |
| 4 | Knockout rooms | Yes |
| 5 | 1v1 draft (rooms of two; rated only if Joe agrees) | Yes |
| – | Bans and picks in rooms, from 2 players to 16 (2 Jan 2027, `draft.md`; takes the 1v1 draft further) | Yes |
| 6 | Commentator (after PRs 2–5 and #631 are on main) | No |
| 7 | Tonight strip and week guide (after the beta) | No |
| 8 | Event posters and the pre-event lobby (event channel) (after the beta) | Yes |
| 9 | Arena live table: flames and ticker (after the beta) | Yes |
| 10 | Swiss round cards and the lit bracket (after the beta) | No |
| 11 | Spectating (waits for stage 3: Follow, private channels) (after the beta) | Yes |
| – | The Weekend Cup (plan above; on Joe's word) | Yes |
| 12 | Docs | No |

PR 1 goes first. PRs 7–11 wait until after the beta (Joe, 6 Dec 2026). The gallery has the details, new checks and open questions.
