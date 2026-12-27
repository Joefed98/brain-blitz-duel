# Leaderboards (wave 4, session W4a, 11 Nov 2026)

Every player can see where they stand, honestly, and privately enough for under-18s. Mockups:
`docs/mockups/wave-4/01-leaderboards`, `02-daily-leaderboard-top-100`, `03-top-500-emblem` (the built look wins).
No gameplay, scoring, stamp, rating or deal change.

Stage 7 (30 Nov – 4 Dec 2026) reshaped the boards around the player; "Stage 7 at a glance" below lists what each pull
request did, where its details are, and what is still to come.

## What there is

- **Rating boards** (`/leaderboards`, Profile → Leaderboards): Joulz Rating, Puzzles and Arcade; Friends, your country
  (`profiles.country`) and Global (that order since Stage 7; the board opens on you, see "Opening on you") (B1's `friendships`, ranked among themselves); this season or each player's all-time
  peak. Pages of 50 up to the top 500; your own row is pinned below (gold edge) when it isn't in view. The Top 500 shows
  "Top 500 #37" with mockup 03's emblem (`public/art/emblems/top-500.svg`, the 28 px art byte for byte) on this
  season's Joulz Rating board, from W3a's tier (`top500`).
- **Category boards** ("Top Logic players"): the 11 categories' boards, top 5 and your place, in Profile's stats area
  (accounts) and under the rating boards; opened in full, each in its own colour, headed by its 1st player's card
  (Stage 7 PR 4).
- **King of the Hill** (Stage 7 PR 6): one weekly hill per live game with an Expert level, on a shared hill deal; the
  hill, its king's row leading the board, at the bottom of each game's page (never on the Games tiles).
- **The Daily top 100** (`/daily-board`, the Daily page's "Top 100", Profile → Daily top 100): Daily Puzzle and Daily
  Arcade, today and every earlier day (arrows to the nearest days with a board), Friends, Top 100 or Around you (Stage 7 PR 2: a
  placed player opens on Around you), your place pinned ("You came 412th of 2,318 · 694, top 18%"), each row's time and score. Ties go to the faster time; level on
  both shares a place (1, 2, 2, 4), exactly `src/lib/duel/ranking.ts` (proved against `daily.ts` `rankBoard`).
  Today's board opens once you've finished, or at midnight (the Daily's own rule).
  - Counts only: accounts (a profile), each account's one attempt that day (unique per room and player), finished,
    by an account at least 24 hours old when the attempt started, never an attempt with a flagged round
    (`async_results.extra.flagged`). Your own line says why you're not on it ("New accounts count on the board from their
    second day", …).
  - A board is refreshed until 30 minutes after its day closes (so rounds started before midnight finish), then frozen
    (`final`) and kept; it is never recomputed.
- **Privacy** (decided 11 Nov 2026): on global and country boards an under-18 shows as "Hidden player" in their place
  (rank and value unchanged, no name, colour or number) unless they switch "Show me on leaderboards" on; adults show by
  default and can switch it off (Settings → Account → Leaderboards). Friends always see each other, everyone sees their
  own row, an account waiting for deletion is hidden, a deleted one reads "Deleted player". A row carries only rank,
  value, the card's username, colour and player number (and the Daily's time); never a country, age or id.
- **Badges** (C2's `badge_award` through `syncBadges`): Daily Champion (first on a final Daily board of **100+**
  counted players) and Daily Top 100 (top 100 on a final board of **500+**) are earnable (`daily_board_badge_facts`;
  field sizes `DAILY_CHAMPION_FIELD` / `DAILY_TOP100_FIELD` in `src/lib/leaderboards/boards.ts`).

## Stage 7 at a glance

The plan and gallery Joe approved on 30 Nov 2026 (https://claude.ai/artifact/LEp5NsEgTVgUcS6trHpSPx) had seven pull
requests. Before the beta: 1, 2, 3, 4, 6 and 7, in that order (Joe, 3 Dec 2026). PR 5 comes after the beta.

| PR | What it does | Details | Checks | Review shots |
|---|---|---|---|---|
| 1 ([#552](https://github.com/Joefed98/brain-blitz-duel/pull/552), merged 2 Dec) | Rating boards open on you: 5 above, 5 below, the gap to the next place; a small top 3; "Top of the board" for the full-card podium; scopes Friends, Country, Global | "Opening on you" | leaderboards-around-check, leaderboards-around-ui-check | `screenshots/stage7-pr1-dec-2026/` |
| 2 ([#563](https://github.com/Joefed98/brain-blitz-duel/pull/563)) | Daily boards: Friends, Top 100, Around you; the headed Place / Player / Score / Time columns; yesterday's winner for 24 hours | "The Daily board, opened on you" | leaderboards-daily-around-check, leaderboards-daily-around-ui-check, leaderboards-daily-fit-check | `screenshots/stage7-pr2/` |
| 3 ([#574](https://github.com/Joefed98/brain-blitz-duel/pull/574)) | The Daily's top three drawn once; tier moments: the sealed placement emblem, the full-screen promotion, a division up, the kind demotion | "Tier moments" | rated-screens-check | `screenshots/stage7-pr3/` |
| 4 ([#581](https://github.com/Joefed98/brain-blitz-duel/pull/581)) | Category boards in their own colour, headed by 1st's card; the phone's board picker scrolls | "Category boards" | leaderboards-around-ui-check (section 7) | `screenshots/stage7-pr4/` |
| 6 ([#585](https://github.com/Joefed98/brain-blitz-duel/pull/585)) | King of the Hill, weekly only, only on each game's page (the king's row leads its board; no king on the Games tiles) | "King of the Hill" | hills-check, hills-ui-check | `screenshots/stage7-pr6/` |
| 7 ([#588](https://github.com/Joefed98/brain-blitz-duel/pull/588)) | These docs, the CLAUDE.md entries and one set of review shots of every Stage 7 screen | this section | none (docs only) | `screenshots/stage7-review/` |
| Names ([#602](https://github.com/Joefed98/brain-blitz-duel/pull/602), on #588) | No name cut with "…" on any Stage 7 board or the rated result title: names shrink to fit, then take two lines | "Names never cut" | names-fit-check | `screenshots/stage7-names/` |
| Card band (on #602, with #600 merged in) | Every board row of a visible account shows their 60 px card band (stage 6's `PlayerBand`) between place and score, no row box | "The card band on every row" | names-fit-check, leaderboards-ui-check, leaderboards-around-ui-check, hills-ui-check, leaderboards-daily-fit-check | `screenshots/stage7-band/` |
| 5 (after the beta) | Per-game boards: all-time Practice bests per level, on each game's page | not built | | |

PRs 2–6 are stacked drafts, each on the one before (#563 on main); they merge in order, each after its full suite.

**Review shots.** `screenshots/stage7-review/` holds every Stage 7 screen drawn on the final stacked tree (PR 6's head),
dark and light at 375×667 and 390×844, from the five area files `scripts/screens/leaderboards-s7.ts`,
`leaderboards-s7-daily.ts`, `leaderboards-s7-category.ts`, `rated-s7.ts` and `leaderboards-s7-hills.ts` (the same
screens theme-check and no-wrap-check draw). The `00-sheet-*` files put each theme and size on one contact sheet.

**Sounds.** The tier moments' slots `rated.promote`, `rated.promoteSweep`, `rated.divisionUp` and `rated.demote` are in
the manifest and described in `docs/sound-cues/shared.md` "Rating tier moments" (silent, or a stand-in, until Joe's
files). Nothing else in Stage 7 plays a new sound.

**Still to come (none of it blocks the beta):**

- PR 5, per-game boards, after the beta (its own `game_board_bests` table: `practice_progress` keeps a best only on a
  strictly higher score, so a faster equal score would never count).
- StageBackdrop behind the boards: stage 4's `StageBackdrop` is on main now, but the boards still draw today's
  background (PR 1 shipped without it, as the plan allowed); a small follow-up swaps it in. The full-screen promotion
  (PR 3) already uses it.
- King of the Hill: its analytics event and the `hill.crowned` sound (a follow-up Joe agreed on 4 Dec 2026).
- Tier names are under review; every tier word comes from `src/lib/words/tiers.ts`, so a rename touches that file only.
- For Joe's tuning: `docs/leaderboards-stage7/hill-ties-at-200.md` (the realistic elite scores exactly 200 on 21–42 %
  of Expert runs in all 16 Retro and Action games, so many arcade hills will be decided by who got there first).

## Names never cut (Stage 7 follow-up, 4 Dec 2026)

Joe's rule: no name is ever cut with "…"; it shrinks to fit, down to 10 px, or takes two lines. On every board:

- the slim rows (rating, Daily, category, King of the Hill): the tier emblem goes first, then the name shrinks
  (`FitRowName` in `BoardList.tsx`); "(you)" and "(friend)" stay part of the name, except on the hill (its gold bar);
- the full rows behind "Top of the board" and the Daily top 100: the nameplate strip's badges and emblem make room first,
  then the name shrinks (`NameplateStrip` `fitName`);
- the small top three, yesterday's winners (still "Juniper and 2 others" when the names don't fit, then the line shrinks
  whole), the full-card podium, the category's 1st and a card opened from a row (`PlayerCard` `fitName`);
- the rated result's "Sam wins": the whole title shrinks together, so "wins" keeps the name's size.

One hook does it, `useFitName` (`src/design/identity/fitName.ts`), with `FitName` (`NameFit.tsx`) for a plain name; a name
on two lines keeps its box's width, so a flex row can't squeeze it to one letter. names-fit-check (Chromium, in sixths on
play22–play25) draws every Stage 7 screen at 375×667 and 390×844, dark and light, with 16-character usernames, and fails
on any name past its box, under 10 px, over two lines or ending in "…". The rated result's "Challenge Sam" button and,
once made, its share label (the full name, no longer 12 characters and "…") are fitted the same way
(`ShareResultButton` / `ChallengeShareButton` `fitLabel`, off everywhere else); the check measures both on a friend's
result of its own.

## The card band on every row (Stage 7 follow-up, 4–5 Dec 2026)

Joe's decision (4 Dec 2026): the art people choose is seen on every board. Every row of a visible account, slim or full,
on the rating, Daily, category and King of the Hill boards, shows the player's 60 px card band (stage 6's `PlayerBand`,
#600; Joe rejected 36 and 44 px: the art read as a dark shadow): the card art showing above a strip along the bottom
that holds the avatar ringed in the frame's metal, the name in its name colour on a soft shade under the name only, the
tier emblem, and on your own row the "You" tag on the art. Joe's row layout (as in rooms): place on the left, the band
across the whole middle, the score (and the Daily's time) on the right, no box round a band's row (a list holding bands
loses its panel, its dividers and your row's fill; your place stays gold). `RowBand` in `BoardList.tsx` draws it; rows
with no card (a failed card read) and hidden or deleted players keep the plain disc and name. Bands take more height
than the old 46 px rows (64 px with the gap), so 16 rows scroll on a phone.

Names: the band puts the tier emblem away first, then #600's `FitName` shrinks the name to 10 px on one line, and only then takes two lines, breaking once at the
natural point nearest the middle (`nameBreakParts`: after "_", at a lower-to-upper case change, between letters and
digits; "WarMachine | MMXXVI"), never mid-word and never "…". The boards ask for it (`PlayerBand breaks="natural"`);
rooms keep #600's default. names-fit-check measures the band names through `[data-card-name]`. The full rows' badges
no longer show in the row (Joe, 5 Dec 2026); they show on the card a row opens. The small top three, yesterday's
winners and the full-card podium are unchanged.

## The signed layout (24 Dec 2026)

Joulz Rating, Puzzles, Arcade and the category boards follow the signed mockup (`docs/design/room-finish/final/04-boards.png`
on PR 846); the styles are `src/polish-layout/leaderboards-final.css`, scoped to `.lbx`. Where the sections below
disagree on looks, this one wins. No read, order, rank, rating or privacy rule changed.

- The results screens' slate background (`PhoneShell results`), also behind the Daily board, whose layout is unchanged.
- The head (back, Board picker, Friends / country / Global / period in one row, then the top three or the category's
  panel, then "41,208 players" and the gap to pass) stays put; the rows scroll under it. The button stays at the foot.
- The gap to the next place ("13 to pass 12,317th") moved from your row to the line above the rows.
- Every row is its own 60 px panel: place, the player's card band edged and ringed in their player colour, value. Your
  row has the gold edge, gold figures and "Sol (you)" in place of the You tag. A hidden player is the words alone.
  The frame and Top 500 number show on the card a tap opens, not on the band. The board starts with your row in view.
- A category board is headed "Top Logic players", with the 1st player's band, "1st in Logic" and their rating. The
  selected filter takes the category's colour. The arcade groups now have a `--category-*` colour each (they had none).
- "Top of the board" keeps the full-card podium and pages of 50; your own row, your place in words and "Back to you"
  are held at the foot.

## Opening on you (Stage 7, PR 1, 1 Dec 2026)

Plan and gallery approved by Joe on 30 Nov 2026 (https://claude.ai/artifact/LEp5NsEgTVgUcS6trHpSPx).

- **The board opens on you**: your row with 5 above and 5 below (`AROUND_SPAN`), the window shifted at the top and the
  end of the board so it stays full, never cut at the top 500. Your row says the gap to the next place: "13 to pass
  8th" (the place above's rating less yours, plus one; a place you share is skipped to the one above it; none at 1st).
- **A small top 3** sits above (medal, chip, name, value). **"Top of the board"** is the board as it was before: the
  full-card podium and pages of 50 up to the top 500, your row pinned below; **"Back to you"** returns.
- **Scopes in the order Friends, Country, Global** (`SCOPE_ORDER`): an account opens on Friends, a guest on Global; the
  scope never changes on its own. A friends board of three or fewer (you included), or an empty one, shows a "Bring
  your friends" panel with Add friends (the Friends screen).
- **Slim 46 px rows** (your own 58 px, with the gold edge and the gap line): place, the player's chip, name and tier
  emblem, value, on the board's solid panel; a tap on a visible player opens their full card, a hidden player opens
  nothing. The chip is stage 6's `PlayerDisc` (`@/design/identity/card`: the avatar ringed in its frame's metal; a row
  with no card, the disc's colour-and-initial form; a hidden player, its plain neutral disc), drawn by `RowChip` in
  `BoardList.tsx`, the one place. The page keeps today's background until stage 4's StageBackdrop is on main (Joe, 30
  Nov 2026: ship and swap it in with a small follow-up).
- **With no row of your own** on the board (a guest, still in placement, not rated) the board opens at the top; so does
  a server without this migration (the opened-on-you read is refused).
- **Server**: `aroundBoardFn` → `aroundBoard` (`leaderboards.server.ts`) → `readAroundBoard` → `public.leaderboard_around`
  (`supabase/migrations/20261201100000_leaderboard_around.sql`, with `leaderboards.scope_rows`): one read-only (STABLE)
  function over the stored snapshot, service role only. Global reads one range on the position index; country and
  friends number only their own subset. Privacy, cards and ids exactly as the top pages (`row_json`, `nameplatesFor`,
  ids removed before the page leaves the server). It records `leaderboard_viewed`; "Top of the board" is a view of its
  own.
- **Checks**: leaderboards-around-check (PostgreSQL, shard `e`: the window at the middle, top, end and past 500, ties,
  the gap, country, friends, privacy, no ids, refusals, rights, events, agreement with the top pages) and
  leaderboards-around-ui-check (happy-dom); the screens in `scripts/screens/leaderboards-s7.ts` (theme-check,
  no-wrap-check, dark and light at every size).

## The Daily board, opened on you (Stage 7, PR 2, 3 Dec 2026)

Plan and gallery approved by Joe on 30 Nov 2026 (the gallery's "Daily board: time column and yesterday's winner").

- **Three views, in the order Friends, Top 100, Around you** (`DAILY_VIEWS`). The board opens on **Around you** once
  you're placed: your row with 5 above and 5 below on the whole board (not cut at 100), the board's small top 3, and
  over the rows "1,412th of 7,318 · top 20%" with the day's status ("Closes at midnight", "Final"). Your row says the
  gap: "4 to pass 1,410th" (the place above's score less yours, plus one, so a level score with a faster time is passed
  by one point; a place you share isn't one to pass; none at 1st). With no counted row of your own (a guest, a new
  account, not played or not finished), or a server without this migration, it opens on the Top 100 as before. Only a
  tap on a chip chooses a view; a new kind or day opens on you again. Around you chosen with no row says so and stays.
- **A headed Time column**: Place, Player, Score, Time (time used, the tie-break) over every Daily list, the score
  then the time in fixed columns (`ColumnHead`, `timeLast` on `BoardList`, `showTime` on the slim rows). The rows are
  PR 1's slim rows (stage 6's `PlayerDisc`) on Around you and the existing rows on the Top 100 and Friends.
- **Yesterday's winner** sits at the top of the board (every view) for 24 hours after their board froze (frozen 30
  minutes after its day closed, so about 00:30 to 00:30 UK time): the winner's chip, "Yesterday's winner", their name,
  score and date; a tap opens their card. A tie on score and time shares 1st: "Yesterday's joint winners" names each
  (up to 3, in board order); a tie on score alone goes to the faster time as always. A hidden player is "Hidden player"
  on a plain disc, opening nothing; never their name. Never before the board is final. When joint winners' names
  don't fit on the line it reads "Quintessential_1 and 2 others" (`yesterdayNamesShort`; the full line is measured in a
  hidden copy, and only the first name gives way on the narrowest phones), and a tap opens one sheet with every
  winner's card (`WinnersSheet`; a hidden winner as "Hidden player" with no card) (Joe, 4 Dec 2026).
- **Tight rows** (Joe, 4 Dec 2026): on the Top 100 and Friends the name comes first. The Daily rows take smaller gaps
  and a 36 px place column, and each nameplate drops its badges (last first), then its tier emblem, while the name is
  cut short (docs/nameplate.md); nothing in the strip reaches the score.
- **Server**: `dailyAroundBoardFn` → `dailyAroundBoard` (`leaderboards.server.ts`) → `readDailyAround` →
  `public.daily_board_around`; yesterday through `readDailyYesterday` → `public.daily_board_yesterday`, added to both
  the Daily's answers (`yesterday`; a failed read is no strip, never a failed board). Both functions are read-only
  (STABLE), service role only, over the stored boards (`daily_boards`, `daily_board_entries`): no table, column or row
  added, and `daily_board_page` unchanged (`supabase/migrations/20261203100000_daily_board_around.sql`). Yesterday's
  winner is row 1 of yesterday's frozen board. Privacy, cards and ids exactly as the top 100 (`row_json`,
  `nameplatesFor`, ids removed before the page leaves the server); the opened-on-you read records `daily_board_viewed`.
- **Checks**: leaderboards-daily-around-check (PostgreSQL, shard `e`: the window, ties, the gap, the board's rules,
  privacy, yesterday's 24 hours to the second, joint and hidden winners, refusals, rights, events, agreement with the
  top 100), leaderboards-daily-around-ui-check (happy-dom) and leaderboards-daily-fit-check (headless Chromium, 390×844
  and 375×667, dark and light: badges inside the strip, nothing on the score, the name whole while a badge shows, the
  joint winners' line shortened exactly when it wouldn't fit, the winners' sheet); the screens in `scripts/screens/leaderboards-s7-daily.ts`
  (theme-check, no-wrap-check, dark and light at every size).

## Tier moments (Stage 7, PR 3, 4 Dec 2026)

Display, device storage and sound slots only; no rating, tier rule or server change. Every word for a tier comes from
`src/lib/words/tiers.ts` (W3a's `TIER_NAME`); every figure from the server's settle answer.

- **The Daily's top three are drawn once.** On the Top 100 and Friends they stand only on the podium and the rows start
  at 4th (`podiumCount`, BoardList's `skip`); shared places and your pinned row still count them.
- **Sealed while placing.** Until placement ends a player's tier is a dark shield with a gold seal
  (`UnplacedEmblem`, `data-sealed-emblem`, "Tier sealed until placement"), never a question mark.
- **Promotion** (`tierMove` in `tierDisplay.ts`: a new tier, compared on W3a's TierView before and after): a full
  screen over the result (`TierMoment.tsx`): StageBackdrop's spotlight, the emblem settling up with one slow light
  across it, the tier word, "Surge III, Joulz Rating 1,512" and the next step; Continue or a tap closes it. Once per
  match on this device (`duelz-tier-moment:v1`, the last 20 match ids). The result then says "Up from Volt I". A
  placement's finish keeps its own reveal.
- **A division up**: one quiet line on the result ("Up from Volt II"), no full screen.
- **A tier down**: a kind panel on the result: "You’re in Volt I", how far the way back is ("12 points from Surge
  again.") and "Your season peak stays on your profile." No red, never the word "demoted". A division down says
  nothing extra.
- **The floor grace's last match** is named: "Your next match is your last at Surge: 12 points keep it."
- Reduced motion and Battery saver draw the promotion's finished frame.
- Sound slots `rated.promote`, `rated.promoteSweep`, `rated.demote` (silent until Joe's files) and `rated.divisionUp`
  (the moment card's sound); `docs/sound-cues/shared.md` "Rating tier moments".

Checks: rated-screens-check's last section; screens `scripts/screens/rated-s7.ts`.

## Category boards (Stage 7, PR 4, 4 Dec 2026)

Each of the eleven category boards (`RATED_CATEGORIES`: Word … Strategy) is drawn in its own colour and headed by its
1st player (`CategoryLead` in `src/components/leaderboards/BoardList.tsx`):

- A band in the category's own `--category-*` token (set as `--lb-cat`), solid at the top and fading into the page:
  one colour, never a rainbow. Its title reads "Logic · this season" (or "· all-time peak").
- Opened on you, the band holds the 1st player's full card (stage 6's `PlayerCard`) and "1st in Logic · 1,912"; a tap
  opens the card sheet. The card takes the small top 3's place, so 1st shows once. A hidden 1st is "Hidden player" on a
  plain disc, with no card and nothing to open.
- "Top of the board" keeps the full-card podium under the band's title only (the podium already shows 1st).
- The main boards (Joulz Rating, Puzzles, Arcade) are unchanged.
- Profile's category boards title takes the same colour square.
- The phone's board picker sheet scrolls inside its 92 dvh (`.jz-sheet .lb-options`), so every category board can be
  reached on a 390 × 844 screen (before, Sports, Cards & Board, Action and Strategy sat below it).
- The page has no StageBackdrop yet (stage 4's backdrop isn't on the leaderboards page), so the tint is in the band.

Checks: leaderboards-around-ui-check section 7; screens `scripts/screens/leaderboards-s7-category.ts`.

## King of the Hill (Stage 7, PR 6, 4 Dec 2026)

One hill per live game with an Expert level (83 today), each week: UK Monday 00:00 to the next Monday 00:00. Accounts
only. Joe's order: the highest score, then the fastest finish, then whoever got there first.

**The deal.** Every player plays the same hill deal that week. The server deals it once at Expert from a secret seed
(`hillSeed` with a random salt: the code can be read, so the game and week alone would give it away), stores both halves
(`public.hill_deals`) and hands the phone the public half with the private half sealed, the hill mark (`<game>@<week>`) inside the seal (`practiceGenerateFn({ type, hill: true })`,
`weekHillDeal` in `src/lib/leaderboards/hills.server.ts`). The mark can't be made or changed outside the seal; one
written into the public half makes the deal unreadable.

**The answer stays hidden while the week is open** (26 Dec 2026; `lockedHillAnswer` in `hills.server.ts`). Everyone plays the
same deal until Monday, so no grade (live, queued or sent again) returns its solution to anyone, the player who has just
finished it included: the reveal shows the score and "The solution stays hidden until this week's hill closes". Its run's
deal isn't kept for Challenge a friend or a recorded ranked opponent, Codebreaker's code stays shut on a loss and Word
Thief's best words aren't shown. Games with nothing private (arcade) are as before. Proof: security-hill-answer-check.

**What counts** (`hillRule`, `src/lib/leaderboards/hills.ts`):

- Arcade games (not the card games): unlimited tries on the week's deal, your best run counts.
- Puzzles and the card games: one try on the week's deal counts, and opening the deal uses it (Joe, 27 Dec 2026), so it
  can't be opened, left and replayed. Playing it again is only practice, and the page says so.

**The one try** (`public.hill_tries`, `20261228100000_hill_one_try.sql`; `openHillTryDeal`). The server writes the opening
down before it hands the deal out. A deal whose opening can't be written, or whose player's sign-in can't be read, isn't
handed out and uses nothing.

- **The signal drops before the puzzle shows:** the try is kept. The deal opens again as the same try, with a full clock,
  for ten minutes from the first opening; then it is used. Back during the 3-2-1 is the same.
- **Once the puzzle has shown** the try is used. The round's start tells the server; if the signal had gone by then, the
  phone says so when it next asks for the deal (`hillShown.ts`), and a guess the server has checked counts as a start.
- **The signal drops after that:** the round plays on and is sent when it is back. It counts if it arrives while the
  server's own time for the deal still allows its clock (about 20 s after it was finished), as before; later it counts for stars and
  bests, not the hill. A round lost to a closed or reloaded app is a used try.
- **Two tabs or phones:** the first to start is the try.
- **Guests** have a try too. Their run isn't on the hill until they save their progress; then it is, on the
  game's page, and there is no second go.
- A deal opened before this rule, or a week a player had already finished, counts as it did.

Not closed: someone can look at the deal as one player (a guest, a second account) and play it as another. Proof:
hill-one-try-check.

A run on the hill deal is recorded by Practice's grading from the play's stored row (`public.hill_record_run`: score,
time used, level, flagged), never from anything the phone says. It still counts as an ordinary Expert Practice run for
stars and bests. Never counted: a guest (told whether the run would have taken the hill), an
account waiting for deletion, the intro example, a flagged run, another game or level, a run graded after its week.

**Where it shows.**

- Only on the game's own page (Joe, 4 Dec 2026: no King of the Hill on the Games catalogue tiles, for anyone), at
  the bottom: "King of the Hill", Expert, "This week's hill deal · ends in 3 d 4 h", the rule, then the hill's board
  (Place, Player, Score, Time): the king's row leads it, their card band with a crown and "King of the Hill" under the
  name, then 2nd to 5th with their times, your best when it's outside the top 5, the tie-break written out once, and
  "Play this week's hill deal" (`hillBoardFn`). A hidden king is a plain neutral disc, "Hidden player", nothing to open.
- After a hill run, Back returns to the game's page, where the hill opens with that run's line (never on the reveal,
  so nothing there can make the board smaller): "You're King of the Hill", "Counted for this week's hill · 3rd",
  "Only your first try on this week's deal counts.", or for a guest whose run would have taken the hill "That beats
  this week's king. Save your progress to claim the hill." with Save.
- Play again replays the hill deal on arcade hills, and deals an ordinary round on puzzle and card hills.
- Names in the hill's rows, the king's included, are never cut with "…" (Joe, 4 Dec 2026), as on every board since
  (see "Names never cut").

**Privacy and storage.** Rows go through `leaderboards.row_json`, so a player hidden on global boards stays "Hidden
player" (score and time kept, no card); everyone sees their own row. Tables `hill_deals`, `hill_runs`, `hill_bests`, `hill_tries`
(migrations `20261204100000_hills.sql`, `20261228100000_hill_one_try.sql`): anon and authenticated reach nothing; the service role reads and writes only
through the functions. A removed account takes its rows with it. `public.hill_purge()` (pg_cron `hills-purge`, daily)
removes weeks older than 8.

Checks: hills-check (PostgreSQL, shard `e`), security-hill-answer-check, hill-one-try-check, hills-ui-check (happy-dom); screens
`scripts/screens/leaderboards-s7-hills.ts`.

## Players' cards on the boards (Joe's rule, 11 Nov 2026)

A player's card, avatar and frame show wherever they appear:

- **Every board row** (rating, category and Daily boards) draws the player through the shared nameplate
  (`NameplateStrip` in `@/design/identity`, docs/nameplate.md; W4b's and W4c's rows use it too): the card art as a band, the frame round it, the avatar, the name in its name
  colour, W3a's tier emblem (the Top 500's own emblem for the Top 500) and C2's badges. It sits in the name area only;
  places, scores and times stay outside it on the plain row.
- **A tap on a row** opens that player's full card (`NameplateSheet`, A2's `PlayerCard` with title and badges, the place and
  value under it).
- **The top 3** show above the rows as full cards (`BoardPodium`): stacked 1st, 2nd, 3rd on a phone, 1st in the middle
  from 700 px wide; places and scores under each card.
- **One call per page:** the board's own call carries the cards. The SQL gives each visible row its player's id (`pid`)
  and tier for the server alone (`20261115100400_leaderboard_cards.sql`); `leaderboards.server.ts` reads the cards for
  those ids through the shared `nameplatesFor` (the Friends follow-up's `publicCardsFor` and C2's `cardBadgesFor`, 100
  a read), puts each card on its row and removes every id before the page leaves the server.
- **Hidden players** (under-18s by default, opted-out adults, accounts waiting for deletion) stay "Hidden player" with
  no card, no tier and nothing to open, on a plain neutral disc with no initial or colour; a deleted account reads
  "Deleted player". Boards hold accounts only, so no
  guest appears; a row without a card keeps its colour and initial.
- The card's approved art is marked `data-skin-off`, as a game's own art is: its metallic name colours paint the text
  through a gradient, so the page skin's contrast check can't read them; identity-motion-check judges the items against
  their approved pictures.

## How boards refresh

`public.leaderboard_refresh()` runs from two schedules, every 5 minutes each: pg_cron's `leaderboards-refresh` job (the
migration leaves a `migration_log` warning where pg_cron isn't available) and the Worker's Cron Trigger
`leaderboards:refresh` (`*/5 * * * *`, `LEADERBOARD_TASKS` in `vite.config.ts`, `src/lib/leaderboards/tasks/`, as W3a's
`rated:standings`), so the boards refresh with or without pg_cron. Running it twice does no harm: one run at a time
(an advisory lock; a run that finds it taken does nothing), and a run writes the same boards from the same stored data
(leaderboards-check runs the Worker task twice at once and again, and finds every board exactly as after one run).
Boards are never computed per request: a request reads the stored snapshot and applies privacy for the caller.

- Ratings: each run writes a new generation of `leaderboard_rating_rows` (global rank, country rank, display
  position) from `leaderboards.rating_source()`; the newest complete generation is read, the one before is kept for
  reads in flight, older ones are removed.
- Daily: every board not yet final is recomputed into `daily_board_entries`; final boards are left alone.

## W3a's ratings: the binding

The rating boards read W3a's engine (#373) through one function, `leaderboards.rating_source()`, bound to W3a's tables by
`20261115100300_leaderboards_rating_source.sql`:

- **Joulz Rating**: `rated_profiles.joulz` (the stored Joulz Rating, kept current by every match and the hourly
  standings job) and its tier `rated_profiles.shown_tier` (`top500` gives "Top 500 #n" with the board's rank);
- **Puzzles, Arcade and the 11 categories**: `rated_ratings.rating`;
- every value rounded as W3a shows it; level shown ratings share a place, as W3a's standings do;
- **this season** is the current rating (W3a has no seasons yet); **all-time peak** is the highest after any stored
  match (`rated_match_players.changes` for a pool or category that moved, `rated_matches.outcome`'s Joulz `after`), or
  the current one if higher;
- players still in placement are left out (W3a hides their ratings); a guest who plays rated has a rating but no
  username, so is never on a board.

leaderboards-check records matches through W3a's own `recordRatedMatch` and proves the boards equal its stored, rounded
ratings and what `getRatingsFor` answers, and the peak.

## Where it lives

- SQL: `supabase/migrations/20261115100000_leaderboards.sql` (tables, functions, schedule),
  `20261115100100_daily_board_badges.sql` (the two badge rows to earnable), `20261115100200_analytics_leaderboard_events.sql`,
  `20261115100300_leaderboards_rating_source.sql` (the binding to W3a), `20261115100400_leaderboard_cards.sql` (each visible
  row's id and tier, for the server's card read).
  Nothing is readable or writable by anon or authenticated; the server calls the service-role functions.
- Data: `src/lib/data/leaderboards.server.ts`. Rules: `src/lib/leaderboards/boards.ts` (shared),
  `leaderboards.server.ts`, `leaderboards.functions.ts` (`ratingBoardFn`, `dailyBoardFn`, `boardVisibilityFn`,
  `setBoardVisibilityFn`), `leaderboardsApi.ts` (phone).
- Screens: `src/routes/leaderboards.tsx`, `src/routes/daily-board.tsx`, `src/components/leaderboards/`,
  `src/polish-layout/leaderboards.css`.
- Events: `leaderboard_viewed` (board, scope, period; first page only), `daily_board_viewed` (kind, day).
- Cron: `src/lib/leaderboards/tasks/refresh.task.ts`, `refreshTask.server.ts` (`LEADERBOARD_CRONS`).
- Checks: leaderboards-check (PostgreSQL, ~30 s, shard `e`), leaderboards-ui-check (happy-dom, ~2 s); the screens in
  theme-check and no-wrap-check (`LEADERBOARD_SCREENS` in `scripts/theme-screens.ts`, answers from
  `scripts/leaderboards-fixture.ts`).
- Stage 7's additions:
  - SQL: `20261201100000_leaderboard_around.sql` (`public.leaderboard_around`), `20261203100000_daily_board_around.sql`
    (`public.daily_board_around`, `public.daily_board_yesterday`), `20261204100000_hills.sql` (`hill_deals`,
    `hill_runs`, `hill_bests`, `public.hill_record_run`, the `hills-purge` job). As with the rest, anon and authenticated
    reach none of it; the server calls the service-role functions.
  - Functions: `aroundBoardFn`, `dailyAroundBoardFn` (`leaderboards.functions.ts`); `hillBoardFn`,
    `hillKingsFn` (`src/lib/leaderboards/hills.functions.ts`); the hill deal through `practiceGenerateFn({ type, hill:
    true })` (`weekHillDeal` in `hills.server.ts`, data `src/lib/data/hills.server.ts`).
  - Screens: `BoardList.tsx` (slim rows, the around view, `CategoryLead`), `Hills.tsx` (`HillKingPill`, `HillPanel`,
    `HillRunLine`), `src/components/rated/TierMoment.tsx`; names fitted by `useFitName` (`src/design/identity/fitName.ts`).
  - Checks: leaderboards-around-check, leaderboards-daily-around-check, hills-check (PostgreSQL, shard `e`);
    leaderboards-around-ui-check, leaderboards-daily-around-ui-check, hills-ui-check, rated-screens-check (happy-dom);
    leaderboards-daily-fit-check (Chromium). Screens in the five `scripts/screens/*s7*.ts` area files.
