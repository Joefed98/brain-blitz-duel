# Stage 10: the tab pages (plan only)

## Status

- **Done:** plan and mock-up gallery, version 1 (3 Dec 2026, from main fa2117ba). Published for Joe:
  https://claude.ai/artifact/PJUgdLRR5HpZbezvw9Tu1V. Its source is `gallery.html`, built by `build_gallery.py`
  (`python3 -I docs/stage10-tab-pages/build_gallery.py`; art in `assets/`). No app code changed.
- **Next:** Joe reviews the gallery and answers its 20 questions (each has one recommendation). After his approval,
  PR 10.1 (Home: today's three) starts on a fresh branch from main.
- **Head:** see `git log -1` on `claude/great-davinci-3ua1s7` (plan-only branch; no PR to main).

## Scope (Joe's decisions)

Tabs are today's: Home, Games, Compete (id `tournaments`), Shop, You (Profile).

- **Home:** an adaptive hero (one height, one gold button; room playing, challenge waiting, live event entered,
  ranked play, new player, else "pick up where you left off"); a rival line from real results; today's three
  (Daily Puzzle, Daily Arcade, Featured = the game of the day) with cyan ticks and the streak flame on the Today line.
- **Games:** eight mood shelves holding every active game once (83), two personal shelves (Close to a star, Not tried
  yet), Game of the week as the hero; each game page a poster (art, name, motif, best, stars, four difficulty pips,
  one gold Play pinned above the tab bar). The UK top 3 is left out until per-game boards (after the beta).
- **Compete:** the standing panel (emblem, tier, rating, bar, Find a match; placement; a calm panel where ranked
  play isn't open), a tonight strip that fills from whatever is on (with or without tournaments), then stage 7's
  boards unchanged.
- **Shop:** try-on on your own card and on the podium, themed sets, every item shown before any buy button.
- **You:** the full card at page width, the trophy cabinet, badges, the brain profile (compare bars recommended over
  a radar), stars by game.

Hard rule: nothing may make a game's board smaller. Stage 10 touches tab pages only.

## PRs, in order

Every code PR merges only after the full suite (the merge rule); each adds its screens in its own
`scripts/screens/<area>.ts` and its review shots at 375×667 and 390×844, dark and light, plus a computer view.

| PR | What | Server, data or migration |
|---|---|---|
| 10.1 | Home: today's three (one new read: a counted play of the Featured game today) | Yes (server read) |
| 10.2 | Home: the adaptive hero | No |
| 10.3 | Games: mood shelves and Game of the week | No |
| 10.4 | Compete: standing, tonight strip, boards | No |
| 10.5 | You: card, cabinet, badges, stars by game | No |
| 10.6 | You: the brain profile (hourly median snapshot) | Yes (migration) |
| 10.7 | Home: the rival line (waits for Joe's privacy answers) | Yes (migration, privacy) |
| 10.8 | Shop: try-on and themed sets (podium tab after stage 8 PR 3) | No |
| 10.9 | Games: the game page as a poster (waits for stage 12) | No |
| 10.10 | Docs (CLAUDE.md, DESIGN.md section 8) | No (docs only, no full suite) |

New checks: home-today-check, home-hero-check, games-moods-check, compete-tonight-check, you-page-check,
brain-profile-check, rival-line-check, shop-tryon-check, game-page-poster-check. Existing checks kept green
unchanged: play-tab-shift-check, transitions-check, leaderboards-ui-check, player-card-check, shop-check (one added
section), theme-check and no-wrap-check. The gallery's table lists files and checks per PR.

## Depends on other stages

- **Stage 3:** watching live events and "friend is live" wait for its Follow; not in stage 10.
- **Stage 4 (#556 open):** no reveal file touched; stars use the same 175 line.
- **Stage 7:** Compete hosts its boards unchanged; PR 3's sealed emblem, PR 5's per-game boards (the poster's UK
  top 3, after the beta) and PR 6's King of the Hill (vs Game of the week) plug in later. No leaderboard file edited.
- **Stage 8:** the Shop's podium try-on is a still of its PR 3 podium; tier words only from `src/lib/words/tiers.ts`.
- **Stage 9:** stage 10 builds the tonight strip with a tournament slot; stage 9 PR 7 fills it.
- **Stage 12:** posters, motifs and object tiles; PR 10.9 waits for its first batch.
