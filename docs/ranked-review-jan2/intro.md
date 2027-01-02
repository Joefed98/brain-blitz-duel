# The Ranked roster, reviewed (2 January 2027)

An independent look at the 49 games in `RANKED_ROSTER`, as `claude/batch-dec30` deals them. No game was changed. The review is in progress: pages are added as each game is finished, and marks may move by one when all 49 can be set side by side.

**Nothing here was tested on a phone.** Games were played in a real browser (Chromium at 390 by 844) with scripted touches, and scored by the server's own code with computer players. Frame times from this machine say nothing about a phone.

**Marks:** 4 or less would hurt Ranked. 5 works but is forgettable. 6 is fine. 7 is good. 8 is great and ready. 9 is among the best phone games of its kind. A game with no idea of its own can't pass 6, and a game beaten by a one-line rule can't pass 5.

## What matters most

**1. Two puzzles can be beaten without playing them, and they are in Ranked now.** In Minefield, tapping every square as fast as you can, mines and all, scores 180 on every level, more than a good player on Hard and Expert. In Colour Flood, "tap whatever takes the most" scores as well as a good player on every level, even when it is only judged by eye. Repair these first.

**2. Boards that come round again.** Mosaic has about two dozen pictures a level. Gridlock dealt 50 boards in 300 on Expert and Crowns 59. People who play every day will know them.

**3. Nearly half the puzzles have no idea of their own.** Eleven of the 24 are a famous puzzle with a good coat of paint: Roundabout (Wordscapes), Swapword (Waffle), Exact (Countdown), Matchmaker (Pairs), Common Ground (Dobble), Trio (Set), Crowns (Queens), Shikaku, Box Six (Killer Sudoku), Mosaic (a nonogram) and Minefield. The ones with a real idea that shows are One Match, Gridlock, Pipeline, Bonk, Counterweight and Strikeout. Several more have a good idea that is hidden, or costs nothing to ignore: Safe Cracker, Regions, Tessellate, Labyrinth and Colour Flood.

**4. Endings are thrown away.** Nearly every puzzle builds to a last move and then simply stops. One Match is the exception and it is the best puzzle on the roster. A two-second finish for each of the others is cheap and would do more for "a moment to talk about" than any new rule.

**5. Two of the repo's own test players are out of date.** The scripted players for Pipeline and Safe Cracker in `scripts/puzzle-fairness` don't know the current rules and score 0 on every deal, so the fairness figures for those two games have meant nothing since the rules changed.
