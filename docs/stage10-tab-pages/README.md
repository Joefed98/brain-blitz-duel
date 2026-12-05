# Stage 10: the tab pages (plan)

## Status

- **Done:** plan and mock-up gallery, version 2 (3 Dec 2026, from main fa2117ba). Joe approved all 20
  recommendations as written (some may change in tuning week) with seven changes, now drawn in the gallery:
  https://claude.ai/artifact/PJUgdLRR5HpZbezvw9Tu1V (same link as version 1). Its source is `gallery.html`, built by
  `build_gallery.py` (`python3 -I docs/stage10-tab-pages/build_gallery.py`; art in `assets/`). No app code here.
- **Also done:** PR 10.1 (Home: today's three, with the jigsaw art), draft
  https://github.com/Joefed98/brain-blitz-duel/pull/561, with Joe's approved `celebrations-off.json` "home" re-record and
  his colour exceptions in DESIGN.md. Joe answered questions 21–23 (below).
- **Also done:** PR 10.2 (Home: the adaptive hero), draft https://github.com/Joefed98/brain-blitz-duel/pull/565, built on
  #561 with main 0ef76c11 merged in. Joe approved its check and fixture changes on 3 Dec 2026 (app-shell-check's
  game-of-the-day lines, `celebrations-off.json` "home", two Home screens renamed "last played"); applied, with review
  frames of every hero state at 390×844 and 375×667 in the PR.
- **4 Dec 2026:** Joe's two fixes after the frames: Featured's line reads "Today’s pick" (#561) and the live event's
  name is the hero's title line (#565); frames refreshed. One fixture line (`celebrations-off.json` "home", the
  Featured line) is proposed on both PRs, not applied.
- **4 Dec 2026 (later):** Joe approved that fixture line; applied on #561 (82e9e6a1f) and merged into #565
  (b8c1e48ce). celebrations-check passes on both. "Daily Arcade" cut at 375×667 goes on the clean-up list.
- **Live:** 10.1 and 10.2 merged to main.
- **Also done (4 Dec 2026):** PR 10.3 (Games: moods, Game of the week, All by category), draft
  https://github.com/Joefed98/brain-blitz-duel/pull/593, from main e281b0970. Its frames are at 375×667 and 390×844, dark
  and light. Five check-line changes are proposed in the PR, not applied. It needs the full suite after approval.
- **4 Dec 2026 (later):** Joe approved #593 (the page, decisions 1–4 and the five check-line changes). They are
  applied with "4 Dec 2026". The screen harness's two practice-progress lookups are now one, which redraws 12 existing
  Games, difficulty, retro and strategy screens with progress (listed in #593). main 42eba4ca8 is merged in, and
  #593's checks and frames are re-run. #593 stays a draft for Saturday night's batch run. When #589 (T2 tiles) or #593
  lands second, it keeps both sets of practice-switch-check changes.
- **Also done (4 Dec 2026):** PR 10.4 (Compete: the standing, the tier's wash and Tournaments), draft
  https://github.com/Joefed98/brain-blitz-duel/pull/603, from main e281b0970 with 42eba4ca8 merged in.
  - No check line or fixture changes, except one pre-approved routine: no-wrap-check goes from 63 to 72 parts.
  - Two decisions for Joe: the calm panel shows today's best Daily place, not the week's; and its "Opens after the
    beta's first week" wording.
- **4 Dec 2026 (later still):** Joe approved #603 (10.4) with three changes, all made:
  - "Best Daily place today" kept.
  - "Opens soon" in place of "Opens after the beta's first week".
  - A clearly visible tier wash. It is stronger, scrolls with the page over its top 760 px, and lights the standing
    panel in the tier's colour: tint, rim, the bar, the tier word. Every line in the panel stays at 4.5:1 or more.
  - main a76405cab is merged in, and #603 is out of draft for the quick side (head 82a76c901).
- **#593:** main a76405cab merged in. It carries #589's T2 tiles, and practice-switch-check keeps both sets of changes.
  celebrations-check passes on the merged head, and the frames are redrawn. Still a draft for Saturday night's batch
  run (head 0363b9ee9).
- **Also done (4 Dec 2026):** PR 10.5 (You: quiet Customise, the lit trophy shelf, badges four across, stars by game),
  draft https://github.com/Joefed98/brain-blitz-duel/pull/621, branch claude/stage10-you. It is on the quick side,
  from main 42eba4ca8 with a76405cab merged in.
  - The only CI change is the routine no-wrap-check 63 → 72 parts, the same lines as #603.
  - Four decisions are for Joe in the PR.
- **5 Dec 2026:** Joe approved #621's four decisions; its frames now show a real card (Galaxy art, gold frame);
  main f0f9765f9 merged; out of draft for the quick side (head 1b043e196). #603 went to the captain.
- **Also done (5 Dec 2026):** PR 10.6 (You: the brain profile, radar and bars, hourly median snapshot), draft
  https://github.com/Joefed98/brain-blitz-duel/pull/628, branch claude/stage10-brain, built on #621.
  - New: migration `20261205120000_brain_profile.sql`, `brainMediansFn`, the Worker task `you:brain-profile` on rated
    play's hourly trigger, and brain-profile-check on shard `e` (as the plan placed it).
  - Four decisions are for Joe in the PR. It needs the full suite after approval.
- **Also done (5 Dec 2026):** PR 10.7 (Home: the rival line), draft https://github.com/Joefed98/brain-blitz-duel/pull/643,
  stacked on #628. The nudge shows the friend's score (head 2fa2fa3e8). For the next full-suite batch.
- **5 Dec 2026 (evening, Joe out; carried on without review):**
  - PR 10.8 (the Shop, bulked out), draft https://github.com/Joefed98/brain-blitz-duel/pull/657, stacked on #643.
    - All 44 items on sale are on shelves and buyable any day (question 21).
    - Try-on is on your own card. The podium tab waits for stage 8 PR 3.
    - Two check lines are held for Joe (shop-check, shop-pages-check). Full suite.
  - PR 10.9 (the game page as a poster), draft https://github.com/Joefed98/brain-blitz-duel/pull/662, from main, quick
    side.
    - Posters from the stage 12 rig at 1,040 px. They stay out of the offline download, and the tile is the fallback.
    - Two practice-bests-check lines are held for Joe.
- **Next:** Joe reviews 10.7 to 10.9; then 10.10 (docs).
- **Head:** see `git log -1` on `claude/great-davinci-3ua1s7` (plan-only branch; no PR to main).

## Joe's seven changes (3 Dec 2026)

1. **Home:** today's three keep the soft gradient and glow the home boxes have today (`.hp-daily`: Daily Puzzle in
   Word blue, Daily Arcade in cyan; Featured in its game's category colour; Play friends keeps its green glow). The
   Daily Puzzle card's art is a finished jigsaw of the Joulz logo (Blender, `scripts/home-jigsaw/jigsaw.py`, in PR 10.1).
2. **Games:** the moods stay. All gains the Puzzles | Arcade switch (51 | 32) and lists every game under its category
   (Word, Number, Speed, Attention, Pattern, Logic) or group (Retro, Action, Strategy, Sports, Cards & Board).
3. **Game page:** a light wash of the game's category colour behind the part under the poster's art.
4. **Compete:** a soft wash in your tier's colour (`--jz-tier-*`); no tier, no wash. The tonight strip is renamed
   **Tournaments**. Without tournaments it shows one calm card (and any scheduled public game); the season's end moves
   into the standing panel and the Daily's close stays on Home.
5. **Shop, bulked out:** the week's set (all its items shown, the struck-through total beside the set price), Today's
   four as large cards, a Legendary shelf (6), then one sideways shelf per kind holding every item on sale (Card art 8,
   Frames and name colours 9, Avatar finishes 6, Celebrations and reactions 6, Card backs and tile styles 5, Game skins
   10), then the themed sets whose every item is on sale (Card Table, Hologram, Sports Day, City Lights). 44 items:
   shop items not withdrawn (or restored since) and not for a retired game (Full House's two felts are out). Every card
   is the item's real picture (`public/shop`), name, kind, a rarity diamond and the price.
6. **Brain profile:** both the radar (the filled shape with its faint gold outline, each point in its family colour,
   the UK median dashed) and the compare bars (each in its family colour, the median a fine tick).
7. **Full suite:** only PRs that change migrations, or the logic of accounts, ratings or payments: 10.1 (its server
   read), 10.6, 10.7, and 10.8 once question 21 made every shelf item buyable. Every other PR goes through the merge
   captain's quick side.

## Scope (Joe's decisions)

Tabs are today's: Home, Games, Compete (id `tournaments`), Shop, You (Profile).

- **Home:** an adaptive hero (one height, one gold button; room playing, challenge waiting, live event entered,
  ranked play, new player, else "pick up where you left off"); a rival line from real results; today's three
  (Daily Puzzle, Daily Arcade, Featured = the game of the day) with cyan ticks and the streak flame on the Today line.
- **Games:** eight mood shelves holding every active game once (83), two personal shelves (Close to a star, Not tried
  yet), Game of the week as the hero, All by category; each game page a poster (art, name, motif, best, stars, four
  difficulty pips, one gold Play pinned above the tab bar). The UK top 3 is left out until per-game boards.
- **Compete:** the standing panel, the Tournaments section (with or without tournaments), then stage 7's boards.
- **Shop:** the bulked-out front above, try-on on your own card and on the podium, every item shown before any buy.
- **You:** the full card at page width, the trophy cabinet, badges, the brain profile, stars by game.

Hard rule: nothing may make a game's board smaller. Stage 10 touches tab pages only.

## PRs, in order

Each adds its screens in its own `scripts/screens/<area>.ts` and its review shots at 375×667 and 390×844, dark and
light, plus a computer view.

| PR | What | Full suite |
|---|---|---|
| 10.1 | Home: today's three, the glow kept, the jigsaw art (one new read: a counted play of the Featured game today) | Yes (server read) |
| 10.2 | Home: the adaptive hero | Quick side (merge captain) |
| 10.3 | Games: moods, Game of the week, All by category | Quick side |
| 10.4 | Compete: standing, the tier's wash, Tournaments, boards | Quick side |
| 10.5 | You: card, cabinet, badges, stars by game | Quick side |
| 10.6 | You: the brain profile, radar and bars (hourly median snapshot) | Yes (migration) |
| 10.7 | Home: the rival line | Yes (migration, accounts and privacy) |
| 10.8 | Shop: the bulked-out front and try-on (podium tab after stage 8 PR 3); every shelf item buyable any day | Yes (the purchase rule, question 21) |
| 10.9 | Games: the game page as a poster, with the category wash (waits for stage 12) | Quick side |
| 10.10 | Docs (CLAUDE.md; DESIGN.md section 8's tab-page patterns; the colour exceptions are already in DESIGN.md through #561) | Quick side |

New checks: home-today-check, home-hero-check, games-moods-check, compete-strip-check, you-page-check,
brain-profile-check, rival-line-check, shop-tryon-check, game-page-poster-check. Existing checks kept green:
play-tab-shift-check, transitions-check, leaderboards-ui-check, player-card-check, shop-check (one added section),
theme-check and no-wrap-check. The gallery's table lists files and checks per PR.

## Joe's answers to the version 2 questions (3 Dec 2026)

21. Every shelf item is buyable any day for the beta (Today stays the featured four, the set its week). PR 10.8 goes
    through the full suite.
22. While tournaments are off, the Tournaments section keeps the one calm "open soon" card (plus any scheduled public
    game).
23. Joe's colour exceptions are recorded in DESIGN.md section 2 ("Category and player colours"), added in #561.

Anything else that changes a check line or fixture goes to Joe first, with the exact before and after.

## Depends on other stages

- **Stage 3:** watching live events and "friend is live" wait for its Follow; not in stage 10.
- **Stage 4 (#556 open):** no reveal file touched; stars use the same 175 line.
- **Stage 7:** Compete hosts its boards unchanged; PR 3's sealed emblem, PR 5's per-game boards (the poster's UK
  top 3, after the beta) and PR 6's King of the Hill (vs Game of the week) plug in later. No leaderboard file edited.
- **Stage 8:** the Shop's podium try-on is a still of its PR 3 podium; tier words only from `src/lib/words/tiers.ts`.
- **Stage 9:** stage 10 builds the Tournaments section with a tournament slot; stage 9 PR 7 fills it.
- **Stage 12:** posters, motifs and object tiles; PR 10.9 waits for its first batch.
