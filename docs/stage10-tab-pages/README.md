# Stage 10: the tab pages (plan only)

## Status

- **Done:** step 1, this folder and the outline (3 Dec 2026, from main fa2117ba). No app code.
- **Next:** step 2, the mock-up gallery (each page at 375×667 and 390×844, dark and light, and a computer view).
- **Head:** see `git log -1` on `claude/great-davinci-3ua1s7` (plan-only branch; no PR to main).

## Scope (Joe's decisions)

- **Home:** an adaptive hero card; today's three (Daily Puzzle, Daily Arcade, Featured) with ticks and a streak flame;
  a rival line from real results.
- **Games:** mood shelves; each game page as a poster (big art, name, motif, best, stars, difficulty pips, one gold
  Play); Game of the week. Per-game leaderboards come after the beta, so the poster's UK top 3 slot is left out.
- **Compete** (today's Tournaments tab, id `tournaments`): emblem and rating with a progress bar, a tonight strip,
  then the boards; it works with or without tournaments.
- **Shop:** previews on your own card and podium; themed sets; contents always shown before buying (no random boxes).
- **You:** your card huge, the trophy cabinet, badges, stars per game and a brain profile.

Hard rule: nothing may make a game's board smaller. Stage 10 touches tab pages only.
