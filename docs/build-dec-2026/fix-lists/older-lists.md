# Older fix lists, gathered 24 December 2026 for the fix list sweep

These are the planning adviser's running notes from 4 to 22 December, copied here so a session can check each item against today's code. Many are already fixed, and many sit on screens being rebuilt this week. Treat every line as a claim to verify, not a fact.

## Screens being rebuilt now (do not fix items on these; mark them "rebuilt")
- Every game's play screen, finishes and performance box: branches claude/looks-<slug>-dec24 (21 of them).
- Round standings, winner, head to head, leaderboards: claude/results-build-dec24.
- Create or join, lobby, match found, finished early, connection lost: claude/rooms-lobby-build-dec24.
- Home, Games, Compete, Shop, You: claude/home-tabs-build-dec24.
- Icon, opening, loading mark, round intro, countdown: claude/app-screens-dec24.
- Game tiles, intro demos and how to play pages are rebuilt after those merge.

## Party playtest, 6 December (real players, live app)
- Room flow must be seamless.
- Intro demos must make clear how to finish each game.
- After the buzzer: answer reveal, your score, race lanes, leaderboard, swiftly, with no dead time.
- Lag on some page switches. The whole app must feel instant.
- Word games: lag between submitting a word and it showing as found (server round trip).

## December audit (PRs 676 to 681), items left after the 14 December fix batch
- Realtime wall and heartbeat (waits for the live server).
- Home's heavy first screen (S-F3).
- Room items F6 and F8 (see PR 676).
- TV polish; the TV view on old smart-TV browsers (Chromium below about 111: CSS @layer, dvh, color-mix, ES2020+).
- Coin farming and rated abuse (before those switches go on).
- Retention and under-18 chat (Joe and his adviser; report only).
- Level figures (Joe's tuning; report only).
- "Save intro demos" has never run (G6).

## From the small-fix list that is not a look item
- Practice challenges: write puzzle play kits for Ball Tracker, Three Cups, Free Kick and Rings, record their challenge runs, and put them back in the practice-challenge pool (taken out 21 December for the deploy).
- arcade-play-desktop frame times over the limit for flip, slipstream, downhill.
- Round music: Swerve, Touchdown, Downhill, Slipstream, Gold Rush borrow other games' beds (needs new tracks; report only).

## Polish list, 4 to 7 December (desktop, TV, text)
- Desktop game side panel cuts the category line with "..." ("Arcade, Pra...").
- Desktop game frame "Game menu" button is 28x20, under 44 px.
- On a computer the arcade answer reveal leaves the lower half empty under the picture; You page on a computer has an empty column under the card.
- TV: code-entry screen small and plain; with about six players the names look small against the bands; winner's card shows the player number twice; replay panel says "Replay · Ali" and "REPLAY, ALI"; replay picture narrow in its panel.
- Share cards: real card art and frame; "Your turn" share card's game tile small under the score panels.
- Rated result title cuts the opponent's name ("Sam... wins 1-2").
- Reveal band can read "Warming up" beside "Solved in 70.9 s"; check a real solved run cannot.
- Game page headers: "Polypotions" under the ? button; "SPORTS · 90 SECONDS" cut; Game of the Day blurb cut; Cue Ball page art box shows the word "Normal".
- Leaderboard and row card arts that read dark or shadowed at phone size.
- King of the Hill row breaks a 16-letter name mid-word at 375.
- Draft and lineup screens use only the top half.
- scripts/shots/hero-icons-shots.ts is broken.
- Motion controls beyond Vertigo and Downhill (to discuss; report only).
