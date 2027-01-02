# History: Rooms, rated play and tournaments

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). Rooms (fixes, settings, 16 players, claiming, public ids, security), Daily and async rooms, friend challenges, sharing, ranking and the round engine, rated matchmaking and ratings, leaderboards, seasons, tournaments.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

- **Player colours, icons and podium awards** (17 Oct 2026, presentation and room data only, no version stamps):
  `src/lib/duel/playerLook.ts` (ten colours `PLAYER_COLOURS`, each ≥ 4.5:1 on the background and under the badge's
  near-black glyph, every pair ≥ 10 ΔE2000 apart with normal vision and simulated protan/deutan/tritan vision; sixteen
  icon ids; `resolvePlayerLooks`, the same on every phone and the server), `playerLook.server.ts` (the server picks a free
  colour on join, the device's remembered one when free, retrying on the unique `(duel_id, colour)` index; `setPlayerLookFn`
  changes colour/icon in the lobby only; `rematchFn` stores slot colours so Play again keeps them), `PlayerBadge` (initial
  or icon on the colour, beside the name in the lobby, round results, standings, both final screens and chat; never colour
  alone; the winner reveal shows no player). Icons are original line drawings (`src/components/duel/playerIcons.tsx`, no
  library; always on, the `PLAYER_ICONS_ENABLED` switch removed on 7 Nov 2026). Columns `duel_players.colour`
  / `.icon` come from `supabase/migrations/20261017120000_player_colour_icon.sql`, **applied** (live on Joe's Supabase);
  on a database without it rows have no colour, phones show slot colours with initials and the lobby hides the picker;
  RLS is unchanged (clients only read). Awards (`src/lib/duel/podiumAwards.ts`, `PodiumAwards`): Fastest Finger,
  Perfectionist, Comeback Kid (≥ 2 places), So Close, each only when earned, non-winners first, fixed tie-break (figure,
  fewer awards, final place, slot), from results every player can read; cue `room.award`, skipped with the animation under
  reduced motion or reduced effects. player-looks-check (~5 s) proves the palette, unique colours through joins (racing
  too), lobby changes, leaves and Play again with the real server code, the pre-migration fallback, no new client writes,
  the migration on a local PostgreSQL where installed (unique index, constraints, the real `restart_duel_room`, RLS), and
  awards identical for any row order and only when earned.
- **Practice bests, live "finished" pings and the arcade reveal chart** (17 Oct 2026, presentation and room data only, no
  version stamps): practice keeps each game's best on the device (`practiceBest.ts`; practice_plays stays server-only)
  under the game's version-stamp signature (`practiceStamps.ts`: every top-level `…Rev` / `…Version` / `speedPar` of the
  dealt puzzle), so a game dealt under new stamps starts a fresh best; the list's cards show "Best 132" from
  `PRACTICE_STAMPS` (`practiceStamps.data.ts`, built by `bun scripts/practice-stamps.ts`; **re-run it after any change to a
  stamp a generator deals**, practice-bests-check fails until then); the reveal's "New best!" (`NewBestMoment`, cue
  `shared.momentcard`) shows only when an earlier best was beaten, never on a first run, and is skipped with reduced
  motion or effects. In a room's live round, other players finishing show as a slim strip, "Ali and Jo finished ✓" with
  their badges (`finishedPings.ts`, `FinishedPings.tsx`), laid over the score strip (the arcade header's score and round
  label on arcade play screens), never the play area, timer or controls; silent; no score, answer or result, ever. It
  reads `duel_players.submitted_round`, written by `submitAnswerFn` after the result row is stored and cleared by
  `rematchFn` (`finishedPing.server.ts`); the column comes from `supabase/migrations/20261017140000_player_submitted_round.sql`,
  **applied** (without it no pings show and nothing else changes). Its range was 0–7; `20261109120000_submitted_round_max_rounds.sql` (9 Nov 2026 hotfix, idempotent, applied) widens it to `MAX_ROUNDS` (12), since rounds 8–12 failed the check silently (submitted-round-check: a 12-round room on a local PostgreSQL). The room answer reveal for arcade
  games places every player on one "snake" line that bends round in three rows, 0–50, 51–100 (right to left) and
  101–150, labelled 0, 50, 100 and 150 at the ends and bends (`arcadeChart.ts`, `ArcadeScoreChart`; the only look):
  badges with names, **no points figure for anyone** (your own score is the reveal's big number; exact scores are for
  the results screen), stacked into lanes when they would touch, "You" ringed and labelled (never a colour). To place
  the markers, the reveal phase's arcade progress entries (sent only to players whose own answer is stored) carry each
  other player's stored score, never drawn; answers, lines and details stay closed until the results screen
  (reveal-window-check). Checks: practice-bests-check (~2 s), finished-pings-check (~2 s), arcade-chart-check (~1 s),
  room-extras-check (headless Chromium, ~3 min, its own shard `play14`: ping placement at 414×896 home-screen app and 390×844,
  the snake with 2/6/10 players, every marker's place and no numbers;
  `--shots=<dir>` saves screenshots).
- **Room and layout fixes** (18 Oct 2026; no version stamps, no game's scoring changed):
  - *Room scoring = practice scoring.* `submitAnswerFn` grades through `gradeRoomAnswer` (`src/lib/duel/roomGrade.server.ts`),
    the same `gradeAnswer` practice calls plus the server's receipt time. An answer received in the reveal phase arrived after
    the clock (0 ms left): it used to be measured from the reveal's own `phase_started_at`, which dropped every tap or action
    after ~1.5 s, so a time-out landing just after the buzzer scored 0 (Flash, Bang On, Ascend, Lightbender). The room page
    sends one answer per round (a stage's own submit and the time-out's draft never both go: an empty draft could beat Forage,
    Nucleus, Gridlock, Tessellate, Exact or Double Take's real answer), sends the round's draft if the room reached the reveal
    first, tags drafts with their round (a reload mid-round keeps the restored one), and "everyone answered" counts active
    players only (phone and both server functions). room-practice-grade-check (~15 s) grades 42,690 stored, tap-log, arcade and
    sample answers for all 74 active games as practice and as a room (puzzle phase 80 ms / 1.2 s late, reveal +0.1 s / +3 s).
  - *Arcade play screen height.* In an iOS home-screen app the play screen is `min(100dvh + inset, screen)` and html
    `min(100% + inset, screen)` (`--standalone-short` is now the top inset, `--standalone-screen` the screen's height, neither
    read from layout): a shortfall measured once per screen size used to stay on a layout viewport WebKit had since grown to the
    whole screen (after a room's keyboard, after a few runs), pushing the lowest controls 48 px down (Rainbow Bridge and Mixed
    Signals in rooms, Fission's arrows after repeat plays). arcade-room-practice-check (headless Chromium, ~2 min, in thirds since 25 Oct 2026 on `play15`, `play7` and `play8`)
    draws every arcade play screen in a room and in practice at 848, 896 and 848 again and fails unless room = practice box for
    box and everything ends 16 px above the bottom; fission-repeat-check (~2 min, `play15`) plays Fission four times in a row.
  - *Silent puzzle replays.* The results screen's (and podium's) time-lapse and moment cards play no sound effects: their own
    cues are gone and, while a time-lapse is up, cues named for a game (its Reveal board's) are not played (`quietForReplay`
    in `src/lib/sound.ts`; shared, room and UI cues, voices and direct sounds still play). replay-sound-check (~2 s).
  - *Lobby looks.* Your own row has a "Change ▾" chip; icons, like colours, are one per room (taken ones greyed out, refused by
    `changePlayerLook`, dropped on join, a racing join's duplicate cleared for the higher slot). No migration (no unique index:
    two taps in the same instant could share an icon, harmless).
- **Room screen fixes** (19 Oct 2026; display and room data only, no version stamps, no scoring or grading changed):
  - *Chat* (`src/lib/duel/chatNotice.ts`): placeholder "Chat…"; the chat button shows only other players' unread
    messages, in gold; between rounds a live message from another player shows a toast (their badge, name, first words;
    tap opens the messages) with `playBlip` and a light haptic, at the screen's bottom since 22 Oct 2026 (slides up,
    above the home bar and every control pinned there, `chatToastPlace.ts`; chat-notice-check's browser pass,
    `scripts/chat-toast-browser.ts`, proves it at 414×896 app, 375×667 and desktop); during a round (intro countdown to reveal) nothing but a
    small silent dot on the play header (`RoundChatDot`). chat-notice-check (~1 s, happy-dom).
  - *Finished pings* only for a finish before the buzzer (`src/lib/duel/buzzer.ts`: received in the puzzle phase with
    ≥ 1 s left on the round's own clock, an arcade run's length or the time limit); never a time-out draft, an answer at
    the buzzer, a late one or a run played to the end.
  - *Round leaderboard*: the time column is on the round's own clock and shows it whole ("90s") for anyone who reached the
    buzzer; Bang On shows no time (its stored figure is a distance, "avg N ms off"); arcade runs, Flash and Bang On are
    judged by score alone ("Scored" / "✗", `scoreOnlyVerdict`); summaries fixed to match the stored result (Ascend tap
    logs, Operator's tries suffix and limit, Nucleus/Forage curves, Counterweight's scales, Target rev 1's made distance,
    Hats rev 1, Lights Out, Pull!'s empty shots). round-time-check (~3 s) proves it for every active game.
  - *Awards* (`podiumAwards.ts`): Fastest Finger a full solve of 110+ using at most half the clock (120+ until 19 Oct, decision on #117); Perfectionist the most
    150s; Comeback Kid a climb of 2+ places onto the podium, rooms of 3+ only; So Close a genuinely small gap
    (`isGenuinelyClose` in nearMiss.ts); better figure first, then non-winners. player-looks-check.
  - *No blue boxes* (styles.css): no tap highlight, focus outline/ring or text selection on touch (inputs excepted);
    keyboard focus rings only with hover and a fine pointer. touch-highlight-check (headless Chromium, ~1 min, `play6`).
- **Room follow-ups to the score bands** (19 Oct 2026; room flow and display only, no scoring or band changes): a failed
  room send is retried while the round takes answers (`roomSend.ts`, room-send-check); the round's draft is kept in
  localStorage so a reload keeps it (`roomDraft.ts`, room-draft-check); arcade-clock rounds wait 5 s longer for a late
  stage's run before the time-out and phase close, phone and server (`roomClose.ts`, room-late-run-check); the shared clock
  is re-measured every round and on returning to the app (`clock.ts`, `useDuel`, clock-round-check). The leaderboard and
  reveals show the progress a puzzle's credit counts for Chroma Lines, Shikaku, Lamplighter, Tessellate, Jumbled, Swapword
  and Slider (`progressFigures.ts`, whose counts the graders call), and the curve games' costs as the total's
  (room-figures-check, which also regrades `scripts/fixtures/progress-figures-grades.json.gz`, 3,420 grades of those seven
  games on every score revision recorded on main before the move by `scripts/progress-figures-record.ts`, and fails on any
  difference). The server's close reason ("all_answered" / "timer") comes from `puzzleCloseReason` (beta-recording-check).
  All five new checks take under 10 s.
- **Sharing results** (21 Oct 2026, presentation and beta recording only, no version stamps): the room's final screen
  (Podium and FinalResult) has Share beside Play again (`RoomShareButton`, `th-btn-teal`, one line, 48 px). It goes through
  `shareResult()` (`src/lib/share/shareResult.ts`: title, lines, image, link; reusable for the daily challenge and friend
  challenges): the share sheet (`navigator.share`, the link inside the text, never also `url`; the PNG attached where
  `canShare({ files })`), else the text and link copied and "Copied". Text and link from `roomShare.ts` ("I came 2nd in a
  6-round {APP_NAME} room – 612 pts. Play: <link>"; always the room's link with `?ref=share`; where it leads is decided when
  it's opened, in `JoinFromLink` (`shareLinkJoinable`: the lobby, not disbanded, a seat free → the lobby's join; else a
  redirect to `/?ref=share&room=CODE` and the welcome card), so friends who open it after Play again join the next game and
  no newcomer lands on "This game has finished"). The card (`resultCard.ts`, 1080×1350, drawn when the screen opens so iOS can attach
  it to the tap): APP_NAME, place and total, the top three with medals, the round games' icons (`gameIconImages.tsx`: the
  arcade painters, puzzles' GameIcon SVGs rasterised) and the room code; built only from what the final screen shows, never
  an answer or puzzle. Beta counts (`shareRef.ts` → `recordShareEventFn`, fire-and-forget): `share_tap` (room, place,
  method), `arrival` (the first `?ref=share` visit per device, counted by the root route) and `arrival_finished` (that device's
  first final screen). A home arrival (never a room-lobby one: the lobby is the welcome) sees a one-time welcome card at the top
  of the Play tab on that visit only (`ShareWelcomeCard`, the only Play tab change; the first-time intro is skipped for it,
  as for a room link): "YOUR FRIEND PLAYED {APP_NAME}", TRY A PRACTICE GAME (Warm up's first game), NEXT PUBLIC GAME: {day
  time} (the Tournaments tab, only when one is scheduled) and a ✕, counted as `arrival_welcome` (`shown`, then `dismissed`,
  `practice` or `public`). Table `share_events` from `supabase/migrations/20261021120000_beta_share_events.sql`, **applied**
  (without it the writes fail quietly; queries in `docs/beta-sql.md` section 7). share-check (~1 min, `play17`).
- **Daily challenge and async rooms** (21 Oct 2026, the beta's daily; no game's rules, scoring or grading changed, no
  version stamps): an *async room* (`src/lib/duel/asyncRoom.ts` timings, `asyncRoom.server.ts` engine,
  `asyncRoom.functions.ts` calls, `src/components/async/AsyncRun.tsx` / `AsyncResults.tsx`) is a set of rounds dealt once
  on the server from a seed and stored (`async_rooms` + `async_room_secrets`), played by each player at their own time:
  a round starts when the player taps READY (no auto-start), the server stores that start (`async_results.started_at`) and
  only then sends the round's puzzle; every timing after it is the room's (`roomTimeoutMs`, `roomPuzzleCloseMs`, then a
  late answer with 0 ms left until the reveal's length, then missed = 0), and grading is `gradeRoomAnswer` on that start
  (so practice's). The phone keeps the room's one-answer sender, stored draft and stage state, so a reload continues the
  same round on the same clock. One attempt per device per room (unique index); answers, the private half and other
  players' scores never leave the server before the player's own result (the board only once they finish or the day
  closes). The dailies (`src/lib/duel/daily.ts`, `daily.server.ts`, `daily.functions.ts`): Daily Puzzle (one active game
  per puzzle category) and Daily Arcade (three active arcade games), dealt on the UK day's first start under
  `daily_<kind>:<YYYY-MM-DD>`, avoiding yesterday's games and banked boards; closes at UK midnight (no round starts after
  it; a round started before it finishes); boards ranked by the room tie-break, count shown from 20 players, names as set
  with offensive ones refused (`boardName.server.ts`), start rate-limited (`DAILY_START_LIMIT`). Screens: the Play tab's
  Daily challenge card (`DailyCard`, hidden until the status call finds the tables), `/daily` (tabs Puzzle / Arcade,
  Today / Yesterday, `DailyBoard`), Profile's Daily row (`dailyRecord.ts`: streak and bests, device only). Beta events in
  `async_events` (`recordAsyncEvent`; docs/beta-sql.md section 8, Q8a–c). Migration
  `supabase/migrations/20261021130000_async_rooms_daily.sql` is **applied**: on a database without it the card is
  hidden and nothing else changes. RLS: no client writes at all; clients read only the leaderboard columns of attempts
  on an open board (plus their own row) and the rooms' window columns. daily-check (~15 s; the SQL on a local PostgreSQL
  when installed) proves it; the daily screens are in theme-check and no-wrap-check (`scripts/theme-screens.ts`,
  `scripts/daily-fixture.ts`); `bun scripts/shots/daily-shots.ts` draws the review screenshots
  (`screenshots/daily-oct-2026/`). A friend challenge can reuse the engine as is (kind `challenge`). The deal
  (`dailyRoundOrder`) is the one place the daily reads categories (category-pool-check allows it there only); the stored
  daily keeps its types and puzzles, so a later category move or retirement never changes it (daily-check).
- **Friend challenges** (22 Oct 2026, on the daily's async rooms; no game's rules, scoring or grading changed, no
  version stamps): a challenge is an async room of kind `challenge` (`room_key` `challenge:<CODE>`, 6 characters from
  `CHALLENGE_CODE_ALPHABET`) plus a row in `challenges` (`src/lib/duel/challenge.ts` rules, `challenge.server.ts`,
  `challenge.functions.ts`, `challengeApi.ts`, route `/challenge?code=`). Made from the Play tab's "Challenge a friend"
  card (`ChallengeCard`; categories as the lobby, arcade allowed, 3 / the lobby's 6 or 7 / 10 rounds, never more than
  the categories hold games, `challengeRoundOrder`), the creator plays it alone first and gets the link at the end;
  or from any finished room's podium or two-player final screen (`RoomChallengeButton`: first tap makes or finds the
  game's challenge, second tap shares): the room's own stored puzzles and every player's stored results copied as
  finished attempts (never regraded; one challenge per room game; a round's start is set from its stored time left,
  since rooms keep no per-round start). Friends play the stored rounds through the async-room calls (graded as rooms
  and practice), with `rivals` on `AsyncRun` (`src/components/async/rivals.tsx`): the earlier players (attempts
  finished when this one started, a fixed set) ping "finished ✓" when the friend's own clock passes their stored
  receipt time (`challengePingsFn`, polled each second, slots only; the room's buzzer rule measured at receipt),
  then the reveal (arcade chart), the round leaderboard and standings from `challengeRoundBoardFn` once the friend's
  own result is stored (that round and earlier only; others' rows through `rivalRow`: no answer, `extra` numbers and
  booleans only), and the room's Podium with awards (`actions`: Share, Challenge someone else, New challenge, Done).
  Up to 20 players (server and a database trigger), the link lasts 7 days, one attempt per device; making one is
  rate limited (`CHALLENGE_CREATE_LIMIT` and 10 an hour counted from `challenges`). Profile's "Your challenges"
  (`YourChallenges`: device-remembered codes, `challengeRecord.ts`, plus the server's) shows "Sam beat you 612–580".
  The daily's results and today's board have Share ("I scored 612 on today's Daily Puzzle – can you beat it? <link>",
  `dailyShare.ts`, `shareResult` with `linkPrefix: ""`). Beta: `challenge_events` (created, link_opened,
  friend_finished, followup_room / followup_daily from the device), queries in `docs/beta-sql.md` section 9.
  Migration `supabase/migrations/20261022120000_friend_challenges.sql` is **applied** (after
  20261021130000); without it the card, the podium button and Your challenges stay hidden. challenge-check (~12 s;
  the SQL on a local PostgreSQL when installed); the screens are in theme-check and no-wrap-check;
  `bun scripts/shots/challenge-shots.ts` draws the review screenshots (`screenshots/challenge-oct-2026/`).
- **Share sources** (22 Oct 2026): `share_events.source` (`room` / `daily` / `challenge`, existing rows `room`; added
  in `20261022120000_friend_challenges.sql`) on every Share tap and on arrivals from `?ref=daily` / `?ref=challenge`
  links (`noteLinkArrival`; still one arrival per device), with `daily_kind` / `challenge_code`; queries Q-S4/Q-S5 in
  `docs/beta-sql.md` section 7.
- **Room settings** (31 Oct 2026; room setup and presentation only, no game's rules, scoring or stamps changed):
  under the lobby's room code a summary line for everyone ("9 rounds · Pattern, Logic, Retro, Sports · about 16 min",
  a preset's name when the picks are one) and, for the host, **Room settings**, a sheet (`RoomSettingsSheet`): presets
  Mixed (the default: Word, Speed, Attention, Pattern, Logic and the arcade groups), Puzzles only and Arcade only
  over ten colour chips (the six puzzle categories, then Retro, Sports, Cards & Board, Action from `arcadeGroups.ts`;
  at least one stays on; editing a chip deselects the preset), then rounds as 3 / 6 / 9 / 12 over a 3–12 slider, linked
  both ways (default 6), capped at the picks' room-eligible games ("Only 6 games in your picks…") with the room's
  estimated length live (`estimateRoomMinutes`). Rules in `src/lib/duel/roomSettings.ts`; the server's only writer is
  `changeRoomSettings` (`roomSettings.server.ts`, through `setRoomSettingsFn`: host only, lobby only, validated, written
  with the room still waiting). Stored in the existing `duels.selected_categories` jsonb (no migration): the picks, then
  a `rounds:N` token, which marks a settings room. Rooms without it keep `pickRoundOrder` exactly (6 rounds, 7 with all
  seven categories) until their host saves; the daily and challenges never read settings. Settings rooms deal through
  `dealRoomRounds` (`roomDeal.ts`) from the room seed: shares within 1, a seeded mixed order with no pick twice running,
  no game repeated within a pick before its games are used, the host's last three rooms avoided as before. A new room
  starts from the host's last settings (`rememberedSettings`; an older room's Arcade read as all four groups, the
  deleted memory option as nothing); Play again keeps them. `ROOM_SETTINGS_PLUS_ONLY` (`betaConfig.ts`, false) would
  keep them for Duelz Plus hosts. Intros take the game's colour (`data-intro-accent`: the category's for a puzzle,
  the group's for an arcade game) on the gradient, title (a fifth lighter, `--intro-title`), dot, labels, tray, ring
  and dots; Ready stays gold. room-settings-check (~10 s) proves presets, the cap, the sheet in happy-dom, server
  refusals, 29k seeded deals and older rooms' deals (`scripts/fixtures/room-settings-legacy.json`, recorded on main);
  theme-check draws the sheet and lobby and checks the intro colours at 414×896 app and 375×667; shots
  `bun scripts/shots/room-settings-shots.ts` (`screenshots/room-settings-oct-2026/`).
- **Rooms of 16 and the colour wheel** (31 Oct 2026, `docs/room-16-oct-2026.md`; presentation and room data only, no
  stamps): `MAX_PLAYERS` 16 (`roomCapacity`, `roomSeats.ts` `seatFor`: the 17th join is refused "That room is full (16
  players)."); migration `20261031150000_room_16_players.sql` (slots 1–16, colours 0–31, share counts 1–20) is **applied**
  (on a database without it the 11th join is refused as full (10) through `RoomSeatsError` and wheel colours past 9
  seat as no colour). Lobby players in two columns; round results and standings compact from 11 players with my row pinned
  (sticky, the list `overflow: clip`); the arcade chart the top 8 plus me from 11 players (`chartShown`); the podium the top three, "Your
  place" and my row (`See all`); the reveal's chart panel never shrinks below its chart (the 375×667 four-part-line
  overlap). Colours: `PLAYER_COLOURS` is a 32-swatch wheel (indices stored, never reorder; 0–9 the October ten), every
  pair ≥ 14 ΔE2000 (`PLAYER_COLOUR_MIN_DE`), drawn by `ColourWheel` in `RoomLobby.tsx` (Profile's default, the lobby's
  own chip for this room); a taken default gives the nearest free swatch (`nearestFreeColour`). Apex draws only the 3
  nearest ghosts (`nearestRacingGhosts`). room-16-check (~1.5 min, `play14`); `bun scripts/room-load-test.ts` (a tool:
  bots on an in-memory test copy, report in the doc); shots `bun scripts/shots/room16-shots.ts`.
- **Room scoring choice** (6 Nov 2026; room setup and standings only, no game's rules, scoring, grading or stamps
  changed; `src/lib/duel/scoringMode.ts`): the room settings sheet's Scoring control, **Total score** (the default,
  every room before it) or **Placings** (each round gives points by place: 2 players 1, 0; 3: 3, 1, 0; 4: 5, 3, 1, 0;
  5–8: 10, 7, 5, 4, 3, 2, 1, 0; 9–16: 15, 12, 10, 8, 6, 5, 4, 3, 2, 1, then 0; level round scores share the place and
  the higher points; most points wins, then the total score, then the existing tie-break time). `standings()`,
  `duelOutcome`, `podiumAwards` and Play again's saved winner take the mode; Placings rows add `points`,
  `roundPoints`, `roundPlace` (Total rows are unchanged, field for field and in markup). Stored in `duels.scoring_mode`
  from `supabase/migrations/20261108120000_room_scoring_mode.sql`, **applied**; on a database without it the row
  has no column, every room reads as Total (`roomScoringMode`), the sheet and the lobby's "Scoring:" line are hidden
  (`hasScoringColumn`) and the server refuses Placings with a message. Only `changeRoomSettings` writes it (host,
  lobby); new rooms take the host's last mode. room-scoring-check (~2 s, happy-dom); shots
  `bun scripts/shots/room-scoring-shots.ts` (`screenshots/room-scoring-nov-2026/`, 390×844).
- **Position points by default** (24 Dec 2026; Joe's decision of 22 Dec, `docs/gameplay/platform-rules.md` "Competition
  and endings"; supersedes "the default" and "new rooms take the host's last mode" above; no table, score, grade or stamp
  changed): a new room is written as Placings (`DEFAULT_SCORING_MODE`, `createRoomRow`), and
  `20261224120000_room_scoring_default_placings.sql` makes that the column's default. No stored room changes: each keeps
  its mode, Play again keeps the room's, and a room with none stored still reads as Total (`readScoringMode`). The host's
  last mode is no longer carried to a new room (a stored 'total' can't be told from the old default, so every existing host
  would have stayed on Total); the host picks Total score in the sheet. Rated rooms are written as 'total' explicitly, so
  they are as before. The winner scene's podium and rows, and the sheet's format note, now follow the room's mode (they
  showed the total on a Placings room). room-scoring-default-check (~5 s, PostgreSQL 16) and room-scoring-check.
- **An arcade round sent with no run is a plain 0** (Joe, 25 Dec 2026; `docs/audit-dec24/daily-tournaments.md` F9; new
  stamp **`noRunZero: 1`** on every arcade-engine round dealt from now on, `src/lib/duel/noRun.ts`). It was flagged, which
  put a tournament player under review. Now 0, unflagged, not won, no finish and no race time, in every mode; the six
  Sports games had it from 15 Nov 2026 without a stamp. Rounds with no stamp grade as they did, and anything with a claim,
  an end tick, a checkpoint or an input is judged as before. Not named `…Rev`, so practice bests and recorded runs keep
  their signature; kept with the private half. The grade carries `noRun: 1`, and such a round is never dealt as a recorded
  opponent's run, as a flagged one never was. no-run-check (66 games, ~15 s).
- **The agreed tie rules** (24 Dec 2026; Joe's answers of 24 Dec; `docs/gameplay/platform-rules.md` "Competition and
  endings"; new stamp **`placeRev: 1`** on every puzzle of a room or rated match dealt from now on, `placeRule.ts`; no
  score, total or points table changed). Where the code differed, file and line as they stood at `bf41d1af2`:
  - `src/lib/duel/scoringMode.ts:80` `roundPlacings`: score only, so two 200s shared 1st and its points, and a race's
    finish order counted for nothing (the finish was stored, never compared).
  - `src/lib/duel/tieDisplay.ts:58` `roundPlaces` and `src/lib/duel/resultPresentation.ts:38` `roundResultOrder` (the
    round results screen, and the TV through `src/lib/tv/tv.server.ts:140`): split any level score by the time taken,
    below 200 too, so the screen could show 1st and 2nd for a round whose points were shared.
  - `src/components/duel/RoundResult.tsx:115` (the two-player result), `src/lib/duel/roundRank.ts:34` `roundTopSlots`,
    `src/lib/fx/roomVoices.ts:46` `cleanSweepSlot`, `src/lib/duel/scoring.ts:375` `roundBreakdown`: score only, so two
    200s were level.
  - `src/lib/replay/pick.ts:13` `roundWinnerSlot`: split any level score by time, then by seat.
  - Rated: `src/lib/rated/matchmaking.ts:405` `gameWinner`, `src/lib/rated/match.ts:375` `gameScore` (and `checkMatch`),
    `src/lib/rated/multi/rules.ts:148` `gamePlacings`, `src/lib/duel/roomFormats/draft.server.ts:95`: score only, so 200
    against 200 was a drawn game.
  - `src/lib/duel/winnerScene.ts:32`: ranked without the podium's tie-break clocks or knockout stages, so on a tie it
    could name a different order.
  - Already as agreed: The Storm (survival, then score, then a draw), equal times sharing the place, and level scores
    sharing their points.

  What a stamped room does: the server works out one time as it grades (`placeFact.server.ts`, stored as
  `extra.placeFact`) and every reader above compares it through `roundRank.ts roundAhead`. Races (Hover, Apex, Downhill,
  Moon Climb, Orbit, Grappler, Vertigo, Hundred Metres): finishers by verified time, penalties included, even on a lower
  score, then the rest by score, which is their progress. Otherwise the score; level on 200, the earlier 200 (arcade: the
  replay's tick from which the score stayed 200; puzzles: the stored time); level below 200, the earlier finish only when
  both finished an objective that ended their play in a game with speed points (`TIMED_FINISHES`, and the scoring
  standard's finished puzzles except Forage, Word Thief, Trio and Lookout); anything else, and equal times, a draw. Flash
  and Bang On store an average, not a time, so they draw.

  The gate: a round none of whose rows carry the fact runs the code it always ran, and only a stamped puzzle's grade
  carries one, so an older room (its saved winner and standings included) reads exactly as before. place-rule-check
  proves it against hashes recorded on the old code (`scripts/fixtures/place-rule-legacy.json`; never re-record them
  from newer code).

  Unchanged on purpose: overall standings (points, then total, then time, then shared: the platform rules leave this
  open), a knockout room's drop line (`roomFormats/rules.ts:169`; formats are switched off), Arena's streak tie-break
  (`tournaments/rules.ts:323`), Practice, the Daily and challenges. Puzzle times are still the phone's own, held to the
  server's receipt with 1.5 s allowed (`src/lib/round/trust.ts`).
- **Points stay given; a 0 or no answer earns none** (25 Dec 2026; Joe's answers to findings 7 and 10 of
  `docs/audit-dec24/room-playthrough.md`, and to its limit; new stamp **`placeRev: 2`** with `placeSeats`, the players the game was dealt to,
  on every puzzle of an ordinary room started from now on, `placeRule.ts`; no score, total or points table changed):
  - A round is placed among everyone who scored in it, whoever has left since, on the table for `placeSeats`. Before, a
    leave placed every earlier round again without the leaver, and could change to a smaller table (5 players to 4).
  - A round score of 0 earns no points and takes no place, whether the player played, left the phone untouched or sent
    nothing (Joe: don't try to detect an untouched phone). A round nobody scored in pays nobody (it paid everyone 1st).
    Races and The Storm too: a 0 has no place however they are ordered.
  - Every reader gets it through `TieRound.seats` (`roomTieRounds`). A draft match's early finish follows the same points.
  - Rated matches stay on `placeRev: 1`; unstamped and `placeRev: 1` rooms are scored exactly as before
    (`place-rule-legacy.json`, `place-rule-rev1.json`: hashes recorded on the older code, never re-recorded).
  - Wording, every room (findings 8 and 9): a tie split on the total score reads "Behind 4th on score", not "1 point behind
    4th" over "Level on 10 points"; the winner scene of seven says "7th in the full results". place-seats-check (~22 s).
- **Position points on the other screens** (24 Dec 2026; Joe's answers of 24 Dec): a photo finish in a position points
  room is level on points or one apart (`roomVoices.ts isPhotoFinish(…, placings)`; Total score rooms keep 1 to 5 apart),
  for the voice lines, the winner scene and the TV. The share image, this device's history (`RoomRecord.placing`, only on
  entries recorded from now on) and the drop-out banner show the points with the total beside them. A rated match's room
  always reads as Total score (`roomScoringMode(room, rated)`; on the server `scoringModeFor`, `roomScoring.server.ts`),
  whatever its column says. placing-screens-check, place-rule-check.
- **Broadcast reveal: standings and podium** (7 Nov 2026; presentation only, no stamps, no scoring, timer or server
  change): with celebrations on, Standings (`useStandingsReveal`, plan and order in `src/lib/duel/standingsReveal.ts`)
  draws the rows in the order after the round before with the totals before it, then lands them from last place up to
  2nd one at a time (each counting up, sliding to its place, its medal, arrow and round points fading in, a soft
  `countTick`), holds, and lands 1st (every shared 1st together) with a gold light sweep across its row and the bigger
  hit (`countDing`); the stagger shrinks with the room so everything ends by `STANDINGS_REVEAL_END_MS` (2.3 s) for any
  size. The list stays in the server's final order in the page (screen readers, checks); rows are placed by
  transforms. A tap skips to the final state; reduced motion draws it from the first frame; nothing runs after the
  end (the sweep is a gradient band that rests off the row). Podium: the medals drop bronze, silver, gold
  (`podium-medal-drop`, room-screens.css), then the sweep crosses the gold block and medal; the Captain's moment is
  unchanged. Celebrations off: both screens exactly as before. standings-reveal-check (~30 s, happy-dom; 2, 10 and 16
  players, ties, left and inactive players, skip, reduced motion, no frames after the end); frames
  `bun scripts/shots/standings-reveal-shots.ts` (`screenshots/standings-reveal-nov-2026/`).
- **One ranking and one deal** (9 Nov 2026, B3 and B4 of `docs/audit-nov-2026/architecture.md`; no result, ranking,
  deal, score or stamp changed). *Ranking*: `src/lib/duel/ranking.ts` (`compareRank`, `placesOf`, `outcomeOf`: placing
  points on Placings rooms, then the total, then less time; level rows share a place, 1, 2, 2, 4) is the only order:
  scoring.ts `standings` (so the podium, awards, async boards, challenges, share text and device history) and
  `duelOutcome`, and daily.ts `rankBoard` (its finish-time and id order inside a shared place passed as `within`).
  ranking-identity-check (~15 s) proves 3,000 seeded rooms and 2,000 Daily boards give main's output exactly
  (`scripts/fixtures/ranking-identity.json.gz`, `scripts/ranking-identity-record.ts`). *Deal*: `generatePuzzle`
  (generate.server.ts) is the one place a deal is decided: the base stamps, then `DEAL_LAYERS` in order. Every check
  era switch (23 named pins and the pinned puzzleScoreRev) lives in `src/lib/duel/dealEra.ts`; the old `pinX(on)`
  functions are thin wrappers with the same arguments, return values and text rebuilds, so checks keep their effect.
  New code passes `DealOptions` (`generatePuzzle(type, context, { pins: ["preStandard"] })` or `withDealOptions`),
  which pins exactly those eras for the call and always restores them; `activeDealPins()` is empty for the live deal.
  **A new era switch goes in `DEAL_PINS`, never a module-level `let`.** The dealt signature (`dealtSignature(type)`,
  `LIVE_DEAL`, `src/lib/duel/dealSignature.ts`) is PRACTICE_STAMPS, the key practice bests and later ratings use.
  deal-identity-check (~6 min, quarters on shards b–e) proves every game's deal on 6 seeds, under each pin on 2, the
  explicit options and 16 whole rooms (round order, stamps and each round re-dealt in its context) against main (`scripts/fixtures/deal-identity.json.gz`, recorded on main 318fd42
  by `scripts/deal-identity-record.ts`; Lightbender's `generationMs`, its build time, is left out of the digest).
- **The round engine** (9 Nov 2026, B6 of `docs/audit-nov-2026/architecture.md`, `docs/round-engine/plan.md`; no deal,
  timing, grade, score, ranking or screen changed): `src/lib/round/` holds what rooms, async rooms (the Daily,
  challenges) and practice share about running a round: `dealRounds` / `dealOne` (defined beside `generatePuzzle` in generate.server.ts
  and imported from there: re-exporting them through `deal.server.ts` into app code mangles the built chunk's names), the window (`window.ts`; `asyncRoundWindow` / `asyncReceipt` re-export it), the receipt
  (`receipt.ts`: a room's phase, an async round's stored start, practice's seal), the trust rule (`trust.ts`: `room`, and
  `practice`, which passes a claim with no bound through unchanged), `gradeRound` (in `roomGrade.server.ts`;
  `gradeRoomAnswer` calls it), the stored columns (`result.ts` `resultColumns`) and the ranking's names (`rank.ts`). Each
  mode keeps its own flow, guards, events and data-layer writes in its server functions. **Wave 3's rated match plugs in
  here**; the phone half (`useRoundSession`, B6b) is still to come. round-engine-parity-check (~35 s, shard `e`;
  `CHECKS_FULL=1` ~2 min) runs main da93f5d's own code (`scripts/round-engine/legacy.ts`, proved byte for byte against
  git or by stored hashes; temporary, retired at the start of wave 3 with Joe's approval) beside the engine: deals in two
  fresh processes (`scripts/round-engine/deals.ts`), every receipt shape, grades, stored rows, windows and 2,000 ranked
  rooms.
- **Leaderboards** (wave 4, session W4a, 11 Nov 2026, `docs/leaderboards.md`; no gameplay, scoring, stamp, rating or
  deal change): rating boards (`/leaderboards`: Joulz Rating, Puzzles, Arcade; global, country, friends; this season or
  all-time peak; pages of 50 to the top 500, your row pinned; "Top 500 #n" with mockup 03's emblem from W3a's tier),
  category boards ("Top Logic players", Profile) and the Daily top 100 (`/daily-board`: accounts only, each account's
  one finished attempt, accounts 24 hours old, never a flagged run; ties to the faster time, `ranking.ts`'s order;
  earlier days kept, final 30 minutes after the close). Stored snapshots refreshed every 5 minutes by pg_cron and by the
  Worker's Cron Trigger `leaderboards:refresh` (`public.leaderboard_refresh`, an advisory lock, so twice is harmless),
  never per request; nothing readable or writable by anon or authenticated. Privacy:
  under-18s "Hidden player" by default on global and country boards (ranks unchanged), always visible to friends,
  "Show me on leaderboards" (Settings → Account) both ways. Players' cards (Joe's rule, 11 Nov 2026): every visible
  row is A2's nameplate strip (`CardStrip`: card art band, frame, avatar, name colour, W3a's tier emblem, C2's badges; in
  the name area only, never behind places or scores), a tap opens the full card (`CardSheet`), the top 3 show as full
  cards above the rows (`BoardPodium`, 1st in the middle from 700 px), all carried by the board's own call (the SQL's
  `pid` and `tier` for the server alone, `20261115100400_leaderboard_cards.sql`); hidden players keep no card.
  Daily Champion (100+ players) and Daily Top 100 (500+)
  earnable (C2's rules; badges-check's counts updated with Joe's approval of 11 Nov 2026: 31 earnable, 23 waiting with
  W3a's 13). The rating boards read W3a's ratings through `leaderboards.rating_source()`, bound by
  `20261115100300_leaderboards_rating_source.sql` (`rated_profiles.joulz` / `shown_tier`, `rated_ratings`; this season =
  the current rating, peak from the stored match history). Migrations `20261115100000_leaderboards.sql`,
  `20261115100100_daily_board_badges.sql`, `20261115100200_analytics_leaderboard_events.sql`, `…100300`, `…100400`
  (**not applied until merged**). Events `leaderboard_viewed`,
  `daily_board_viewed`. leaderboards-check (~30 s, shard `e`, PostgreSQL: the real engine, the cron run twice),
  leaderboards-ui-check (~2 s, happy-dom); the screens in theme-check and no-wrap-check (`LEADERBOARD_SCREENS`). **The nameplate** (12 Nov 2026, `docs/nameplate.md`): the one way to draw a player in a row, `NameplateStrip` / `NameplateSheet` / `useNameplateSheet` / `nameplateOpens` in `@/design/identity` (a `NameplatePlayer`: `card`, `plain` colour and initial, `hidden` a plain neutral disc and "Hidden player", nothing to open), fed by `nameplatesFor` (`src/lib/identity/nameplates.server.ts`, on `publicCardsFor` and `cardBadgesFor`) in the list's own call; W4b's tournament boards and W4c's brackets use it.
- **Stage 7, leaderboards and tiers** (30 Nov – 4 Dec 2026; `docs/leaderboards.md` "Stage 7 at a glance": what each PR
  did, its checks and shots, and what's left): before the beta PRs 1–4, 6 and 7 (the entries below); PR 5, per-game
  boards, after it. Every Stage 7 screen, dark and light at 375×667 and 390×844: `screenshots/stage7-review/`. Left
  over: StageBackdrop behind the boards (a small swap; the promotion already uses it), the hill's analytics event and
  `hill.crowned` sound. **No name is ever cut with
  "…"** (Joe, 4 Dec 2026): board names shrink to fit (10 px floor), then take two lines (`useFitName`, `FitName` and
  the `fitName` prop on `NameplateStrip` / `PlayerCard` in `@/design/identity`; `docs/leaderboards.md` "Names never
  cut"); names-fit-check (Chromium, sixths on play22–play25) proves every Stage 7 screen at 375 and 390 px. Every board row of
  a visible account shows their 60 px card band (stage 6's `PlayerBand` through `RowBand` in `BoardList.tsx`): place |
  band | score, no row box; no-card and hidden rows keep the disc; names shrink to 10 px, then break once at a natural
  point (`breaks="natural"`, `nameBreakParts` in `card/FitName.tsx`), never mid-word; badges only on the opened card
  (`docs/leaderboards.md` "The card band on every row").
- **Boards open on you** (Stage 7 PR 1, 1 Dec 2026, `docs/leaderboards.md` "Opening on you"; no gameplay, scoring,
  stamp, rating or deal change): rating boards open on your row with 5 above and 5 below and the gap ("13 to pass
  8th"), a small top 3 above, slim 46 px rows (stage 6's `PlayerDisc` in `RowChip`; today's background until stage 4's
  StageBackdrop), "Top of the board" for the full-card podium and pages of 50, "Back to you". Scopes
  Friends, Country, Global (`SCOPE_ORDER`; accounts open on Friends, guests on Global, never switching on their own;
  an "Add friends" panel for three or fewer). `aroundBoardFn` → `public.leaderboard_around` (migration
  `20261201100000_leaderboard_around.sql`, read-only, service role only; **not applied until merged**); with no row of
  your own, or no such read, the board opens at the top. leaderboards-around-check (PostgreSQL, shard `e`),
  leaderboards-around-ui-check (happy-dom), screens `scripts/screens/leaderboards-s7.ts`.
- **Daily boards open on you** (Stage 7 PR 2, 3 Dec 2026, `docs/leaderboards.md` "The Daily board, opened on you"; no
  gameplay, scoring, stamp or deal change): chips Friends, Top 100, Around you (`DAILY_VIEWS`); a placed player opens
  on Around you (5 above, 5 below, the gap, the small top 3, "1,412th of 7,318 · top 20%"), otherwise the Top 100 as
  before; a headed Place / Player / Score / Time column over every Daily list (`ColumnHead`); yesterday's winner for 24
  hours after their board froze (`YesterdayStrip`; joint winners named, a hidden winner "Hidden player").
  `dailyAroundBoardFn` → `public.daily_board_around` and `public.daily_board_yesterday` (migration
  `20261203100000_daily_board_around.sql`, read-only, service role only; **not applied until merged**).
  Joint winners that don't fit read "Name and 2 others" (all their cards in `WinnersSheet` on a tap); on a tight row the
  name comes first: `CardStrip` drops its badges (last first), then its tier emblem (docs/nameplate.md).
  leaderboards-daily-around-check (PostgreSQL, shard `e`), leaderboards-daily-around-ui-check (happy-dom),
  leaderboards-daily-fit-check (Chromium, 390×844 and 375×667, dark and light), screens
  `scripts/screens/leaderboards-s7-daily.ts`.
- **Tier moments** (Stage 7 PR 3, 4 Dec 2026, `docs/leaderboards.md` "Tier moments"; display, device storage and sound
  slots only, no rating or server change): the Daily's top three drawn once (podium only, rows from 4th, `podiumCount`);
  the sealed emblem while placing (`UnplacedEmblem`, never "?"); `tierMove` (`tierDisplay.ts`) on the settle answer's
  tier before and after: a new tier gets the full-screen promotion (`TierMoment.tsx`, once per match through
  `duelz-tier-moment:v1`, the finished frame under reduced motion or Battery saver), a division up one line, a tier down
  the kind panel (no red, never "demoted", the way back and the season peak), the grace's last match named. Tier words
  only from `src/lib/words/tiers.ts`. Sound slots `rated.promote`, `.promoteSweep`, `.divisionUp`, `.demote`.
  rated-screens-check; screens `scripts/screens/rated-s7.ts`.
- **Category boards** (Stage 7 PR 4, 4 Dec 2026, `docs/leaderboards.md` "Category boards"; display only, no rating or
  server change): each category board opens with a band in its `--category-*` token fading into the page, "Logic · this
  season", and its 1st player's card with "1st in Logic · 1,912" (`CategoryLead`, BoardList.tsx; replacing the small top
  3 when opened on you, the band's title only over the top view's podium; a hidden 1st "Hidden player", no card). The
  phone's board picker sheet scrolls (`.jz-sheet .lb-options`). leaderboards-around-ui-check section 7; screens
  `scripts/screens/leaderboards-s7-category.ts`.
- **King of the Hill** (Stage 7 PR 6, 4 Dec 2026, `docs/leaderboards.md` "King of the Hill"; no gameplay, scoring,
  stamp, rating or level change): one hill per live game with an Expert level, each UK week (Monday to Monday), weekly
  only; accounts only; order highest score, then fastest finish, then earliest. Every player plays one shared hill deal
  (`weekHillDeal`, `src/lib/leaderboards/hills.server.ts`: dealt once at Expert from `hillSeed`, stored in
  `public.hill_deals`), asked for with `practiceGenerateFn({ type, hill: true })` and sealed with its hill mark
  (`__hill`, `<game>@<week>`, inside the seal only). Practice's grading records a hill run from the play's stored row
  (`public.hill_record_run`; `hillRule`: arcade games but the card games their best run, puzzles and card games the first
  try only); guests, flagged runs, the intro example and runs after the week never count. The king shows only
  on the game's page, never on the Games tiles (Joe, 4 Dec 2026): the hill at the page's bottom (`HillPanel`,
  `hillBoardFn`: the king's row leads its board with their card band and a crown, then 2nd to 5th with times, your
  best, the tie-break), and after a hill run,
  Back to the game page, which opens the hill with what the run did (`HillRunLine`; never on the reveal; a guest whose run
  would have taken it is offered Save your progress). Names in the hill's rows fit, never "…"
  (`useFitName` in `@/design/identity`: drop the emblem, shrink to 10 px, then two lines). Rows through `leaderboards.row_json` (under-18s hidden). Weeks
  older than 8 purged (pg_cron `hills-purge`). Migration `20261204100000_hills.sql` (**not applied until merged**).
  hills-check (PostgreSQL, shard `e`), hills-ui-check (happy-dom); screens `scripts/screens/leaderboards-s7-hills.ts`.
- **One identity everywhere** (13 Nov 2026, `docs/nameplate.md` "Rooms"; presentation, room data reads and device
  storage only, no gameplay, scoring, stamp, timing or deal change): rooms draw every player with the shared pieces only
  (`NameplateStrip` rows, the full `PlayerCard` on tap and on the podium and two-player final, `MiniCard` in chat, awards
  and the reveal's "who's in"), wired by `src/components/duel/RoomPlayer.tsx` (`RoomCardsHost` round the room route,
  `usePublishRoomCards`, `RoomPlayerName`, `PodiumCards`, `RoomMiniCard`). Cards come in ONE batched read per room,
  `roomCardsFn` (`src/lib/identity/roomCards.functions.ts`, seated callers only, keyed by seat, never an account id;
  `platesFor` with `audience: "room"`), again only when someone joins (`useRoomCards`); `cardIdOf(seat)` is the one place
  the cards path reads a seat's player id. Inside their own room everyone shows as usual (an under-18 with their card);
  outside it the list audience hides under-18s, opted-out adults and accounts waiting for deletion. Profile's "Your look"
  is retired (guests pick a room colour in the lobby, remembered for the next room; accounts in Customise); the old
  public Daily board is gone for the Daily top 100 (`DailyYou` keeps your own line; `dailyBoardFn` answers only the
  caller's row, `ownDailyLine`); the LiveTag's text is `--jz-bg` on its red (≥ 4.5:1). identity-everywhere-check (~10 s,
  shard `e`, PostgreSQL + happy-dom); the screens are `ROOM_IDENTITY_SCREENS` in theme-check and no-wrap-check, drawn at
  every size (`sizes: ALL_SIZES`).
- **Rated matchmaking** (wave 3 W3b, 11 Nov 2026, `docs/rated/matchmaking-interface.md`; no gameplay, scoring, stamp or
  deal change): the queue (same format and choice only; ±50 widening by 50 every 2 s to ±200, a recorded run from 8 s;
  placement players live only with placement players, else a beginner's run at 8 s), live and recorded rated matches as ordinary rooms the server makes already
  started (Classic, `dealRoomRounds` from the room picks; a recorded match copies the run's own stored puzzles), the
  opponent's score hidden for each game's final 20 % (on the server), settling once into W3a's `recordRatedMatch`
  (`ratingsAdapter.server.ts`; unbound until W3a's `ratings.server.ts` lands), rematch within 8 s, wave 1's stranger
  chat in rated rooms. Rules `src/lib/rated/matchmaking.ts`, flow `rated.server.ts`, functions `rated.functions.ts`,
  data `src/lib/data/rated.server.ts`, tables `mm_*` (`20261114200000_matchmaking.sql`). Switches: `RATED_PLAY_FOR_EVERYONE`
  (`src/config/ratedConfig.ts`, testers on `shop.testers` only while false; true opens it to everyone, guests included
  with no sign-up, seated under a generated energy name with a Guest tag, `guestName.server.ts`, never a typed name) and
  the formats / choices in
  `src/config/matchmakingConfig.ts` (only bo3 with Mixed, All puzzles, All arcade on). Recorded runs: nearest rating,
  14 days, same version, format and choice, never your own, never the same owner twice running, 5 uses a UK day;
  never a run the replay flagged; the room / Daily / Practice fallback only when no rated run is near (each counted
  Practice play's deal is kept 15 days in `mm_practice_deals`, purged by the Worker's Cron Trigger
  `rated:practice-deals-purge`; a stitched Practice run is aged by its oldest game); arcade and engine games play back on a timeline from the
  server's replay, puzzles show the score only at the game's end. Best of N stops once decided (a majority of games
  won, W3a's rule; `ratedMatchClinched` in advancePhaseFn), and such a match leaves no recorded run. Leaving (Joe, 12 Nov 2026,
  section 6b of the doc): before the first game's intro an abort (no rating, Joules or placement; the stayers searching again,
  `rated_match_aborted`); after it a 20 s grace, then a forfeit (a loss for the leaver, a win for the stayers whatever the
  score, through W3a's new `forfeit` field, `src/lib/data/ratings.ts` / `match.ts`; `rated_match_forfeited`); 4 and 8 players
  place leavers last; `reviewDepartures` on every heartbeat, phase move, Leave and rated poll (`20261114200300_rated_departures.sql`). W3a's ratings bind
  on first use (`ratingsReady`). `accounts.forget_user` removes a deleted account's runs (trigger
  `mm_forget_removed_user`). Checks: rated-matchmaking-check, rated-server-check.
- **The ratings engine** (wave 3 W3a, 11 Nov 2026, `docs/rated/README.md`, the contract `docs/rated/ratings-interface.md`;
  no gameplay, scoring, stamp or deal change): Glicko-2 (`src/lib/rated/glicko2.ts`, one rating period per match,
  weighted games, an RD floor schedule and time away; **every constant in `glicko.config.ts` beside its target**,
  proved on simulated players by ratings-check) for Puzzles, Arcade and the 11 categories (the server's own
  `gamePool` / `gameCategory`; Mixed at half weight), the Joulz Rating (90 days of games), 5 placement matches with
  every rating hidden, tiers and caps (`tiers.ts`: Storm's top 3% and Top 500 from 1,000 rated players, 3 days' grace,
  hourly Cron Trigger `rated:standings` in `vite.config.ts`'s `RATED_TASKS`), recorded runs (owner exactly half, rated
  runs only, 5 uses a day) and the 4th-match rule per UK day. Guests play rated (placement included) once rated play is
  on for everyone (`guestsMayPlayRated`); their ratings sit on their player id, so sign-up keeps them (ratings-check
  proves it through wave 1's linking). The match engine calls `finishRatedMatch`
  (`rewards.server.ts`: `recordRatedMatch`, idempotent per match id, then C2's badges); the phone only reads
  (`ratings.functions.ts`). Migrations `20261114100000_ratings.sql`, `…100100_analytics_rated_events.sql`,
  `…100200_rated_badges_earnable.sql`, `…100300_rated_week_matches.sql` (**not applied until merged**); no API role writes a rated table. Rated play's 13
  badges are earnable (29 earnable, 25 waiting). Joules are credited through D2's `creditRatedMatchJoules` under the
  stored `ratedJoulesKey`; `RATED_PLAY_FOR_EVERYONE` (`src/config/ratedConfig.ts`, false) is the switch W3b and D2's
  weekly draw share (R challenges only while on, progress from `rated_week_matches`). A 1v1 stops once decided (each
  game weighted); a run the server flagged (a game's stored grade `extra.flagged`, live or recorded) moves nobody, counts for nothing, pays the flagged player no Joules and is logged in `moderation.rated_flags` (Joe: `moderation.rated_flag_queue()`); the tier floor grace keeps a tier 3 more matches below its floor
  (`shownTierFor`). ratings-check (~10 s, shard `e`, PostgreSQL).
- **Seasons** (wave 4, session W4d, 11 Nov 2026, `docs/seasons/README.md`; no gameplay, scoring, stamp, timing or deal
  change): one season clock, D2's `public.pass_seasons` (Joe's `pass.*` dates; a tester is in the test season while it
  runs). `finishRatedMatch` notes each live player's rated match in its season (`season_note_rated_match`, the tier shown
  after it) and the standings job's tier changes (`season_note_tier`, peak only). Joe's `pass.close_season(season, note)`
  / `pass.close_test_season(note)` (idempotent, logged) grant the peak-tier rewards to everyone who finished placement
  and played 10+ rated matches (the peak actually held: cap-held Storm-rated is Surge): the S1 emblem (`SeasonEmblem`),
  `frame.s1-<tier>` (seven earned items in `docs/art/wave-4/catalogue.json`, **placeholder art**
  `scripts/season-frame-placeholders.ts` until drawn), the tier card art `card-art.tier.<tier>` (once, kept forever) and
  the title "S1 [tier]" (`public.titles` kind `season`, equippable once granted), with a tab-page notice
  (`SeasonNotice`); then `public.ratings_season_reset` moves every placed player's Puzzles, Arcade and categories a third
  of the way back to the average (wider RD, `season_reset_rating` = `rules.ts`) and puts placement back to 3 matches
  (`rated_profiles.placement_from`, `placementOf(played, from)`, `of: 5 | 3`). Profile's `SeasonSection` (season peak,
  history, emblems; W4b's `TrophyCabinet` shows the emblems). Matches against recorded runs count towards the 10 for the
  live player; a flagged match counts for nobody. Both catalogue files are read through `scripts/catalogue-files.ts`. Events `season_ended`, `season_reward_granted` (from the
  database through `economy.note_event`). `window.__DUELZ_ALLOW_SEASONS__` only outside production builds. Migrations
  `20261115400000_seasons.sql`, `20261115400100_analytics_season_events.sql` (**not applied until merged**). Approved
  count changes (11 Nov 2026): economy-check 118 items over both files (with W4c's Championship frame) / 25 free or
  earned, badges-check and pass-check 41 titles, identity-screens-check 60 card arts, frames and name colours (the
  sourceless Championship frame drawing the Plain card), its "Season peak" forbidden word replaced by a real-data
  check. seasons-check (~10 s, shard `e`, PostgreSQL), seasons-screens-check (~2 s, happy-dom).
- **Tournaments: the hub, the Arena and the daily Score Attack** (wave 4 W4b, 11 Nov 2026, `docs/tournaments/README.md`,
  contract for W4c `docs/tournaments/interface.md`; no gameplay, scoring, stamp, rating or deal change): switches,
  schedule and prizes in `src/config/tournamentConfig.ts` (`TOURNAMENTS_FOR_EVERYONE` false: D1's testers only; the
  Arena at 13:00 and 20:00 UK, a 45-minute window, 4 entrants to start; Score Attack daily, 50 coins or a ticket, 5
  games of a rotating featured pick; Category Cup and Championship off). Pure rules `src/lib/tournaments/rules.ts`
  (schedule, points 2 a win and 4 from a third win in a row, standings, the prize table and the small-field
  safeguard, the server's flag), flow `tournaments.server.ts`, functions `tournaments.functions.ts`, phone
  `tournamentsApi.ts` (the check-only `window.__DUELZ_ALLOW_TOURNAMENTS__` never read in production), data
  `src/lib/data/tournaments.server.ts`, screens `src/components/tournaments/`, routes `/tournament?id=` and
  `/tournament-rules?kind=`. Arena duels are ordinary best-of-3 rooms from W3b's `createDealtMatchRoom` (a plain
  extraction of `createLiveMatch`), paired by W3b's `bestPartner` on the adapter's rating, **never rated matches**;
  Score Attack is an async room of kind `score_attack` on the Daily's engine (analytics mode `tournament`). Entry and
  refunds through A1's ledger and consumables in one transaction; prizes paid once (`tournament_prize` lines); trophies
  in Profile's cabinet (only real ones); the seven tournament badges earnable (awarded here through `badge_award`);
  Joules through D2's `creditTournamentJoules`; reminders through B2's `notifyTournamentStarting` (Cron Trigger
  `tournaments:tick`, `2-59/5 * * * *`). Flagged runs (server's `extra.flagged` only): no points, score, place, prize,
  trophy, badge or Joules, logged in `moderation.tournament_flags` beside W3a's `rated_flags`, "Your result is under
  review." Migrations `20261115200000_tournaments.sql`, `20261115200100_tournament_badges.sql`,
  `20261115200200_analytics_tournament_events.sql` (**not applied until merged**). Events `tournament_entered`,
  `tournament_finished`, `prize_paid`. Every board row draws its player's nameplate strip (Joe's rule of 11 Nov 2026,
  W4a's shared `NameplateStrip` in TournamentEvent's `PlateRow`, the plates built once per page by `platesFor` in
  `src/lib/identity/plates.server.ts` on the shared `nameplatesFor` and sent with the board; guests on colour and
  initial, hidden under-18s "Hidden player" on a plain neutral disc with no initial or colour (Joe, 12 Nov 2026), both
  opening nothing; a tap opens an account's full card in `NameplateSheet`).
  tournaments-check (~40 s, PostgreSQL, shard `e`), tournaments-screens-check (~2 s), tournament-plates-check (~10 s, shard `e`).
- **The Category Cup and the Joulz Championship** (wave 4 W4c, 11 Nov 2026, `docs/tournaments/events.md`; no gameplay,
  scoring, stamp, rating or deal change): on W4b's tournaments, **switched off at launch** (`TOURNAMENT_KINDS_ON`
  `category_cup` / `championship` in `src/config/tournamentConfig.ts`). Each event is a W4b `tournament_events` row
  (`category_cup:<Saturday>:1900`, `championship:<YYYY-MM>`, scheduled by `eventRules.ts` through W4b's `rules.ts`),
  entered, refunded, finished and paid through W4b's functions; W4b's `advanceEvent` hands them to `advanceBigEvent`
  (`eventsFlow.server.ts`). The cup: Saturdays 7 pm UK, the 11 categories in turn, 150 coins or a Category Cup ticket,
  16 entrants or called off and refunded, 5–7 best-of-3 rounds by field size, paired by score group with no rematch
  (`swiss.ts`), tie-breaks points, Buchholz, head-to-head, total score, entry order; 3,000 / 1,800 (8+) / 900 (12+) /
  300 (4th–8th). The Championship: the last Sunday, the month's top 64 Score Attack players (best 10 daily totals,
  then more days played, then the better best daily place, `monthStandings`; held only with 16+ qualifiers, else
  "Not held this month", `not_held`, nothing paid or refunded; Joe, 11 Nov 2026), a seeded bracket with byes and a
  third-place match (`knockout.ts`); 10,000 + the animated
  Championship frame (`frame.championship`, `docs/art/wave-4/catalogue.json`, placeholder art) + the hall of fame /
  5,000 / 2,500 / 1,000 / 500 (5th–8th). Swiss Champion and Knockout Champion now earnable (Joe's approval, 11 Nov 2026);
  150 Joules through D2. A run the server flags (`extra.flagged`) loses its match and earns no place or prize, logged in
  `moderation.tournament_flags`. Matches are W3b's dealt match rooms, never rated; Play again there answers "Your next match opens when the round does.". Own tables `tournament_rounds`,
  `_seeds`, `_matches`, `_awards`, `_hall_of_fame` (`20261115300000_tournament_events.sql`,
  `20261115300100_analytics_tournament_events.sql`, **not applied until merged**); events `swiss_round_paired`,
  `knockout_match_played`. Rows draw each player as W4a's shared `NameplateStrip`, a tap opening `NameplateSheet` (plates from W4b's `platesFor`, one batch a page with the page's call; cosmetics only in the name area; under-18s are "Hidden player" on a plain neutral disc on standings, the bracket and the hall of fame, shown only to their direct opponent in the your-match row and the room, and to themselves; Joe, 12 Nov 2026). Badges: 40 earnable, 14 waiting. tournament-events-check (~6 s, pure), tournament-events-server-check (~15 s, shard `e`), player-strips-check (~2 s, happy-dom).
- **Rated 4- and 8-player matches** (wave 3, session W3d, 11 Nov 2026, `docs/rated/multiplayer.md`; no gameplay, scoring,
  stamp, timing or deal change; rooms untouched): **off at launch** on W3b's switches (`RATED_FORMATS_ON.ffa4` / `.ffa8`
  in `src/config/matchmakingConfig.ts`), refused by the server while off (`joinMultiQueue` / `assertMultiOn`). Rules
  `src/lib/rated/multi/rules.ts`: 15 s for live players, then recorded runs in every empty seat, never a player twice;
  placing points 10, 7, 5, 4, 3, 2, 1, 0 (8) and 5, 3, 1, 0 (4), final placings by points then total score. Grouped in W3b's
  queue (`pollMultiQueue`) and settled on the 1v1's own path: `multiSettlement` (stored scores, stored server grades,
  placings), then W3b's `toRatingsResult` (a `placings` match with `gradeExtras`) and W3a's `finishRatedMatch` through
  `ratingsReady()` (the pairwise rule, Joules 1.5 × best of 3, badges; a flagged run moves nobody and pays its player no
  Joules). Screens `src/components/rated/multi/MultiScreens.tsx` (mockups 08–10; the podium entrance only in the
  podium's box, none under reduced motion), in W3c's format slot (`formatScreens.tsx`'s placings row: `MultiSearch`,
  `MultiBetween`, `MultiResult` in `multi/MultiFormat.tsx`, no VS) on W3c's `RatedParts` (MatchChips, JoulesLine,
  RankEmblem, RatedCard, PlayerDot); every seat read through `src/lib/rated/multi/multiView.ts` behind W3c's
  `ratedBackend()` gate. Leavers (W3b's rule, Joe 12 Nov 2026): below everyone who stayed, the latest leaver highest
  (`placeWithLeavers` inside `multiSettlement`), named as a forfeit so W3a pays them no Joules; tagged "Left" on the
  standings and final screens. Events `multiplayer_match_started` / `_finished`
  (`20261114400000_analytics_multiplayer_events.sql`, **not applied until merged**). rated-multi-check (~2 s),
  rated-multi-server-check (~15 s, shard `e`, PostgreSQL: 4 and 8 players, flagged runs on W3a's real engine).
- **The rated match screens** (wave 3, session W3c, 11 Nov 2026; docs/mockups/wave-3/; no gameplay, scoring, stamp,
  timing or deal change). Every rated screen reads through `src/lib/rated/backend.ts`, bound to W3a's and W3b's real
  server functions in `src/lib/rated/w3Binding.ts` (W3a: getMyRatingsFn, getRatingsForFn, getTierLadderFn and each
  match's RatedPlayerChange; W3b: ratedStatusFn, the queue, ratedMatchFn, ratedOpponentScoreFn, ratedProgressFn,
  ratedSettleFn, ratedRematchFn; cards from A2's getPublicCard and C2's getCardBadges). Tiers are drawn from W3a's
  TierView (`tierDisplay.ts`); the hidden finish is W3b's `opponentScoreHidden`. Home's rank panel and Play card
  (`RatedHome`, only for players W3b says rated play is open to: testers, then everyone with
  RATED_PLAY_FOR_EVERYONE), the picker (switched-on options only), `/rated` (searching, VS, then W3b's room on the room
  route; `?match=` the result and the reveal), `/tiers`, the card pill's tier and rating once placed, Profile's
  `ProfileRating`. The room route knows a rated room from this tab's note or, in any other tab, device or reload, W3b's
  `ratedRoomFn` (`useRatedRoom`, `ratedRoom.ts`): its header is `RatedRoomScore` (no other layout change; an arcade
  stage publishes its running score once a second only while it is asked, through the import-free `liveScore.ts`), and
  the finished room hands over to `/rated?match=` after W3b's winner reveal. The placement boxes are W3a's own
  per-match results (`placementBoxesOf`), the VS record W3b's `ratedHeadToHeadFn` (live opponents only), and `/rated`
  picks its screens by W3b's format (`formatScreens.tsx`; W3d fills the 4- and 8-player row): Search is given the format,
  and a rated 4- or 8-player room draws the slot's Between in place of its round result and standings (`RatedBetween`,
  with the time until the next game, `msUntilNextGame` in `between.ts`; the format noted beside the match in
  `ratedRoom.ts`). Challenge on the result only for a live opponent B1 calls a friend (`challengeAllowed`, asked again
  before it is made and sent through B1's `friendsApi.challenge`); never a recorded run, a guest or a non-friend. Leaving a
  match (W3b's rules, Joe 12 Nov 2026): an abort says "Match cancelled: Sam left before it started. No rating change." on
  `/rated` (an aborted room hands over before "Room disbanded"), then searches again for the player who stayed
  (`ABORT_NOTICE_MS`); a forfeit's result says "Sam left the match. You win." or, to the leaver, "You left the match. It
  counts as a loss." (`forfeitLine`, `abortedOf` / `endingOf` in w3Binding.ts, no rematch); in the 20 s grace a rated room's
  existing dropout banner counts down (`graceText`, `graceSecondsLeft` from the absent player's last sign of life) with no
  Finish now. Guests show under W3b's energy
  name with a Guest tag; a guest's finished rated match counts for the save-your-progress prompt ("Save your rating and
  stars", `SAVE_PROGRESS_FROM` "rated"). Under automation the real binding stays off unless a page sets
  `window.__DUELZ_ALLOW_RATED__` (ignored in production). Events play_card_tapped, vs_shown, result_viewed,
  next_match_tapped, tier_ladder_viewed (`20261114300000_analytics_rated_screen_events.sql`). rated-screens-check
  (~5 s, happy-dom); shots `bun scripts/shots/rated-shots.tsx` (after `bun run build`).
- **Rooms and rated play, Security A** (13 Nov 2026; no deal, stamp, grading or scoring change): a room's three
  Realtime channels are private (`private: true`; RLS on `realtime.messages` through `public.room_topic_allowed`):
  `room-chat-<room id>` read by players still in the room, `race-ghosts-<room id>:<round>` read and written by them,
  `duel-<code>` read by the room's players; nobody writes the chat topic: reactions go through `sendReactionFn`
  (chat.functions.ts: allowReactionFn's checks, then the server broadcasts with the sender from its own row,
  `public.room_send_reaction` → `realtime.send`); `acceptReaction` still filters on receipt. Public Realtime access is
  turned off by Joe in the dashboard about a week after this is live. Room chat is read only by players still in the
  room (`public.can_read_room_chat`: a row whose status isn't 'left'); a lobby removal is recorded
  (`public.duel_removed_players`, by game index) and the join refuses that player until Play again
  (`ROOM_REMOVED_MESSAGE`). Finish now: ordinary rooms offer it once every rival has been away `FINISH_NOW_AWAY_MS`
  (45 s; the banner shows from DISCONNECT_MS, still 15 s, and counts down, DropoutBanner `finishInSeconds`); the
  server refuses it in rated and tournament rooms (`finishNowRefusal`, before finishGame). Rated rooms show the dropout
  banner from `RATED_AWAY_MS` (8 s); the server's 20 s grace is unchanged. In a rated room Racing's ghosts are neither
  sent nor shown for the game's final 20 % (`setRaceGhostQuietFrom`). The rated queue's wait after set-up leaves
  (`RATED_ABORT_COOLDOWN` in `src/config/ratedConfig.ts`: over 24 h the first free, then 2, 10, 30 min from the latest;
  read from `mm_matches` leavers through `public.mm_recent_aborts`): `joinQueue` refuses with reason `cooldown` and
  `retryAtMs`, `ratedStatus` carries `cooldown`, Play and the picker count it down, the leaver's abort notice adds
  `ABORT_WAIT_LINE`, event `rated_cooldown_applied`; a stayer re-queued by reviewDepartures never waits (`requeue`).
  `src/lib/validate.ts` (uuid, text, whole, oneOf, listOf, optional, record) is the input check for server functions;
  every function this work added or touched uses it. Migrations `20261117100000_room_channels_chat_removals.sql`,
  `20261117100100_analytics_rated_cooldown.sql`. The server-fn harness's stub has Realtime's `realtime.messages`,
  `realtime.topic()` and `realtime.send()`. security-rooms-check (~40 s, shard `e`, PostgreSQL). New screens are in
  theme-check and no-wrap-check at every size (`SECURITY_A_SCREENS`, `sizes: ALL_SIZES`).
- **Trials and tidying, Security B** (13 Nov 2026; no deal, stamp, grading or scoring change): production responses
  carry `Content-Security-Policy-Report-Only` (`src/lib/security/csp.ts`: the two inline boot scripts by SHA-256, the
  Supabase project, Google Fonts, Turnstile, Sentry once set; the hydration scripts left for the trial to show) and
  `Reporting-Endpoints`; `POST /csp-report` (answered in `src/server.ts` before the app, `cspReport.server.ts`) stores
  only the directive and the blocked host in `public.csp_reports` (30 days, removed by the daily `analytics.purge_old_events()`), 120 a network every 10 minutes; the week's query is
  in `docs/security/csp-trial.md`. The arcade wall-clock trial is log only: a new room or practice arcade run that
  arrives past run length × 1.3 + 15 s (`src/lib/round/wallClock.ts`) is recorded as `arcade_run_slow`, never flagged;
  the arcade stage sends `arcade_run_timed` once a run (wall, hidden and dropped ticks, run ticks; `runTiming.ts`);
  `bun scripts/arcade-perf.ts` reports sim time against wall time (`simShare`). The Tally link carries
  `feedbackRefFn`'s HMAC of the id (Worker secret `FEEDBACK_HMAC_KEY`; none set: no reference), never the id. The
  runbook worker (`docs/runbook/unregister-sw.js`, steps in `service-worker-off.md`) is never built in;
  `STOP_WORKER_REGISTRATION` in serviceWorker.ts (false) stops the page registering /sw.js. Migrations
  `20261117200000_csp_reports.sql`, `20261117200100_analytics_arcade_timing.sql`. security-trials-check (~10 s, shard
  `e`).
- **Rooms claimed, rounds released, recorded runs, Security C1a** (14 Nov 2026; no deal, stamp, grading, scoring or timing
  change). *Claiming*: the host's Start first claims the room (`claim_room_deal`, `duels.start_claimed_at`; fresh for
  `DEAL_CLAIM_MS`, 60 s, `src/lib/duel/dealClaim.ts`), then builds the rounds from the settings as the claim saw them, then
  starts in one transaction (`start_dealt_room`, `startDealtRoom` in rooms.server.ts: the room row, the private halves and
  the held public halves, all or nothing); a second Start while it holds builds nothing; a failed build gives the claim back
  (`release_room_deal`); settings changed since the claim make the start give it back ("The room settings changed. Start
  again."). While a fresh claim holds the lobby shows "Dealing" (Start and Room settings wait) and the settings and
  categories are refused (`DEALING_MESSAGE`); joins, leaves and looks carry on; a claim older than 60 s is abandoned. Rated,
  recorded and Arena match rooms start through the same RPC (`createStartedRoom`). *Rounds released*: a room started this way
  keeps its public halves in `duel_secrets.puzzles_public` and its row's `puzzles_public` is `[]` while it plays; a trigger on
  `duels` (`release_round_puzzles`) copies each round into `duel_round_puzzles` as its intro begins (any later phase too),
  readable by the room's players for the current game only (`room_game_index`, so Play again starts hidden again; in the
  realtime publication), and at the finish (not a disband) every round lands and the row takes the full list, so a finished
  room reads as before. The phone reads released rounds in `useDuel` (load, each phase change, the realtime insert) and fills
  `duel.puzzles_public` from them; the start and title screens take the round's game from `round_order`, the title holds on
  its last frame until the puzzle arrives. The server's own reads (`readRoom`, `readRoomByCode`, `readHostRecentPuzzles`,
  `readFinishedRoomSource`) fill a playing room's list from the held copy, so every grade, reveal, replay, tie-break and
  recorded copy reads what it always did. Rooms started before this (nothing held) are untouched. *Recorded runs*: a player
  is never served a recorded run from a deal they have played (Joe, 13 Nov 2026): `duels.deal_origin_id` (the room whose deal
  a room plays: itself, or a recorded match's source room's origin; existing rooms filled with their own id) and
  `mm_seen_deal_origins` (every room a player sat in: joins, seats, Play again's archive) exclude rated and room runs, and a
  Daily attempt is excluded for a player with an attempt in that Daily (`unseenDeals` in rated.server.ts). Migrations
  `20261117500000_room_start_claim.sql`, `20261117500100_round_puzzle_release.sql`, `20261117500200_recorded_run_origins.sql`.
  room-start-check and round-release-check (~10 s each, shard `e`), rated-server-check's last section, room-e2e-check
  (headless Chromium, two phones on the real app, `play18`); the dealing lobby is in theme-check and no-wrap-check at every
  size (`SECURITY_C1A_SCREENS`). The check-only `__DUELZ_FAIL_ROOM_DEAL__` makes a deal fail part-way (never read in production).
- **Public player ids, Security C1b** (14 Nov 2026; rooms only, no deal, stamp, grading, scoring or timing change):
  room-mates know each other by a public id, never an account id. `public.player_public_ids` (server only) holds one
  per account for life (`public_id_of(account)`, made on first use; an id with no account behind it, such as a deleted
  player's stand-in, gets a fresh one kept nowhere; the mapping goes with the account, ON DELETE CASCADE). Triggers fill
  `duel_players.public_id`, `duels.host_public_id` and `room_messages.sender_public_id` whenever the account id is
  written (existing rows backfilled by the migration). Phones (anon, authenticated) read every column of those three
  tables but `user_id`, `host_user_id` and `sender_user_id` (column grants; Realtime's postgres_changes check column
  privileges per column, so live changes leave them out too), so the phone reads name their columns
  (`PHONE_DUEL_COLUMNS`, `PHONE_PLAYER_COLUMNS` in roomReads.ts, `PHONE_MESSAGE_COLUMNS` in chatReads.ts). **A column
  added to these tables later must be granted to phones in its migration and added to those lists** (public-ids-check
  fails until both are). The phone tells players apart through `src/lib/duel/seatKey.ts` (`seatKey`, `hostKey`,
  `senderKey`, `isSeat`: a row's public id, or its account id on a check's stand-in row) and finds its own seat with
  `public.my_public_id()` (`myPublicId`, asked for only when the rows carry public ids; `useDuel`'s `myKey`). The
  heartbeat's reply is keyed by public id (`seenForPhone`); the reaction broadcast names its sender `playerId` (the
  public id; `acceptReaction` answers `playerId`); `getPublicCosmeticsFn` takes `playerIds` (public ids; an account id
  names nobody; `publicCosmeticsFor` on the server is unchanged); chat's own reads moved to the service role with the
  same membership rules. Shared rules (`roomFlow.ts`) match either id (`isSeat`), so the server is unchanged. Rated
  views, friends, leaderboards and tournaments still carry account ids until C3. Migration
  `20261117500300_public_player_ids.sql`. public-ids-check (~15 s, shard `e`: grants, device reads, the ids, the
  backfill, a deleted account, and a whole room's answers, rows and broadcasts swept for account ids) and room-e2e-check's
  last part (no response to either phone holds the other player's account id); seat-key-check (~2 s, shard `c`, happy-dom: me, host, chat
  "mine", muting, reactions, absent rivals, and the account-id fallback for stand-in rows).
- **Public ids beyond rooms, Security C3** (14 Nov 2026; no deal, stamp, grading, scoring or timing change): friends lists,
  player cards and badges, tournament rows and the Arena opponent, and rated views (the match view, the settle answer,
  ratings, head-to-head) name players by public id (C1b's `player_public_ids`), never by account id. The server converts at
  its edge through `src/lib/identity/publicIds.server.ts` (`toPublic` / `publicIdOf` out, `fromPublic` / `accountOf` in, on
  the new server-only `public.public_ids_of(uuid[])`); tables and stored rows (settlements, leavers, recorded keys) keep
  account ids, and the server's own settle result and W3a's engine are unchanged. Every id a phone sends to these functions
  is a public id; an account id names nobody (the function's unknown-player answer). The rated settle answer leaves out the
  recorded run's `key`. The phone's rated "me" is `myPublicId()` (w3Binding, multiView; the account id only on a stand-in).
  Phones may no longer call `public_profiles`, `economy_public_cards` or `badge_public_cards`, nor read `friendships`,
  `friend_requests` or `player_blocks`. Migration `20261117600000_public_ids_beyond_rooms.sql`. public-ids-check's "beyond
  rooms" section and seat-key-check section 7 prove it.
- **Server reliability** (24 Dec 2026; no grading, scoring, rating or timing change when nothing fails): fixes for the
  audit's findings 1 to 6 (`server-and-data.md` on `codex/full-audit-dec24`), all one fault: supabase-js answers
  `{ data, error }` and never throws, and the server read a failure as "nothing there". The rule now: a failed read or
  write that decides something goes through `orThrow` (`src/lib/duel/dbError.ts`), so the phone gets an error it retries
  and nothing stored changes. **Rated**: unread results never settle as zeros; settling takes a 30 s lease
  (`20261224100000_rated_settle_lease.sql`), so a server that stops halfway is taken over, and the per-player results the
  first try worked out are what the second one uses. **Async rooms**: an answer is acknowledged only once it is stored, a finished attempt missing
  from the board is put back by the next look at it, and a room whose private half was never written is
  dealt again from its own seed (`20261224100100_async_room_repair.sql`). Most games draw fresh content for the same seed, so
  both halves are replaced, only while nobody has started a round in it (nobody has seen one); otherwise it is refused, never
  guessed. A round always sends the stored room's puzzle, whatever copy the caller held. **Rooms**: Play again stores a tie-break or forfeit winner in the restart's own transaction
  (`20261224100200_play_again_with_winner.sql`), and a finished tournament whose prizes failed is paid by the next pass over it
  (`20261224100300_tournament_paid.sql`). Left open on purpose, since a failure costs a preference and not a result: the host's
  recent orders, banks and remembered scoring, automatic colours, and the ready marks. reliability-rated-check,
  reliability-async-check and reliability-rooms-check (~10 s each, PostgreSQL; faults from `scripts/fixtures/dbFaults.ts`).
- **Rated audit** (24 Dec 2026, `docs/audit-dec24/rated.md`; no rule, scoring, rating or stamp change, and nothing stored
  was rewritten): scripted players through every live game and ending on the real server functions (rated-play-check, new).
  Fixed: a 2–0 where both players tapped Continue dealt a third game and then moved nobody's rating (`endDecidedMatch`, now
  asked by Continue as well as the timer; drafts and Arena duels too); the host's phone could end a rated room
  (`disbandRoomFn` refuses); Leave against a recorded run blocked every later search (`runOutLeftRecorded`); a match level
  on games was rated a draw and shown as a win (`ratedWinnerOf`, `ratedSceneRows`); a recorded opponent read "Opponent 0"
  between games (`recordedRival.ts`); a search with no recorded run that fits kept promising one, and a match the engine
  refused said nothing. A flagged log still froze the whole match (his rule of 11 Nov 2026); the next entry changes that.
- **A broken log no longer freezes a rated match** (Joe, 25 Dec 2026; replaces the freeze of 11 Nov 2026 for new matches).
  New stamp **`logRev: 1`** on every puzzle of a rated match made from now on, live or recorded
  (`src/lib/duel/brokenLog.ts`; never tournaments, rooms, Practice, the Daily or a challenge made from the match; it
  sits in the puzzle's private half, so a phone's copy is as it was). `gradeRound` applies it: a log the
  server's replay flags scores 0 for that game, keeps `flagged`, `brokenLog: 1`, the reason and `replayScore`, and is
  placed as no answer. The match then settles as any other for everyone; the flag is logged in `moderation.rated_flags`
  and its sender earns no Joules. Also found: a phone whose game never started sent an answer with no run in it, which
  about 45 arcade games flagged, so an honest player could freeze a match; it now scores 0 with no flag (`noRun: 1`) and is
  never an opponent's run. No game's rules, scoring or replay changed. A match without the stamp keeps its grades and its
  freeze (`applyMatch`), and the version a recorded run is matched on ignores the stamp. rated-broken-log-check (~40 s,
  PostgreSQL: whole matches with six kinds of broken log, against one with none) and rated-honest-log-check (~10 s a part
  of three: every arcade game with a log, at the phone's pace, every draft and end). `scripts/rated-phones.ts` holds the
  scripted players rated-play-check already had.
- **Rooms and lobby redraw** (24 Dec 2026, Joe's picks of the PR 845 mockups; presentation only: no room, seat, host,
  settings, reconnect, scoring or server change): Rooms (Join a room first, Create a room second, the final Captain on a
  stage of sixteen seats), the lobby (the seat ring with the code inside up to 10 players, the code-first header and
  16-part strip from 11), Match found lit in both players' colours, the finished player's roll call, a Connection lost
  panel 1 s after the phone goes offline in a room (Try again asks for the room again; the round clock keeps running), and
  the TV on the slate. `docs/design/rooms-lobby/README.md`; screens `scripts/screens/rooms-lobby.ts`.
- **The room moments' lengths, `moments:1`** (24 Dec 2026; no deal, grading, scoring or rating change). The signed moments
  (`docs/design/mockups-dec-2026/room-moments/`) need new phase lengths. They live in one file, `src/lib/duel/momentTimings.ts`,
  read by the server, the phones and the TV, and apply only to a room stamped as it starts: a token in
  `selected_categories` (no migration), `moments:1`, `moments:1:again` (played again and nobody has joined since) or
  `moments:1:match` (rated and tournament rooms). **A room without the token, every one started before, keeps 6 s, 3 s, its
  reveal and 10 s to the millisecond, for as long as it lives.** Stamped: Prepare to Duel starts 1.6 s after the start claim
  (0.6 s again) or 0.3 s (83 ms) after a slower deal, and lasts 6 s (2.5 s again); titles 3 s, then 1.2 s, then 4 s for the
  final; "Round over" adds 1.1 s to the reveal phase in round 1 and the final and 0.6 s between; a lead change adds 2 s to the
  standings phase, then 0.9 s from the second one; the hidden scores keep 3.5 s; a rated 1v1's Prepare to Duel starts 2.5 s
  after the match is made (1.8 s for a rematch), and `intro_at` moves with it. No new phase: each beat is timed from its
  phase's own `phase_started_at`, which can now be up to 2.5 s ahead. room-moment-timings-check (PostgreSQL, ~6 s).
- **The signed room and match moments** (24 Dec 2026; `docs/design/mockups-dec-2026/room-moments/`; screens only, on
  `moments:1` rooms). Room starting, Prepare to Duel, Round title, Final round (the Captain), "Round over", the lead change,
  "Scores are in", a rated match found and the rank moments: `src/components/moments/stage/`. A scene is a pure function of
  time (`scenes/`, `tick`), drawn at `serverNow() - startedAt` by `MomentStage`, so every phone shows the same frame, a late
  phone joins in the middle and nothing keeps a timer of its own. One WebGL light and one front canvas on `arenaFrame`; a
  phone without WebGL gets the still backdrop. Reduce Motion shows the held states as stills; Battery saver rests the lights.
  Rooms without the stamp keep the old screens, whose code stays. **Cards as pictures** (`cardPictures.ts`): in a room of three
  or more, live cards took Prepare to Duel past 50 ms on 27 frames with 16 players on a CPU slowed six times (the light left out, which a container draws in software), so each
  card is painted once in the lobby (`paintCard`, and `paintStep` beside it) and the moment only moves pictures; the line-up is
  lit a row at a time, and the slam's ring and flash are layers. A card whose picture isn't ready is drawn live. The Captain is
  one sheet of frames (`public/captain/final.webp`, built by `scripts/captain-final-sheet.ts` from
  `docs/design/room-moments/`), fetched in the standings before the final; without it the final plays without him. Rated: the
  match-found moment runs on the match's own `opens` time and the forge reads the tier held before the match
  (`tierHeld`: the short form when that tier was reached earlier in the season). 22 new cue slots, `url: null`
  (`docs/sound-cues/room.md`). Tools: `scripts/moment-stage/` (`compare.ts` beside the signed scenes frame by frame, `pace.ts`
  for the frame rate, `film.ts` for before / signed / built clips), `scripts/shots/room-moments-shots.ts`.
- **The Joulz group and final round** (25 Dec 2026, Joe; a dealing change, no game stamp): The Storm, Charge & Bank, The
  Divide and The Reactor (from Action) and Circuit Duel (from Strategy) are the sixth arcade group, `--group-joulz`
  #C08400 (deep bolt, picked from three swatches; chip text keeps the deep colour, as the usual lighter tint comes out
  as the act gold). Joulz is the finale, not a share of the rounds: with the "Joulz final round" switch on (the default)
  and any arcade group ticked, the last round is a Joulz game drawn from the room seed on its own salt and no earlier
  round is one; off, or puzzles only, none is dealt. Stored as `joulz:final` / `joulz:off` in `selected_categories`; a
  room without either was saved before it and deals exactly as it did (`roomGroupTypes` keeps the old lists in the old
  order), as do the Daily, ranked matches and tournaments. Deal pin `roomPreJoulzFinal`. joulz-finale-check holds the
  digests recorded on 9aeb52df0. The final-round moment, intro, music and live hiding read only the round's position
  (`isFinalRound`), so nothing there knows or needs to know it is a Joulz game. Later jobs: a Joulz rating (the rating
  tables' CHECK constraints allow eleven categories, so it needs a migration), and how the room formats (switched off)
  meet the final round (they deal no Joulz game for now).
- **The room and match moments, round 2** (25 Dec 2026, Joe's signed second look; presentation only: every length, cue, stamp
  and rule is as it was). One hall for them all: sharp slats and a slate floor drawn at the screen's own sharpness. The wall
  doesn't move, so it is drawn once into a kept picture; the beams and glows are drawn at half size and laid over it
  (`src/components/moments/stage/engine.ts`: HALL, SOFT, STAGE). Cards stand lit (`LIFT`, `.mstage-lit`, `--jz-lit-*`): the lift is
  a still filter on a live card and is painted into the group's pictures (`paintCard`'s `lit`), so nothing filters while it
  moves. The round title is the number alone, white into its category's colour (DESIGN.md hard rule 5's named exception). A lead
  change shows the margin, the rounds played, and keeps the old leader's card and score lit. "Round over" is said on the hall.
  The Captain's entrance is still the final's alone. `docs/design/room-moments/README.md` has the sheets, the clips and every
  difference.
  theme-check judges the number as text painted through its background, by the pixels drawn for it, at the same 4.5:1
  (`paintedName` takes `.mstage-num` too).
- **The in-game event ticker** (25 Dec 2026, `docs/live/ticker.md`): a 30 px strip under the live header saying what the other
  players are doing (`src/lib/live/ticker/`, `src/components/live/EventTicker.tsx`), after the signed "standing still" mockup.
  It reads only what phones already send, plus one packet flag, `o`: the sender's own stored result says the run ended early
  ("is out"). In 19 of the 108 games (Swerve and Grappler left on 2 Jan 2027: since swerveRev 6 and swingRev 24 they fill the phone): the others fill the phone and would shrink. Off with one row of `public.app_switches`, no
  deploy. event-ticker-check, event-ticker-room-check, event-ticker-frames-check. No stamps; no stored round or result changes.
- **King of the Hill's one try** (27 Dec 2026, Joe; no game stamp, no stored run or best changed): on puzzle and card hills
  opening the week's deal uses the try, written down before the deal is handed out; a deal whose puzzle never showed opens
  again as the same try for ten minutes. A guest's run goes on the hill when they save their progress, with no second go.
  Deals opened before it carry no `__hillTry` in their seal and count as they did. `docs/leaderboards.md` "The one try".
  Migration `20261228100000_hill_one_try.sql`. Check: hill-one-try-check.
- **Security fixes before strangers** (26 Dec 2026, from `docs/audit-dec26/security-and-privacy.md`; no stamps, no stored round,
  result or message changed): who each chat message is for is worked out on the server (`chatAudience.server.ts`,
  `room_messages.audience`): private rooms type for everyone (Joe, 26 Dec 2026) and a newcomer reads nothing typed before they
  came, matches with strangers keep the quick phrases; every table's access is granted by operation and new tables start
  closed; a removal locks the room and ends its TV code, and wrong room codes are counted per network; signing out finishes
  before a guest shows (`devicePerson.ts`); rooms, joins, chat, starts and emails wait for guards that can't be read; answers asked for through
  "check my moves" are kept on the server and grade the round (`asked_moves`), and a player who left can't move, answer or read
  the game; King of the Hill's answer stays hidden until its week closes (`lockedHillAnswer`) and its seed is secret.
  Migrations `20261226200000` to `20261226200300`. Checks: security-table-access, security-authority, security-door,
  security-room-audience, security-logout, security-outage, security-hill-answer.
- **Ranked fairness, `fairRev: 1`** (27 Dec 2026; the outside audit's eight shared findings; matches dealt after it only). Play
  closes on the server's clock, runs must fit their time, match time is the fact that places a game, the phone's history and
  guesses are held to what the server saw, a match's board is readable from the 3-2-1, and a match avoids boards its players
  have met. Rules, limits and what is not closed: `docs/rated/fair-play.md`. Migrations `20261227100000_round_play_record.sql`,
  `20261227110000_round_deal_at_countdown.sql`, `20261227120000_seen_puzzles.sql`. Checks: ranked-fairness-check,
  fair-commits-check, fair-intro-check. Every room, Daily, challenge and match without the stamp is unchanged.
- **Who has gone from a rated match** (Joe, 27 Dec 2026; for the update after the deploy; no stamps, no stored result changed).
  Any call the server accepts from a player counts as a heartbeat does (`noteSignOfLife`; the 20 s grace is unchanged), and the
  header's score poll stops while the app is hidden. A player who never pressed Leave reads "Your connection was gone too long.
  It counts as a loss." (`youDropped`, worked out when they ask, never stored), or, before the first game,
  "Match cancelled: your connection was gone too long. No rating change." "Left" on the final
  screens is judged by when the phone last heard from the server. Checks: rated-sign-of-life-check, rated-screens-check,
  rooms-tv-fixes-check. `docs/audit-dec26/rated-departures-options.md`.

## The room's flow: `pace:1`, GO on the beat, rounds past 7 (30 Dec 2026)

- **The pace between rounds, `pace:1`** (Joe; no deal, grading or scoring change). A token in `selected_categories` before the
  `moments:` one (`stampRoom`, `src/lib/duel/momentTimings.ts`), written as an ordinary room starts and when it is played
  again. A room without it, and every rated or tournament match, keeps every length it had. Server, phones and TV all add the one
  `paceShiftMs` to the lengths they already count to. With it: every round's title 5 s (its number falls in and lands,
  `titleLongScene`); after the last answer a settle (5.4 s for a puzzle, 2.6 s for an arcade game: the last finish and its box,
  which used to eat into the last player's reveal and left them lanes for under a second), "Round over", the answer 8 s, the
  room's view 6 s (none in the final round), the round's leaderboard 5 s, the overall one 8 s (plus a lead change), Continue on both.
- **GO on the beat.** Only the lead phone asked for GO, and only once the count was over; the rest gave it 1.2 to 2.1 s first. So
  "1" stood for the round trip at best, and for seconds with "Connecting" when the lead was asleep or slow. Now every phone
  asks, 0.15 to 0.45 s apart (`goStepInMs`, every room), and a paced room is moved on up to 2.5 s before the count ends
  (`PACE_GO_EARLY_MS`) with the round's start stored as the count's end; phones and TV count until then (`countingToMs`).
- **The Daily and challenges** asked for the round after the count too: now 1.2 s before its end, and its clock starts at the phone's
  GO (`asyncStartsAt`: never before the ask, never more than 1.2 s after it).
- **"Reconnecting".** Phones sent a new step every 1.5 s, a heartbeat every 4 s and repeated reads whatever had become of the last, so
  a slow server was given ever more to do. One of each is out at a time now (a second step after 4 s, 1.2 s at GO); a
  heartbeat's answer is waited for 8 s, was 5.
- **Ready and Continue from round 8** did nothing: both held the round to the old seven-round limit (rooms allow 12).
- **A room of two** with the pace meets head to head in the reveal (`HeadToHead`), not on the snake.
- **A stopped timer.** Rooms of three or more warmed their player cards in idle callbacks and cancelled them with `clearTimeout`, which
  stopped whichever of the page's own timers had that number.
- Checks: room-pace-check, room-long-check, games-category-jump-check.

## Practice only games, and Rummy Rush out of Ranked (26 Dec 2026)

- Every deal reads its games from `dealtTypesInCategory` / `pickTypes`: no retired game, no practice only game, and in Ranked
  none of `RANKED_OUT_TYPES` (Rummy Rush). A tournament's duels are not Ranked, so they still deal it. How a deal draws from
  those lists is unchanged. Page: `docs/roster-moves-dec26.md`.
- A rule that no two games of the same kind follow each other was built and taken out before it shipped (Joe, 26 Dec 2026:
  the kinds were too broad, cut across categories and left a one-category room too little to deal).

## Live rounds: the deal, and the test copy first (30 Dec 2026, off)

- A friendly room's round can now be dealt live: phones say in the lobby which live games they can play (`live_phones`), `dealLiveRounds`
  asks the gate once at the start, and any doubt is the ordinary round. `docs/live/server-plan.md` section 18. No stamp is new and nothing is dealt:
  `LIVE_STAGES` is empty until a game has its screen. A round played live, or a room with one, can't become a challenge.
- The live server goes up on test.joulz.uk first, then joulz.uk (`docs/live/go-live.md`). `scripts/live-server.sh` and
  `scripts/live-rehearse.ts` must be told which copy and refuse otherwise.
- Checks: live-deal-check, live-show-room-check, live-server-check.
- **Rally's live screens** (30 Dec 2026, off on `main`; on at the test address by `LIVE_RALLY_ENABLED`). The match, its result and its replay, from the
  second-pass mockups: `docs/live/server-plan.md` section 19. No stamp is new: a live round's stamp is `liveField` as before, and nothing stored changes.
  A live round's intro has no 3-2-1 of its own (`advancePhaseFn`, `readyUpFn`). Checks: live-rally-feel-check, live-rally-screen-check,
  live-rally-room-check.

## Ranked story (30 Dec 2026)

- Rivals, mastery, seasons and best moments, from Joe's signed final set (draft PR 1010); for testers, like the rest of Ranked;
  no stamps, no stored result changed. Rules and places: `docs/rated/story.md`. Migrations `20261230100000`, `20261230110000`,
  `20261230130000`. Check: ranked-story-check.

## The Ranked roster (1 Jan 2027)

- Ranked deals only Joe's 49 games (`RANKED_ROSTER`, `src/lib/duel/rankedRoster.ts`; a place is held for Word Thief). 55 dealt games left
  Ranked and nothing else. One Match left the practice only shelf. Page: `docs/rated/roster-jan1.md`.
- A ranked match draws its categories by the roster games each holds; rooms, the Daily and tournaments draw as before. No stamp, no
  migration, no stored match, run or rating changed.
- Checks: roster-moves-check (the roster part), ranked-story-check.
- **Live Rally on joulz.uk, for the rooms of chosen hosts only** (1 Jan 2027, off in the repo). The test address is dropped. A build made with
  `JOULZ_LIVE_HOSTS=1` has live Rally in it, and the one row of `live_door` says whose rooms may be dealt it; unticking `open` is the off switch.
  `docs/live/server-plan.md` section 20, `docs/live/go-live.md`. Check: live-door-check.
- **A live match on the room's TV** (1 Jan 2027, off with the rest): section 21. `TvView.versus`, `tvWatchFn`, `TV_GAMES`. Check: live-tv-match-check.
- **Four more games in rooms** (2 Jan 2027): Hit Me, Past Lives, Return to Sender and Flail left the practice only shelf, for rooms, the Daily,
  challenges and tournaments; not Ranked. New era `roomPreJan2Games`, stored token `games:2`; older rooms deal as before.
  `docs/roster-moves-dec26.md` section 11. Check: room-games-jan2-check.
- **Bans and picks in rooms** (2 Jan 2027, `docs/stage9-rooms-tournaments/draft.md`): the 1v1 draft taken to Joe's signed design and to rooms of
  up to 16. Behind `ROOM_DRAFT_ON` (`src/config/roomDraftConfig.ts`, off), independent of `ROOM_FORMATS_ON`. Two players: seven games, ban, ban,
  pick, pick, 10 s a turn, the decider of the three left drawn by the seed, best of three. Three or more: everyone bans at once from twelve (up to
  three go), everyone picks at once, up to six rounds, the favourite last. New deal era `roomPreDraft` (`DEAL_PINS`): a draft dealt since carries
  `format_state.draft.rev` 2; rooms before it, and every room without a draft, deal the same (room-bans-check against
  `scripts/fixtures/room-draft-old-deals.json`, recorded on the commit before). Scouting averages are worked out once at the start
  (`room_draft_scout`) and stored with the draft. Migration `20270102110000_room_bans_and_picks.sql`.
- **Six live games for two** (2 Jan 2027, each behind its own switch, all off in the repo): Rally, Puck Rush (`puckrushlive@1`), Cue Ball (`cueball@1`), Curl
  Champ (`curlchamp@2`: curlRev 9's stone, aim and frost, the same frost for both players; `@1` still replays), Blockzone (`blockzonelive@2`, with the attack
  Trade; `@1` still replays) and The Storm (`stormlive@1`, the same attack). One kit of screens, and one set of attack rules. `docs/live/server-plan.md` sections
  22 and 23, `docs/live/games/`, compare sheets in `docs/live/next-live/built/`. No stamp of an ordinary round changed. Checks: live-games-room-check,
  live-attack-kit-check, live-blockzone-trade-check, live-storm-check, and each game's feel and screen checks.
- **Live Ranked** (2 Jan 2027, off in the repo: `LIVE_RANKED_ENABLED`, `live_door.ranked` and the list `live_ranked_players`): a ranked match between two
  accounts let in plays a game live when it has a live form and both phones can play it; Rally first (`RANKED_LIVE_GAMES`). New stamp on a dealt live round,
  `liveField.toWin: 1`: level at time, the next point wins. A live round without it, and every ordinary round, plays and scores as before. Rules and reasons:
  `docs/rated/live-ranked.md`. Checks `live-ranked-check`, `live-ranked-match-check`, `live-ranked-screen-check`.
- **TV party games** (2 Jan 2027, `docs/live/party-games.md`): fifteen games a whole room of 3 to 16 plays on one field on the TV, on the live
  server's crowd match. Each behind its own switch (`src/config/party<Name>Config.ts`, all off). Every game is `rev` 1 and none has been dealt, so
  Hot Potato, Dead Still and Deflect had their rules changed in place the same day after Joe asked for the thirteen built so far to be judged again
  (`docs/live/party-games/review-jan2.md`). Bluff and Decoys came after it, on the live server's secrets. Checks: party-games-check, party-rooms-worker-check, party-round-check, party-screens-check.

## The kind of room, Connect a TV, and watching (2 January 2027)

- Three things signed as pictures (PRs 958 and 959), each off in the repo behind its own switch and open only to rooms hosted by the accounts in `live_door`.
  A build gets them with `JOULZ_ROOM_FEATURES=kinds,tv,watch`. How they work, and the joins with the party games and the TV's show: `docs/rooms-tv-jan2.md`.
- No stamp, no stored round, result or setting changed. Migrations `20270102150000`, `20270102151000`, `20270102152000` (new tables and functions;
  `room_topic_allowed` is the 26 December version and two additions).
- Checks: room-kinds-check, connect-tv-check, connect-tv-page-check, watching-check, watching-board-check.
