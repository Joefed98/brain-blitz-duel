# The Ranked roster, reviewed (2 January 2027)

An independent look at the 49 games in `RANKED_ROSTER` (24 puzzles, 25 arcade), as `claude/batch-dec30` deals them on 2 January. No game was changed.

**The short answer.** The roster looks far better than it plays. Hardly anything here is ugly, and a dozen games are beautiful. But no game is ready as it stands, and nine can be scored well without playing them properly. About half the puzzles have no idea of their own, and the best ideas in the arcade games are mostly never explained to the player. The nearest to great are in the table's last rows, and most of them need tuning, not rebuilding.

**Nothing here was tested on a phone.** Games were played in a real browser (Chromium at 390 by 844) with scripted touches, and scored by the server's own code with computer players. The pictures, touches and scores are measured. "Fun", "exciting" and "premium" are judgement. Frame rates from this machine say nothing about a phone. The computer players' thinking speeds are estimates, so trust comparisons more than totals.

**Open rebuilds.** Most rebuilds you listed are already in the batch and were reviewed there, next to their own reports: Hover, Vertigo, Downhill, Swerve, Meteor, The Divide and Circuit Duel. Grappler is the one game on the roster whose rebuild is still open, as a prototype.

**Marks:** 4 or less would hurt Ranked. 5 works but is forgettable. 6 is fine. 7 is good. 8 is great. 9 is among the best phone games of its kind. A game with no idea of its own can't pass 6, and a game beaten by a one-line rule can't pass 5. Ranked always plays Normal, so Normal counts most.

## What matters most

**1. Repair these before the next rated season. They reward not playing.** All scores are on Normal unless said.

- **Minefield:** tap every square as fast as you can, mines and all: 180 on every level. A good player gets 195, 123 on Hard and 99 on Expert.
- **Apex:** hold the thumb up and never brake: 200 on 20 tracks out of 20. Careful driving gets a good player 167.
- **Slipstream:** touch the screen once and put the phone down: 171.
- **Colour Flood:** tap whatever looks biggest: 190. A good player gets 200, and on Hard and Expert the two are level.
- **Gemstone:** always play the move the game's own hint would show: 135 on every level. That ties the master on Normal (135) and beats a good player (131).
- **Summit:** tap anything that glows: 155. A good player gets 167, and on Hard and Expert the rule wins.
- **Orbit:** tap whenever the rocket points at the next planet: 178 with a good player's hands. The good player, who weighs up charge and route, gets 177.
- **Curl Champ:** never aim, just push to the mark and sweep: 145. A good player gets 155, and on Hard the rule wins by 37.
- **Moon Climb:** drum on the screen four times a second with your eyes shut: 168. A beginner gets 158, a good player 189.

**2. The best ideas are secrets.** Breaker's "stand still to charge" is worth about 66 points and the game only names it after you have done it by luck. Meteor's skim, Wavefront's heavy blast, Slipstream's banking and dive and the roll under the slab in Vertigo are not explained either, and Hover's skip and roll get five words. Each needs one lesson in the first ten seconds of a round: slow the first chance down, show it, let the player do it. This is the cheapest big gain on the whole roster.

**3. Nearly half the puzzles are somebody else's puzzle.** Eleven of the 24 are a famous one with a good coat of paint: Roundabout (Wordscapes), Swapword (Waffle), Exact (Countdown), Matchmaker (Pairs), Common Ground (Dobble), Trio (Set), Crowns (Queens), Shikaku, Box Six (Killer Sudoku), Mosaic (a nonogram) and Minefield. Blockzone, Cue Ball and Free Cell are the same story in arcade. One Match, Gridlock, Pipeline, Bonk, Counterweight and Strikeout have an idea that shows.

**4. In the race games the level does nothing.** Hover, Vertigo and Downhill score almost the same for the same player from Easy to Expert, and Swerve is easier on Expert than on Normal. The rebuilds choose each course so that the computer players finish in the same time window at every level, which cancels the difficulty.

**5. Too many ties at 200, or none near it.** Wavefront, Gridlock, Crowns and Colour Flood all give a good player 200 on Normal. In those, a rated match between two good players is a draw or a race of thumbs. Puck Rush is the opposite: a good player scores 47.

**6. Endings are thrown away.** Nearly every puzzle builds to a last move and then just stops. One Match is the exception, and it is the best puzzle here. Two seconds of finish in each of the others would do more for "a moment to talk about" than most new rules.

**7. Rounds come round again.** Most arcade games deal from a list of about 60 or 120 proved rounds a level. Mosaic has about two dozen pictures a level, Gridlock about 50 boards on Expert, Pinball one table and Apex three circuits. A daily player will meet the same round often. In most arcade games that matters little, since knowing it doesn't help the hands. In Mosaic it decides the game.

**8. Four small faults turn up in game after game.** They are cheap, and fixing them lifts many games at once.

- **The finish card lands on the action.** It covers the last bricks, the ball, the ship or the hero in Breaker, Rally, Pinball, Wavefront, Blockzone, Grappler, Swerve, Vertigo, The Divide and The Storm.
- **Touches that are thrown away.** Gemstone ignores any swipe while gems fall. Circuit Duel and Moon Climb ignore a second thumb while the first is down (one cause: `src/components/puzzles/ArcadeCanvasStage.tsx:864`). Blockzone ignores a slide and flick made in one stroke. Wavefront ignores a drag that starts too high. Slipstream reads a slowish swipe as a sprint.
- **The film before the round shows an old game** in Gemstone, Coral Pop and Cue Ball.
- **The score goes down while you play** in Puck Rush and Circuit Duel, which looks like a mistake.

**9. Two of the repo's own test players are out of date.** The scripted players for Pipeline and Safe Cracker in `scripts/puzzle-fairness` don't know the current rules and score 0 on every deal, so the fairness figures for those games have meant nothing since the rules changed.

**If you do only five things:** repair the nine games in point 1; teach the hidden moves in point 2; give every puzzle a two-second finish; build the cheap look change for Shikaku and the clockwork maze as prototypes; and play Puck Rush yourself, because its page stands or falls on how steady a real thumb is.
