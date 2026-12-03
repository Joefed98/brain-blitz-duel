# Stage 10: the tab pages (plan)

## Status

- **Done:** plan and mock-up gallery, version 2 (3 Dec 2026, from main fa2117ba). Joe approved all 20
  recommendations as written (some may change in tuning week) with seven changes, now drawn in the gallery:
  https://claude.ai/artifact/PJUgdLRR5HpZbezvw9Tu1V (same link as version 1). Its source is `gallery.html`, built by
  `build_gallery.py` (`python3 -I docs/stage10-tab-pages/build_gallery.py`; art in `assets/`). No app code here.
- **Next:** PR 10.1 (Home: today's three, with the jigsaw art) on its own branch from main, as a draft. Joe answers
  the three new questions (21–23) in the gallery.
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
   read), 10.6 and 10.7. Every other PR goes through the merge captain's quick side.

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
| 10.8 | Shop: the bulked-out front and try-on (podium tab after stage 8 PR 3) | Quick side; Yes if question 21 makes every item buyable any day (the purchase rule) |
| 10.9 | Games: the game page as a poster, with the category wash (waits for stage 12) | Quick side |
| 10.10 | Docs (CLAUDE.md; DESIGN.md section 8 with Joe's colour exceptions) | Quick side |

New checks: home-today-check, home-hero-check, games-moods-check, compete-strip-check, you-page-check,
brain-profile-check, rival-line-check, shop-tryon-check, game-page-poster-check. Existing checks kept green:
play-tab-shift-check, transitions-check, leaderboards-ui-check, player-card-check, shop-check (one added section),
theme-check and no-wrap-check. The gallery's table lists files and checks per PR.

## New questions (version 2)

21. The Shop's shelves show all 44 items: buyable any day, or only Today's four? Recommended: any day from its shelf
    (Today stays the featured four, the set its week); 10.8 then needs the full suite.
22. The Tournaments section while tournaments are off: one calm card plus any scheduled public game (recommended).
23. Record Joe's colour exceptions (brain profile, Featured's glow, the poster's wash, the tier wash) in DESIGN.md as
    named exceptions in PR 10.10 (recommended).

## Depends on other stages

- **Stage 3:** watching live events and "friend is live" wait for its Follow; not in stage 10.
- **Stage 4 (#556 open):** no reveal file touched; stars use the same 175 line.
- **Stage 7:** Compete hosts its boards unchanged; PR 3's sealed emblem, PR 5's per-game boards (the poster's UK
  top 3, after the beta) and PR 6's King of the Hill (vs Game of the week) plug in later. No leaderboard file edited.
- **Stage 8:** the Shop's podium try-on is a still of its PR 3 podium; tier words only from `src/lib/words/tiers.ts`.
- **Stage 9:** stage 10 builds the Tournaments section with a tournament slot; stage 9 PR 7 fills it.
- **Stage 12:** posters, motifs and object tiles; PR 10.9 waits for its first batch.
