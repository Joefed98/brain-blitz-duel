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

## Every game, worst first

| # | Game | Overall | Fun | Skill | Clarity | Look | Feel | Goes in | The fix |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [Minefield](#minefield) | **3** | 5 | 3 | 8 | 7 | 7 | Needs a design change | Make a mine hurt: each one locks the board for 3 seconds and takes 15 points, with no floor. Do this before any round of it is ranked again. |
| 2 | [Gemstone](#gemstone) | **4** | 5 | 3 | 8 | 8 | 5 | Needs a design change | Only pay a refill that was called in advance, and build the round around the chests instead of free points. |
| 3 | [Apex](#apex) | **4** | 5 | 3 | 8 | 9 | 6 | Needs a design change | Make running wide hurt. Until leaving the road at speed spins the car, this should not be in Ranked. |
| 4 | [Safe Cracker](#safe-cracker) | **5** | 5 | 5 | 6 | 6 | 5 | Needs a design change | Make it a safe: a big dial you turn until it clicks, bolts that slide, and keys that are truly scarce. |
| 5 | [Box Six](#box-six) | **5** | 5 | 7 | 6 | 4 | 6 | Needs a design change | Turn the finish into a run: locked cages light up, and the last cage in each box gives a free digit, so that one good deduction sets off the next. |
| 6 | [Mosaic](#mosaic) | **5** | 6 | 5 | 5 | 6 | 6 | Needs a design change | A hundred more pictures a level, each bursting into colour and moving when it is finished. |
| 7 | [Shikaku](#shikaku) | **5** | 5 | 7 | 6 | 4 | 6 | Needs a design change | Make it a place: each box you draw becomes a field, a pool or a roof the moment it is right in size, and the finished board is a town. |
| 8 | [Regions](#regions) | **5** | 5 | 7 | 4 | 6 | 7 | Needs a design change | Draw the link. A thread of light between the two badges that carries one answer across the board. |
| 9 | [Trio](#trio) | **5** | 5 | 8 | 4 | 6 | 6 | Needs a design change | Teach and reward through light: show which features a trio matched on, and pay more for the rare trio where everything differs. |
| 10 | [Labyrinth](#labyrinth) | **5** | 5 | 6 | 7 | 6 | 6 | Needs a design change | Cut the maze to half the size and fill it with gates on one shared beat, so that a good run is a rhythm. |
| 11 | [Ballpark](#ballpark) | **5** | 5 | 7 | 7 | 6 | 6 | Needs a design change | Show how close you were, loudly, every time: the gap snaps shut, the miss is measured in the open, and a run of near-perfect marks heats the ruler. |
| 12 | [Summit](#summit) | **5** | 5 | 4 | 7 | 8 | 7 | Needs a design change | Pay for the run, not for the cards. Long runs should be worth most of the score, and the stock-par points that nobody ever earns should go. |
| 13 | [Orbit](#orbit) | **5** | 6 | 5 | 7 | 8 | 6 | Needs a design change | Make the charge a choice you can see: show how far this launch will carry, and make passing planets the way a good player wins, not only a master. |
| 14 | [Puck Rush](#puck-rush) | **5** | 5 | 4 | 9 | 9 | 5 | Needs a design change | Make the puck go where the stick is swung. Today a shot's direction hangs on a one-pixel difference in where the two discs touch. |
| 15 | [Slipstream](#slipstream) | **5** | 7 | 4 | 5 | 9 | 7 | Needs tuning only | Pay for where you finish, not for finishing. Two numbers: 100 for the race in place of 150, and the finish time's 100 gone in 5 seconds, not 8. |
| 16 | [Colour Flood](#colour-flood) | **5** | 6 | 4 | 7 | 8 | 8 | Needs a design change | Make greed cost something. The two floods should be rivals for the board, not partners in it. |
| 17 | [Curl Champ](#curl-champ) | **5** | 5 | 5 | 8 | 8 | 7 | Needs a design change | Stop handing over the answer. Start the ghost somewhere wrong, and make each of the four stones a different named shot that needs its own line and its own weight. |
| 18 | [Moon Climb](#moon-climb) | **5** | 6 | 4 | 8 | 8 | 7 | Needs a design change | Make the second jump something you earn, and let him spring off the swords instead of only dodging them. |
| 19 | [Matchmaker](#matchmaker) | **5** | 5 | 7 | 9 | 7 | 6 | Needs a design change | Let the board move: when a pair goes, the cards above drop into the gap, and everything you remember has to drop with them. |
| 20 | [Blockzone](#blockzone) | **5** | 6 | 7 | 9 | 7 | 6 | Needs a design change | Put the cascade in the player's hands: a charge earned by clearing rows that lets go of the whole stack, so everything loose falls at once. |
| 21 | [Pinball](#pinball) | **6** | 6 | 5 | 5 | 8 | 7 | Needs a design change | Give it one plan: the table calls a shot, lights it, and each call you make in a row is worth more, with a new order of calls every deal. |
| 22 | [Tessellate](#tessellate) | **6** | 6 | 7 | 6 | 6 | 6 | Needs tuning only | Make the join the star: bigger studs, a magnetic pull and a snap when two pieces lock, and colour only where it helps. |
| 23 | [Swerve](#swerve) | **6** | 6 | 8 | 4 | 8 | 6 | Needs tuning only | Thin the rocks and light the way through: the next two gates always in sight, and the gap ahead brighter than the stone. |
| 24 | [Grappler](#grappler) | **6** | 6 | 7 | 7 | 8 | 6 | Needs a design change | Build the prototype: the pull at the bottom of the swing, kicks off the trunks and the over-the-top wheel. |
| 25 | [Common Ground](#common-ground) | **6** | 7 | 6 | 9 | 7 | 6 | Needs a design change | Use both thumbs: press the shared picture on both cards together and the two discs slam into one. |
| 26 | [Free Cell](#free-cell) | **6** | 6 | 8 | 6 | 8 | 7 | Needs a design change | Turn the one thing everybody loves about it, the cards flying home at the end, into something you build on purpose and get paid for. |
| 27 | [Rally](#rally) | **6** | 6 | 7 | 6 | 9 | 7 | Needs tuning only | Show where the gold ball will go as you slide under it, and pay less for plain returns, so that aiming is both possible and the point. |
| 28 | [Swapword](#swapword) | **6** | 6 | 7 | 7 | 8 | 7 | Needs tuning only | Name and reward the double: when one swap lands both tiles, they strike together and the swap is handed back. |
| 29 | [The Storm](#the-storm) | **6** | 5 | 8 | 8 | 6 | 8 | Needs a design change | Never leave anyone watching: a struck spark is back in four seconds. Then make the last-moment dodge the thing you do. |
| 30 | [Wavefront](#wavefront) | **6** | 7 | 5 | 8 | 8 | 7 | Needs a design change | Pay for the clever kill, not for every kill: points for a wing brought down through its leader, and far more for speed. |
| 31 | [Crowns](#crowns) | **6** | 7 | 7 | 8 | 7 | 7 | Needs tuning only | Let a crown rule: when one is placed right, its row, column and neighbours fall dark by themselves, and the last crown sets the whole court alight. |
| 32 | [Cue Ball](#cue-ball) | **6** | 7 | 8 | 6 | 8 | 7 | Needs a design change | Make the next ball the game: pay a run of called leaves, lit on the cloth before you shoot, in place of the Position points that a beginner already gets on nine pots in ten. |
| 33 | [Roundabout](#roundabout) | **6** | 6 | 7 | 9 | 7 | 7 | Needs a design change | Make the wheel turn: part way through, one letter drives off and a new one joins, at the moment the player chooses. |
| 34 | [Ascend](#ascend) | **6** | 6 | 7 | 9 | 8 | 7 | Needs a design change | Make the slide matter: a row you finish stops sliding and locks gold, and the next number is always in a row about to move. |
| 35 | [Exact](#exact) | **6** | 6 | 8 | 8 | 8 | 7 | Needs tuning only | Make a useful number ring. When a step makes a factor of the target, the tile lights and chimes, so the hidden skill becomes the thing you play. |
| 36 | [Circuit Duel](#circuit-duel) | **7** | 7 | 8 | 6 | 6 | 6 | Needs tuning only | Brighten and thicken the wire, light the city as it is wired, and leave the loop score open at the top so masters can be told apart. |
| 37 | [Hover](#hover) | **7** | 7 | 8 | 5 | 8 | 7 | Needs tuning only | Teach the skip on the first ledge of every race, and make the four levels actually differ. At present a good player scores 164, 155, 162 and 168 from Easy to Expert. |
| 38 | [Meteor](#meteor) | **7** | 7 | 9 | 6 | 6 | 7 | Needs tuning only | Make the star twice as loud and the sky half as loud, and show the skim's prize on the first rock. |
| 39 | [Bonk](#bonk) | **7** | 7 | 7 | 8 | 7 | 7 | Needs tuning only | Fill the field. By the last 15 seconds three or four heads should be up at once, with the change of hat landing in the middle of them. |
| 40 | [Pipeline](#pipeline) | **7** | 7 | 7 | 7 | 8 | 7 | Needs tuning only | Let the water run from 20 seconds, not 35, and make the last joint before it arrives the big moment. |
| 41 | [Counterweight](#counterweight) | **7** | 7 | 8 | 7 | 8 | 7 | Needs tuning only | Let the beam do the talking: real swing and creak by how wrong it is, a hush and a click when it comes level, and no clipped weights. |
| 42 | [Strikeout](#strikeout) | **7** | 7 | 8 | 8 | 7 | 7 | Needs tuning only | Make "Solve" the star: name a word with letters still hidden and every hidden letter bursts open, with a strike handed back for three or more. |
| 43 | [Breaker](#breaker) | **7** | 7 | 8 | 7 | 8 | 8 | Needs tuning only | Say "stand still to charge" on the first ball and let the player see the charge fill, then cut the dead wait for the last three bricks. |
| 44 | [Coral Pop](#coral-pop) | **7** | 7 | 6 | 9 | 9 | 7 | Needs tuning only | Pay for the size of each fall, and drop a second reef when the first is gone, so the last minute is worth playing. |
| 45 | [Downhill](#downhill) | **7** | 7 | 8 | 6 | 9 | 8 | Needs tuning only | Get a beginner home. Shorten Easy and Normal so that the slow run finishes, and put the first gate five seconds in. |
| 46 | [The Divide](#the-divide) | **7** | 8 | 8 | 7 | 7 | 8 | Needs tuning only | Make the round last: slower sparks at the start, a shield for the first cut, and a second board for whoever clears the first. |
| 47 | [Gridlock](#gridlock) | **7** | 7 | 8 | 8 | 8 | 8 | Needs tuning only | When the last car noses in, let them all go: engines, lights, gates up, everyone drives out together. |
| 48 | [Vertigo](#vertigo) | **7** | 8 | 7 | 8 | 9 | 7 | Needs tuning only | Put three over-the-edge slabs in every course instead of one, teach the first, and make the four levels differ. |
| 49 | [One Match](#one-match) | **8** | 8 | 7 | 8 | 9 | 8 | Needs tuning only | Let the player see the chain before striking on Easy, and make the last bomb of a full chain go off in slow motion. |

## A page a game

### Minefield

<img src="pics/minesweeper.jpg" width="260" alt="Minefield in play at 390 by 844">

**Broken for Ranked. Tapping every square as fast as you can, mines and all, scores 180 on every level and beats a good player outright on Hard and Expert.**

Fun **5** · Skill **3** · Clarity **8** · Look **7** · Feel **7** · Overall **3**

*Dealt now:* minesRev 8 Easy, 9 Normal, 10 Hard, 11 Expert, no open rebuild  
*Signature:* none. It is Minesweeper, with an opening that never needs a guess.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 187 (183–189) | 176 (120–178) | 82 (63–90) | 53 (42–61) |
| Good | 197 (195–198) | 195 (192–196) | 123 (109–176) | 99 (89–102) |
| Master | 200 (200–200) | 200 (200–200) | 198 (192–200) | 190 (185–192) |
| Rule: open any hidden square, twice a second | 180 (180–180) | 180 (180–180) | 180 (180–180) | 180 (180–180) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** To anyone who has used a computer, yes. To anyone else the numbers mean nothing without the help.

**2. Signature.** None. The best thing in it, boards that are always solvable by thought alone, can't be seen.

**3. Does skill pay?** Not where it matters. On Normal the beginner scored 176, the good player 195, the master 200. All three are inside 24 points, because a cleared board pays 150 however it was cleared.

**4. By heart, or by one rule?** **One rule beats it.** "Open any hidden square, twice a second" hit about 15 mines on Normal and scored **180 on every one of 20 deals**. On Hard it hit 25 mines and scored 180, against the good player's 123. On Expert, 39 mines and 180, against 99. A mine costs 5 points from an accuracy part worth 20, and nothing after the fourth. Speed is paid in full.

**5. Levels.** For honest players they step (good: 197, 195, 123, 99). For the tapper every level is the same.

**6. Controls.** Tap to open, hold or the Flag button to flag, tap a number to open round it. Sound, and the hold is at the usual length.

**7. Reads at a glance?** Large squares and coloured numbers. Good.

**8. Premium?** Handsome enough for a grid. See the picture.

**9. Faults.** The scoring above. It is in the scoring rule itself (src/lib/arcade/minesweeper.ts:754-757), not a slip in one deal.

**10. Exciting?** It should be the tensest puzzle on the roster, since every tap could be the end. Here a mine is a shrug, so there is no tension at all.

**What is wrong.** The danger has no teeth, so the thinking is optional. In a rated match the player who thinks loses to the player who hammers.

**The smallest change that would make it great.** First the repair: 15 points a mine with no floor, and the board frozen for 3 seconds while the blast rolls out. By my sum the tapper on Normal would fall from 180 to 0. Then give it a signature. I would prototype **the chain**: each square proved safe and opened within 3 seconds of the last builds a fuse that burns across the top, and a mine snaps it. Long chains pay. That rewards seeing the next three squares before tapping the first, which is exactly what masters do and beginners don't know.

**How this was measured.** 20 deals a level. The computer players read only what a player can see: the repo's own board-reading bot at weak, good and near-perfect. The tapper knows nothing at all. Every run was replayed and scored by the server code. Also played in the browser at 390x844 on all four levels, by real touches; a careful Normal round finished on 194, with no faults seen.

### Gemstone

<img src="pics/matchup.jpg" width="260" alt="Gemstone in play at 390 by 844">

**Handsome gems on a match-three that plays itself. The game's own hint, followed blindly, ties the master and beats a good player.**

Fun **5** · Skill **3** · Clarity **8** · Look **8** · Feel **5** · Overall **4**

*Dealt now:* matchupRev 16 (planned refills, Stage 1, 22 Dec)  
*Signature:* you can see the next gems above each column and plan what falls in. On paper: it pays as much to someone who never looks up.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 119 (107–128) | 70 (56–86) | 45 (26–57) | 32 (23–44) |
| Good | 167 (135–167) | 131 (113–143) | 110 (83–131) | 93 (68–118) |
| Master | 200 (200–200) | 135 (135–167) | 167 (164–167) | 135 (118–160) |
| Rule: always the first match from the top, one a second after the board stops | 130 (120–132) | 122 (113–130) | 133 (119–135) | 131 (123–135) |
| Rule: always the move the game's own hint would show, half a second after the board stops | 135 (135–135) | 135 (131–135) | 135 (135–135) | 135 (135–135) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes, for anyone who has ever matched three gems. After ten idle seconds the game frames a pair to swap. The chest's job, to get down to the bottom row, is only in the words before the round.

**2. Signature.** Claimed, not felt. The tray of coming gems at the top is a good idea: set up the board so that what falls completes a line. But lines made by falling gems happen all the time by luck. Somebody who never looks at the tray collects 21 of the 30 refill points; the good player who tries gets 24.

**3. Does skill pay?** A little. Normal: beginner 70, good 131, master 135. Four points between good and master is nothing. The gems, goals and refill parts fill up for anybody quick enough, to 135. The rest is 65 points for two chests, and the good player gets a chest down in half of rounds, the master in seven of ten. So nearly everyone good lands on the same 135, and now and then a chest decides it.

**4. By heart, or by one rule?** By one rule, and this is the worst of the ten. "Always play the move the hint would show, half a second after the board stops" scores 135 on every level: level with the master on Normal and Expert, and above the good player on all but Easy (131, 110, 93). "First match from the top, one a second after the board stops" gives 122. Speed is the skill that counts: wait 1.5 seconds and that rule falls to 73. A memorised run scores 2.

**5. Levels.** The thinking players fall: good 167, 131, 110, 93; beginner 119, 70, 45, 32. The thoughtless rule does not move at all: 135, 135, 135, 135. So the harder the level, the better it pays not to think.

**6. Controls.** A swap by swipe, a quick flick, a crooked swipe and a tap on two gems all did what was meant. But any touch made while gems are still falling is thrown away. Two swipes 150 ms apart gave one swap. In a game that pays for speed this will feel like missed touches, all round long.

**7. Reads at a glance?** Very well. Big gems, each with its own shape as well as its colour, and ice is a bright frame. Expert's eight kinds are busier but still clear. The goal counts under the board are small, and "×3" beside "Charged" is 10 px.

**8. Premium?** Yes for the gems, the chest and the score crystal. The rest is a plain purple grid that never changes. Swaps and falls are neat but light; a big chain hardly differs from a small one.

**9. Faults.** The demo on the page before the round shows the old game: another board size, one row of coming gems and a different score strip. Dropped touches: src/puzzles/matchup.tsx:512. The chest tray at the bottom shows six slots when two are all that count. "Charged" is printed across the frame between the tray and the board.

**10. Exciting?** No. The score creeps up (11 points at 30 seconds, 60 at 60 seconds) and then jumps in the last ten as the goals pay. In the round watched the chest was one row from the bottom when time ran out: that should have been the moment, and nothing on the screen said so.

**What is wrong.** It pays for volume. Free points fill up first, planning earns nearly nothing, and the one part that needs thought is all or nothing.

**The smallest change that would make it great.** Prototype this: **call the drop.** Hold a column of the tray to lock it, make the clear that brings those gems in, and if they land in a line it bursts as a called refill. Only called refills score, 15 each, up to 60. Lines made by luck clear gems and nothing more. Second, chests: 20 points for each, up to three, with 2 points for each row it comes down, and the whole column lights when it is two rows from home. Third, cut gems and goals together to 80. The hint rule should then end near 80, and a good player near 140. And remember one swipe made during a fall and play it as the board stops.

**How this was measured.** 24 dealt boards a level, three computer players that look for swaps as a person does (a beginner, a good one and a master that plans from the tray), replayed through the server's grade, plus the two blind rules. Where the points came from was counted over 12 Normal boards. Played in Chrome at 390x844 on every level by the good player: a whole round on Normal, the first 15 seconds of Hard, and the first 28 of Easy and of Expert; also 30 seconds of a beginner on Normal; six touch gestures by real touch events. I had read the rules before the first look. Not known: how it feels on a phone.

### Apex

<img src="pics/racing.jpg" width="260" alt="Apex in play at 390 by 844">

**A beautiful racing game in which you should never brake. Holding the thumb up and bouncing off the scenery beats careful driving, and it beats the best computer driver too.**

Fun **5** · Skill **3** · Clarity **8** · Look **9** · Feel **6** · Overall **4**

*Dealt now:* racingRev 6 (22 Dec)  
*Signature:* none that matters. The side lanes and the one push to pass are good ideas worth about a second each.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 126 (119–128) | 127 (120–129) | 125 (121–128) | 121 (118–123) |
| Good | 157 (141–165) | 167 (141–170) | 154 (138–168) | 147 (138–158) |
| Master | 200 (200–200) | 200 (200–200) | 200 (199–200) | 198 (189–200) |
| Rule: thumb up and never brake, steer to the middle (a beginner's hands) | 200 (200–200) | 167 (163–173) | 137 (130–138) | 121 (116–124) |
| Rule: thumb up and never brake, steer to the middle (a good player's hands) | 200 (200–200) | 200 (200–200) | 200 (200–200) | 179 (172–182) |
| Rule: half throttle, never brake, steer to the middle (a beginner's hands) | 163 (147–168) | 139 (134–142) | 127 (120–129) | 113 (111–114) |
| Rule: thumb up, never steer | 120 (120–120) | 104 (95–104) | 90 (89–90) | 85 (83–85) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. Start lights, a car, a road, an orange line to follow. The intro says "Push up to drive", which a newcomer needs. The one puzzling thing is "Finish two laps before everyone else": the track is empty, because everyone else is the other people in the room.

**2. Signature.** There are two candidates and neither is felt. Each circuit has a narrow side lane (a park cut, a dockside lane, a mountain tunnel) that saves 0.5 to 1.5 seconds, and one push to pass saves about half a second. A player would describe Apex as "the racing one".

**3. Does skill pay?** The wrong skill. By the repo's own drivers, Normal medians are beginner 127, good 167, master 200. But "thumb up and never brake, steer to the middle" with the good player's hands scored **200 on 20 tracks out of 20**. Lap by lap on nine tracks it finished in 76 to 87 seconds against the master's 78 to 93, quicker on all nine. It spent 8 to 22 seconds of each race off the road and hit the tyre wall 6 to 24 times. Even the beginner's hands get 167 this way, 40 points more than driving properly.

**4. By heart, or by one rule?** By one rule, completely: see above. There are also only three circuits, always the same, so a keen player knows every corner within a week. A master's run replayed blind on another deal scored a full 200 when the circuit matched and a median of 89 overall.

**5. Levels.** They do not do their job. Master: 200, 200, 200, 198. Good: 157, 167, 154, 147. Beginner: 126, 127, 125, 121. The one rule is checked a little by Expert, where it gets 179, still 32 more than the good player. They also look alike: 8 and 20 seconds into Easy and Hard the pictures could be swapped. Expert, which takes the gold line off the road, is the only one you would recognise.

**6. Controls.** Nearly exact. Real touches on the running game gave smooth, unbroken steering and pedal: thumb up to go, a gentle right, a flick left and right, a full brake from a 60 px pull down. Two things are not what the thumb meant. A thumb that lands near the bottom left corner, 23 px in, and goes straight up steers 65% left from the first touch, because the stick cannot be placed that close to the edge. And a thumb that lands in the upper part of the screen does nothing. One bad habit as well: the push to pass button sits bright white all lap long and does nothing when pressed, except on the pit straight, where it pulses.

**7. Reads at a glance?** Very well. The car is huge, the racing line is bright, speed, lap and the push button sit clear of the road. Nothing shows your time, your target or anybody else's.

**8. Premium?** Yes, among the best-looking games here: low sun, a grandstand, real start lights, a car with weight to it.

**9. Faults.** The gravel is the fault. On Normal the car keeps about two thirds of its speed in it (`RACING_V3_OFF_KEEP`, `src/lib/arcade/racing.ts`) and pulls harder on the way back. Turning that number down is not enough: I tried it on Hard at 50, 40, 30 and 20%, and never braking still finished in 83 to 87 seconds against the good driver's 94. There is a second floor under it (`RACING_OFF_CAP`).

**10. Exciting?** It looks exciting and the lights give a proper start. But with no one on the track, no place shown and no corner you can lose the car in, the last lap is the same as the first. Good players finish on three tracks in five, inside the last few seconds, and that is the only tension. The finish is smartly done, a pit board swinging down over the car with your score on it, but a blue car you never raced is drawn beside you on the line. It is scenery, and it promises the rival the race did not have.

**What is wrong.** A racing game's whole question is how late you dare to brake. Here the answer is never, so the corners, the racing line and the lanes are scenery.

**The smallest change that would make it great.** Prototype one thing: the car breaks away. Enter a corner at more than about 1.15 times its limit and the back steps out: tyres scream, the picture swings, and unless the thumb eases off within a third of a second the car spins, 1.5 seconds lost. Leaving the road at over half speed also spins it. Then braking late is the signature: a strip on the road before each corner lights from white to gold, and lifting off inside the gold gives a slingshot out. It is right when "never brake" scores under 120 on Normal and the good driver about 160. Add the ghosts of the other players in the room, since the intro promises them, and make the lanes worth two seconds, not one.

**How this was measured.** Played in the browser on every level by the good driver, the clock slowed: the first 35 seconds on Normal, 20 on Easy and Hard, 12 on Expert. The master was then watched for a whole round on Normal, through the finish (199). 20 tracks a level, graded by the server code. The three drivers are the repo's; the rules are mine and steer with the same late, uneven thumb as those drivers. Not known: whether a real thumb can hold a line at full speed as well as the good computer player's (0.23 s late, 8% out). The beginner's hands, 0.38 s late and 16% out, are the fairer guide to most people, and they still gain from it.

### Safe Cracker

<img src="pics/safe.jpg" width="260" alt="Safe Cracker in play at 390 by 844">

**A splendid idea turned into a worksheet. Nothing about it feels like cracking a safe, and choosing badly costs next to nothing.**

Fun **5** · Skill **5** · Clarity **6** · Look **6** · Feel **5** · Overall **5**

*Dealt now:* safeRev 1, no open rebuild  
*Signature:* you choose which clues to open. A good key cuts the codes from hundreds to one.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 177 (169–184) | 166 (123–176) | 165 (124–169) | 160 (125–165) |
| Good | 195 (193–200) | 195 (190–198) | 198 (191–200) | 195 (192–199) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (200–200) |
| Rule: spend keys anywhere, then work it out as the good player | 195 (195–200) | 195 (195–200) | 190 (185–195) | 190 (185–190) |
| Rule: open everything and try any code | 100 (100–110) | 100 (100–100) | 100 (100–106) | 100 (100–105) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Partly. Four dials and a Try button say "find the code". The paper above says things like "1 + 2 = 8", which is plainly false until you see that the 1 and 2 in circles are the names of dials, not numbers. That will trip almost everyone.

**2. Signature.** Yes in design: spend a key to learn one fact, so pick the fact that tells you most. In play it is a page of sums.

**3. Does skill pay?** Not enough. Normal: beginner 166, good 195, master 200. The round is generous, and the top two are five points apart.

**4. By heart, or by one rule?** The choice at its heart barely matters. By my count, keys spent at random still leave a single code on 39 of 100 Normal safes, and each extra clue costs only 5 points. A player who **opened clues without reading them** and then did the sums scored 195, 195, 190 and 190 from Easy to Expert: the same as the good player who chose with care. Opening every clue and then entering random codes still collected 100 points.

**5. Levels.** They don't do their job. Good player: 195, 195, 198, 195. More dials, more clues, more time, same score.

**6. Controls.** Turn a dial by dragging it or by the arrows. It worked, but a code of four or six dials is a lot of turning after the thinking is over, and the dials on Expert are 57 px wide.

**7. Reads at a glance?** The numbers are large. The dial names in circles look exactly like values.

**8. Premium?** The brass drums are good. Two thirds of the screen is a sheet of cream paper with sums on it.

**9. Faults.** None seen. On Expert "Next clue -5" is the only word of what an extra key costs.

**10. Exciting?** No. The moment the safe opens should be the best sound in the app, and it is a button called Try.

**What is wrong.** The theme promises touch and nerve; the game gives algebra. And its one real decision is almost free.

**The smallest change that would make it great.** First the tuning: an extra key costs 15 points, one key fewer on every level, and full speed points at 20 seconds on Normal. Then prototype **the listening dial**. One large dial in the middle of the screen, turned by the thumb. Each clue is a feeler you push in, and as you turn, the dial ticks: a dull tick where a number breaks an opened clue, a bright one where it fits them all. With few clues many numbers ring bright; with the right clue only one does. So a good choice of clue is something you hear and feel, sums help but are not the whole of it, and the last bolt sliding back is the moment. Name the dials by letters, A to F, whatever else is done.

**How this was measured.** 20 deals a level, graded by the server code, with computer players I wrote for the current rules (the repo's own player for this game never opens a clue and scores 0). To work out a dial takes them 11, 4.5 or 2.2 seconds. Those times are my guess and a real beginner may be much slower, so trust the comparison between careful and careless keys more than the totals. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Box Six

<img src="pics/sudoku.jpg" width="260" alt="Box Six in play at 390 by 844">

**A solid, serious puzzle drawn like a page from a newspaper. Too slow for a rated round and too plain to remember.**

Fun **5** · Skill **7** · Clarity **6** · Look **4** · Feel **6** · Overall **5**

*Dealt now:* sudokuRev 2, no open rebuild  
*Signature:* none. Killer Sudoku on a 6 by 6 grid.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 44 (40–49) | 40 (37–44) | 39 (32–43) | 35 (28–38) |
| Good | 160 (121–165) | 113 (106–117) | 104 (100–109) | 104 (96–107) |
| Master | 200 (195–200) | 200 (195–200) | 200 (195–200) | 200 (195–200) |
| Rule: random-digits | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: same-digit | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: row-fill | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Only to someone who knows Sudoku, and even they must be told what the small numbers in the corners are. A first-timer sees 36 empty squares.

**2. Signature.** None.

**3. Does skill pay?** Yes, but the gaps are all about pace. Normal: beginner 40, good 113, master 200. The good player filled the board on 2 of 24 Normal deals. What a beginner does not know: 3 is always 1 and 2, 11 is always 5 and 6, and every row adds to 21.

**4. By heart, or by one rule?** No: every blind rule scored 0. 300 deals gave 225 boards on Normal.

**5. Levels.** Weak. The good player scored 160 on Easy and then 113, 104, 104: Normal, Hard and Expert are the same game to everyone in the test. All four levels give 120 seconds. Since the players are told the answer and only the number of given digits slows them, real people may find larger steps.

**6. Controls.** Tap a square, tap a digit: two touches each time. Squares are 63 px and digits 45 px. Nothing missed. On Hard and Expert the row of three buttons under the digits sits close to the bottom edge.

**7. Reads at a glance?** The digits do. The cages don't: thin double beige lines on cream, which cross the heavier box lines and have to be traced one at a time.

**8. Premium?** No. White squares, thin lines, plum buttons. There is no light, depth or movement in it.

**9. Faults.** The demo on the intro card shows digits at 8.3 px, under your 10 px floor.

**10. Exciting?** No. Two minutes of quiet work, and most people will run out of time with a third of the board empty.

**What is wrong.** It asks for concentration and gives nothing back until the last digit, which most players never reach.

**The smallest change that would make it great.** 1) **Cage locks.** When a cage is full and right with every line it touches, it locks with a click, turns to brass and its total lights up. Four locked cages in a row without an error open a fifth for free. So a player can hunt for the run. 2) Fill the cages with soft colour instead of outlining them: five tints, no lines. 3) Keep the digit chosen so that several squares take one tap each. 4) Give more starting digits on Normal (five or six, not three) so that a good player finishes two times in three. If that is too much work for a game with no idea of its own, leave it to practice and the Daily, where a slow puzzle belongs.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Mosaic

<img src="pics/nonogram.jpg" width="260" alt="Mosaic in play at 390 by 844">

**The picture is the whole point of this kind of puzzle, and there are so few of them that regulars will know them by sight.**

Fun **6** · Skill **5** · Clarity **5** · Look **6** · Feel **6** · Overall **5**

*Dealt now:* nonogramDeadlineRev 1, no open rebuild  
*Signature:* none. A nonogram: fill squares from the numbers until a picture appears.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 75 (57–91) | 37 (30–41) | 33 (21–38) | 23 (19–27) |
| Good | 198 (196–198) | 169 (164–174) | 112 (90–167) | 76 (72–81) |
| Master | 200 (200–200) | 198 (198–200) | 198 (196–198) | 195 (191–197) |
| Rule: fill-all | 75 (55–85) | 5 (0–25) | 0 (0–0) | 0 (0–0) |
| Rule: random-half | 35 (25–54) | 3 (0–16) | 0 (0–0) | 0 (0–0) |
| Rule: random-clue-count | 45 (9–65) | 4 (0–21) | 0 (0–0) | 0 (0–0) |
| Rule: busy-lines | 100 (98–108) | 90 (82–99) | 48 (36–56) | 39 (0–68) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** No. Numbers down two sides of an empty grid: if you have not met one before, nothing helps you.

**2. Signature.** None. Its wall of tiles and the finished picture could be one and are not yet.

**3. Does skill pay?** Yes: on Normal beginner 37, good 169, master 198. The learnt trick is overlap: a 6 in a row of 8 must cover the middle four wherever it starts.

**4. By heart, or by one rule?** **By heart, easily.** 300 deals on Easy gave only 22 pictures and 300 on Hard only 22; 278 on Normal gave 24. Someone who plays it for a week will have seen them all, and can then fill in from memory. Filling the busiest lines without thinking scored 100 on Easy and 90 on Normal, more than twice a beginner who tries.

**5. Levels.** They step well: good player 198, 169, 112, 76. Expert gives 20 seconds less than Hard for a larger board, and the good player never finished it.

**6. Controls.** Squares are 38 or 39 px: under the usual 44, but a drag fills a line and no scripted touch landed in the wrong one. The Normal board is an 8 by 8 pressed to the right-hand side, using under half of the height there is.

**7. Reads at a glance?** The squares do. The clue numbers are 14 px, small for the thing you read most, and the finished ones fade to grey.

**8. Premium?** The tiles have a nice glaze and the wall of mosaic behind is a good idea. The board on Normal sits alone in a large empty room.

**9. Faults.** The demo on the intro card shows clues at 9.6 px, just under your 10 px floor.

**10. Exciting?** The moment you see what it is should be the thrill. Here it comes up in one green, a row at a time, and with so few pictures it is soon no surprise. I did not see the finished reveal: each scripted round ended on the score page before a picture could be taken.

**What is wrong.** Too few pictures, drawn in one colour, in a game whose reward is the picture.

**The smallest change that would make it great.** 1) At least 150 pictures a level (your own design note of 22 December asks for it). Until then it should not be ranked: knowing the picture beats solving it. 2) The reveal: the finished tiles flip one after another into full colour and the thing moves. A fish swims off. That is the moment people would show a friend. 3) Our own twist to prototype, **guess the picture**: three small names appear when half the tiles are in. Name it right early and the rest fill themselves for the points left; name it wrong and you lose ten seconds. That turns a slow finish into a nervy choice. 4) Fill the width on Normal.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Shikaku

<img src="pics/shikaku.jpg" width="260" alt="Shikaku in play at 390 by 844">

**The plainest thing on the roster: a spreadsheet with numbers in it. The puzzle underneath is good.**

Fun **5** · Skill **7** · Clarity **6** · Look **4** · Feel **6** · Overall **5**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none. It is Shikaku, name and all: cut the grid into boxes the size of their numbers.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 89 (75–103) | 36 (26–51) | 22 (14–34) | 17 (8–23) |
| Good | 195 (192–200) | 167 (116–173) | 77 (65–83) | 54 (44–57) |
| Master | 200 (200–200) | 200 (198–200) | 190 (188–194) | 171 (119–177) |
| Rule: random-valid-rects | 10 (0–24) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: random-drags | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** No. White squares and some numbers could be five different puzzles. The name tells an English speaker nothing. Dragging happens to draw a box, which helps.

**2. Signature.** None.

**3. Does skill pay?** Yes: on Normal beginner 36, good 167, master 200. The learnt trick is to start with big numbers that only fit one way, then corners.

**4. By heart, or by one rule?** Drawing boxes of the right size wherever they fit scored 0. 300 deals gave 216 boards on Normal.

**5. Levels.** They step hard: good player 195, 167, 77, 54. The good player never finished Hard or Expert in 24 tries each.

**6. Controls.** Corner to corner drags landed right every time. The squares are about 37 px on Normal; the finger covers the corner you are aiming for.

**7. Reads at a glance?** The numbers do, in the corners of boxes, large. The board of 110 near-white squares is a glare after the dark screens around it. Nothing says how big the box under your finger is while you drag.

**8. Premium?** No. Flat pastel boxes on a flat navy page with a lot of empty space above and below.

**9. Faults.** "Checking your score" covers the Undo button at the finish.

**10. Exciting?** The end goes quickly and is satisfying. There is nothing to see.

**What is wrong.** It looks like work. A player picking from fifty games would never pick it twice.

**The smallest change that would make it great.** Keep every rule and every board, and turn it into **land**. The grid is bare earth; a number is a plot for sale. A box the right size grows over at once with a soft rise and a sound that depends on its size: wheat, orchard, pond, tiled roof. A wrong size stays as bare string on pegs. The size under the finger is shown in a bubble above it (6 of 8). The last plot closes the hedges and the lamps come on. Give it an English name to match, such as Plots. That is art and sound, but I have put it under design because it needs a mock-up and your eye first.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Regions

<img src="pics/fillomino.jpg" width="260" alt="Regions in play at 390 by 844">

**The cleverest hidden idea among the grid puzzles, sitting inside the hardest one to understand.**

Fun **5** · Skill **7** · Clarity **4** · Look **6** · Feel **7** · Overall **5**

*Dealt now:* fillominoRev 3, no open rebuild  
*Signature:* two badged squares far apart that must belong to groups of the same size.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 162 (118–172) | 67 (61–76) | 27 (23–30) | 20 (15–21) |
| Good | 200 (200–200) | 189 (186–190) | 75 (72–79) | 57 (53–60) |
| Master | 200 (200–200) | 200 (200–200) | 189 (185–191) | 121 (118–127) |
| Rule: same-number | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: random-numbers | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: all-ones | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** No. "A five belongs to a group of five fives" is a rule that has to be read, then shown, then tried. Most people have never met it. The small circle and triangle badges mean nothing until explained.

**2. Signature.** The badge: finish one group here and you learn the size of another over there. It is real and it is ours. It is drawn 20 px wide in the corner of a square.

**3. Does skill pay?** Yes. Normal: beginner 67, good 189, master 200. What a beginner does not know: a 1 is a wall, two equal groups may never touch, and a number that is boxed in has only one way to grow.

**4. By heart, or by one rule?** No: filling with one number, or any numbers, scored 0. 300 deals gave 219 boards on Normal and 164 on Expert.

**5. Levels.** Easy to Normal is fair. Then a cliff: the good player goes 200, 189, 75, 57 and never finished Hard or Expert, and the master finished Expert 3 times in 24. Hard adds 15 more squares and a third link for 30 more seconds.

**6. Controls.** Pick a number, then paint by dragging through the squares. That is quick and pleasant, the best entry of the number grids.

**7. Reads at a glance?** Colour by number helps a lot. A gold line round a finished group is good news you can see.

**8. Premium?** Neat, soft keys, nothing more. The squares on Normal are stretched tall and thin to fill the screen, which makes the board look pulled out of shape.

**9. Faults.** Only the stretched squares.

**10. Exciting?** Little. The gold lines come quickly at the end, which helps.

**What is wrong.** Three rules to learn, and the best one is the one you can't see.

**The smallest change that would make it great.** Prototype **linked lands**: each badged pair is joined by a thread of light across the board from the start. When you finish one group the light runs down the thread and the partner's square fills with the same number, in gold, with a sound. So each link becomes a prize you aim for, and a good player opens with the group that pays twice. Keep the squares square. Bring Hard down to 7 by 8 with three links. Put a tiny worked example (3 3 3 in a gold line) above the number keys for the first round anyone plays.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Trio

<img src="pics/trio.jpg" width="260" alt="Trio in play at 390 by 844">

**Set is a great game and this is a faithful, rather dry Set. It adds nothing, and the rule is still the hardest on the roster to learn cold.**

Fun **5** · Skill **8** · Clarity **4** · Look **6** · Feel **6** · Overall **5**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none of its own. Three cards, each feature all the same or all different: this is Set.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 87 (87–108) | 52 (39–65) | 43 (33–54) | 65 (52–65) |
| Good | 195 (193–195) | 174 (168–179) | 153 (119–159) | 179 (163–186) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (200–200) |
| Rule: any three cards, every 1.2 s | 22 (22–43) | 0 (0–13) | 0 (0–11) | 0 (0–13) |
| Rule: any three cards, as fast as it allows | 65 (43–87) | 13 (0–26) | 11 (0–11) | 13 (0–26) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** No. Twelve cream cards with shapes. A newcomer will look for three the same, and there are none. This rule needs the help card, and most people need it twice. Nothing on the play screen repeats it.

**2. Signature.** None. Same features, same counts, same three colours as the card game.

**3. Does skill pay?** Yes: Normal gives beginner 52, good 174, master 200. And there is real method: take two cards, name the third, look for it.

**4. By heart, or by one rule?** Three cards at random scored 0 to 13. Every deal looked at was different. Your own design note of 22 December says to keep it out of Ranked if the order of the deck gives one opening choice a large advantage. I did not test that, and nobody has recorded a test of it.

**5. Levels.** I can't say. The computer players find trios at the same pace on every level, so their figures (good player 195, 174, 153, 179) only show the size of the targets. On those, Expert is easier than Hard: 10 trios against 12.

**6. Controls.** Cards are 116 px wide: the most generous on the roster. Nothing missed.

**7. Reads at a glance?** The cards do. The stripes on the small shapes are thin: striped and hollow are close at arm's length, and for colour-blind players red and green shapes differ only in shade.

**8. Premium?** Plain. Good card stock on baize, flat printed shapes, a gold edge when chosen.

**9. Faults.** The gold diamonds beside the count (extra trios) are never explained.

**10. Exciting?** Finding one is a small thrill. The round has no shape: trio number nine feels like trio number two.

**What is wrong.** It is a famous game without its name, in a place where a stranger has ten seconds to understand it.

**The smallest change that would make it great.** 1) With two cards chosen, draw the missing third as a faint ghost at the side (on Easy and Normal). That turns an abstract rule into "find this card" and teaches the master's method in one round. 2) When a trio is right, its four features light in turn, same or different, with four notes. 3) Make "all four different" the prize: worth two towards the count, with its own fanfare. That is a real choice, easy trio now or the rare one, and it is ours. Test the deck order before it stays in Ranked.

**How this was measured.** 20 deals a level with the repo's Trio computer players (a trio every 14, 6.5 or 3.8 seconds with 25, 6 or 1 slips in 100), graded by the server code. They are told where the trios are. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Labyrinth

<img src="pics/maze.jpg" width="260" alt="Labyrinth in play at 390 by 844">

**A tiny marble lost in a very large hedge. The gates are a good idea that two gates in a whole maze can't carry.**

Fun **5** · Skill **6** · Clarity **7** · Look **6** · Feel **6** · Overall **5**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* swinging gates that open and shut in a maze: wait, or take the long way round.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 78 (71–95) | 48 (36–49) | 26 (25–31) | 22 (19–23) |
| Good | 186 (171–190) | 168 (160–169) | 104 (91–108) | 67 (62–68) |
| Master | 200 (200–200) | 200 (194–200) | 198 (197–200) | 194 (191–195) |
| Rule: random-scribble | 4 (0–11) | 4 (0–11) | 6 (1–15) | 1 (0–5) |
| Rule: forward-scribble | 0 (0–4) | 13 (5–19) | 2 (0–8) | 1 (0–2) |
| Rule: blind-dfs-6cps | 150 (150–150) | 95 (75–150) | 21 (0–87) | 0 (0–49) |

Middle score of 12 deals, with the middle half in brackets.

**1. Clear in ten seconds?** A maze, a marble top left, a flag bottom right: yes. That you drag it along and need not hit the exact corridor is found by trying. The gates look like broken twigs until one moves.

**2. Signature.** The gates, in principle. On the Normal maze in the picture there are two, and I had to look for them. The rest is a maze from a puzzle book.

**3. Does skill pay?** Yes: Normal gives beginner 48, good 168, master 200. Most of it is tracing the route by eye before moving. The beginner never got out on any of 12 Normal deals.

**4. By heart, or by one rule?** Partly. "Keep going, and back up at every dead end", with no looking ahead, at six squares a second, scored 95 on Normal and got out about one time in three. That is twice the beginner. On Easy it always got out (150). On Hard it fell to 21.

**5. Levels.** They step firmly: good player 186, 168, 104, 67. Hard and Expert add keys, which make the order a real question and a better game.

**6. Controls.** Drag anywhere and the marble follows the corridors. It kept up and did not jump a wall. But the squares are about 20 px wide and 33 tall on Normal and smaller on Expert, and the finger hides the next few turns, which are the ones you are reading.

**7. Reads at a glance?** No. The hero is about 13 px across on a screen 390 wide, the smallest on the roster, and the flag and gates are no bigger. Only your own bright blue trail is easy to see.

**8. Premium?** The hedges and sand are nicely drawn, but it is one flat texture from edge to edge with no place for the eye to rest.

**9. Faults.** None seen.

**10. Exciting?** Waiting at a gate with the clock running has a little of it. Otherwise it is homework against a clock.

**What is wrong.** Too much maze and too little game. Size is doing the work that the gates should do.

**The smallest change that would make it great.** Prototype **the clockwork maze**: a maze of about half as many squares, twice as wide (marble 28 px), with six to eight gates, all swinging on one beat you can hear and see in the whole hedge. Run with the beat and every gate opens in front of you; lose it and you wait. Lift the view so that the finger sits below the marble. Now there is something to learn (the beat), something to choose (two routes, each right on a different beat) and a moment (five gates in a row without stopping). Bring the keys down from Hard to Normal, one key only.

**How this was measured.** 12 deals a level with the repo's computer players, graded by the server code: the good and master players know the route and pay for it in reading time. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Ballpark

<img src="pics/numline.jpg" width="260" alt="Ballpark in play at 390 by 844">

**A sound idea, taught well, that feels like a school test. No one will ask for another round.**

Fun **5** · Skill **7** · Clarity **7** · Look **6** · Feel **6** · Overall **5**

*Dealt now:* ballparkRev 3 (26 Dec 2026), no open rebuild  
*Signature:* judge where a number sits on a bare ruler, then name a mark by eye. Each right answer stays as a landmark.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 69 (55–75) | 38 (30–40) | 27 (20–30) | 25 (19–29) |
| Good | 192 (179–199) | 155 (130–164) | 89 (80–98) | 81 (79–89) |
| Master | 200 (200–200) | 200 (195–200) | 200 (199–200) | 198 (194–200) |
| Rule: random | 23 (14–30) | 21 (13–29) | 20 (13–24) | 17 (10–22) |
| Rule: all-middle | 25 (21–28) | 24 (16–25) | 19 (14–25) | 20 (16–24) |
| Rule: all-left-end | 14 (7–16) | 6 (2–10) | 9 (6–10) | 8 (3–11) |
| Rule: all-right-end | 7 (6–11) | 5 (0–9) | 8 (1–9) | 9 (5–12) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** "58%" above a ruler from 0 to 1, and a Place button: clear enough. Then "Name this mark" changes the job without warning and takes another few seconds.

**2. Signature.** Your own right answers become the landmarks for the next. That is a clever idea and the game never points at it: an answered mark is a small blue bead with a 1 in it.

**3. Does skill pay?** Yes. Normal: beginner 38, good 155, master 200. What can be learnt is real: halve, halve again, and measure from your last mark.

**4. By heart, or by one rule?** All 300 deals differed. Always placing in the middle scored 24, random 21.

**5. Levels.** They step: good player 192, 155, 89, 81. Hard to Expert is a small step.

**6. Controls.** The marker goes where the thumb goes. But the thumb covers the very place being judged, and then it must travel to Place at the bottom right for every answer.

**7. Reads at a glance?** Numbers are large, nothing under 12 px. The ruler's ten evenly spaced lines on Normal make many questions a matter of counting lines, not judging.

**8. Premium?** Half. The brushed steel is good, the orange buttons come from a different game, and the picture never changes from first second to last.

**9. Faults.** None seen on screen. The repo's own scripted player for this game no longer works: it does not know the naming turns, so nothing has been playing it through since 26 December.

**10. Exciting?** No. Five dots fill, a new ruler comes. There is no build and no moment.

**What is wrong.** It is arithmetic with a slider. The most interesting thing, how near you were, is kept almost secret until the end.

**The smallest change that would make it great.** 1) Let go to place, no button. The true point flashes, the gap is drawn and measured, and it closes with a sound pitched by how near it was. 2) Three within 2 per cent in a row and the ruler glows: the next one counts for more. 3) Drop the ten lines from Normal and keep the ends and the player's own marks, so that the landmark idea becomes the game. Prototype number 1 alone first: it may be enough to lift the whole game.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard, to the second question: the scripted hand stopped at the naming turn and was then repaired.

### Summit

<img src="pics/tripeaks.jpg" width="260" alt="Summit in play at 390 by 844">

**Pleasant and quick, and it does not need you to think. Tapping any card that plays, once a second, scores within a dozen points of a good player on Normal and beats one on Hard.**

Fun **5** · Skill **4** · Clarity **7** · Look **8** · Feel **7** · Overall **5**

*Dealt now:* tripeaksRev 8 (the park, 22 Dec)  
*Signature:* Park one card, once, and play it back when the run needs it.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 128 (114–133) | 92 (79–102) | 52 (41–59) | 37 (34–45) |
| Good | 170 (167–179) | 167 (161–170) | 123 (117–131) | 104 (95–105) |
| Master | 170 (170–179) | 167 (164–170) | 170 (164–173) | 182 (165–191) |
| Rule: tap any card that plays, else the stock (one a second) | 158 (154–167) | 155 (142–157) | 153 (143–161) | 126 (118–133) |
| Rule: tap the lowest card that plays, else the stock (one a second) | 164 (156–170) | 161 (156–170) | 156 (150–158) | 134 (121–139) |
| Rule: tap any card that plays, else the stock (one every 1.8 s) | 159 (153–167) | 128 (119–137) | 103 (91–116) | 78 (69–83) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Nearly. On Easy and Normal the cards that can be played have a gold edge, so you tap one and it works. (On Hard and Expert the edge is gone and you must spot them, which is the right sort of step.) The gold is thin and easy to miss at first. The two bars on the empty box at the right mean "park", which nobody will guess; it looks like a pause button.

**2. Signature.** The park is a good small idea: take one card out of the way and bring it back when you want it. But it comes once a game, its sign is a mystery, and the score does not show that it did anything.

**3. Does skill pay?** From beginner to good, yes, through speed. From good to master, no. Normal medians: beginner 92, good 167, master 167. All three parts tell the story: on Normal the good player averages 138 of 140 for cards, 24 of 30 for its longest run and **3 of 30 for stock par. The master averages 0.** The line that earns those points exists on every table, but no one playing by eye comes near it, so the real top score is about 170.

**4. By heart, or by one rule?** By one rule. "Tap any card that plays, else turn the stock", one tap a second, never parking: 158, 155, **153, 126** from Easy to Expert, against the good player's 170, 167, **123, 104**. On Easy and Normal those cards are lit in gold, so the rule is "tap what glows". On the two hard levels thinking costs more time than it earns. At the beginner's slow pace the same rule still gets 128 on Normal, 36 more than the beginner. A run repeated on another deal scores 16.

**5. Levels.** They fall for the beginner (128, 92, 52, 37) and the good player, but rise for the master: 170, 167, 170, **182**. Expert is where the best player scores most.

**6. Controls.** Good. Real touches on the running game: a tap on a card that plays, a tap 4 px inside its edge, two taps on the stock 90 ms apart and a drag to the park box all did what was meant, and a tap on a covered card did nothing. A tap that slides 9 px still counts; one that slides 14 px is ignored without a word, and a thumb in a hurry will do that now and then. Cards are 78 by 109 px.

**7. Reads at a glance?** The bottom row is clear and the covered cards are dimmed but readable, which is a kind thing to do. Cards overlap, so only about 35 px of each shows. There is a wide empty band between the peaks and the stock. The small "7 / 5" under the stock, turns taken against par, is never explained.

**8. Premium?** Yes: proper court cards, good shadows, rich cloth, large piles. It and Free Cell are clearly one family.

**9. Faults.** No errors. Smallest text 20 px in play, 12 px on the intro. The intro's "Park one card on II" uses the mystery sign to explain itself.

**10. Exciting?** A run of eight or nine has a nice pace. Nothing is at stake in it, since breaking a run costs nothing and a long one pays 3 points a card only once.

**What is wrong.** Every card pays 5 whenever it goes, and nearly all of them go. So the planning the game allows (reading the covered cards, choosing which peak to open, when to park) changes about 12 points in 170.

**The smallest change that would make it great.** Prototype the climb. Each card in a run pays one more than the last, 1, 2, 3 up to 10, and the run is drawn as a climber going up the peak beside the cards; turn the stock and he slides back to the bottom. Cards 50, the climb 120, a clear 30, and no stock par. Give the player three parks, one a peak, earned back when a peak is cleared, so that saving a run with a parked card happens several times a game and is the moment people talk about. Change the sign from two bars to a small outlined card with an arrow. It is right when the tap-what-glows rule scores under 80 on Normal and the good player about 140.

**How this was measured.** Played in the browser on every level by a good computer player: a whole round on Normal, the first 20 seconds on Easy and Hard, 12 on Expert. 24 deals a level, graded by the server code, with the repo's own computer player; the split by parts is from 16 deals. Two one-line rules are this review's own. Not known: whether real beginners are as slow as the computer one (1.8 seconds a tap).

### Orbit

<img src="pics/orbit.jpg" width="260" alt="Orbit in play at 390 by 844">

**The most beautiful idea of these ten, wrapped round a game where the clever part hardly matters.**

Fun **6** · Skill **5** · Clarity **7** · Look **8** · Feel **6** · Overall **5**

*Dealt now:* orbitRev 21 (the batch's game, no open rebuild)  
*Signature:* sling a rocket from planet to planet up a road of worlds to the sun, one tap at a time.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 105 (85–120) | 67 (55–73) | 47 (36–53) | 38 (31–56) |
| Good | 185 (179–193) | 177 (167–182) | 146 (131–170) | 135 (112–148) |
| Master | 200 (200–200) | 200 (200–200) | 195 (189–200) | 195 (187–200) |
| Rule: tap the instant it points at the next planet | 200 (200–200) | 173 (91–194) | 91 (46–171) | 49 (35–93) |
| Rule: the same with a good player's hands (30 ms) | 200 (200–200) | 178 (110–187) | 91 (69–124) | 53 (35–82) |
| Rule: the same with a beginner's hands (65 ms) | 200 (190–200) | 111 (84–155) | 56 (50–73) | 54 (35–69) |
| Rule: the same, but wait for half a charge | 161 (158–165) | 108 (85–131) | 82 (53–90) | 50 (43–68) |
| Rule: tap once a second | 1 (1–1) | 7 (1–8) | 1 (1–3) | 2 (1–4) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes, just. The sun is at the top, a road of planets leads to it, and the rocket circles the first one. "Tap as the rocket faces the next planet" is all the intro says and all you need. That the glow along the orbit is a charge, and what a black hole or a moon's ring does, nobody says.

**2. Signature.** Partly. Hopping between orbits with a tap is known from other games. Seeing the whole race laid out to the sun in one picture is not, and it is memorable.

**3. Does skill pay?** For timing, yes. Normal: beginner 67 (gets 17 of 40 planets), good 177 (92 % reach the sun, 71 s), master 200 (44 s). What a beginner does not know is odd: **don't wait for the charge.** A beginner who waits for power scores 67; the same unsteady hands tapping as soon as the rocket points at the next planet score 111.

**4. By heart, or by one rule?** By one rule, on most courses. "Tap as soon as it points at the next planet, ignore everything else" scores 178 in the middle with the good player's own steady hands. The good player, who weighs up charge and routes, scores 177. The rule does worse on a bad course (its lowest quarter is under 110, the good player's under 167), because it flies into belts. On Easy it scores 200 on 23 of 24 and beats the good player's 185. Waiting for half a charge makes it far worse (108). A memorised run scores 11.

**5. Levels.** They step down properly for most people: beginner 105, 67, 47, 38 and good 185, 177, 146, 135. The rule falls to 91 and 53 on Hard and Expert. The master hardly notices (200, 200, 195, 195).

**6. Controls.** One tap anywhere. All six kinds were recorded, including a 25 ms tap and one at the screen's edge. But a tap made during a flight does nothing, so an eager second tap is wasted. Taps reached the game 11 to 37 ticks after the finger here, against 3 to 6 for Moon Climb on the same rig. The cause is the heavy drawing on a test machine with no graphics chip. It may be fine on a phone, but this is the game to check first for lag, as it is all timing.

**7. Reads at a glance?** The next planet, yes. The rocket, no: it is about 22 px long on a 390 px screen, smaller than the planets' cloud patterns, and it is the hero. The far half of the road is a heap of coloured beads that says "long way" and nothing more. Belts are faint dotted arcs. On Expert some of the next planets are specks about 12 px across.

**8. Premium?** Yes, nearly the best here: lit planets, glowing orbits, the sun growing as you climb, a hot trail. The rocket is the one plain thing in it.

**9. Faults.** A miss or a crash sends you back up to five planets and then holds you still, and the score does not move: in the round watched, it stayed on 17 from second 5 to second 16. To a player that looks stuck. In the browser this was the slowest to draw of the first three games; one round ran so slowly that the clock beat it at 103 points.

**10. Exciting?** The sun filling the sky at the end is a fine last ten seconds. Before that, the rhythm is steady, one planet after another, forty times. A black hole that throws you five planets on is the moment to talk about, and there are at most two on a Normal course.

**What is wrong.** The design wants you to weigh power against time. The numbers say nobody should: the wait costs more than the power gives until you are nearly perfect. The good player passes only four or five planets in a whole race.

**The smallest change that would make it great.** 1) Draw the flight: a short bright line ahead of the rocket, growing with the charge, that lights up the planet it would reach. Waiting then visibly turns "the next planet" into "the one after". 2) Make that worth it: fill the charge in 70 ticks on Normal rather than 110, and let a flight that passes a planet keep its speed into a chain ("2 passed", "3 passed", each faster). 3) Send a miss back one planet, not to the last of five, with the short hold as the whole cost. 4) Half as many planets, each twice as big, and a rocket of at least 40 px. Prototype 1 and 2 on the present courses; pass it when the one-line rule scores 40 less than the good player on Normal.

**How this was measured.** 24 dealt courses a level, the repo's own Orbit pilots replayed through the server's grade, plus five one-line rules. Played in Chrome at 390x844 on every level by the good player: on Normal up to 60 s, where the slow machine cut it short, on Easy, Hard and Expert the first 28 seconds. No beginner was watched; six touch gestures by real touch events. I had read the rules before the first look. Not known: real lag and real frame rate on a phone.

### Puck Rush

<img src="pics/puckrush.jpg" width="260" alt="Puck Rush in play at 390 by 844">

**The best first three seconds of my eight games, then a game where choosing your shot hardly matters, because nobody's thumb can place it. Good players score 47 out of 200 on Normal and have no way to know why.**

Fun **5** · Skill **4** · Clarity **9** · Look **9** · Feel **5** · Overall **5**

*Dealt now:* puckRev 3 (the stick, 23 Dec)  
*Signature:* none yet. A real stick you swing at a real puck is a good control; the shot it makes is mostly luck.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 18 (18–18) | 1 (1–15) | 1 (1–1) | 1 (1–1) |
| Good | 98 (58–100) | 47 (30–63) | 15 (15–31) | 25 (1–26) |
| Master | 196 (189–196) | 187 (180–195) | 176 (166–191) | 66 (38–80) |
| Rule: always hit it straight up the table, hard | 77 (38–98) | 31 (30–47) | 31 (15–31) | 12 (1–25) |
| Rule: always at the middle of the goal, hard | 18 (1–18) | 1 (1–15) | 1 (1–15) | 1 (1–12) |
| Rule: always at the corner the keeper is further from (a master's hands) | 169 (140–178) | 82 (48–98) | 31 (15–47) | 12 (1–12) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes, instantly. A puck, a stick, a goal with a light over it, a robot in the way. Ten empty lamps say how many goals you need. Nobody will need the intro.

**2. Signature.** Air hockey itself. The pillar and the sliding bar are obstacles, not an idea, and nothing tells the player that a shot off the side cushion is often the better one.

**3. Does skill pay?** Only inhuman skill. Normal medians: beginner 1, good 47, master 187. The good player picks an open line past the keeper every time and is 3 degrees out; it scores 3 goals from 13 shots. The master is 1.2 degrees out and scores all 10. So the thing that pays is two degrees of accuracy, and two degrees here is two pixels of thumb: moving the thumb one pixel sideways turns the shot by about one degree, because it moves the point where the discs touch.

**4. By heart, or by one rule?** No rule wins, but one is nearly as good as thinking. "Hit it straight up the table, hard, every time" scored 31 on Normal against the good player's 47, and 31 against 15 on Hard, where it is better. Aiming at the middle of the goal scores 1. Repeating a master's run on another deal scores 1.

**5. Levels.** Each is harder, and each is too hard. Good: 98, 47, 15, 25. Beginner: 18, 1, 1, 1. Master: 196, 187, 176, 66. Counting every straight or banked line from each serve, the widest gap that scores is about 4 degrees on Easy, 3 on Normal, 2 on Hard and **half a degree on Expert**, half a pixel of thumb.

**6. Controls.** The stick is perfect and the aim is not. Real touches on the running game: the stick went to the thumb wherever it landed, followed a slow drag, a tenth-of-a-second flick and two dabs exactly, and stopped at the halfway line as it should. It rides a little ahead of the thumb, so the thumb never covers it. What it cannot do is put the puck where you meant, for the reason in 3.

**7. Reads at a glance?** Yes. Red puck, gold stick, pink goal, blue table. At the far end the puck is about 23 px across and the keeper not much more, which is enough. The sliding bar is the exception: navy on blue, a few pixels deep, and the one thing on the table that you must not hit.

**8. Premium?** Yes. It looks like a real table in a dark arcade: neon rails, lit air holes, machines glowing behind. Among the best in the roster. The bottom sixth of the screen is an empty black skirt.

**9. Faults.** The near end of the table is wider than the screen, so a puck by the side cushion in your half, and the stick going after it, are cut in half by the edge of the phone. The score goes **down** while you play: 108 to 105 in the run I watched, after a missed shot, because accuracy is paid as you go. No errors, nothing overlapping. Smallest text 20 px in play, 12 px on the intro. A puck that stops against a side cushion or right on the halfway line is awkward to reach from behind; my computer player had to be taught to dig it out.

**10. Exciting?** For the master, yes: ten lamps lit in 36 seconds. For everyone else the lamps stay dark. Most rounds on Normal end with three lit out of ten and a score that says you were bad, when you were unlucky.

**What is wrong.** The stick is honest and that is the trouble. On a real table your arm moves half a metre and the puck is the size of your palm. Here the whole swing is 100 px, so the physics that is right on a table turns into a lottery on a phone.

**The smallest change that would make it great.** Prototype the swing that aims. Take the shot's direction three parts from the way the stick was travelling and one part from where the discs touched. On a 100 px swing a pixel of wobble then costs about two thirds of a degree in place of one, and, more to the point, a player who swings left sends it left. Show it: a faint line from the puck along the swing for the length of the thumb's travel, on Easy and Normal. Then widen the gaps to at least 6 degrees on Normal and 4 on Hard by slowing the keeper. That gives room for a signature: the **bank shot**. A goal off a cushion lights two lamps, the cushion glows where a bank would go in, and the keeper never reads it. It is right when the good player scores 120 to 150 on Normal, the straight-up rule under 30, and half of the good player's goals come off the side.

**How this was measured.** Played in the browser on every level, the clock slowed: a whole round on Normal by the master, the first 20 seconds on Easy and Hard and 8 on Expert by the good player (on Hard it was still on 1 point at 20 seconds). 24 deals a level, graded by the server code; the players are this review's own. They wait for the puck to slow before striking, which a good person would not always do, so real scores may be somewhat higher. The gap widths come from trying every half degree at a strong swing on 58 to 97 serves a level, with the keeper as it stood; the pixel figures come from the game's own camera at 390 x 844. Not known: how steadily a real thumb swings. If people turn out far steadier than 3 degrees this page is too harsh, so this is the first game of mine to put in a hand.

### Slipstream

<img src="pics/slipstream.jpg" width="260" alt="Slipstream in play at 390 by 844">

**A proper idea, lovely to look at, wasted by its scoring. Touch the screen once, put the phone down, and you get 171 out of 200.**

Fun **7** · Skill **4** · Clarity **5** · Look **9** · Feel **7** · Overall **5**

*Dealt now:* slipstreamRev 3  
*Signature:* Hide behind a rider to save your legs, climb the banking, then dive past them all for the line.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 188 (181–194) | 188 (181–191) | 178 (170–182) | 179 (177–183) |
| Good | 200 (200–200) | 199 (190–200) | 192 (184–193) | 187 (182–190) |
| Master | 200 (200–200) | 200 (190–200) | 193 (185–197) | 193 (178–196) |
| Rule: touch the screen once, then put the phone down | 179 (175–187) | 171 (165–174) | 161 (155–165) | 156 (154–159) |
| Rule: hold Sprint the whole race | 179 (175–188) | 171 (165–175) | 161 (156–166) | 156 (155–159) |
| Rule: sit in the line, then hold Sprint for the last lap | 182 (176–188) | 182 (179–191) | 179 (175–183) | 172 (169–176) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Half. Riders, a track, a bell on the way: it is a bike race. What is not clear is what you can do. No words on the screen say hold to sprint, or swipe up to climb. Gold arrows painted on the banking are the only hint of the dive, and they are easy to take for decoration. The blue bar along the bottom has no name. No lap and no place are shown while you ride: I had to count riders. The intro says "Hold low to sprint, swipe to change lane" and leaves out the two moves that win, the banking and the dive.

**2. Signature.** The best raw idea of my eight. Sitting in someone's wheel fills your legs, the long way round over the top gives you a dive, and the last lap is about when to go. That is a real sport's real drama and no other game in the roster has it.

**3. Does skill pay?** Too little to feel. Normal medians: beginner 188, good 199, master 200. The good player beats 3.7 of the five riders and wins about a race in three; the beginner beats 1.9. Those are very different races and 11 points apart. What the beginner does not know: save the sprint for the last 45 to 90 metres, start it from the top of the banking, and swing across to block whoever comes.

**4. By heart, or by one rule?** One rule gets most of the marks. **One touch and then nothing: 171 on Normal, 179 on Easy, 161 on Hard, 156 on Expert**, last in nearly every race. Holding sprint throughout is exactly the same. Sitting in the line and then holding sprint for the last lap gets 182. The master's run replayed on other races scored 191, because every race starts from the same line of five.

**5. Levels.** In the right order, squashed flat: good 200, 199, 192, 187; beginner 188, 188, 178, 179.

**6. Controls.** Strict in a way that will feel like missed touches. A swipe counts only if 40 px go by inside a fifth of a second, and there is one finger for both jobs. In the browser, quick swipes changed lane as meant, right then left. A 70 px slide that took about a third of a second did not change lane at all, **it sprinted instead**, and spent energy. So did a slide begun while already sprinting. Holding in the upper half of the screen does nothing, and nothing tells you that.

**7. Reads at a glance?** Your gold cape is never lost, but it hides the thing the game is about. When the pack is ahead of you it is a fine sight, each rider large, in one colour, with a number. But the one you are sheltering behind is almost covered by your own cape, in every picture where you are in the line. And once you are at the front, as the master is from 12 seconds on, the picture is one cyclist on an empty track and you cannot see who is coming. The energy bar is thin and sits where the thumb is.

**8. Premium?** Yes, one of the best. Warm boards, a full crowd, the blue inner track, the cape streaming, a camera that banks with you.

**9. Faults.** No errors seen. The score stays at 0 if you do nothing though your rider is plainly racing along with the pack, which looks broken. Smallest text 20 px in play, 12 px on the intro.

**10. Exciting?** The last lap should be: the bell, the jump, five riders going at once. From behind your own cape you hear it more than see it. The finish card, a photo of the wheels on the line, is a lovely touch. Then the finish hands 21 points to the rider who came last, 49 to the one who came second, and the excitement has no consequence.

**What is wrong.** Scoring and silence. 150 points of 200 are for crossing the line, which the bike does by itself, and the game keeps its two best moves a secret.

**The smallest change that would make it great.** (1) Race 100, Finish time 100, and the time points run out 5 seconds behind the first rival in place of 8. On today's finishing times that gives the one-touch rider about 108, the beginner about 160 and the good player about 198, with no change to the race itself. (2) Show the place, large, all the time: 6th, 4th, 2nd. (3) Name the two moves the first time they can be used: an arrow up the banking with CLIMB at the end of lap one, and DIVE in gold when the window opens. (4) Lift the camera about a third higher and swing it out to the side when you are sheltering, so that the wheel you are on and the riders coming past are both in the picture, and draw the shelter as a soft tunnel of air that brightens as you close up. If it still plays too safe after that, the next lever is the rivals' final kick.

**How this was measured.** Played in the browser on every level with the clock slowed: a whole race on Normal by the master, the first 20 seconds on Easy, Hard and Expert by the good rider. 24 races a level, graded by the server code, with the repo's own riders. The one-touch rule is one swipe at the start and no more input. The new scores in the fix are worked out from the same finishing times, not replayed. Not known: how easily a real thumb climbs and dives in the time given.

### Colour Flood

<img src="pics/flood.jpg" width="260" alt="Colour Flood in play at 390 by 844">

**Gorgeous, glossy and beaten by one rule a child would use: tap whatever takes the most.**

Fun **6** · Skill **4** · Clarity **7** · Look **8** · Feel **8** · Overall **5**

*Dealt now:* floodRev 3, no open rebuild  
*Signature:* two fronts from opposite corners that can never hold the same colour.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 186 (181–190) | 87 (67–94) | 28 (18–36) | 33 (23–40) |
| Good | 200 (200–200) | 200 (196–200) | 176 (172–178) | 177 (172–179) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (200–200) |
| Rule: random-colours-2/s | 77 (62–153) | 45 (16–59) | 41 (8–53) | 30 (19–41) |
| Rule: cycle-colours-2/s | 160 (157–163) | 67 (39–82) | 60 (44–71) | 63 (42–76) |
| Rule: random-colours-0.5/s | 88 (72–157) | 40 (11–56) | 31 (8–41) | 42 (28–48) |
| Rule: always the pot that takes most, a tap every 1.5 s | 197 (197–197) | 193 (190–193) | 183 (179–190) | 187 (180–190) |
| Rule: the pot that looks biggest, judged by eye to 40 in 100, every 2.5 s | 197 (197–197) | 190 (188–197) | 172 (160–175) | 178 (169–186) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Partly. Tap a colour, the corner floods: lovely and immediate. Two rows of pots, A at the top and B at the bottom, and padlocks on two of them take longer. "0/16 Par 10" reads as two unrelated facts.

**2. Signature.** On paper, yes: the lock makes one corner's choice close a door on the other. In play you can ignore it.

**3. Does skill pay?** Not enough. Normal: beginner 87, good 200, master 200. Good and master are the same.

**4. By heart, or by one rule?** **One rule plays it.** "Always tap the pot that takes the most squares", with no thought of the other corner or of the next move, scored 197, 193, 183 and 187 from Easy to Expert. I then gave it a human eye: it misjudges sizes by up to 40 in 100 and takes 2.5 seconds a tap. It still scored **197, 190, 172 and 178**, the same as the "good" player who knows the answer (200, 200, 176, 177). Tapping at random scored 40 on Normal. Boards themselves don't repeat (298 of 300).

**5. Levels.** Between Easy and Normal little changes for anyone but a beginner. Expert is no harder than Hard (the rule does better there).

**6. Controls.** Pots are 40 px and well apart. Every tap was taken. The bottom row is close to the edge of the screen.

**7. Reads at a glance?** The colours do. Who owns what does not: the flooded area looks like any other big piece, marked only by a small A or B.

**8. Premium?** Yes, among the best of the puzzles: glass tiles, and the spread of colour is a treat every time.

**9. Faults.** None seen. Square corners show through the rounded tiles for a moment during a spread on Expert.

**10. Exciting?** Every tap feels good, and the last one that clears the board feels best. But nothing threatens you.

**What is wrong.** Planning ahead is worth about ten points. In a rated match between two sensible players, the quicker thumb wins.

**The smallest change that would make it great.** First the cheap repair: the greedy rule uses about 3 taps over par on Normal and 4 or 5 on Hard and Expert, and six are allowed. Allow three, and make each tap over par cost 10 points. By my count the rule would then fail on about two thirds of Hard and Expert boards and a third of Normal ones, and lose about 20 points on the rest. Then prototype a real reason to plan, **the rising tide**: a third flood, black, creeps in from the sides every second tap, and swallows any small pieces you leave behind. Now the big piece is often the wrong one, because the little ones are about to be lost, and the last squares saved are a race. It also gives the round a danger, which it has never had.

**How this was measured.** 24 deals a level, graded by the server code. The beginner, good and master players come from the repo's puzzle kit and follow the best known answer at human pace; the two "takes most" rules are mine and see only the board. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Curl Champ

<img src="pics/curling.jpg" width="260" alt="Curl Champ in play at 390 by 844">

**The broom is a real idea and it looks the part, but the game does the other half for you. It aims the stone and sets the weight, so the best plan for most people is not to aim at all.**

Fun **5** · Skill **5** · Clarity **8** · Look **8** · Feel **7** · Overall **5**

*Dealt now:* curlRev 9 (22 Dec rules, 30 Dec drawing)  
*Signature:* Hold the broom through the frost to keep your stone alive.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 153 (124–176) | 33 (20–60) | 1 (1–15) | 1 (1–1) |
| Good | 191 (187–193) | 155 (118–165) | 93 (80–99) | 46 (28–56) |
| Master | 196 (194–199) | 195 (192–196) | 189 (169–193) | 166 (160–182) |
| Rule: never aim: push to the mark, hold in the frost (a good hand) | 151 (139–169) | 116 (74–124) | 42 (31–66) | 33 (11–54) |
| Rule: never aim: push, then hold until the ring reaches the button (a good hand) | 187 (164–192) | 145 (120–151) | 130 (104–137) | 108 (93–135) |
| Rule: never aim, and never sweep | 95 (83–109) | 3 (1–5) | 1 (1–1) | 1 (1–1) |
| Rule: never aim, hold the broom down the whole way | 16 (1–46) | 6 (1–27) | 17 (1–44) | 20 (1–38) |
| Rule: a perfect hand that only ever aims at the button | 155 (154–174) | 154 (154–154) | 154 (133–154) | 151 (123–154) |
| Rule: do what the line at the top says (a good hand) | 169 (149–178) | 122 (99–142) | 63 (44–78) | 34 (24–43) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes, the clearest of my eight. A lit target, a dotted line to it, a glowing stone, and a panel that says "Stop inside the lit red. Drag to aim, push up to throw". It then tells you when the stone is short and when to sweep.

**2. Signature.** Sweeping is the right one. The stone runs over white bands of frost that kill its speed, you hold to sweep them away, and a ring slides back to show where it will now stop. Nothing else here is like it. Everything before the sweep is filled in for you.

**3. Does skill pay?** On paper, yes: Normal medians are beginner 33, good 155, master 195. But look at what the skill is. With the same good hands, never touching the aim and holding the broom until the ring reaches the button scored 145. Aiming was worth 10 points. What the beginner does not know is one thing, when to let go of the broom, and after that the game is nearly learned.

**4. By heart, or by one rule?** By one rule, close to. "Push to the mark, never aim, sweep till the ring is on the button" scored 187 on Easy against the good player's 191, 145 against 155 on Normal, and **130 against 93 on Hard**, where it is better than trying to aim. A perfect hand that only ever throws at the button gets 154. A run learned on one rink and repeated on another scored 175 on Easy and 80 on Normal. The cause is in the throw: the right push is always the same 150 px, with a tick when you reach it and 7 px of forgiveness either side, and the ghost starts on the button.

**5. Levels.** They step, and steeply: good 191, 155, 93, 46; beginner 153, 33, 1, 1. Easy to Normal is a cliff for a newcomer. The extra difficulty is more frost and less help drawn, not a harder decision, which is why the no-aim rule gains on the player as the levels rise.

**6. Controls.** Exact. With real touches on the running game, a 20 px push let go threw nothing, moving the aim threw nothing, a push to the mark threw once at the right weight, and a flick as short as 0.15 seconds threw the same weight as a careful push. Holding the broom and two quick dabs were all recorded as meant. It is too kind, though: the careful push, the flick and a push 40 px crooked all gave the identical throw.

**7. Reads at a glance?** Yes. The stones are small at the far end (about 20 px) but the plan view in the corner repeats them larger. One real oddity: the gold dotted path does not start at the stone. Its first dot is about 50 px to the left of it, so the line you are following seems to belong to another stone (see the picture). It is the same on Easy; on Expert the path is not drawn.

**8. Premium?** Yes. Clean ice, a full crowd, a real thrower in a proper slide, a camera that follows the stone down. The frost is the weak part: close to, it breaks into flat blue squares. The stands take up a strip at the top with their heads cut off. The finish is a treat: a big granite stone slides in, settles, and has your score on it.

**9. Faults.** The path that misses its stone, above. The warning "This way it hits a stone: aim round it" appears over the first aim the game itself offers you, from the second stone on (on Expert, from the first), which reads as if you had done something wrong. Smallest text 14 px in play.

**10. Exciting?** Each stone has a good few seconds: short, sweep, is it there, yes. But four stones all ask for the same thing, and a good stone pays 50 whether it is the first or the last. Real curling is about the last stone. Here it is just the fourth.

**What is wrong.** It took the two hardest parts of curling, weight and line, and solved them for the player. What is left is a good timing game played four times.

**The smallest change that would make it great.** Prototype four called shots on one end, each with its own push and its own worth: a draw (stop in the lit red, 30 points), a guard (stop short, in front of your own stone, 40), a take-out (hit the red stone hard enough to clear it, 50), and the last stone for everything (80), with the reds left on the ice by what you did before. Put the ghost at the far side of the house at the start of each stone so that a line must be chosen, and let the weight mark move with the shot: 90 px for the guard, 150 for the draw, 220 for the take-out. Keep the broom exactly as it is. The test is simple: never aiming should fall from 145 to under 60. Until then, two quick repairs: start the dotted path at the stone, and only warn about a stone in the way after the player has moved the aim.

**How this was measured.** 20 rinks a level, graded by the server code; 88 of 300 deals are different on Normal. The players are this review's own: the beginner aims 12 cm out and is late off the broom, the master 2 cm. Played in the browser on every level by the good computer player, the clock slowed: a whole round and its finish on Normal, the first 20 seconds (two to four stones) on Easy and Hard, 12 seconds on Expert. Not known: how the 150 px push feels to a real thumb, or whether people sweep as evenly as the good computer player.

### Moon Climb

<img src="pics/ricochet.jpg" width="260" alt="Moon Climb in play at 390 by 844">

**Handsome, quick and clear, but on Normal you can drum on the screen with your eyes shut and beat a beginner who is trying.**

Fun **6** · Skill **4** · Clarity **8** · Look **8** · Feel **7** · Overall **5**

*Dealt now:* ricoRev 11 (the batch's game, no open rebuild)  
*Signature:* none of its own. Leap from wall to wall up a tower, with a second jump in the air.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 196 (190–198) | 158 (134–168) | 113 (102–121) | 101 (84–117) |
| Good | 200 (200–200) | 189 (184–193) | 168 (155–182) | 159 (154–176) |
| Master | 200 (200–200) | 200 (200–200) | 200 (197–200) | 200 (194–200) |
| Rule: tap the moment you land, never look | 197 (195–200) | 49 (32–55) | 39 (19–62) | 65 (43–75) |
| Rule: tap the moment you land and once more in the air, never look | 200 (200–200) | 175 (169–181) | 122 (114–131) | 74 (65–88) |
| Rule: wait a third of a second on every wall, then a double jump, never look | 194 (191–195) | 109 (61–129) | 84 (40–103) | 79 (64–87) |
| Rule: drum the screen three times a second, eyes shut | 197 (192–198) | 141 (126–152) | 68 (60–85) | 65 (47–74) |
| Rule: drum the screen four times a second, eyes shut | 199 (196–200) | 168 (161–175) | 107 (85–110) | 41 (28–50) |
| Rule: drum the screen six times a second, eyes shut | 199 (195–200) | 170 (162–174) | 104 (88–120) | 36 (25–48) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. A ninja clings to one wall, there is another wall opposite, swords stick out above. Any tap makes him leap, so the first touch teaches it. The second jump in the air is in the intro line, and two small gold chevrons under him show when he has one.

**2. Signature.** No. Wall-to-wall climbing is a well-worn kind of phone game. Ice, moss, vines and hanging lanterns are good seasoning, but none of them changes what you do.

**3. Does skill pay?** Among people who look, yes. Normal: beginner 158 (reaches the top in 58 % of runs, knocked down 11 times), good 189, master 200. What a beginner does not know: wait for the crouch to fill before a big leap, and save the second jump to get over a blade. But the whole range is squeezed into the top quarter of the score, because a knock costs a second and nothing else.

**4. By heart, or by one rule?** By one rule, badly. "Leap the moment you land, jump once more in the air, never look" scores 175, well above the beginner and 14 short of the good player. Drumming on the screen four times a second with eyes shut scores 168. On Easy both reach 199 or 200. On Hard (122 and 107) and Expert (74 and 41) they fail, so the cure is known, but Ranked plays Normal. A memorised run scores 75.

**5. Levels.** The beginner goes 196, 158, 113, 101 and the good player 200, 189, 168, 159: real steps down, in the right order. Easy has nothing in it: the drummer finishes level with the master.

**6. Controls.** Every single tap counted, down to 25 ms, in the corners and with a slide, within 3 to 6 ticks (most of that is the test rig). One real gap: if the left thumb is still down when the right thumb taps, the second tap is thrown away. In a game where people will use two thumbs, that is a lost leap.

**7. Reads at a glance?** Mostly. Swords and lanterns are bold. He is a dark suit on a dark blue night, and only the gold cape saves him. The throwing stars are the worst: about 20 px, dark, with a thin red cross, on the darkest part of the sky.

**8. Premium?** Yes. The moon swells as you climb, the walls are well lit, the somersault and its ring look good, and the roof at the top with its paper lanterns is a proper arrival. The pagodas behind hardly move, so for most of the climb there is little sense of height.

**9. Faults.** The second-thumb tap above: the shared arcade stage ignores any new finger while one is down (src/components/puzzles/ArcadeCanvasStage.tsx:864). The red lantern that carries the score drops over the hero at the moment he lands on the roof. In the test browser it ran at 30 to 20 frames a second where Grappler ran at 60. That is software drawing on a busy machine, so it is only a hint that this one is heavier.

**10. Exciting?** The pace is good and the moon helps. But there is no fear: a hit drops him a few metres and he is off again. Nothing in the last ten seconds is different from the first.

**What is wrong.** The crouch was the skill: wait and go high, or go now and go low. Since the second jump began to give full lift whatever came before it, a hasty tap followed by another tap is nearly as good as a judged one. So the thinking has gone out of it.

**The smallest change that would make it great.** 1) The second jump's lift should follow the crouch: full after a full crouch, a hop after a hasty leap. 2) New signature: **run up the swords**. Land on the flat of a blade and he springs off it, half as high again as a full crouch, with a bend and a clang; touch its edge from the side or below and it knocks him down, as now. The danger becomes the fast way up, and a run of three swords in a row is the thing people will show each other. 3) On Normal, a hit costs two seconds of climb, not one. 4) Stars half as big again, with a bright rim and a whistle before they come. Prototype the sword spring first, and do not pass it until the eyes-shut drummer scores under 90 on Normal.

**How this was measured.** 24 dealt towers a level, the repo's own Moon Climb computer players replayed through the server's grade, plus six one-line rules and drummers. Played in Chrome at 390x844 on every level: on Normal a whole round each of the good player and the beginner, on Easy and Hard the good player's first 15 seconds, on Expert the first 28; six touch gestures by real touch events. I had read the rules before the first look. Not known: how it runs or feels on a phone.

### Matchmaker

<img src="pics/pairmatch.jpg" width="260" alt="Matchmaker in play at 390 by 844">

**Charming pictures on the oldest memory game there is. It asks for a good memory and offers nothing to do with it.**

Fun **5** · Skill **7** · Clarity **9** · Look **7** · Feel **6** · Overall **5**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none. It is Pairs, with a look at the cards first.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 114 (81–168) | 35 (26–43) | 19 (12–25) | 5 (5–9) |
| Good | 198 (196–200) | 193 (187–196) | 175 (162–177) | 88 (74–93) |
| Master | 200 (200–200) | 200 (198–200) | 198 (196–200) | 194 (190–194) |
| Rule: random-pairs | 150 (65–150) | 26 (17–35) | 12 (6–12) | 9 (5–14) |
| Rule: sweep-in-order | 0 (0–16) | 0 (0–9) | 0 (0–6) | 5 (0–5) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** At once. Cards face up, a count of six seconds, cards face down.

**2. Signature.** None. Nobody will call it anything but Pairs.

**3. Does skill pay?** Yes. Normal: beginner 35, good 193, master 200. It pays memory almost alone. There is a method (learn the cards in rows and name them under your breath) but little to decide.

**4. By heart, or by one rule?** All 300 deals differed. Turning random pairs scored 26 on Normal but **150 on Easy**, more than the beginner who tried to remember (114).

**5. Levels.** They step: good player 198, 193, 175, 88. Expert, with 56 cards after ten seconds of looking, is beyond a good player.

**6. Controls.** Cards are 71 px wide on Normal and 51 px on Expert. No missed taps. You may tap on past a miss without waiting, which keeps it brisk.

**7. Reads at a glance?** Yes. 32 painted pictures that can't be mistaken for each other.

**8. Premium?** The paintings are lovely. The card backs are one flat purple with a small badge, and for most of the round the backs are all you see.

**9. Faults.** "Checking your score" lands on the bottom row at the finish. Nothing else.

**10. Exciting?** The reverse: the first pair is the hardest and the last is free. The tension falls through the round.

**What is wrong.** It gets easier as it goes, it has no decision in it, and it is everybody's game.

**The smallest change that would make it great.** Prototype **the drop**: a matched pair flies off and the cards above each gap fall one place. Now every match changes what you know, and the order of matching is a choice: take the top rows first and little moves, or chase the sure pair low down and pay for it. Show the fall clearly and slowly (a third of a second) so that the eye can carry the map. Keep par as the fewest turns. If it proves too cruel on Normal, drop only whole rows. It changes the December decision that cards stay put, so it needs your yes.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Blockzone

<img src="pics/blockfall.jpg" width="260" alt="Blockzone in play at 390 by 844">

**A clean, quick copy of the most famous game in the world, on its own board size with its own seven pieces. It is fun because Tetris is fun, and it gives nobody a reason to play it here.**

Fun **6** · Skill **7** · Clarity **9** · Look **7** · Feel **6** · Overall **5**

*Dealt now:* blockfallRev 6 (in the batch, no open rebuild)  
*Signature:* none that shows. Loose blocks fall after a clear and can make more rows, but it happened to a good player about once a round.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 59 (52–62) | 60 (53–67) | 70 (57–74) | 31 (20–46) |
| Good | 128 (126–132) | 129 (127–130) | 133 (130–134) | 133 (132–138) |
| Master | 197 (196–198) | 197 (195–198) | 198 (193–199) | 191 (182–196) |
| Rule: drop every piece where it is | 1 (1–1) | 1 (1–1) | 1 (1–1) | 1 (1–1) |
| Rule: left, middle, right in turn, no turning | 1 (1–3) | 1 (1–3) | 1 (1–1) | 1 (1–1) |
| Rule: good hands, never looks for a cascade | 130 (127–131) | 127 (127–128) | 132 (129–134) | 136 (133–137) |
| Rule: good hands, goes for fours | 159 (151–164) | 161 (156–167) | 161 (158–168) | 129 (121–142) |

Middle score of 16 deals, with the middle half in brackets.

**1. Clear in ten seconds?** In one. Pieces fall, a ghost shows where they land, three are waiting. The intro's "Clear rows, and make the rest fall into more" is honest. The Hold box and the small turn-back arrow are new to some but harmless.

**2. Signature.** On paper, the cascade: after a clear, squares that touch nothing below fall as loose lumps and can complete more rows, paid extra. In play you hardly meet it. The good player cleared 42 rows a round and one came from a cascade. The master had four in 51.

**3. Does skill pay?** Yes, very steadily. On Normal the beginner scored 60, the good player 129, the master 197 (medians), with no overlap at all. But it is skill every block-game player brings with them. What pays is fast hands and the four-row clear (18 points against 3 for one). Good hands that go for fours scored 161, 32 more than the same hands playing safe.

**4. By heart, or by one rule?** No. Dropping pieces where they come scored 1, left-middle-right in turn scored 1, a learned run scored 1. But good hands that never think about cascades scored 127 against 129 for those that do. The one new rule in the game can be ignored.

**5. Levels.** Almost flat for anyone decent. Good: 128, 129, 133, 133 from Easy to Expert. Master: 197, 197, 198, 191. Beginner: 59, 60, 70, 31. Hard is easier than Normal for everyone, because the starting rubble gives rows away. People drop pieces by hand, so a faster fall costs them nothing until Expert, and then only the slow.

**6. Controls.** Good for slow fingers, risky for quick ones. Taps, double taps and two-column drags were exact. Three misses: a tap that slid 11 px did nothing at all (8 and 9 px were fine); a soft flick down of 150 px only nudged the piece instead of dropping it; and sliding three columns then flicking down in one stroke did not drop, because the flick is measured from where the finger first touched. That last one is exactly how fast players move.

**7. Reads at a glance?** Yes, the best of these seven. Squares are 37 px, the colours are far apart, the ghost is drawn in the piece's own colour. A new piece enters with only its lowest row showing, so for a moment you read it from the small preview instead.

**8. Premium?** Neat. Bevelled glass squares, a bright tube round the well, a faint purple glow on the floor. The well is two thirds empty most of the time and the backdrop has one star in it. Nothing in any of six pictures would make someone ask what game that is.

**9. Faults.** The flick rule above (`src/puzzles/blockfall.tsx:202`). The finish card's blocks and buttons cover the upper half of the well. Nothing else overlapped or stuck. Separately, and not a fault of the build: a 10 by 20 well with these seven pieces, hold and ghost is the exact form its owner is known to defend. That is a question for Joe's adviser before Ranked puts it in front of people.

**10. Exciting?** Less than it should be. The score climbs in a straight line from 40 at 30 seconds to 121 at 85. The stack never got past a third of the well in the round I watched, so there was no danger. Nobody topped out on Normal, beginner included. There is no moment except a four.

**What is wrong.** No danger, no surprise and no idea of its own. At the speed Normal runs, the round is a typing test.

**The smallest change that would make it great.** "Let go." Each row cleared fills a meter; at six rows it is ready, and a long press lets go of the whole stack: every square drops straight down on its own, holes fill, and the rows that form go off one after another, paying 3, 5, 8, 12 and up. So the clever player builds a messy tower on purpose, with the right number of squares in each row, and lets it go at the top. That gives a reason to build high (danger), a choice of when (skill), and a picture nobody else has: a stack turning to rain. Show the rows it would make as faint gold bars on the floor while the thumb is held. Prototype that first with the present pieces; then change the well to 9 by 16 and the pieces to shapes of its own. Also measure a flick from its last 0.1 s, not from the first touch.

**How this was measured.** 16 deals a level, scored by the server code. The three players are mine: 0.9, 0.45 and 0.33 s to look at a piece, with slips. The gestures were real touches at 390x844 on Normal, from a slow test rig, so the soft flick may pass on a phone where the same movement is quicker; the one-stroke case will not. A good player's round was also watched in the browser on all four levels.

### Pinball

<img src="pics/pinball.jpg" width="260" alt="Pinball in play at 390 by 844">

**A beautiful table that plays like a real one, and asks so much at once that flapping both flippers does nearly as well as thinking. Every Ranked game of it is the same table.**

Fun **6** · Skill **5** · Clarity **5** · Look **8** · Feel **7** · Overall **6**

*Dealt now:* pinRev 13 (in the batch, no open rebuild)  
*Signature:* none of its own. The called ramp (the thumb you launch with names the ramp to hit) is an idea nobody will notice.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 105 (63–136) | 92 (63–104) | 61 (29–85) | 54 (22–66) |
| Good | 140 (132–154) | 115 (110–121) | 135 (106–154) | 41 (32–63) |
| Master | 170 (160–180) | 140 (126–166) | 170 (145–170) | 143 (130–145) |
| Rule: one learned run, exact | 160 (160–175) | 94 (94–109) | 144 (144–159) | 140 (140–140) |
| Rule: one learned run, hands 1 tick out | 31 (24–35) | 23 (18–28) | 26 (20–34) | 13 (10–14) |
| Rule: both flippers, drumming all the time | 85 (80–85) | 44 (39–44) | 38 (38–38) | 12 (12–17) |
| Rule: hold both flippers up | 8 (8–8) | 8 (8–8) | 6 (6–6) | 7 (7–12) |
| Rule: flip both as a ball comes near, 3 ticks out | 100 (85–105) | 100 (74–122) | 86 (60–100) | 30 (19–71) |
| Rule: flip both the instant a ball is near | 109 (104–109) | 48 (48–53) | 66 (66–66) | 150 (145–150) |

Middle score of 16 deals, with the middle half in brackets.

**1. Clear in ten seconds?** The flippers, yes; the goals, no. "Pull down to launch, hold to flip" works. "Light every goal on the table" points at eight icons about 20 px wide (a house, a face, M, J, an arrow, V, dice, a diamond) with no words. The intro's score list reads General 40, Called 30, Combinations 30, Other 100. Half the score is called "Other". My guess after ten seconds was: hit things.

**2. Signature.** None a player could name. Launching with the left or right thumb names a ramp, and making it pays 10. It is buried under locks, letters, drop targets, skill shots, multiball and jackpots. It is good pinball; it could be any pinball.

**3. Does skill pay?** Some, with a lot of luck in it. On Normal the beginner scored 92, the good player 115, the master 140 (medians), and the ranges overlap heavily: one beginner reached 164, one good player got 43. What the beginner does not know is that the plunger's length picks the top lane and that a flip a few hundredths later sends the ball to a different ramp.

**4. By heart, or by one rule?** Close to one rule. "Flip both as a ball comes near", with human timing, scored 100 on Normal against the good player's 115, and 100 against 140 on Easy. Also, the table is the same in every deal: the seed changes only which top lane flashes. A master's exact presses, saved from one deal and repeated on others, scored 100 to 150. A person cannot do that (one sixtieth of a second out and it falls to 23), but a regular will have seen everything by the fifth game.

**5. Levels.** Rough. Good: 140, 115, 135, 41 from Easy to Expert. Master: 170, 140, 170, 143. Hard plays easier than Normal, and Expert falls off a cliff because the flippers are short and the good player's game ends at 50 seconds.

**6. Controls.** Very good. Seven gestures, including both flippers together, one held while the other joins, and a 0.03 s dab, all came through 3 to 4 ticks after the finger. One trap: a tap on the waiting ball does nothing at all, and the ball will wait for the full 90 seconds. In the untouched round the score was still 0 at the end.

**7. Reads at a glance?** The ball does: bright chrome with a blue tail. The rest is small print. Text down to 11 px in the intro. The spinner lane, drop target dots and goal icons are too small to read while a ball is moving, which is always.

**8. Premium?** Yes. Neon tubes with real gloss, gold flippers with metal pivots, a deep purple cabinet with rays, a ramp ride you can follow with your eye. Better looking than most phone pinball.

**9. Faults.** The finish board covers the table from ramps to slingshots. The goal icons light in two colours (green part way, gold done) with no key. Nothing stuck or flickered in six pictures of a round.

**10. Exciting?** Multiball is, when it comes, and a good player started it about once a round. Otherwise the curve is flat: in the round I watched, 108 points at 70 seconds and 110 at the end. The last twenty seconds are the same as the first twenty.

**What is wrong.** Eight goals worth similar amounts means no goal. The player never has a next shot in mind, so timing a flip has no reason, and a flapper does nearly as well.

**The smallest change that would make it great.** "Call the shot." Always one lit target, big, with a beam down the table to the flippers: left ramp, right ramp, drop targets, spinner or jackpot, in an order dealt by the seed. Holding a flipper up cradles the ball, and while it is cradled the table slows a little and the line of the shot sweeps along the flipper. Hit the call and the next is worth more: 10, 14, 18, up to 30; miss three times and it drops back. Everything else becomes small change, 40 points at most. That gives every deal its own puzzle, gives the flip a purpose and makes flapping worth about 50. Prototype the cradle and the sweeping line first, with three targets only.

**How this was measured.** 16 deals a level, scored by the server code. The computer players look ahead in the real physics with blurred eyes and late hands; they are mine, and the repo's own best ones reached higher on an older version, so treat the master's 140 as a low figure. Real touches at 390x844 on Normal. Not known: whether the flippers feel quick on a phone, which is most of what pinball is. Rounds were watched in the browser on all four levels, Easy and Hard for part of a round only.

### Tessellate

<img src="pics/blockparty.jpg" width="260" alt="Tessellate in play at 390 by 844">

**The studs are a good idea drawn too small to enjoy, on a board that looks like a toy box tipped out.**

Fun **6** · Skill **7** · Clarity **6** · Look **6** · Feel **6** · Overall **6**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* block pieces with a stud or a socket on one edge, which must meet their own kind.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 170 (75–173) | 51 (36–63) | 39 (34–47) | 42 (35–47) |
| Good | 200 (200–200) | 179 (176–182) | 177 (174–179) | 170 (116–176) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (200–200) |
| Rule: drop-all-random | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: mash-1/s | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: first-fit | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Fitting pieces into a board, yes. The gold beads that block squares are read as prizes at first. The little diamonds and circles on the pieces are not noticed until a piece refuses.

**2. Signature.** Half of one. Studs and sockets make one tidy answer out of many, which is clever. But you can finish most of a board without thinking of them, so they feel like a rule and not a toy.

**3. Does skill pay?** Yes. Normal: beginner 51, good 179, master 200. The learnt trick is to place the two joined pieces first and the awkward piece next to the densest beads.

**4. By heart, or by one rule?** No: dropping pieces where they fit scored 0 every time, in any order. 300 deals gave 181 boards on Normal and 112 on Expert.

**5. Levels.** They hardly step after Easy: good player 200, 179, 177, 170. Hard and Expert get ten more seconds for one or two more pieces.

**6. Controls.** The hardest working hand in the puzzles: drag, tap to turn, double-tap to flip, and a pair of small buttons that appear. Turning takes a tap on the piece first and then the button. The scripted hand needed the whole 60 seconds on Normal to place four pieces that it already knew. A person will lose more time to handling than to thinking.

**7. Reads at a glance?** Not well. Nine saturated colours that mean nothing, studs about 12 px across, pieces in the tray drawn smaller than on the board. One line on the intro card came out at 10.4 px, just over the 10 px floor.

**8. Premium?** It is the plainest of the puzzles. Glossy sweets on a cream grid, with no shadow under a piece once it lands.

**9. Faults.** None seen.

**10. Exciting?** The last piece dropping home is always good. Nothing builds up to it.

**What is wrong.** The best idea is the smallest thing on the screen, and handling the pieces costs more than solving the puzzle.

**The smallest change that would make it great.** 1) Draw studs and sockets at twice the size, as a knob and a notch you can see from arm's length. 2) When matching edges come within a square of each other they pull together and lock with a clack and a pulse of light through both pieces. 3) Turn a piece by tapping it in the tray at once, with no first tap to choose it. 4) Two tones of one colour for the pieces, and the strong colours only for the joins. Then bring the clock on Hard and Expert down by ten seconds.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Swerve

<img src="pics/swerve.jpg" width="260" alt="Swerve in play at 390 by 844">

**A real flying game with a real trick in it, hidden behind a wall of rocks where you can't see which way to go.**

Fun **6** · Skill **8** · Clarity **4** · Look **8** · Feel **6** · Overall **6**

*Dealt now:* swerveRev 6 (rebuilt 31 Dec, PR 1070, in the batch)  
*Signature:* flip and burn: lift off the engine, swing the nose while you drift, press, and the whole flight is thrown round.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 117 (103–120) | 107 (93–112) | 112 (107–116) | 118 (105–119) |
| Good | 164 (147–170) | 143 (135–143) | 164 (162–167) | 168 (165–175) |
| Master | 177 (175–178) | 171 (170–188) | 187 (182–188) | 183 (174–186) |
| Rule: engine on, just point at the next ring, no tricks | 108 (88–119) | 94 (90–95) | 110 (108–115) | 102 (91–110) |
| Rule: the good player who never burns | 130 (115–160) | 138 (122–142) | 129 (123–133) | 137 (128–156) |
| Rule: engine held, no steering | 32 (27–58) | 75 (46–82) | 51 (34–54) | 32 (25–34) |

Middle score of 6 deals, with the middle half in brackets.

**1. Clear in ten seconds?** No. You see a ship, a cloud of boulders, and two circles marked Nose and Engine. The ship drifts forward by itself. What you are flying to is not on the screen at the start, and with no touch the ship noses into a boulder by ten seconds. The intro names the two thumbs. It doesn't mention the three flicks (roll, flip, boost).

**2. Signature.** Yes, and a good one. The flip and burn is how ships really turn in space, and no phone race I know of is built on it. The trouble is that on Normal a good player can leave it out: the same computer player who never burns scores 138, against 143 with it. On the other three levels it is worth about 30 points.

**3. Does skill pay?** Yes. Normal: beginner 107 (70 % of the way, 11 hits), good 143, master 171 and always home. What a beginner does not know: cut the engine before a turn, not in it; pass close to rock to fill the boost; roll when it is tight.

**4. By heart, or by one rule?** No. "Engine on, point at the next ring, no tricks" scores 94, below the beginner. A memorised run scores 36. But pressing the engine and never steering still earns 75, as the course pays by distance and a crash only costs time.

**5. Levels.** They don't step: Normal comes out the hardest of the four. Easy to Expert, the beginner scored 117, 107, 112, 118, the good player 164, 143, 164, 168 and the master 177, 171, 187, 183. The rebuild's own table shows the same: good player home on 15 of 20 on Normal and 18 of 20 on Expert. Each course is chosen so that everyone takes about the same time at any level.

**6. Controls.** The nose follows the left thumb in small steps and the engine lit every time. The flicks could not be judged by touch: the slowed test browser is too slow to make one. From the code, a flick must go 26 px in 0.13 s and be within about 35 degrees of straight. A crooked or lazy one does nothing and says nothing. Three flicks, a hold and a stick is the most any of these ten games asks of two thumbs.

**7. Reads at a glance?** No, and this is the real problem. In the first 25 seconds of the round watched, rock fills most of the picture in every frame. Near and far boulders look alike, and the ship sits in the middle of the view and hides what it is about to hit. The gate you want is four thin gold corners, drawn over tan rock (see the picture). Later, in open space, there is often no gate in sight at all, only a small gold arrow at the edge.

**8. Premium?** Yes. Big, cracked, glowing stone, a fine orange ship, engine glare, wing trails, and a camera that never jerks.

**9. Faults.** The ringed planets are drawn on top of the rocks in front of them: in the picture, planet rings lie across the near boulder on the right, and two seconds in a whole planet shows inside a rock. It happens on every level. On Expert, 12 seconds in, a boulder came between the camera and the ship and hid the ship completely, with a small planet showing through the boulder. The cause is at src/lib/three/games/swerverace3d.ts:446: the planet is see-through and drawn without a depth test, so it comes after the solid rocks. The score badge covers the ship at the end. Rock shading shows wavy bands close up.

**10. Exciting?** The speed is there, and a flip through a gap would be a fine moment. But a hit stops you dead for half a second or more, eight times a run for a good player, and that breaks the thrill just as it builds. The last ten seconds are the same as the rest.

**What is wrong.** You can't take a line through something you can't read. The skill is real, but it is spent on guessing where the hole is, not on flying it well.

**The smallest change that would make it great.** 1) Cut the rocks near the racing line by about a third, and never let one cover the next gate. 2) Make gates solid glowing rings, the next one bright and the one after it dim, joined by a faint ribbon. 3) Darken and blur rock that is far off, so near rock stands out. 4) Draw the ship a third lower and a fifth smaller. 5) Make a hit spin you and take half the speed, and stop you only on a square one. 6) Draw a ghost of the nose line while drifting, to show where the burn will throw you: the trick then teaches itself. 7) Choose Hard and Expert courses for later finishes. 8) Fix the planets.

**How this was measured.** Six dealt courses on each level for the table, which is few (its computer players are very slow), then 54 more single runs (good 32, beginner 14, master 8) to check who gets home. The rebuild's report was read and checked. Master home every time and beginner never home both hold. Its good player got home on 11 of 20 dealt Normal courses here, where the report says 15 of 20. Played in Chrome at 390x844 on every level by the good player: a whole round on Normal, and the first 20 seconds of Easy, Hard and Expert. No beginner was watched. The clock was slowed four or five times, because the test machine has no graphics chip. Not known: frame rate, flicks and feel on a phone.

### Grappler

<img src="pics/swing.jpg" width="260" alt="Grappler in play at 390 by 844">

**A good-looking, honest swing that could be anybody's. The prototype has the idea this one lacks.**

Fun **6** · Skill **7** · Clarity **7** · Look **8** · Feel **6** · Overall **6**

*Dealt now:* swingRev 23 (the batch's game; its rebuild is only a prototype so far, in open draft PR 1080, docs only)  
*Signature:* hold to grab the next vine, let go to fly. Every rope-swing game on a phone has this one.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 79 (71–84) | 72 (67–80) | 58 (52–66) | 64 (60–69) |
| Good | 182 (175–192) | 176 (171–183) | 161 (146–167) | 160 (151–173) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (200–200) |
| Rule: let go when the green ring lights, press when the next vine glows (0.23 s late) | 148 (148–148) | 33 (23–61) | 35 (21–45) | 16 (14–23) |
| Rule: the same, a beginner's 0.38 s late | 128 (117–130) | 33 (23–56) | 28 (20–36) | 14 (7–16) |
| Rule: let go half way up every swing, grab whatever comes | 200 (139–200) | 28 (15–38) | 27 (11–60) | 19 (11–39) |
| Rule: let go near the top of every swing, grab whatever comes | 200 (200–200) | 33 (24–61) | 35 (21–45) | 16 (14–20) |
| Rule: hold and let go to a steady beat, eyes shut | 38 (26–68) | 13 (7–22) | 22 (9–28) | 12 (8–15) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Nearly. He stands on a platform, the nearest ring glows and the finish is to the right. Nothing on the play screen says "hold", and with no touch nothing happens at all. The intro line says it ("Hold to grab, let go to fly"). What nobody is told is that sliding the thumb up or down while you hold shortens or lengthens the vine.

**2. Signature.** None of its own. Hold, swing, let go is the whole genre. The one thing that would set it apart, changing the vine's length, is hidden and hardly matters.

**3. Does skill pay?** Yes, strongly. Normal: beginner 72 and never home, good 176 and home in about 72 seconds, master 200 on 24 of 24 courses in about 41 seconds. What a beginner does not know: let go earlier than feels right when the next gap is long, later when the next ring is high. The trouble is at the top. Full speed points are paid at 55 seconds, so every master run ties at 200, even with five or six falls in it. Falling costs too little: the good player falls nine or ten times and still scores 176.

**4. By heart, or by one rule?** No, not on Normal. A memorised run scored 36. The simplest rules (let go half way up, let go near the top, let go whenever the green ring lights) scored 28 to 33, mostly stuck for good at the same low rock. On Easy they do work: "let go near the top, grab whatever comes" scored 200 on most courses, better than the good player.

**5. Levels.** Easy to Normal is a real step. After that it stops: the master scores 200 on every level, and the beginner scores 58 on Hard and 64 on Expert. Expert is not harder than Hard.

**6. Controls.** Press and lift were recorded every time, within about 4 ticks (a fifteenth of a second, most of it the test rig). A very quick tap and a press at the screen's edge both counted. But a thumb that sinks 30 px while it waits lengthens the vine without being asked, and nobody has told the player that it can.

**7. Reads at a glance?** Yes. He is dark against pale green with a gold cape and trail, and the rings are bright gold. The next ring is usually in view, sometimes only half of it at the right-hand edge. He is small for a hero: about 55 px on a screen 844 px tall.

**8. Premium?** Mostly. The vines bend and sway, light falls through the trees, and the open sky at the finish is a real lift. But it is the same green trunks for 70 seconds: no change of light, height or place until the last five.

**9. Faults.** At the finish the wooden score sign lands on top of him while he is cheering on the platform (last picture of the round). The green "let go now" ring is lit for a median of 8 ticks, 0.13 s, so it can't be used as a cue by a person; it only flickers. No stutter was seen.

**10. Exciting?** In places. A long gap crossed on one vine feels good. But the tension does not rise: the last third looks and plays like the first, and there is no moment you would tell anyone about.

**What is wrong.** You steer one thing, when to let go, and the game gives nothing back for doing it beautifully. Speed is something that happens to you, not something you make. So a perfect swing and a fair one look the same.

**The smallest change that would make it great.** Take the prototype forward. Its report (read here, and its pictures looked at; not played) says hold to catch, drag down at the bottom of the swing to pull the rope in and gain speed, lift to go, kick off trunks, and whirl right over the top of a ring. That closes the gap on paper: speed becomes yours to make, and the whirl is the moment people would talk about. Its own figures say the pull is worth 23 seconds to a master, and that a beginner gets 76 % of the way, a good player home in 86 s of 90 and a master in 71 s. Two warnings. First, a fixed routine with no reading of the course averages 84.7 s there, as fast as the good player. That must be broken before it ships, by spacing the rings so that the best moment to pull and the best length change from ring to ring. Second, the wheel is decided in about a tenth of a second, so it needs a clear picture and a sound that rises. Prototype next: the whirl alone, on a real phone, with three rings. Keep this game's drawing, which is far better than the prototype's. If the old game stays in the meantime: full speed points at 42 s rather than 55, and a fall should cost twice as much.

**How this was measured.** 24 dealt courses a level, the repo's own Grappler computer players (beginner, good, near-perfect) replayed through the server's grade, plus five one-line rules. Played in Chrome at 390x844 on every level: on Normal a whole round each of the good player and the beginner, on Easy, Hard and Expert the good player's first 28 seconds; nine touch gestures by real touch events on Normal. I had read the rules before the first look, so point 1 is less fresh than it should be. Not known: how any of it feels on a phone, and how the prototype plays.

### Common Ground

<img src="pics/commonground.jpg" width="260" alt="Common Ground in play at 390 by 844">

**Instantly fun, as Dobble is, and it is Dobble. The best one-second game on the roster without a thing that is ours.**

Fun **7** · Skill **6** · Clarity **9** · Look **7** · Feel **6** · Overall **6**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none of its own. Two round cards with exactly one picture in common is Dobble.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 70 (60–76) | 71 (59–77) | 65 (52–78) | 65 (51–72) |
| Good | 174 (165–180) | 170 (106–172) | 124 (104–171) | 169 (108–175) |
| Master | 200 (196–200) | 200 (197–200) | 200 (200–200) | 200 (200–200) |
| Rule: tap any symbol, as fast as it allows | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: tap any symbol each second | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Two cards, lots of pictures: most people will look for a match at once. Nothing on the screen says it, but the first right tap confirms it.

**2. Signature.** None. This is a card game sold in every toy shop, with one change: the second card stays and becomes the first.

**3. Does skill pay?** Yes, as pure speed. Normal: beginner 71, good 170, master 200. The one thing to learn is to look at the new card only, because you have already read the other one.

**4. By heart, or by one rule?** No. Tapping any picture scored 0 at any speed, because a wrong tap costs a whole pair. All 300 deals differed.

**5. Levels.** They don't do their job. The good player scored 174, 170, 124, 169. Cards carry more pictures as you go up, but the number of finds needed falls from 24 to 18 and the two nearly cancel. The model's times are my estimate, so check this with real players before changing it.

**6. Controls.** Pictures take a tap area of 78 px or more on Normal. Nothing missed.

**7. Reads at a glance?** Yes: bright pictures on cream. Some are turned and shrunk on purpose, which is the game.

**8. Premium?** Clean and friendly. The card is a plain cream disc on purple and the new card simply arrives.

**9. Faults.** The only figure on the screen is a small 0 in the corner. There is no sign of the 22 you are aiming at.

**10. Exciting?** Each find gives a little spark and the next card is there at once, so it has flow. But it is the same spark 22 times.

**What is wrong.** It is a known game and all the work is done by the eye. The hand has nothing to enjoy.

**The smallest change that would make it great.** Prototype **the clap**: the player must touch the shared picture on both cards, one thumb on each, within a third of a second. The discs rush together at that picture, ring, and spring apart with the next one. It can't be guessed from one card, it uses the whole phone, and it looks and sounds like nothing else on the list. Show a ring of 22 beads round the edge filling up, and let three claps inside two seconds each light the ring. Keep the single tap for players who have only one hand free, at the same score.

**How this was measured.** 20 deals a level, three computer players I wrote, graded by the server code. Finding the picture is a search whose time grows with the pictures on a card, at speeds I estimated, with slips. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Free Cell

<img src="pics/freecell.jpg" width="260" alt="Free Cell in play at 390 by 844">

**A fine, fair, deep card game that everyone has already played on an old computer. Nothing in it is ours.**

Fun **6** · Skill **8** · Clarity **6** · Look **8** · Feel **7** · Overall **6**

*Dealt now:* freecellRev 8 (22 Dec)  
*Signature:* none. It is FreeCell with 40 cards and a two-minute clock.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 159 (132–181) | 35 (19–45) | 42 (32–52) | 21 (13–29) |
| Good | 176 (164–188) | 175 (162–183) | 168 (154–174) | 51 (37–154) |
| Master | 184 (170–194) | 191 (181–195) | 185 (175–188) | 178 (165–187) |
| Rule: any card home, else any card onto a column, else a free cell | 56 (24–150) | 13 (3–22) | 6 (6–16) | 8 (5–13) |
| Rule: any legal move, quickly | 149 (133–150) | 32 (16–130) | 16 (9–55) | 8 (2–18) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** For anyone who knows solitaire, yes. For anyone else, no. The screen shows 40 cards, four boxes with a plus and a small "0 / 25" that is never explained (it is moves made against the best line). One tap sends a card to its best place, which is a real help. Nothing says cards go down in alternate colours.

**2. Signature.** None. Judged as an idea this is the plainest game of my eight.

**3. Does skill pay?** Yes, properly. Normal medians: beginner 35, good 175, master 191. The beginner never finishes, the good player finishes most tables in about 75 seconds, the master in 30. What a beginner does not know: a free cell is a debt, and an empty column is worth more than all four.

**4. By heart, or by one rule?** No. "Any card home, else any card on to a column, else a cell" scores 13 and quick legal moves 32. A run repeated on another deal scores 6. On Easy, though, **any legal move, quickly, scores 149**: with five cells and 32 cards the game almost plays itself.

**5. Levels.** They step well for the good player at the top (176, 175, 168, 51) and for the beginner at the bottom (159, 35, 42, 21), but Easy to Hard is almost one level for anyone competent, and Expert is then a cliff. The good player finishes only four Expert tables in ten.

**6. Controls.** Exact. Real touches on the running game: a tap moved the card, a tap that slid 9 px still counted, a card dragged to a free cell went there, two fast Undos gave two, and Reset asked first. Cards are a fair size to touch. One surprise: **Undo counts as another move**, so taking back a slip costs Efficiency points twice, and nothing says so.

**7. Reads at a glance?** The big corner numbers are good. The eight columns overlap sideways as well as down, so only 46 px of each card's 62 shows, and every pip on the right is cut in half. The table looks crowded at the top while the bottom third of the screen is empty cloth. The free cells and home piles are small, 44 px.

**8. Premium?** Yes. Crisp cards, soft shadows, good cloth, quiet wooden buttons.

**9. Faults.** One real drawing fault: when a column empties, its dark empty box is painted **over** the right edge of the card beside it, leaving a grey stripe down the card. No errors. Smallest text 20 px in play, 12 px on the intro.

**10. Exciting?** Only at the end, when the cards fly home by themselves. It is the best moment in the game and the player does nothing for it. Before that the clock gives some pressure: the good player has 45 seconds in hand on Normal and is out of time on Expert.

**What is wrong.** It is competent and borrowed. In a roster where each game should be remembered for one thing, this one is remembered as FreeCell.

**The smallest change that would make it great.** Prototype the cascade. Cards stop flying home by themselves. When a card could go, it shimmers; tap any shimmering card and every card that can follow goes with it in one flight, and the flight pays by its length: 1 point for the first card, 2 for the second, up to 6 a card. Now there is a real choice every few seconds, bank two cards to free the column, or hold on and risk being stuck to send fourteen at once. Move the 50 Efficiency points into it. The flight itself should be the show: a card every 60 ms, each landing a note higher, the longest flight printed on the finish. It is right when a good player's best flight is over ten cards and holding back gains them about 30 points over banking at once. As tuning whatever happens: spread the columns into the empty third, write "moves" under 0 / 25, and draw the empty box behind the cards.

**How this was measured.** 24 deals a level, graded by the server code, with the repo's own computer player at three strengths. Played in the browser on every level by the good computer player: a whole round on Normal (192), the first 20 seconds on Easy, Hard and Expert. Not known: how many of Joulz's players already know the rules; if most do not, clarity is lower than I marked it.

### Rally

<img src="pics/rally.jpg" width="260" alt="Rally in play at 390 by 844">

**The best-looking of these seven, and a proper idea underneath. But the aiming it asks for is finer than a thumb, so most of the score comes from just getting the paddle under things.**

Fun **6** · Skill **7** · Clarity **6** · Look **9** · Feel **7** · Overall **6**

*Dealt now:* rallyRev 17 (in the batch, no open rebuild)  
*Signature:* Two balls, two jobs: keep blue alive, and steer gold into a pink pad to arm it, then into a panel to cash it.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 145 (135–155) | 115 (95–128) | 122 (120–135) | 88 (56–108) |
| Good | 180 (160–195) | 155 (140–178) | 155 (140–155) | 133 (83–150) |
| Master | 200 (200–200) | 180 (150–190) | 190 (175–200) | 170 (155–175) |
| Rule: stay under the lowest ball | 120 (105–120) | 120 (120–120) | 150 (135–170) | 155 (150–162) |
| Rule: only the blue ball | 90 (80–105) | 60 (45–70) | 60 (50–70) | 55 (50–65) |
| Rule: good hands, aims at nothing (no idea of the pads) | 140 (130–155) | 135 (110–140) | 135 (120–155) | 120 (71–135) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Half. Paddle, ball, far wall: bat and ball, understood at once. "Attack with gold, keep blue alive" is the best single line of any intro here. But gold first comes after 5 seconds, and nothing says that pink comes before the panels. A first guess is that all four far targets are worth hitting now.

**2. Signature.** There is one: arm on pink, finish on a panel, while the other ball still has to be looked after. It is a small combination play of the kind a real rally has. It deserves to be the whole game and is 60% of the score at most.

**3. Does skill pay?** Moderately. On Normal the beginner scored 115, the good player 155, the master 180 (medians). Good hands that aim at nothing at all scored 135. So knowing what the targets are for is worth 20 points to a good player. What the beginner does not know is that the place on the paddle alone sets the angle.

**4. By heart, or by one rule?** Not by heart: a master's run on another deal scored 20. But "stay under the lowest ball", followed exactly, scored 120 on Normal, more than the beginner, 150 on Hard against the good player's 155, and 155 on Expert against his 133. On the top level a tidy paddle with no plan beats a player with one.

**5. Levels.** Uneven. Good: 180, 155, 155, 133 from Easy to Expert. Beginner: 145, 115, 122, 88. Master: 200, 180, 190, 170. Hard is no harder than Normal, because its second gold ball gives more returns and more lucky pads than it takes away. Ranked plays Normal, so this matters to practice only.

**6. Controls.** Exact. The paddle is under the finger in every one of six gestures, flicks included, and stops cleanly at the wall. The trouble is what is asked. A computer player that puts the paddle within 2 px of its aim scored 175 to 200; with 4 px of error, 135. By the last third the paddle is 40 px wide and a thumb is wider than that.

**7. Reads at a glance?** Yes. Blue and gold balls with long trails, pink and blue walls, big lit targets with their light falling on the floor. The bumpers are nearly the same blue as the ball's glow and can be mistaken for it for a moment. An armed gold ball has only a thin white ring to tell it from a plain one. Smallest text 10 px, in the intro.

**8. Premium?** Yes, the strongest picture of these games: a lit court in perspective, coloured light from each target on the floor, a ring of light at each wall hit. The far targets change places with no fuss. It would sell the app on a store page.

**9. Faults.** The finish board (score, PROVISIONAL SCORE, CONTINUE) covers the whole middle of the court while a ball is still bouncing behind it. Nothing else overlapped or stuck.

**10. Exciting?** It builds: about 2 points in the first 4 seconds, 4 by 12, then 78 by 35 and 121 by 50 in the run I watched, with the paddle shrinking and a second ball in play. The moment is a lit gold ball coming back at a small paddle. A finish should stop the room, and at present it is a flash and a number.

**What is wrong.** The opening 12 seconds are plain bat and ball for almost no points. Then the good part starts, and it needs pixel work, so people will give up aiming and return balls.

**The smallest change that would make it great.** (1) When gold is within a third of the court of the paddle, draw a faint gold line from the paddle to the place on the far wall it will reach from where the finger is now, first bounce included. The paddle's place is the only thing that decides it, so the line is honest. (2) Serve gold with the first ball, not 5 seconds in. (3) Move 20 points from gold returns to finishes: returns 30, finishes 100. (4) Stop the paddle shrinking at 60 px. (5) Make an armed ball burn white with a trail of its own, and freeze the court for a tenth of a second when a finish lands.

**How this was measured.** 20 courts a level, scored by the server code. The three players are mine: they differ in reaction (0.38, 0.23, 0.16 s), in how far out the paddle lands (13, 6, 2.5 px) and in how often they aim. The simple rules use a perfect hand, so a person following them would score less. Not known: how exactly a real thumb can place the paddle, which decides whether aiming is fair. Rounds were watched in the browser on all four levels, Easy and Hard for part of a round only.

### Swapword

<img src="pics/swapword.jpg" width="260" alt="Swapword in play at 390 by 844">

**A good puzzle in handsome dress that somebody else invented. The clever move in it, one swap that fixes two tiles, goes by unnoticed.**

Fun **6** · Skill **7** · Clarity **7** · Look **8** · Feel **7** · Overall **6**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none of its own. Swap letters in a lattice until it reads: this is Waffle.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 170 (83–178) | 73 (65–78) | 28 (19–33) | 23 (14–24) |
| Good | 200 (195–200) | 196 (188–200) | 98 (81–105) | 76 (65–80) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 196 (193–199) |
| Rule: random-swaps | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: swap-non-green | 155 (106–161) | 43 (35–61) | 28 (19–37) | 22 (14–30) |
| Rule: swap-amber | 158 (72–161) | 43 (33–54) | 30 (25–35) | 24 (20–29) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Nearly. Scrambled words and a drag explain themselves. The three colours do not: here gold is right, mint is "in this word, wrong place" and cream is wrong. In most Joulz games mint means done, so a newcomer will read mint as solved.

**2. Signature.** None. Gold, mint and cream in a lattice with a swap budget is a known daily puzzle.

**3. Does skill pay?** Yes. Normal: beginner 73, good 196, master 200. The thing to learn is the double: a tile whose place holds the tile that wants yours.

**4. By heart, or by one rule?** Random swaps scored 0. About 190 of 300 deals differ.

**5. Levels.** Easy and Normal are close for a good player (200 and 196), then Hard is a cliff (98) and Expert lower (76). The good player never finished a Hard board in 24. Normal could ask a little more, Hard a little less.

**6. Controls.** Every drag landed where it was sent, on tiles of about 60 px on Normal and 50 px on Expert. The words a tile belongs to light up as you lift it, which is the best touch in the game.

**7. Reads at a glance?** Large letters, strong colours, nothing under 12 px. The two counters at the top (swaps left, fewest needed) are icons only and take a moment.

**8. Premium?** Yes. Thick tiles on green baize, gold faces with a sheen. The most handsome of the word games.

**9. Faults.** At the finish the "Checking your score" label sits across the last word, just as it turns gold.

**10. Exciting?** Calm until the swaps run short. The run of gold at the end is pleasing but quiet.

**What is wrong.** It is somebody else's puzzle, the colour code fights the rest of the app, and the clever play gets no applause.

**The smallest change that would make it great.** Make the double the signature. Both tiles land with one heavier sound and a spark between them, a chain counter shows doubles in a row, and a double costs no swap. Lower the spare swaps to match, so a good player has to look for them. Then use the app's own colours: mint for right, gold for "belongs in this word".

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### The Storm

<img src="pics/storm.jpg" width="260" alt="The Storm in play at 390 by 844">

**Fair, sharp and instantly clear, and then it makes a beginner sit and watch for two thirds of the round.**

Fun **5** · Skill **8** · Clarity **8** · Look **6** · Feel **8** · Overall **6**

*Dealt now:* stormRev 3 (26 Dec, in the batch, no open rebuild)  
*Signature:* gold lands on the very ground that lightning is about to hit. Good, but it is a dodging game's bonus, not its heart.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 69 (61–72) | 43 (40–49) | 41 (37–42) | 21 (16–25) |
| Good | 163 (152–168) | 128 (107–140) | 96 (90–107) | 56 (42–62) |
| Master | 180 (174–197) | 180 (172–197) | 164 (149–177) | 109 (90–126) |
| Rule: stay where you start | 42 (39–47) | 25 (21–26) | 22 (20–23) | 11 (10–13) |
| Rule: sit in the bottom corner | 47 (40–56) | 27 (26–32) | 24 (21–27) | 12 (11–15) |
| Rule: go round and round the middle | 38 (35–40) | 25 (23–28) | 21 (21–22) | 10 (9–12) |
| Rule: good player who never goes for gold | 93 (90–96) | 81 (70–90) | 75 (67–81) | 40 (28–53) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. A glowing spark, red striped ground, a warning sign on it: get off. Blue corners even mark the safe places. The intro says "drag anywhere to move your spark".

**2. Signature.** Half of one. Cells of gold appear on ground about to be struck, so greed walks you into danger. It is the best part. But take it away and this is any survive-the-patterns game.

**3. Does skill pay?** Yes, a wide, honest spread. Normal: beginner 43, good 128, master 180 (200 on 5 of 24). What a beginner does not know: the warning shows first, so wait on the edge of it with a way out, and plan two cells in one sweep. Gold is worth the risk: the good player who never goes for it scores 81.

**4. By heart, or by one rule?** No. Staying still scores 25, the bottom corner 27, circling 25, a memorised run 25.

**5. Levels.** Real steps: good 163, 128, 96, 56 and master 180, 180, 164, 109. Expert may be too steep: the beginner scores 21 and is in play for 12 seconds of 90.

**6. Controls.** The best in this set. The spark follows a drag from anywhere on the screen, 3 to 6 ticks behind the finger in the test rig, and goes about a third further than the thumb. Quick flicks, two short pulls and hitting the wall and coming back all landed where they should. A tap does nothing, rightly.

**7. Reads at a glance?** Danger, yes: red means red. The gold is the weak spot: a cell is a badge about 25 px across that flickers down to less than half strength, and on Normal many flicker from the moment they appear (see 9). The two lives are two tiny bolts in a corner.

**8. Premium?** Clean rather than rich. The strikes glow well, and then there is a black screen with faint rain behind them. It is the barest-looking game of these ten. Nothing in the picture says which storm you are in, or that it is getting worse.

**9. Faults.** In the picture on the way in, both lives are shown as lost. Out of the third storm the round simply ends, eight seconds early in the one watched, with the score gauge over the spot where you were hit. The gold's "nearly gone" flicker starts with 70 ticks left, but a strike cell on Normal may live only 54, so it is half invisible half of the time for its whole life: src/lib/arcade/storm2.renderer.ts:1250. Otherwise none seen: no overlaps, no small text, a steady 60 frames a second even on the slow test machine.

**10. Exciting?** For the master, very. The strikes do build, and each storm is fiercer than the last. For others, no: two hits and you are out, and you watch a countdown ring over a storm you are not in. On Normal the beginner plays 25 seconds of 90. The good player plays 66.

**What is wrong.** The people who most need practice get the least play. And the boldest thing in the game, slipping out at the last instant, is counted, gets a word on the screen, and earns nothing.

**The smallest change that would make it great.** 1) Out for four seconds, not for the rest of the storm, and the next life starts with one hit, not two. Survived then counts the seconds you were in. 2) New signature, **catch the lightning**: leave a strike in its last fifth of a second and your spark takes its charge. Three charges and the next strike that touches you goes straight through and splits into gold where it lands. A player can then walk into a full-width strike on purpose, and that is the story they will tell. 3) Gold cells half as big again and bright to the end; the closing ring round them already shows the time left. 4) Give each storm its own sky: blue lightning, violet rings, amber walls, with ground under the spark that cracks and glows as it is hit. Prototype 1 and 2 together. The test: the beginner plays at least 60 of the 90 seconds, and catching pays the good player but not the beginner.

**How this was measured.** 24 dealt storms a level, the repo's own Storm computer players replayed through the server's grade, plus four simple rules. Played in Chrome at 390x844 on every level by the good player: a whole round on Normal, the first 15 seconds of Hard, and the first 28 of Easy and of Expert; also 30 seconds of a beginner on Normal; six touch gestures by real touch events. I had read the rules before the first look. Not known: how the drag feels on a phone, or how it plays against others live.

### Wavefront

<img src="pics/wavefront.jpg" width="260" alt="Wavefront in play at 390 by 844">

**A handsome Space Invaders with two good ideas that make no difference to the score. Once you can dodge you get 200, so the top is a row of ties.**

Fun **7** · Skill **5** · Clarity **8** · Look **8** · Feel **7** · Overall **6**

*Dealt now:* wavRev 19 (in the batch, no open rebuild)  
*Signature:* Shoot the leader and its linked wing falls apart; hold for a second, lift, and a heavy blast also throws bolts back.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 99 (73–170) | 65 (42–72) | 43 (39–45) | 28 (17–37) |
| Good | 200 (200–200) | 200 (200–200) | 200 (182–200) | 183 (118–200) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (176–200) |
| Rule: an average player: 0.3 s, one bolt in eight late, 12 px out, no blast, no leaders | 125 (107–166) | 75 (67–111) | 75 (43–85) | 41 (20–58) |
| Rule: sit still in the middle | 8 (7–10) | 9 (8–10) | 9 (8–10) | 8 (7–10) |
| Rule: sweep side to side without looking | 69 (63–75) | 38 (25–42) | 34 (18–37) | 17 (15–18) |
| Rule: good hands, never uses the heavy blast | 199 (197–200) | 198 (179–200) | 160 (128–182) | 92 (60–127) |
| Rule: good hands, ignores the leaders | 200 (200–200) | 200 (200–200) | 200 (183–200) | 179 (121–187) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes, instantly: ships above, you below, shooting by itself. Drag to move. Even a player who does nothing sees it. But the intro says only "Drag to move; firing is automatic". The hold-and-lift blast, which is half the game, is never mentioned. A ring fills round your ship while you hold, and it looks like a shield.

**2. Signature.** Two, both good on paper. Gold leaders are tied by lines to their ships and give them a power (plates, no bolts, faster fire) until they die. And lifting the thumb fires a heavy blast that turns nearby bolts round. Turning a volley back into the fleet is the sort of thing people remember. The rest is Space Invaders and Galaga.

**3. Does skill pay?** Only up to a point, and then it stops dead. On Normal the beginner scored 65, the good player 200 and the master 200. The good player hit the ceiling on 18 deals of 20, the master on all 20, with 30 seconds left. An average player in between (0.3 s to react, one bolt in eight missed) scored 75. So it is a cliff: you can dodge or you can't.

**4. By heart, or by one rule?** Not by heart (38 on another deal) and sitting still scores 9. But on Normal, good hands that ignored the leaders scored 200, and good hands that never fired the heavy blast scored 198. Both signature ideas can be skipped at no cost at the level Ranked plays.

**5. Levels.** They step for the weak and the good: beginner 99, 65, 43, 28; good 200, 200, 200, 183. Only Expert starts to separate good from master, and only there is the blast needed (92 without it against 183). Expert is closer to what Normal should ask of a good player.

**6. Controls.** Exact once your thumb is in the right place: the ship is under the finger in every drag, flick and far touch. But the thumb must go down in the bottom quarter of the screen. A drag begun 60% of the way down did nothing, and so did one begun at 72%. No line or glow says where the control strip is. The blast asks you to lift, which gives up steering for an instant; that is a fair price and a good one.

**7. Reads at a glance?** Yes. Pink ships, red bolts, cyan for everything of yours, gold for leaders. Bolts are thin, about 6 px wide, but have a glow and a slow fall. The letter on a leader (O, A, V, F) is about 12 px and means nothing to anyone who has not read the rules.

**8. Premium?** Very nearly. Crisp ships, a fat light-blue beam, a mothership that fills the top third, a sky that warms up as the waves pass. Early on it is a bare black screen with a few dots, and that is what a new player sees first.

**9. Faults.** A touch that starts above the bottom quarter is thrown away in silence, and the whole drag with it (`src/puzzles/wavefront.tsx:88`). In play nothing overlapped or stuck. Smallest text 10 px, in the intro. The finish card covers the mothership's wreck, which is the one thing you would want to look at.

**10. Exciting?** Yes, on the first few goes. Waves, a gunship, two more waves, then a mothership with a red wall of fire across the screen. The finish with the wreck tumbling past is earned. After that, a good player knows how it ends every time, a minute in.

**What is wrong.** The score pays one thing, ships destroyed, and everyone who survives destroys them all. Nothing measures how well. In Ranked that means two good players will draw at 200 again and again.

**The smallest change that would make it great.** Change what pays. Waves 90 (it is 150 now), wings 50, mothership and gunship 30, speed 30. A wing is paid when its leader dies while at least three of its ships still fly, and those ships then lose power, tumble and can be swept up by one blast: that is the picture people will remember. Speed counts from the second the mothership dies, full at 50 seconds instead of 70, so a master keeps gaining. Take a drag from anywhere on the screen. And say "hold, then lift" in the intro with a picture of a volley being turned back. Prototype the tumbling wing first, on Normal: if going for the leader is not visibly the better choice, the numbers will not save it.

**How this was measured.** 20 deals a level, scored by the server code. The computer players are built on the repo's own pilot for this game, with human delays, misses and aim added. They dodge better than people do, so a real good player will not reach 200 as often as 18 in 20; the order of the results, and that leaders and blast change nothing on Normal, should hold. Real touches at 390x844 on Normal. A good player's round was also watched in the browser on all four levels.

### Crowns

<img src="pics/queens.jpg" width="260" alt="Crowns in play at 390 by 844">

**A first-rate puzzle that a lot of people already play free every morning. Normal is too easy for Ranked and Expert is out of reach.**

Fun **7** · Skill **7** · Clarity **8** · Look **7** · Feel **7** · Overall **6**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none of its own. One crown in every row, column and colour, none touching: this is the Queens puzzle from LinkedIn.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 174 (104–178) | 111 (93–172) | 72 (43–72) | 13 (13–20) |
| Good | 200 (198–200) | 200 (194–200) | 185 (180–189) | 33 (26–39) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 85 (78–91) |
| Rule: any square no crown rules out, back up when stuck | 181 (0–197) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Close to it. A line above the buttons says "1 crown in each row, column and region". That crowns may not touch is not on the play screen, and that is the rule people break.

**2. Signature.** None. Same board, same rule, same crosses. The gold crown on coloured cloth is the nicest version I have seen, but it is a version.

**3. Does skill pay?** On Normal hardly at the top: beginner 111, good 200, master 200. The good player had full marks on most boards. What a beginner does not know: start with the smallest region, and a region lying in two rows shuts both rows to the others.

**4. By heart, or by one rule?** "Put a crown anywhere still allowed and back up when stuck" finished Easy two times in three (181) and one Normal board in five. On Hard and Expert it failed. All 300 Normal deals differed, but only **59 of 300 on Expert**.

**5. Levels.** They step until Expert, then fall off a cliff: the good player goes 200, 200, 185, 33, and even the master scored 85 and never finished. Two crowns a line on a 10 by 10 board needs more than two minutes of reading at the speeds I gave. Those speeds are my estimate, so play three Expert boards yourself before changing it.

**6. Controls.** One tap for a cross, two for a crown. Squares are 50 px on Normal and about 35 px on Expert, where a slip is likely. Every scripted tap was taken. Ruling out squares one tap at a time is slow work on Hard.

**7. Reads at a glance?** Yes. Strong flat colours with dark borders, big crowns. There is a pattern button for people who can't tell the colours.

**8. Premium?** The crowns and the damask wall behind, yes. The board itself is flat.

**9. Faults.** None seen. The lower third of the screen and a good part of the top are empty wall.

**10. Exciting?** The last three crowns often fall in a rush, which is lovely. Nothing marks it.

**What is wrong.** It is the free puzzle of the day, and where it should be better than that, in the feel of placing a crown, it does nothing.

**The smallest change that would make it great.** 1) **The decree**: placing a crown sweeps a shade along its row and column and over its neighbours, for right or wrong alike, so that the chain reaction is seen and the tapping of crosses goes away. That halves the handwork and is the signature: one crown, and half the board bows. 2) Shave the full-marks time on Normal from 40 to 28 seconds. 3) Expert: one crown a line on 10 by 10, or two a line with the clock at 180 seconds. 4) Grow the Expert bank.

**How this was measured.** 20 deals a level, graded by the server code, with computer players I wrote. A crown takes 9, 4.2 or 2 seconds on a 7 by 7 board, longer on a wider one, plus time for each "what if" that the repo's own person-like solver needs on that board. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Cue Ball

<img src="pics/pool.jpg" width="260" alt="Cue Ball in play at 390 by 844">

**The most skilful and one of the best looking of these eight games, and still just pool. The one part meant to reward thinking ahead is handed out for free.**

Fun **7** · Skill **8** · Clarity **6** · Look **8** · Feel **7** · Overall **6**

*Dealt now:* poolRev 9 (the one cue action, 23 Dec)  
*Signature:* none. It is very good pool against a clock; the push-through cue is a fine control, not an idea.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 136 (102–170) | 78 (72–94) | 68 (42–94) | 46 (26–63) |
| Good | 195 (170–200) | 150 (130–200) | 144 (130–170) | 104 (83–124) |
| Master | 200 (200–200) | 200 (190–200) | 200 (190–200) | 200 (185–200) |
| Rule: aim straight at my nearest ball, full power | 68 (57–92) | 26 (16–52) | 32 (12–52) | 22 (1–33) |
| Rule: aim straight at my nearest ball, half power | 34 (24–58) | 6 (1–22) | 1 (1–32) | 20 (1–22) |
| Rule: aim anywhere, full power | 1 (1–1) | 1 (1–1) | 1 (1–1) | 1 (1–1) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Mostly. Everyone knows a pool table, and the line from the white to the ball says "aim". Two things are not clear. Which balls are yours is shown only by a tray of 20 px balls at the bottom; no word or ring on the table says "stripes". And nothing says you must push the cue back through the white. Most phone pool games shoot when you let go. Here letting go does nothing at all, so a newcomer's first shot is likely to be a cue that quietly goes back to rest. The intro says it in one line; the game never does.

**2. Signature.** None. Pulling the cue and pushing it through feels right, and the camera down behind the white is handsome, but a player would describe this game as "pool". The Position points were the chance of an idea and they are too easy to notice: the computer beginner, who never thinks about the next ball, earned them on 91% of its pots on Normal, the good player on 88%, the master on 90%.

**3. Does skill pay?** Yes, more plainly than in any other game here. Normal medians: beginner 78, good 150, master 200. The beginner pots 3.4 balls in 90 seconds, the good player 6.2, the master clears the table and the black in 69 seconds. What a beginner does not know: pick the ball by where the white will finish, and hit it softer.

**4. By heart, or by one rule?** No. A master's shots repeated on another table scored 1. Aiming straight at the nearest ball at full power scored 26, at half power 6, and shooting anywhere 1. There are only 60 table layouts a level (57 turned up in 300 deals), so a keen player will meet one again, but knowing the layout does not pot the ball.

**5. Levels.** Good at the bottom, flat at the top. Good player: 195, 150, 144, 104. Beginner: 136, 78, 68, 46. Master: 200 at all four, so Expert asks the best players for nothing more. Normal to Hard is a step of only 6 points for a good player.

**6. Controls.** The aim is fine enough (0.03° a pixel when slow). Real touches on the running game, slowed far down: a 70 px pull pushed through in half a second, the same in 0.18 seconds, and the same 25 px to the side of the cue each gave one shot at 71 to 75% power, dead on the line aimed. Driving the cue code alone with timed strokes: a 0.18 second flick, a pull past full and an eased-off pull all gave the power they should. But a pull of 80 px pushed gently half way and let go gives no shot, and so does stopping 5 px short of the white. Both are what a careful player does on a soft shot. The grip is only 30 px each side of the cue; outside it a pull turns the aim instead.

**7. Reads at a glance?** The balls do. The pocket you are aiming at often does not: from the low camera, in two of the five aiming pictures the pocket was off the screen, and the only way to see it was a map 88 px wide in the corner. In another the top third was empty dark floor. Spots and stripes are told apart easily on the table.

**8. Premium?** Yes. Real-looking cloth, lit wood, numbered balls that turn as they roll, a camera that lifts with the strike. The room round the table is a flat brown void, and that is the part that looks unfinished.

**9. Faults.** The header shows a score of 1 after a shot that pots nothing, which looks like a bug. The intro still shows a flat table lying sideways that looks nothing like the game you are about to play (`docs/arcade-standard/pool.md` says the demo is waiting to be recorded). Smallest text 20 px in play, 12 px on the intro.

**10. Exciting?** Quietly. The good player potted the black on one table in three, usually with seconds left, and that is a real finish: every pocket lights up gold as the black drops, then a wooden scoreboard swings in with your score on the black ball. Until then each pot pays the same 20, so nothing builds.

**What is wrong.** Nothing is broken. It is a fine game of pool with no reason to choose it over any other, and a scoring part that could have been that reason pays for almost anything.

**The smallest change that would make it great.** Prototype "call the leave". While you aim, the ball you would be left with glows, and a soft patch on the cloth shows where the white must stop to get it: an easy next pot means a cut under 30° with both balls close, not today's 70° from anywhere. Land in the patch and the run goes up by one, shown as a chain of lit balls in the tray; miss and the chain breaks. Move 30 points from the balls to the run (110, 30, 60). On 14 of the same tables that stricter test was met by 12% of the beginner's pots, 8% of the good player's and 35% of the master's, so it separates people where today's does not. Alongside it, as tuning: tilt the camera up until the target pocket is always in the picture, ring your own balls for the first two seconds, and let a push that is let go past half way always finish the stroke.

**How this was measured.** Played in the browser on every level by the good computer player, the clock slowed: the first 25 seconds on Normal and 20 on Easy, Hard and Expert. The master was then watched clearing a whole table on Normal, through the finish (200, in under 55 seconds). 24 tables a level, graded by the server code; the players are this review's own, with their aim error judged off the drawn object-ball line. Three strokes were made with real touches in the browser; the finer ones were run through the game's cue code. Not known: how the 30 px grip feels under a real thumb.

### Roundabout

<img src="pics/letterwheel.jpg" width="260" alt="Roundabout in play at 390 by 844">

**Clean, readable and honest, and you have played it on every phone you have owned. The name promises a turning wheel and nothing turns.**

Fun **6** · Skill **7** · Clarity **9** · Look **7** · Feel **7** · Overall **6**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none of its own. A crossword filled from a letter wheel is Wordscapes.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 81 (72–98) | 37 (28–46) | 24 (23–31) | 25 (19–26) |
| Good | 194 (190–198) | 121 (111–172) | 84 (76–92) | 65 (56–68) |
| Master | 200 (200–200) | 198 (196–200) | 192 (187–193) | 173 (124–178) |
| Rule: random-3 | 33 (19–43) | 9 (0–10) | 8 (0–8) | 0 (0–6) |
| Rule: random-3to5 | 19 (14–33) | 9 (0–10) | 8 (0–8) | 0 (0–6) |
| Rule: sweep-3 | 49 (43–56) | 12 (9–19) | 15 (7–16) | 6 (0–7) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. A wheel of letters under an empty crossword needs no words. The intro picture shows one word being drawn.

**2. Signature.** None. The crossword, the wheel, the swipe and the shuffle button are the standard form. "Tap a slot to see which letters it has" is useful but nobody would describe the game by it.

**3. Does skill pay?** Strongly. On Normal the beginner scored 37, the good player 121 and the master 198 (medians). The unseen skill is to use the crossing letters to pick the next word, and to find the longest words first. But the good player finished only 8 boards of 24, so most decent players will end Normal looking at holes.

**4. By heart, or by one rule?** Neither. Random swipes scored 11. But 300 deals gave only 197 different boards on Normal and 106 on Hard, so a keen player will start to meet old ones.

**5. Levels.** They step: the good player went 194, 121, 84, 65. The step from Easy to Normal is a cliff (finished every time, then one time in three), the later steps are gentle.

**6. Controls.** The swipe drew what it was told on both levels tried. Letter discs are about 75 px on Normal, well over a thumb, and stand clear of each other.

**7. Reads at a glance?** Yes. Smallest text 12 px, large letters, found words in mint. On Expert the crossword squares shrink to about 34 px but still read.

**8. Premium?** Tidy, not rich. The wheel has a compass rim and bevelled discs. The board is flat grey tiles on dark green. Found words change colour and that is all.

**9. Faults.** At the finish the "Checking your score" label lands on top of the two lowest wheel letters. Nothing else overlapped or stuck.

**10. Exciting?** Little. The last empty word with the clock running is tense, but the finish itself is a colour change. There is no moment to tell a friend about.

**What is wrong.** It is a well made copy. Nothing in it is Joulz's. The middle player spends the last 40 seconds stuck, with no new information coming.

**The smallest change that would make it great.** Live up to the name. Deal the crossword from two wheels that share all letters but one. A gate at the top of the wheel shows the letter waiting to join. Pull it in and the wheel spins once, a letter leaves, and the words that need the new letter light up. Turn too soon and the words that need the old letter must wait for a turn back, which costs five seconds. A stuck player always has something to do, and the spin is the moment. Prototype that with the present deals first: remove one letter, keep the words that don't use it for the first wheel.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Ascend

<img src="pics/numhunt.jpg" width="260" alt="Ascend in play at 390 by 844">

**Instantly clear and properly fast, but it is an eye test with a twist you mostly ignore.**

Fun **6** · Skill **7** · Clarity **9** · Look **8** · Feel **7** · Overall **6**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* numbers to tap in order, in rows that slide one place each time the dial runs out.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 65 (57–65) | 49 (38–54) | 33 (24–37) | 33 (26–36) |
| Good | 174 (169–182) | 167 (155–174) | 98 (85–102) | 101 (94–104) |
| Master | 200 (200–200) | 200 (200–200) | 200 (195–200) | 200 (195–200) |
| Rule: tap-random | 57 (41–65) | 33 (22–43) | 16 (12–20) | 13 (10–16) |
| Rule: sweep-screen | 150 (150–150) | 65 (65–76) | 33 (33–37) | 33 (26–33) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. Numbered coins and an arrow pointing up. Gold coins show what is done.

**2. Signature.** The sliding rows. They are well drawn (a lit band with arrows and a countdown) but they only move the coins still to find one place along, so the eye barely has to adjust. Without them this is the number grid used in attention tests.

**3. Does skill pay?** Yes: Normal gives beginner 49, good 167, master 200. But it is the skill of scanning fast. What can be learnt is to look one number ahead while the finger moves.

**4. By heart, or by one rule?** All 300 boards differed. Tapping at random scored 33. Sweeping the whole screen over and over scored 65 on Normal but **150 on Easy**: wrong taps only eat the 20 accuracy points, and a cleared board pays 150 however it was cleared.

**5. Levels.** The good player scored 174, 167, 98, 101. Easy and Normal are almost the same, and Expert is no harder than Hard for the same player. Expert does change the order to highest first, which is a fair trick.

**6. Controls.** Coins are 71 px on Normal and 57 px on Expert: generous. Every tap was taken. A tap during the slide goes to the coin under the finger at that moment.

**7. Reads at a glance?** Very well. Nothing under 12 px. A slid coin passes over its neighbour for a few frames and hides its number.

**8. Premium?** Yes. Engraved coins turn gold, and the finish sends gold rays across the board. One of the best finishes among the puzzles.

**9. Faults.** In the middle of a slide four coins on Expert sat on top of other coins (25, 40, 55 and 78 were covered when the picture was taken).

**10. Exciting?** It is quick, and the clock presses. But every second is like the one before: nothing builds except how much is gold.

**What is wrong.** The twist is decoration. A master and a good player do exactly the same thing at different speeds.

**The smallest change that would make it great.** Turn the slide into the thing you play. Let a row that is wholly gold lock and ring out. Let each row slide at its own beat, faster as the round goes on. Hide the faces of coins in a sliding row while it moves, so that you must have read it first. Then reading ahead beats tapping fast. Also charge a wrong tap 1.5 s on Easy so that sweeping stops paying.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Exact

<img src="pics/target.jpg" width="260" alt="Exact in play at 390 by 844">

**The best dressed arithmetic you will see on a phone, and still arithmetic. People who like sums will love it; nobody else is given a reason to.**

Fun **6** · Skill **8** · Clarity **8** · Look **8** · Feel **7** · Overall **6**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* none of its own. Six numbers and a target is the numbers round from Countdown.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 198 (189–200) | 65 (65–98) | 65 (65–65) | 32 (11–43) |
| Good | 200 (200–200) | 197 (192–199) | 104 (91–104) | 76 (54–87) |
| Master | 200 (200–200) | 200 (200–200) | 189 (187–192) | 121 (113–171) |
| Rule: random-steps | 28 (4–62) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: one-random-chain | 30 (7–54) | 0 (0–0) | 0 (0–2) | 0 (0–0) |
| Rule: multiply-biggest | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. A big glowing number, six gold tiles, four signs. "Par 4" needs explaining.

**2. Signature.** None. Everyone in Britain knows this from television. It does nothing new with it.

**3. Does skill pay?** Very much. Normal: beginner 65, good 197, master 200. The thing to learn is to make a handy factor (25 for 675) instead of adding towards the target.

**4. By heart, or by one rule?** No. Random sums scored 0 on Normal. No board was seen twice.

**5. Levels.** They step, steeply after Normal: the good player scored 200, 197, 104, 76. Even the master finished only three Expert deals in ten inside the clock, so a 200 on Expert is a rare thing. Hard costs the good player the finish on every one of 24 deals, which is too much in one step.

**6. Controls.** Excellent. Tiles are 120 px wide, the signs 80 px, and nothing was missed.

**7. Reads at a glance?** As well as any game here. Used tiles go blue-grey, new ones come up gold.

**8. Premium?** Yes: brushed gold, blue steel, a lit display with a reflection. It feels like an object.

**9. Faults.** "Checking your score" lands across Undo and Clear at the finish. New deals are slow to make: this machine made about one a second on Hard, which a player would feel as a wait.

**10. Exciting?** Only inside your own head. The screen gives no sign you are getting warm, and the last step has no more weight than the first.

**What is wrong.** All the cleverness is private. A good step and a pointless one look the same.

**The smallest change that would make it great.** Ring the factor. When a tile you make divides the target exactly, it glows the target's own green and the display hums. Two such tiles on the board and the display starts to shake; the last press fuses them with a flash. No rule or score changes, a beginner is taught what the master knows, and the last ten seconds have a build. Then ease Hard: full credit for the first target of two, whatever happens to the second.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Circuit Duel

<img src="pics/circuit.jpg" width="260" alt="Circuit Duel in play at 390 by 844">

**A real idea with real planning in it, drawn in thin grey lines on black. Half the masters finish on the same 200.**

Fun **7** · Skill **8** · Clarity **6** · Look **6** · Feel **6** · Overall **7**

*Dealt now:* circuitRev 3 (rebuilt 1 Jan, PR 1081, in the batch)  
*Signature:* split the pulse in two at a crossing, race both halves round and bring them back together to close a loop.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 89 (83–93) | 78 (63–94) | 65 (46–74) | 56 (41–70) |
| Good | 168 (161–174) | 155 (146–163) | 161 (150–166) | 152 (141–157) |
| Master | 200 (190–200) | 200 (188–200) | 200 (189–200) | 190 (174–200) |
| Rule: good player who only keeps the wire going, no loops | 110 (110–110) | 110 (110–110) | 110 (103–110) | 103 (103–110) |
| Rule: good player, smallest loops only | 132 (124–138) | 126 (119–133) | 125 (114–133) | 124 (118–133) |
| Rule: master who never makes a loop | 110 (110–110) | 110 (110–110) | 110 (110–110) | 110 (110–110) |
| Rule: good player who never holds Overdrive | 142 (130–147) | 136 (125–144) | 138 (132–143) | 127 (121–134) |
| Rule: touch nothing | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Half of it. A pulse runs, tiles turn when tapped, and a gold frame marks the tile that comes next: that is clear at once. Loops are not. "Wire the pulse, split it and close loops" means little until you have seen one close, and the small padlock beside a lit tile is not explained.

**2. Signature.** Yes. Turning tiles ahead of a flow is an old idea. One pulse becoming two, both needing wire at the same time and meeting head on, is not. The loop is counted for you before you close it ("Loop 12"), which is a good touch.

**3. Does skill pay?** Yes. Normal: beginner 78, good 155, master 200. A beginner does not know that loops are the score: a good player who only keeps the wire going gets 110, and so does a master. Nor that the size of the loop matters: closing only the smallest gives 126. Nor that Overdrive pays: never holding it costs a good player 19 points. The flaw is the top: 12 masters in 24 scored exactly 200.

**4. By heart, or by one rule?** No. A memorised run scores 4 on another board, touching nothing scores 0, and the simple "keep it going" rule stops dead at 110.

**5. Levels.** Only the beginner feels them: 89, 78, 65, 56. The good player goes 168, 155, 161, 152 and the master 200, 200, 200, 190. Hard is no harder than Normal for anyone who knows the game.

**6. Controls.** Taps are exact: a 20 ms tap, two quick taps on one tile, a tap in the edge column and a sliding tap each turned the right tile, 3 to 5 ticks after the finger. Overdrive under one thumb while the other taps works too. But two thumbs on two tiles at the same moment turned only one. In a game about wiring two ends at once, that is the wrong tap to lose.

**7. Reads at a glance?** The pulse and the frames do. The wires do not: thin grey lines on nearly black tiles, all the same weight, so the board looks like a diagram and finding a route is a strain. Gold crossings stand out well.

**8. Premium?** Not yet. The live pulse and the closing burst are good, and the score panel made of chips is a pleasure. The board itself is dark and flat, with empty black bands above and below it, and it looks the same at 70 seconds as at the start. Wire you have run keeps only a faint tint.

**9. Faults.** The second thumb: the shared arcade stage ignores a new finger while one is down (src/components/puzzles/ArcadeCanvasStage.tsx:864). "Gold" and "Loop 11" are printed on top of each other when a loop takes a gold crossing. The score on screen goes down when a spark is lost (22, 16, 9 in one round), which looks like a mistake. Turning a tile late can leave the spark's red warning on top of the loop number.

**10. Exciting?** Often. Two ends running, one tile short, is a fine panic, and the last ten seconds glow red at the edges. What is missing is a climb: the loop at 60 seconds is the same size and noise as the loop at 20.

**What is wrong.** The mechanic is there. The picture undersells it, the top is capped, and the levels do not press on a good player.

**The smallest change that would make it great.** 1) Wires half as thick again and lighter, with the route the pulse will take drawn brighter for its next six tiles. 2) Every closed loop stays lit: its tiles switch on for the rest of the round, so the board goes from dark to blazing and the last loop is a finale. 3) Take the cap off the top: the loop part should fill at about 130 tiles round, not at today's figure, which a master passes at 108 with time left. 4) Let a second thumb turn a tile. 5) On Hard and Expert make the pulse faster for the good player too: aim for 155, 130, 105. Try 2 first, as it changes how the whole round feels.

**How this was measured.** 24 dealt boards a level, the rebuild's own three computer players replayed through the server's grade, plus its one-trick styles. The rebuild's report was read and checked: its Normal figures (87, 156, 188, and 110 without loops) hold. Played in Chrome at 390x844 on every level, but only Normal properly: a whole round of a good player who never holds Overdrive, score 125, and 30 seconds of a beginner. The tool that plays into the page cannot hold the Overdrive rail, so the usual good player's runs fell apart (all of Normal, 28 seconds of Easy and Expert, 15 of Hard). Those show how each level looks, not how it plays, and are not counted against the game. Eight touch gestures by real touch events. I had read the rules before the first look. Not known: frame rate and thumb comfort on a phone.

### Hover

<img src="pics/hover.jpg" width="260" alt="Hover in play at 390 by 844">

**The best idea of these seven arcade games, with real room to get better. But nobody is told about it, and until you find it your steering is worth no more than drumming your thumbs.**

Fun **7** · Skill **8** · Clarity **5** · Look **8** · Feel **7** · Overall **7**

*Dealt now:* hoverRev 17 (rebuilt 31 Dec, in the batch; its own report is closed PR 1069)  
*Signature:* An engine under each thumb: skip the saucer off lit ledges like a stone, and roll it right over for speed.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 91 (87–95) | 90 (87–93) | 94 (90–98) | 92 (91–95) |
| Good | 164 (159–166) | 155 (137–161) | 162 (154–172) | 168 (154–173) |
| Master | 176 (169–183) | 175 (164–182) | 177 (167–182) | 182 (176–184) |
| Rule: one dab, then nothing | 57 (54–59) | 56 (54–58) | 60 (58–63) | 63 (60–63) |
| Rule: both thumbs held all race | 47 (47–48) | 49 (48–49) | 51 (51–51) | 51 (50–52) |
| Rule: tap both in a steady beat, eyes shut | 86 (82–91) | 88 (87–91) | 92 (89–99) | 90 (85–94) |
| Rule: both thumbs, aim for the gap, quick hands | 101 (99–101) | 103 (99–105) | 107 (103–108) | 100 (96–103) |
| Rule: the repo's beginner | 109 (104–113) | 111 (107–113) | 115 (112–119) | 115 (113–120) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Half. Three lights go green, a saucer flies right, there are gaps to go through. "Hold both sides to climb; let go to fall" is understood at once, and it plays as a Flappy Bird with two thumbs. What I got wrong on a first look: I took the glowing ledges for danger. They are the whole game. The intro's "Skip and roll to the line" is the only hint and means nothing to a newcomer. The screen halves are not marked either.

**2. Signature.** Strong and its own. The saucer is thrown off a lit face if it lands flat, each skip in a chain pays more, and one engine held too long tips it right over for a burst of speed. No other game here feels like it. Keeping a chain going through a tunnel, half of it upside down, is worth showing a friend.

**3. Does skill pay?** Yes at the top, not at the bottom. On Normal the beginner scored 90, the good player 155 and the master 175 (medians). The good player made 37 skips and 13 rolls a race, the beginner 0.65 skips and no rolls. That is the thing to learn. But drumming both thumbs in a steady beat with no looking scored 88, and one dab and then nothing scored 56. A beginner who tries to steer gains 2 points over one who does not look.

**4. By heart, or by one rule?** No. A master's run replayed blind on other courses scored 64. "Both thumbs, aim for the gap", with good hands, scored 103 and never once finished.

**5. Levels.** They do not do their job. Good player: 164, 155, 162, 168 from Easy to Expert. Master: 176, 175, 177, 182. Beginner: 91, 90, 94, 92. Base speed rises with the level and the course hardly lengthens, so the faster ship makes up for the tighter gaps. The rebuild's own table, over other courses, is just as flat (good: 156, 159, 165, 154; its beginner does best on Hard and Expert) and does not remark on it.

**6. Controls.** Exact. Nine gestures, among them a 20 ms dab, two thumbs 60 ms apart, and a touch 2 px from the middle line, were all recorded as meant, 2 to 5 ticks after the finger including the test rig's own delay. A thumb that slides across the middle keeps its first engine, which is right.

**7. Reads at a glance?** Mostly. The ledges are huge and bright. The saucer is small: about 22 px across on a 390 px screen, and when it is tipped over you have to look twice to see which way is up. The walls that kill you glow as strongly down their sides as the ledges you want to touch.

**8. Premium?** Yes. Deep neon brick, a warm exhaust, a ring of light and a ripple at each skip, a gantry with real start lights, a chequered finish with a searchlight. The nebula behind never moves at all, only the stars drift, which quietly takes away from the speed.

**9. Faults.** No errors, nothing overlapping, smallest text 18 px in play. The finish card says "Scoring…" over the saucer's dome and covers most of the finish line. Crashes add up: the good player crashed 7 times a race on Normal and was held still for 0.5 to 1.5 s each time (`HK_HOLD`, `src/lib/arcade/hoverSkim.ts`).

**10. Exciting?** Yes for anyone good enough to be near the line at 80 seconds: 6 good races in 10 finish, most with a few seconds to spare. For a beginner the progress bar stops near 60% every time, so the last ten seconds are about nothing.

**What is wrong.** The learning curve starts with a wall. The beginner's best effort pays the same as noise, the game never says what it is about, and the levels are four names for one difficulty.

**The smallest change that would make it great.** Three numbers and one drawing. (1) Open every course with one long, low, unmissable ledge straight after the lights, with the beat drawn on it: three landing marks a hop apart, so that simply letting go at the start gives a first skip and its burst. (2) Make a first skip pay more than now (12 px a second at present against 24 for the fifth), so that a beginner's two or three lucky ones are felt. (3) Lengthen Hard by about 8% and Expert by about 15%, so that the good player finishes about half the time on Hard and one time in five on Expert, and his score falls with the level. Then dim the glow on the sides of walls so that only what can be skipped off shines.

**How this was measured.** 20 courses a level, graded by the server code. Good and master are the repo's own pilots, which search the real physics one screen ahead; the beginner is mine and uses both thumbs or none, 0.38 s late. I got lower scores for a beginner than the rebuild's report (90 against 109) because its beginner already tips and rolls; with that one I get 111. The good and master figures agree to within about 5 points, except good on Expert (168 here, 154 there), which is the luck of 20 courses. Not known: whether real thumbs can hold the one-press-a-hop beat. Rounds were watched in the browser on all four levels, Easy and Hard for part of a round only.

### Meteor

<img src="pics/snake.jpg" width="260" alt="Meteor in play at 390 by 844">

**The widest gap between a beginner and a master of these seven, and quick, sharp and tense. But the star you are racing for is the smallest, palest thing on a very busy board, and the skim is a secret.**

Fun **7** · Skill **9** · Clarity **6** · Look **6** · Feel **7** · Overall **7**

*Dealt now:* snakeRev 19 (rebuilt 31 Dec, in the batch; its own report is closed PR 1068)  
*Signature:* The skim: brush past a rock or your own tail and the next seven squares go by at double speed.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 78 (69–86) | 39 (29–54) | 37 (24–58) | 38 (25–49) |
| Good | 134 (122–140) | 124 (112–133) | 99 (83–117) | 117 (94–147) |
| Master | 197 (189–200) | 193 (185–200) | 185 (157–195) | 179 (162–197) |
| Rule: good hands, straight to the star, no lanes, wormholes or skims | 109 (98–128) | 111 (97–120) | 81 (65–105) | 119 (103–128) |
| Rule: master's hands, but never skims on purpose | 189 (182–195) | 164 (149–178) | 176 (143–193) | 176 (144–188) |
| Rule: round and round in a square | 1 (1–1) | 1 (1–1) | 1 (1–1) | 1 (1–1) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes for the basics. "Race from star to star. Swipe to turn. Off one edge, on at the other." Anyone who has played Snake is away at once. What is not clear: the pale strips are speed lanes, the black swirls are wormholes in pairs of a colour, and brushing a rock is good for you. Nothing says so.

**2. Signature.** The skim is the right kind of idea: it asks you to go near the thing that kills you. It fires with a flash and a burst of speed and feels like a reward. But the intro is silent on it and the rest (lanes, wormholes, a wrapping board) is a well stocked Snake.

**3. Does skill pay?** Best of these seven. On Normal the beginner scored 39, the good player 124, the master 193 (medians), with hardly any overlap between them. The master without deliberate skims scored 164, so the skim is worth about 29 points to the best. The rebuild's report says 13 to 19 on average; in my runs it is worth more on Normal, but only 9 on Hard and 3 on Expert.

**4. By heart, or by one rule?** No. A learned run on another board scored 1. The plain rule "straight to the star, ignore lanes and wormholes", with good hands, scored 111 against the good player's 124 on Normal, and 119 against 117 on Expert. So for anyone short of a master, the route choice that the board is built around pays almost nothing.

**5. Levels.** Easy to Hard step down properly: the good player 134, 124, 99. Expert does not: 117, higher than Hard, because points fill sooner there (9,500 against 11,000). The beginner's real cliff is from Easy (78) to Normal (39): on Normal it was dead in 23 games of 24, at 34 seconds on average, and then sits out the rest.

**6. Controls.** Sharp. Swipes of 40 px in 0.03 s, crooked swipes and a U turn in one unbroken stroke all registered, and two turns are remembered. A swipe shorter than 24 px does nothing, with no sign that it was seen, which is the one miss a small thumb will make.

**7. Reads at a glance?** Not well enough. The comet's gold head is clear. The ordinary star is pale blue, about 16 px, in a thin ring, on a sky of vivid blue, magenta and teal that is brighter than it is. With rocks, six swirls, lanes and a long tail there are up to 30 things on screen and the one that matters is the faintest.

**8. Premium?** Rich but noisy. The comet and its rainbow tail are lovely, the skim's ring and sparks are good. The pixel rocks look brown and old beside the smooth sky, and the grid, lanes and nebula fight each other.

**9. Faults.** The shield that shows your one save sits on the board's top left squares, so the tail is drawn over it (seen at 20 seconds). A star landing beside a rock has its ring drawn across the rock. The screen shows no count of the star's falling worth apart from the thin ring.

**10. Exciting?** Yes. The speed climbs from 8 ticks a square to 5, the tail closes the board down, gold stars tempt you off the line, and one crash is forgiven, the next is not. The moment to talk about is threading between your own tail and a rock at double speed. It can also end in silence at half time.

**What is wrong.** The eye has to hunt for the target in a game about getting to the target fast. The cleverest move is hidden. And lanes and wormholes cost the player thought without paying a good player for it.

**The smallest change that would make it great.** (1) Star: 28 px, white hot with a beam or a slow pulse of light up and down its row and column, so its place is known without searching; sky dimmed by about 40% and the grid removed. (2) Skim: when the next square would be a skim, the rock's near edge glows gold; the first one in a round shows "SKIM" beside the comet. (3) Lanes at three times the speed instead of two, so the route through a lane is worth learning. (4) Two saves on Normal for the first 20 seconds, one after, so a beginner is still playing at the end. (5) Expert's full mark at 12,000, to put it below Hard.

**How this was measured.** 24 boards a level, scored by the server code, with the repo's three computer players for this game and three simple rules. The repo's own table (beginner 47, steady 109, strong 167 on Normal) agrees in shape; mine ran a little higher for the two better players. Real touches at 390x844 on Normal. Not known: whether a real eye loses the star as often as I think; the computer players always know where it is. Rounds were watched in the browser on all four levels, Easy and Hard for part of a round only.

### Bonk

<img src="pics/whack.jpg" width="260" alt="Bonk in play at 390 by 844">

**Funny, clear and fair, with one good trick. Normal is half empty and never gets frantic, which is the one thing this kind of game must do.**

Fun **7** · Skill **7** · Clarity **8** · Look **7** · Feel **7** · Overall **7**

*Dealt now:* whackRev 8 on Normal, no open rebuild  
*Signature:* the hat on the banner changes, so the gopher you must hit becomes the one you must not.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 107 (103–113) | 13 (0–19) | 11 (0–26) | 0 (0–9) |
| Good | 178 (173–184) | 167 (159–174) | 163 (156–165) | 158 (149–166) |
| Master | 200 (198–200) | 197 (194–200) | 195 (194–199) | 196 (193–198) |
| Rule: tap-all-burrows | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: random-burrows | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: hit-every-pop | 101 (88–107) | 10 (0–23) | 0 (0–1) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. Holes, gophers, a hammer. "Now" with a hat picture is read without thinking. That a wrong hat costs points is learnt the first time.

**2. Signature.** Yes, a small one: Now and Next. Holding your hand back from a red hat because red is two seconds away is a real pleasure.

**3. Does skill pay?** Yes: on Normal the beginner scored 13, the good player 167, the master 197. What can be learnt is to read Next and park the eye on the heads that are about to become right.

**4. By heart, or by one rule?** Hitting everything scored 10 on Normal and hitting holes at random 0. The right thing for a game of restraint. But Easy pays 101 for hitting every gopher. Only 119 of 300 Easy deals differed; on Normal all 300 did.

**5. Levels.** Hardly. The good player scored 178, 167, 163, 158 and the master 200, 197, 195, 196. Bigger fields and more hedgehogs look harder but cost a steady player almost nothing. Only the beginner feels it.

**6. Controls.** A hit anywhere on the gopher counts, and the holes are 110 px wide on Normal. No missed taps.

**7. Reads at a glance?** Yes. Hat colours are far apart and the shapes differ as well.

**8. Premium?** The characters and lights are charming. The field itself is flat green with dark ovals, and with one or two heads up it looks unfinished.

**9. Faults.** None found.

**10. Exciting?** Not enough. I counted the heads up through six rounds a level. On Normal the average is 1.1 at the start and 2.2 in the last ten seconds, never more than three, on a field of twelve. Expert has thirty holes and averages 1.3 rising to 2.7, also never more than three. The end feels like the beginning.

**What is wrong.** There is time to think about every hit. The change of hat, its best idea, happens in an empty field.

**The smallest change that would make it great.** Let the crowd grow: from one head at a time at the start to four by 45 seconds on Normal and five or six on Expert, and put two heads of each colour up in the second before every change. Make the change itself a show: the lights flash to the new colour and every head up swaps or ducks. Then Hard and Expert can shorten how long a head stays (by about 15 and 25 in 100) instead of only adding holes.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Pipeline

<img src="pics/pipes.jpg" width="260" alt="Pipeline in play at 390 by 844">

**The plumbing puzzle done properly, with a real clock you can see. It looks wonderful once the water runs, and for half the round it doesn't.**

Fun **7** · Skill **7** · Clarity **7** · Look **8** · Feel **7** · Overall **7**

*Dealt now:* pipesRev 7 (26 Dec 2026), no open rebuild  
*Signature:* you lay the pipe while the water is chasing you down it.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 168 (163–181) | 82 (65–89) | 66 (64–69) | 66 (62–72) |
| Good | 193 (191–195) | 174 (172–180) | 172 (169–174) | 130 (130–130) |
| Master | 200 (200–200) | 191 (191–195) | 200 (199–200) | 199 (199–200) |
| Rule: open the valve at once, then mend from it outwards | 179 (177–180) | 172 (170–181) | 170 (168–172) | 130 (130–130) |
| Rule: never touch the valve, mend outwards | 183 (182–185) | 174 (171–181) | 171 (170–173) | 130 (130–130) |
| Rule: turn any pipe | 0 (0–6) | 7 (0–11) | 0 (0–3) | 0 (0–2) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Turning pipes, yes. What the red wheel does, and when, no. It trembles at 30 seconds but nothing says that tapping it is an option and a gamble.

**2. Signature.** Yes: water that comes whether you are ready or not, and wet pipes that lock. That turns an old puzzle into a chase. Opening the valve early to win time is a real bet.

**3. Does skill pay?** Yes. Normal: beginner 82, good 174, master 191. What a beginner does not know: work outwards from the valve, use the edges (a pipe there has only one or two ways to face), and open early.

**4. By heart, or by one rule?** Turning pipes at random scored 7. But the bet is worth nothing to most people: on Normal the good computer player scored 174 opening with most of the board mended, 172 opening at once and 174 never touching the valve. Only the master gains by it. Boards come from a bank: 300 deals gave 174 on Normal and 105 on Expert.

**5. Levels.** They step for the good player (193, 174, 172, 130), though Normal and Hard are the same to them. The master does better on Hard (200) than on Normal (191), so Normal's speed target is set tight.

**6. Controls.** Tiles are 64 px on Normal and 55 px on Expert. But the right half turns one way and the left half the other, so the real target is 27 to 32 px wide and nothing on the tile shows it. Half of a player's first taps will turn the wrong way.

**7. Reads at a glance?** Yes. Steel pipes on dark tiles, a red valve. Dead ends are round grilles and take a moment.

**8. Premium?** Yes. The steel is good and the running water, bright and moving, is the best effect among the puzzles.

**9. Faults.** None seen. The repo's own scripted player for this game never opens the valve and scores 0 on every board, so it has not been measuring anything since the rules changed.

**10. Exciting?** From 35 seconds, yes, and very. Before that it is a quiet puzzle with no water in sight, and a quick player can finish without ever seeing the chase.

**What is wrong.** The signature arrives too late, and the bet it offers doesn't pay.

**The smallest change that would make it great.** 1) Water comes at 20 seconds on Normal, at a slower pace (2 s a pipe) that quickens every ten pipes. 2) Make opening by hand worth it: every second the valve is opened early adds a point. 3) When you join a pipe less than a second before the water reaches it, show it: a burst of spray, a ring, a count of saves. 4) One tap always turns clockwise; a swipe turns it back.

**How this was measured.** 20 deals a level with computer players I wrote for the current rules (2.6, 1.4 and 0.8 seconds a pipe), graded by the server code. They always know which way a pipe should face, so they measure pace and the bet, not the working out. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Counterweight

<img src="pics/balance.jpg" width="260" alt="Counterweight in play at 390 by 844">

**A handsome, original puzzle. It thinks well but it is silent when it should groan, and it falls off a cliff after Normal.**

Fun **7** · Skill **8** · Clarity **7** · Look **8** · Feel **7** · Overall **7**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* one tray of weights to share between scales that all have to balance at once.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 200 (195–200) | 61 (30–61) | 0 (0–0) | 0 (0–0) |
| Good | 200 (200–200) | 193 (190–196) | 186 (176–190) | 80 (40–174) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (200–200) |
| Rule: place-once | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: random-40 | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Nearly. Tilted beams and a tray of weights say "make it level". That weight times distance is what counts is shown by numbers on the pegs, which most people will need one failed try to understand.

**2. Signature.** Yes. The shared tray: the set that balances scale A may leave B impossible. That is a proper idea and it is its own.

**3. Does skill pay?** Yes. Normal: beginner 61, good 193, master 200. What a beginner does not know: work out the turning force still missing on both beams first, then see which weight only one of them can use.

**4. By heart, or by one rule?** Hanging weights at random scored 0. Every deal looked at was different.

**5. Levels.** Easy is no test (beginner 200). Normal is right. Hard keeps the good player at 186 but the beginner falls to 0, and Expert drops the good player to 80 by hiding the numbers. The steps are real but the beginner gets nothing at all from Hard: no part score until a whole scale balances.

**6. Controls.** Tap a weight, tap a peg. Every tap was taken. Targets are 46 px on Normal, but on Expert 30 of 38 are under 44 px (the smallest 36), side by side with pegs that count for a different amount.

**7. Reads at a glance?** Good: silver weights are fixed, mint are yours, the bar above each beam shows the two sides. Two beams on Normal sit comfortably, three on Expert are tight.

**8. Premium?** Yes. Brass and timber against a sunset, chains that hang true. One of the best looking puzzles.

**9. Faults.** When a beam tips fully, the weight on the outer left peg swings past the edge of the screen and is cut off (see the picture: the mint 8). On Expert the "Checking your score" label lands on a weight.

**10. Exciting?** Quietly. The moment both beams level together is lovely and needs more sound and light than it gets.

**What is wrong.** All the drama a balance has in real life, the creak, the slow settle, the hold of breath, is missing. And the good player's best trick, seeing the missing force, is arithmetic done in the head with no help from the picture.

**The smallest change that would make it great.** 1) Inset the beams by 14 px so nothing is cut. 2) Give the beam weight: it overshoots and settles, the creak rises as it nears level, and it locks with a clunk and a wash of gold. 3) When the first beam levels, dim it and bring the camera to the other. 4) On Hard, pay part credit by how near each beam is, so that a beginner's work shows.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Strikeout

<img src="pics/strikeout.jpg" width="260" alt="Strikeout in play at 390 by 844">

**The best of the word games. Real choices on every tap. It needs a bigger reward for the brave guess and wider keys.**

Fun **7** · Skill **8** · Clarity **8** · Look **7** · Feel **7** · Overall **7**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* five hidden words, one shared row of strikes, and one letter you may throw at all five at once.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 180 (173–186) | 78 (65–87) | 42 (35–52) | 26 (16–31) |
| Good | 200 (198–200) | 190 (184–194) | 158 (111–168) | 82 (65–88) |
| Master | 200 (198–200) | 198 (196–198) | 190 (186–194) | 187 (177–195) |
| Rule: alphabet | 33 (26–35) | 21 (13–22) | 15 (13–22) | 17 (13–19) |
| Rule: frequency-order | 52 (43–72) | 22 (20–22) | 22 (19–22) | 21 (17–22) |
| Rule: random-letters | 20 (13–20) | 17 (13–20) | 17 (11–21) | 13 (9–15) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Mostly. Five rows with gaps and a keyboard say hangman. "Share a letter" and the row of dots for strikes need one try each to understand.

**2. Signature.** Five words sharing one pool of strikes, and the single Share. Choosing when to spend the Share is a real decision. It is close to a game of its own.

**3. Does skill pay?** Yes, cleanly. Normal: beginner 78, good 190, master 198. What a beginner does not know: letters are shown in every place they occur, so common endings (ING, ED, MENT) open a word for one tap, and the Share is worth most after the vowels are known.

**4. By heart, or by one rule?** Tapping common letters blindly scored 21 on Normal. 300 deals gave about 200 different boards, each of five words, so the words repeat only slowly.

**5. Levels.** They step well: the good player scored 200, 190, 158, 82. Expert shows only the first letter of each word, allows two vowels a word instead of three, and has 70 seconds.

**6. Controls.** Every scripted tap was taken. But the keys are 36 px wide on a 390 px phone, and 23 of 30 tappable things are under 44 px. A wrong key is a strike, so here a fat thumb costs points.

**7. Reads at a glance?** Yes. The chosen row is outlined, used letters are crossed out, known words are mint. Smallest text 11 px.

**8. Premium?** Good tiles with depth on a plain navy ground. Nothing moves except the tiles. The strikes are small grey dots round a number 12: the danger is the least dressed thing on the screen. The three dots beside each word are the vowels left for it, which nothing on the screen says.

**9. Faults.** At the finish "Checking your score" covers the bottom row of keys. Harmless, but it looks like an accident.

**10. Exciting?** It rises, because strikes are shared and the last word is often the hardest. The brave Solve is the moment, and today it gets a colour change.

**What is wrong.** The danger is quiet and the best move in the game is not celebrated.

**The smallest change that would make it great.** 1) Draw the strikes as something that breaks, one a strike, big enough to fear. 2) A Solve with three or more letters hidden gives one strike back, with its own burst and sound. (The December decision dropped extra points for early solves; this pays in strikes, not points.) 3) Widen the keys to fill the full width with 3 px gaps (about 38 px) and accept the nearest key on a near miss only when it is not already used.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, with half a round each on Easy and Hard.

### Breaker

<img src="pics/breaker.jpg" width="260" alt="Breaker in play at 390 by 844">

**The best-looking brick breaker I could ask for, with a clever twist that is worth 66 points and is never taught. Without it, it is Breakout.**

Fun **7** · Skill **8** · Clarity **7** · Look **8** · Feel **8** · Overall **7**

*Dealt now:* brkRev 17 (in the batch, no open rebuild)  
*Signature:* Stand still for 0.6 s before the ball lands and it goes back charged, straight through five bricks.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 136 (125–142) | 91 (81–111) | 61 (43–75) | 19 (15–27) |
| Good | 158 (151–193) | 155 (150–157) | 149 (145–151) | 144 (140–147) |
| Master | 196 (188–200) | 184 (158–193) | 157 (152–187) | 154 (146–156) |
| Rule: stay dead centre under the ball | 22 (17–25) | 23 (19–27) | 27 (23–30) | 28 (26–30) |
| Rule: stay under the ball, a little off centre | 85 (69–91) | 64 (43–70) | 42 (37–47) | 12 (11–17) |
| Rule: launch and never move | 22 (17–25) | 23 (19–27) | 27 (23–30) | 28 (26–30) |
| Rule: good hands, never stands still (no charge) | 110 (99–119) | 89 (75–97) | 71 (59–76) | 51 (43–62) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** The basic game, yes, in two: a wall, a ball, a paddle. Everyone alive knows it. The twist, no. The intro says "Clear the wall before time is up. Drag the paddle; tap to launch." The only trace of charging is a score chip that says "Charged hits 60". The word CHARGED does float up the court, but only after you have done it. My first guess was that the paddle turning gold meant I had picked something up.

**2. Signature.** Real, and a good one: it turns the oldest habit in the genre (keep twitching) against you. Get under the ball early, be still, and a gold ball drills through the wall. The end game adds a second trick: with three bricks left a still paddle catches the ball and lets you aim. Few players will find either by themselves.

**3. Does skill pay?** Yes. On Normal the beginner scored 91, the good player 155, the master 184 (medians). The same good player with a paddle that never rests scored 89, no better than the beginner. So the stand is worth 66 points, and the beginner does not know it exists.

**4. By heart, or by one rule?** No. Parked dead centre under the ball scored 23, because the ball then goes straight up and down for ever. A little off centre scored 64. A master's run replayed on another wall scored 43.

**5. Levels.** They ask for more, mostly of the weak. Beginner: 136, 91, 61, 19 from Easy to Expert. Good: 158, 155, 149, 144. Master: 196, 184, 157, 154. On Hard and Expert the good player and the master are only 8 to 10 points apart, because almost nobody clears the wall and the last 40 points are out of reach for both.

**6. Controls.** The paddle goes exactly where the finger is, in all seven gestures tried. One compromise: a finger put down away from the paddle and held waits about 0.15 s before the paddle comes, because the game is deciding whether it was a tap. A tap never moves the paddle. A tap made before the clock started did nothing, and the ball later launched itself.

**7. Reads at a glance?** Yes. Ball, paddle and wall are the brightest things on the screen, and the paddle and ball turn gold when charged. The ball is about 14 px across, small but with a strong tail. Brick markings (shutters, glass, gold) are clear once learned. Smallest text in play 20 px; 10 px once, in the intro.

**8. Premium?** Yes. Glass and metal bricks, a neon court in perspective, a light pool under the paddle, rows of bricks that slide. The middle half of the screen is empty for most of the round, which makes it calmer than it should be.

**9. Faults.** The finish card sits over the last bricks and its "PROVISIONAL SCORE" plate covers part of the wall the player just failed to clear. Nothing else overlapped or broke.

**10. Exciting?** It rises, then stalls. In one typical master run the score went from 149 to 153 between 65 and 75 seconds while the last bricks were hunted. When the last launch comes it is the best moment in the game: everything stops, you aim, you fire. But it needs three or fewer bricks left and then five seconds of nothing.

**What is wrong.** The idea that makes it Joulz's own is a secret, so most players will play an old game beautifully drawn. And the clear, which is what the whole round points at, came for the good player 2 times in 24.

**The smallest change that would make it great.** (1) Teach by doing: the first ball of every round floats down slowly to the paddle with "hold still" under it, and the first charged shot goes through five bricks. (2) Draw the stand: the paddle fills with gold from both ends over the 0.6 s, with a rising note and a click when it is full; today it is two small lights. (3) Last launch at five bricks left instead of three, after two seconds without a hit instead of five. (4) On Hard and Expert pay the clear in halves, 10 points for five or fewer bricks left and 10 for none, so that a master pulls away again.

**How this was measured.** 24 walls a level through the server's own scoring, with the repo's charging computer player at three strengths and four simple rules of mine. Real touches at 390x844 on Normal. The repo's own table says the same about never standing still. Not known: whether a real thumb can stay within the 2 px that counts as still. A good player's round was also watched in the browser on all four levels.

### Coral Pop

<img src="pics/bubble.jpg" width="260" alt="Coral Pop in play at 390 by 844">

**The best-looking game of these ten and the clearest. But the best play is over in 28 seconds, and a master beats a good player by nine points.**

Fun **7** · Skill **6** · Clarity **9** · Look **9** · Feel **7** · Overall **7**

*Dealt now:* bubbleRev 16 (coral roots, Stage 1, 22 Dec)  
*Signature:* the reef hangs from three coral roots; cut a root and everything under it falls.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 131 (95–162) | 39 (14–77) | 34 (16–62) | 17 (10–26) |
| Good | 194 (189–198) | 184 (180–187) | 182 (162–186) | 91 (33–173) |
| Master | 198 (195–200) | 193 (189–197) | 191 (187–195) | 188 (180–193) |
| Rule: straight up, one a second | 1 (1–3) | 1 (1–1) | 1 (1–1) | 1 (1–1) |
| Rule: always the straight shot that clears the most now, one a second | 195 (147–198) | 110 (41–183) | 101 (48–190) | 76 (38–183) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. A loaded bubble, a reef of the same colours above it, and the moment you drag, a dotted path with the bubbles it will pop ringed in white. Nothing needs reading. That the roots can be cut is the one thing to find out, and finding it out is a pleasure.

**2. Signature.** Yes, and you can see it: three twisted red roots with the reef hanging from them. Falling clusters are old in this kind of game. Cutting away a third of the board by reaching its root is a better picture of the same idea. It is underpaid: a bubble in a fall of fifteen is worth no more than one popped by hand.

**3. Does skill pay?** At the bottom, hugely; at the top, hardly. Normal: beginner 39, good 184, master 193. A beginner does not know to shoot for what holds the most, to swap the two bubbles, or to come in off a wall. Once a player does, the scores bunch: the middle half of good players land between 180 and 187. The master clears the reef in 28 seconds and the good player in about 64, and the game pays nothing for that.

**4. By heart, or by one rule?** No on Normal: "the straight shot that clears most, once a second" scores 110, though it ranges from 16 to 199. On Easy that same rule (195) is as good as the good player. A memorised run scores 7.

**5. Levels.** Beginner 131, 39, 34, 17; good 194, 184, 182, 91; master 198, 193, 191, 188. Normal to Hard changes nothing for anybody. Expert then halves the good player, and its range is wide (the middle half runs from 33 to 173), which is as much luck of the colours as skill.

**6. Controls.** Good. A straight drag fired at 90 degrees exactly, a flick fired, two shots 200 ms apart both fired, and a tap on the gun swapped. One real trap: aim, change your mind, and bring the thumb back to the gun, and it swaps your bubbles when you asked for nothing. The speed of the shot depends on how far you drag, which nobody will guess.

**7. Reads at a glance?** The best of the ten. Each kind has a colour and a creature, the danger rope is red, and the loaded bubble is the biggest thing on the screen. The chests are orange among yellow and red, and could be lost in a hurry.

**8. Premium?** Yes: light shafts, coral, brass gun, chests that sink into the sand and a treasure chest that opens on your score. This is the standard for the rest.

**9. Faults.** Three grey sockets sit beside the gun for specials that no longer exist. They look like buttons and do nothing. The demo before the round shows an old version, with a full ceiling of bubbles and no roots at all: the one thing the game is about is not shown. A few bubbles hanging low on one root can leave a dull tail: in the round watched the score stood at 176 for ten seconds and more with four or five bubbles left.

**10. Exciting?** At the big falls, yes. But the round runs downhill. The reef is fullest and the danger nearest at the start, and a good player ends it mopping up the last handful in open water, far from the rope.

**What is wrong.** Everybody who can play gets 180 or more, and nobody is ever in trouble near the end.

**The smallest change that would make it great.** 1) Falls pay by size: popped bubbles count 1, bubbles that fall 2, and a fall of twelve or more 3, with the water shaking and the chests ringing as it lands. The bubble part fills at a level only a master's falls reach. 2) When the reef is gone with time left, a second, smaller one drops in close to the rope: the last 30 points live there. 3) Take off the three dead sockets, and put the swap arrows in their place, large. 4) A new demo that cuts a root. 5) Hard: two root links more, so it stops being Normal again. Aim for beginner 50, good 135, master 185 on Normal.

**How this was measured.** 24 dealt reefs a level, three computer players that plan one or more shots ahead with a shaky hand, replayed through the server's grade, plus two blind rules. Played in Chrome at 390x844 on every level by the good player: a whole round on Normal, the first 15 seconds of Hard, and the first 28 of Easy and of Expert; also 30 seconds of a beginner on Normal, and three pictures with the thumb held down; seven touch gestures by real touch events. I had read the rules before the first look. Not known: how the drag feels on glass, and the sound.

### Downhill

<img src="pics/downhill.jpg" width="260" alt="Downhill in play at 390 by 844">

**The best of my eight. It looks superb, it turns like skiing and it cannot be faked. But the first ten seconds are dull, a newcomer never sees the finish, and the four levels are one level.**

Fun **7** · Skill **8** · Clarity **6** · Look **9** · Feel **8** · Overall **7**

*Dealt now:* downhillRev 5 (rebuilt 31 Dec, in the batch; its own report is closed PR 1071)  
*Signature:* Lean into the gate and knock the pole flat: the closer you cut it, the faster you come out.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 112 (108–114) | 125 (120–127) | 129 (120–132) | 130 (124–136) |
| Good | 175 (170–176) | 169 (165–172) | 174 (168–177) | 176 (171–182) |
| Master | 193 (192–195) | 192 (182–195) | 191 (184–192) | 188 (186–192) |
| Rule: never touch it | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |
| Rule: push in rhythm, never steer | 89 (89–92) | 86 (82–92) | 85 (82–88) | 90 (88–93) |
| Rule: push, then point at the next gate | 113 (112–115) | 110 (102–113) | 107 (103–113) | 112 (110–114) |
| Rule: push, then point at the next gate, tucked all the way | 81 (76–87) | 79 (69–92) | 74 (70–81) | 87 (70–93) |

Middle score of 16 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Half. Skiers, gates, a slope: nobody needs telling where to go. But nothing happens until you push, and nothing on the screen says so. With nobody touching it the five others ski off and your man stands there, with no hint at 8 seconds. "Flick down to push" is on the intro only, and a downward flick to go forward is not what anyone would try first.

**2. Signature.** Two, and the better one is hidden. The push off the start in rhythm is used for the first few seconds and after a fall: the good computer player lands 3 full pushes a run. Leaning into a gate so the pole goes flat is what a player would talk about, it gives speed, and the picture of it is the best in the game. The game never tells you that it pays.

**3. Does skill pay?** Yes, and cleanly. Normal medians: beginner 125, good 169, master 192, and the three hardly overlap. The beginner skids 14 times a run, asking for more edge than the skis have; the good player almost never does. That is the lesson: start the turn early and smaller.

**4. By heart, or by one rule?** No. Pushing in rhythm and never steering scores 86. Pushing and always pointing at the next gate scores 110, and tucking all the way as well makes it worse, 79. A master's run repeated on another mountain scores 95. The only complaint is that not steering at all still earns 86, two thirds of what the beginner gets for trying.

**5. Levels.** They do not do their job. The good player scores 175, 169, 174 and 176 from Easy to Expert, the master 193, 192, 191, 188, and the beginner goes **up**: 112, 125, 129, 130. A harder level does look harder, three gates in the first 20 seconds on Easy and nine on Hard in the runs I watched, but it is also steeper, and steeper means faster: on Expert the good player misses four gates a run and still scores more than on Normal. Easy is the worst place for a beginner to play.

**6. Controls.** Good, with one snag and one question. Real touches on the running game: a push, two quick pushes, a slow drop into a tuck while steering, and a slide right then back left were all recorded as meant, the lean following the finger pixel by pixel, 88 px for a full lean. But a push that is 30 px crooked also leans him a third of the way over, and thumbs do push crooked. And a 70 px slide that began 8 px from the left edge of the screen was not recorded. I tried that once and found no rule in the code that would ignore it, so he may have been lying in the snow at the time; it is worth trying on a phone.

**7. Reads at a glance?** Yes. Your gold cape is large and always in the lower middle, gates are bright, red or blue with a coloured line on the snow. The strip of gates at the top is small and unlabelled, but it shows the missed one clearly. Your place among the six appears only for a moment at each split, in 14 px type ("5 of 6"), which is odd in a race.

**8. Premium?** Yes, with Apex and Slipstream the best-looking here: corduroy snow, long shadows, spray off the edges, a village and a crowd, capes flying. The one cheap part is the mountain at the back, a flat blue camouflage pattern that fills the top fifth of the picture.

**9. Faults.** One clear one: at each split the big clock on the banner over the piste ("1:10.53 +12.38") passes behind the strip of gates at the top, and, on Expert, behind the small time box as well, so two lines of figures sit on top of each other, though the same time is already in the box. No errors. Smallest text 14 px in play, 12 px on the intro. The score is 4 after eight seconds and 20 after twenty, because the start is a long flat walk before the first gate.

**10. Exciting?** The middle is: others to chase, a fall always close. The finish is well staged, a red arch, a crowd, your score on a frozen gate, but it is for good players only. Even they lose: in the run I watched, a good run with one missed gate for 161 points came 5th of 6. The good player gets home on every mountain with about 11 seconds in hand. The beginner gets home on none, and runs out of time five sixths of the way down, in sight of nothing.

**What is wrong.** Small things in a good game: a slow opening, a silent best move, your place hardly shown, and a finish line that the people who most need a reward never reach.

**The rebuild's own claims.** I checked them. 200 on every dealt mountain: true on Normal, 60 of 60 through the server. Master and good player always or nearly always home, beginner never: true here too. Time to spare for the good player: it says 9 seconds, I get 11. It also prints, without a word about it, that the beginner gets **further** as the levels rise (75, 83, 87, 89% of the way). That is true and it is a fault, not a footnote.

**The smallest change that would make it great.** Numbers, four of them, and two drawings. (1) Cut the run to the first gate by half, so there is a turn to make within five seconds. (2) Make the mountain 1,050 m on Easy and 1,200 m on Normal, leave Hard at 1,400 m, and take Expert up to 1,550 m. The beginner gets about 1,110 m down Easy and 1,200 m down Normal today, so he would finish the first and reach the line on about half the second, and Expert becomes the long one. (3) Double the speed a flattened pole gives, from 0.55 to about 1.1 m a second, and have the number jump beside the pole. (4) Show the place, 1st to 6th, large, all the time, in the top corner, and slow the five others until a good run comes 2nd or 3rd. (5) Until the first push, show a thumb flicking down on the snow in front of him. (6) Paint a real mountain. And ignore sideways movement while a push is under way.

**How this was measured.** 16 mountains a level (and 20 on Normal to check), graded by the server code. The skiers are the rebuild's own three, which see only what the screen shows; the one-rule skiers are this review's own. Played in the browser on every level by the good skier, the clock slowed: a whole run and its finish on Normal, the first 20 seconds on Easy and Hard, 30 on Expert. Not known: how the lean and the flick feel under a real thumb.

### The Divide

<img src="pics/divide.jpg" width="260" alt="The Divide in play at 390 by 844">

**The best idea of these ten, and the fire running up your own wire is real fear. It is over far too soon.**

Fun **8** · Skill **8** · Clarity **7** · Look **7** · Feel **8** · Overall **7**

*Dealt now:* divideRev 3 (rebuilt 1 Jan, PR 1083, in the batch)  
*Signature:* cage a spark in a small pocket and your next swipe is lightning, straight across the board.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 167 (111–190) | 49 (26–79) | 20 (4–43) | 35 (10–55) |
| Good | 180 (170–190) | 165 (140–185) | 158 (90–173) | 89 (47–121) |
| Master | 195 (180–200) | 190 (172–195) | 185 (169–190) | 169 (159–180) |
| Rule: small square bites, never look at the sparks | 30 (10–35) | 10 (1–20) | 1 (1–1) | 1 (1–1) |
| Rule: big square bites, never look at the sparks | 33 (17–50) | 10 (1–25) | 1 (1–7) | 1 (1–1) |
| Rule: style: uncaged | 168 (160–170) | 123 (94–156) | 87 (69–105) | 63 (55–78) |
| Rule: style: shaver | 91 (79–130) | 72 (58–81) | 60 (45–71) | 35 (28–47) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Mostly. "Swipe to go" sits over your spark and "0% / 75%" is at the top. Swipe and you draw a wire; get home and it fills with a big "13%". What a beginner does not see coming is the fire: the first time a red spark touches the wire, the life goes and it is not plain why.

**2. Signature.** Yes, and it is the game's own. Cutting land is an old idea. Caging a spark for a bolt of lightning, and racing the fire along your own wire, are not.

**3. Does skill pay?** Yes, greatly. Normal: beginner 49, good 165, master 190. What a beginner does not know: small pockets with a spark in them are worth more than empty land, and one big cut pays four times as much as half of it. A master who never cages scores 123, so the signature is the skill. But single rounds swing hugely: the good player went from 45 to 200 on the same level. One match of this game would not settle who is better.

**4. By heart, or by one rule?** No. Blind square bites score 10, shaving thin strips 72, a memorised run 18.

**5. Levels.** The beginner goes 167, 49, 20, 35, the good player 180, 165, 158, 89, the master 195, 190, 185, 169. The step from Easy to Normal is a cliff for a beginner. In the Expert round watched, the good player was out in 13 seconds with 1 point.

**6. Controls.** Every swipe landed as meant: a 20 px flick, a corner in one stroke, a crooked swipe, two swipes 80 ms apart, and one from the bottom edge, each 5 to 11 ticks after the finger touched (it has to travel first). A swipe at 45 degrees has to guess, and it guessed right.

**7. Reads at a glance?** Well. You are white-gold, danger is red or violet, yours is teal. With six sparks, a patrol, blocks and gold it is a lot on a small board, and the words are crowded (see 9).

**8. Premium?** Good: a neon board with land that fills in tile by tile, and a fine crackling loss. It is flatter than Vertigo or Gemstone. The land you win is one dull teal grid, when it should feel like a prize.

**9. Faults.** Words land on words. "Patrol" is printed over "Swipe to go" if you wait ten seconds. "Caged!" is printed over "beat the fire", and both over the gold and near the percentage. The dashed aim line can run under a spark and vanish. The score box covers the middle of the board you have just won.

**10. Exciting?** The most exciting of the ten, second by second. Running home with the fire four cells behind is a moment to talk about. But the round is not shaped: a master wins in about 19 seconds, a good player wins or is out in 26, a beginner is out in 36, of a 75-second clock. Nobody meets a last ten seconds.

**What is wrong.** It spends itself at once. One lucky corner cut in the first ten seconds pays 50 points. Three touches, the first usually not understood, end the round for 15 beginners in 20 before they have caged anything on purpose.

**The smallest change that would make it great.** 1) First wire of the round is fireproof: it lights, burns slowly and shows what fire is, but costs no life. 2) Start the sparks at 60 % of today's speed on Normal and reach today's by 40 % of the board. 3) Clearing the board before the buzzer opens a second, harder one for the last 30 points, so a master plays the whole 75 seconds and the tension has a top. 4) A caged spark becomes a small lamp in your land and lights the tiles round it: your skill is then on show, and the land looks won. 5) One word on the screen at a time. Try 1 and 2 first, as they are only numbers.

**How this was measured.** 24 dealt boards a level, the rebuild's own three computer players replayed through the server's grade, plus two blind rules and the rebuild's own two one-trick styles. The rebuild's report was read and checked: its averages on Normal (78, 142, 186) came out here as 80, 158, 185 over 20 more runs, and caging is worth what it claims. It doesn't mention how short the rounds are. Played in Chrome at 390x844 on every level: on Normal whole rounds of the good player and the master and 30 seconds of a beginner; the good player's first 15 seconds of Hard and first 28 of Easy and Expert; eight touch gestures by real touch events. I had read the rules before the first look. Not known: how swiping feels on a phone.

### Gridlock

<img src="pics/unblock.jpg" width="260" alt="Gridlock in play at 390 by 844">

**The best of the pure logic puzzles. A familiar car park made new by one rule, and a pleasure to push about.**

Fun **7** · Skill **8** · Clarity **8** · Look **8** · Feel **8** · Overall **7**

*Dealt now:* the batch's deal, no open rebuild  
*Signature:* two or three cars that must all sit at their own gates at the same moment.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 114 (87–169) | 65 (54–78) | 52 (39–61) | 45 (35–54) |
| Good | 200 (195–200) | 200 (196–200) | 183 (177–185) | 174 (96–178) |
| Master | 200 (200–200) | 200 (200–200) | 200 (200–200) | 200 (200–200) |
| Rule: random-1.5/s | 52 (26–81) | 19 (9–28) | 0 (0–12) | 6 (0–19) |
| Rule: random-3/s | 81 (16–150) | 39 (22–54) | 12 (0–33) | 6 (0–25) |

Middle score of 24 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. Glowing cars, gates striped in the same colours, traffic in the way. That they must all be there at once is learnt when the first car reaches its gate and nothing happens.

**2. Signature.** Yes. Everyone knows the car park puzzle; here the first car you free becomes an obstacle for the second. Pulling a car back off its gate to let the other through is the moment.

**3. Does skill pay?** Yes. Normal: beginner 65, good 200, master 200. Good and master can't be told apart on Normal, where the good player already reaches full marks: it is generous. On Hard it is 183 against 200.

**4. By heart, or by one rule?** Random pushes scored 19 to 39 on Normal. But boards repeat: 300 deals gave 172 on Normal and only **50 on Expert**, each with one best answer, so a keen player can learn Expert.

**5. Levels.** Each step adds something real: a second car, a lorry, a third car. The good player scored 200, 200, 183, 174.

**6. Controls.** Drags followed the finger and stopped where the car must stop. Cars are two squares or more, so nothing is fiddly, even on Expert where a square is about 42 px.

**7. Reads at a glance?** Yes. Only the cars that matter glow. The gates are small for what they are: a striped bar at the edge.

**8. Premium?** Yes. Well painted cars with shadows on tarmac.

**9. Faults.** None seen.

**10. Exciting?** It tightens nicely: near the end you can see it is two moves away. Then it just stops.

**What is wrong.** Little. Too easy on Normal for a rated match between good players, too few boards on Expert, and a flat ending.

**The smallest change that would make it great.** 1) The finish: gates lift in turn, headlights on, and the cars pull out in convoy, two seconds at most. 2) On Normal deal from the harder half of the bank (par 13 and up; 40 deals ran from 10 to 15) or bring the full-speed time down by eight seconds. 3) Triple the Expert bank. 4) Light a gate fully when its own car is home, and show it waiting, so that "all at once" is understood the first time.

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.

### Vertigo

<img src="pics/vertigo.jpg" width="260" alt="Vertigo in play at 390 by 844">

**The best-looking game of these ten and a real race. Its best trick comes once a course, and most players will never find it.**

Fun **8** · Skill **7** · Clarity **8** · Look **9** · Feel **7** · Overall **7**

*Dealt now:* vertigoRev 4 (rebuilt 31 Dec, PR 1072, in the batch)  
*Signature:* roll a mirror ball over the edge of the road and race along the underside, upside down.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 133 (117–134) | 133 (132–133) | 135 (126–139) | 135 (129–136) |
| Good | 167 (158–167) | 164 (160–169) | 162 (151–164) | 171 (158–173) |
| Master | 194 (192–194) | 193 (180–194) | 188 (186–190) | 194 (189–197) |
| Rule: keep to the middle and hop every gap | 142 (138–142) | 140 (137–143) | 140 (138–142) | 136 (132–137) |
| Rule: keep to the middle, never hop | 27 (21–28) | 28 (20–30) | 54 (31–54) | 28 (26–47) |
| Rule: hands off | 28 (26–48) | 30 (26–39) | 38 (21–54) | 26 (19–28) |

Middle score of 8 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes. A big bright ball on a stone road in the sky, a bend ahead, yellow arrows to roll over. You are moving at once and you know you must not fall. "Slide a thumb to steer" is missing from the intro's line, which only says tap to hop and swipe in the air to spin. Nothing tells you that the rounded slab can be rolled right round.

**2. Signature.** Yes: over the edge and along the underside while the camera rolls with you. Nobody forgets that. Back spin, biting into a corner after a jump, is a good second. But the slab comes once in a course (40 courses looked at, one each), and the good computer player went round it in one run in four.

**3. Does skill pay?** Yes, in a narrow band. Normal: beginner 133 and never home, good 164 (home in 7 of 8, in about 83 s), master 193 (71 s). What a beginner does not know: a graze off the kerb gives speed, back spin makes the sharp corner after a jump, and the slab has a fast way round. But 133 points for a run with four falls and no finish is generous: beginner and master are only 60 apart.

**4. By heart, or by one rule?** One dull rule does too well: "keep to the middle and hop every gap" scores 140, more than the beginner. It is still 24 short of the good player and never uses the kerbs, the spins or the slab. A memorised run scores 48, hands off 30.

**5. Levels.** They do nothing to the score. Beginner 133, 133, 135, 135; good 167, 164, 162, 171; master 194, 193, 188, 194. It is built in: the rebuild only deals a course if each computer player lands in the same time window, whatever the level. The roads do get faster and narrower, but the courses are chosen to cancel it.

**6. Controls.** Steering answers in steps and goes back to straight on lifting. With real touches, tap and quick tap both hopped, and steering with one thumb while the other hops works. Two weak spots, read from the code and tested on its own touch reader: a tap held longer than a quarter of a second, or one that slides 12 px, is no hop at all. A nervous thumb at the edge of a gap does exactly that. And in the air a quick sideways push is read as a side spin, so a player who only means to steer gets a hook.

**7. Reads at a glance?** Very well. The ball is the biggest hero in these ten games and its shadow shows the height. The road ahead can be seen for several seconds. Gaps hide behind their own front edge until you are close.

**8. Premium?** Yes, the standard for the rest: the sky in the ball, waterfalls, moss between the stones, the finish arch lit by sparks.

**9. Faults.** At the finish the score arch stands in front of the ball. A fall holds for half a second and then sets you down crawling at walking pace, so four falls feel like four stops. No overlap and nothing cut off was seen. Frame rate could not be judged here, and this is a heavy picture: look at it first on an older phone.

**10. Exciting?** Yes. The arch comes into view with fifteen seconds to go and the good player crosses with seven to spare. Going over the edge is the moment to talk about.

**What is wrong.** The thing that makes it Vertigo is a rare treat. And the score is so kind to just getting along that the tricks feel optional.

**The smallest change that would make it great.** 1) Three slabs a course on Normal: the first early and wide, with a painted arrow curling over its edge and no wall after it, so that everyone goes under once in the first 20 seconds. 2) Pay for speed: Course 120, Speed 80. The dull rule then scores about 110. 3) Let the levels separate: choose Hard and Expert courses for a later finish, so the good player just misses on Expert. 4) Hop on the touch landing when a gap is within a second; give the tap 20 px and 0.35 s. 5) In the air, hook only on a swipe of 40 px or more.

**How this was measured.** Eight dealt courses a level (the computer players are slow), the rebuild's own three players replayed through the server's grade, plus three one-line rules. The rebuild's report was read and its claims checked: the master home every time, the good player nearly always, the beginner hardly ever, all hold up on dealt courses. So does its flat table, which the report does not point out. Played in Chrome at 390x844 on every level by the good player: a whole round on Normal, the first 20 seconds of Easy, 15 of Hard and 28 of Expert; also 30 seconds of a beginner on Normal. The clock was slowed four or five times, because the test machine has no graphics chip. Not known: frame rate, tilt steering and feel on a phone.

### One Match

<img src="pics/onematch.jpg" width="260" alt="One Match in play at 390 by 844">

**The most original puzzle on the roster, the best lit, and the only one that ends in an explosion. Only its two harder levels hold it back.**

Fun **8** · Skill **7** · Clarity **8** · Look **9** · Feel **8** · Overall **8**

*Dealt now:* oneMatchRev 2, no open rebuild  
*Signature:* one match, one bomb: choose the spark that sets off all the rest.

| Computer player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 115 (99–132) | 113 (82–122) | 75 (64–79) | 72 (61–85) |
| Good | 173 (162–177) | 151 (141–169) | 97 (90–107) | 107 (94–111) |
| Master | 200 (200–200) | 200 (200–200) | 121 (113–132) | 116 (112–128) |
| Rule: light the bomb with most arms | 57 (54–64) | 41 (37–45) | 38 (33–40) | 30 (23–33) |
| Rule: light any bomb | 76 (57–88) | 58 (41–77) | 36 (33–48) | 42 (23–50) |

Middle score of 20 deals, with the middle half in brackets.

**1. Clear in ten seconds?** Yes, mostly. Bombs with arms, one match. People strike at once and learn from what does not go off. That a slow fuse burns out of step on Expert has to be explained.

**2. Signature.** Yes, and nobody else has it. All the thinking happens before one touch, and then you can only watch.

**3. Does skill pay?** Yes. Normal: beginner 113, good 151, master 200. What a beginner does not know: a bomb that has gone leaves a gap, and later blasts fly through it. So the order matters, and you follow the chain in time and not just along the arms.

**4. By heart, or by one rule?** No. Lighting the bomb with the most arms scored 57, 41, 38, 30; lighting any bomb scored 76, 58, 36, 42. The repo's own check adds that starting from a bomb nothing points at scores 46 on Normal, because the boards are built to defeat it. But boards: 91 different sets in 91 deals on Normal, 91 in 91; Hard was only counted over 14 deals, all different. Expert draws from a bank of 500 boards in four mirrored forms.

**5. Levels.** Easy to Hard steps down well. Hard to Expert hardly moves: good player 97 then 107, master 121 then 116. Nobody in my model swept more than two boards of five on either.

**6. Controls.** Drag the match to a bomb and let go. The bomb nearest the flame is the one that lights, even if you are a little off. Each drag in the scripted rounds lit the bomb it was aimed at. The bombs are about 60 px apart.

**7. Reads at a glance?** Yes: black bombs on a lit table, gold arrowheads for the arms, one burning match. The match itself is the clock: it burns down, which is the best timer on the roster.

**8. Premium?** Yes, the best-looking puzzle here. Everything is lit by the one flame; blasts glow, scorch the wood and leave the count hanging in the air.

**9. Faults.** At the finish the big red "4 left standing" from the last board is still there and runs into the top of the matchbox on the score card.

**10. Exciting?** The best three seconds of any puzzle here: the chain runs, you count, one bomb is left and the spark is still coming. That is a story to tell.

**What is wrong.** When a chain fails the game tells you how many are left standing, not why, and a 117 second round of five boards gives the same weight to the first as to the last.

**The smallest change that would make it great.** 1) When a chain dies, hold the picture for half a second with the unlit bombs glowing red and the gap that broke it marked. That teaches the whole game. 2) The last bomb of a clean sweep: slow motion, camera in, one big blast. 3) Make the fifth board worth double, so that the round builds. 4) Hard (a bomb you must turn) and Expert (that and two slow fuses) give the same 17 seconds a board as Easy. Both look too much for that time. Try 22 seconds a board with four boards, and play them yourself first.

**How this was measured.** 20 deals a level, replayed by the server code, with computer players I wrote. They trace a few sparks in their heads, each taking time that grows with the length of the chain, and make mistakes as they trace. How long a person needs is my estimate, so the totals may be off; the order of the levels is safer. Played in the browser at 390x844 on all four levels by real touches; the Expert round finished on 107.

## The three lists

### Ready (0)

None yet. Ready means 8 or more with nothing that must change first. One Match is the closest: it has the mark, but has to show why a chain died, end on a bigger blast, and give more time on Hard and Expert. Every game in the next list is a repair, not a rebuild; the exact numbers are on its page.

### Needs tuning only (21)

- **One Match** (8): Let the player see the chain before striking on Easy, and make the last bomb of a full chain go off in slow motion.
- **Vertigo** (7): Put three over-the-edge slabs in every course instead of one, teach the first, and make the four levels differ.
- **Gridlock** (7): When the last car noses in, let them all go: engines, lights, gates up, everyone drives out together.
- **The Divide** (7): Make the round last: slower sparks at the start, a shield for the first cut, and a second board for whoever clears the first.
- **Downhill** (7): Get a beginner home. Shorten Easy and Normal so that the slow run finishes, and put the first gate five seconds in.
- **Coral Pop** (7): Pay for the size of each fall, and drop a second reef when the first is gone, so the last minute is worth playing.
- **Breaker** (7): Say "stand still to charge" on the first ball and let the player see the charge fill, then cut the dead wait for the last three bricks.
- **Strikeout** (7): Make "Solve" the star: name a word with letters still hidden and every hidden letter bursts open, with a strike handed back for three or more.
- **Counterweight** (7): Let the beam do the talking: real swing and creak by how wrong it is, a hush and a click when it comes level, and no clipped weights.
- **Pipeline** (7): Let the water run from 20 seconds, not 35, and make the last joint before it arrives the big moment.
- **Bonk** (7): Fill the field. By the last 15 seconds three or four heads should be up at once, with the change of hat landing in the middle of them.
- **Meteor** (7): Make the star twice as loud and the sky half as loud, and show the skim's prize on the first rock.
- **Hover** (7): Teach the skip on the first ledge of every race, and make the four levels actually differ. At present a good player scores 164, 155, 162 and 168 from Easy to Expert.
- **Circuit Duel** (7): Brighten and thicken the wire, light the city as it is wired, and leave the loop score open at the top so masters can be told apart.
- **Exact** (6): Make a useful number ring. When a step makes a factor of the target, the tile lights and chimes, so the hidden skill becomes the thing you play.
- **Crowns** (6): Let a crown rule: when one is placed right, its row, column and neighbours fall dark by themselves, and the last crown sets the whole court alight.
- **Swapword** (6): Name and reward the double: when one swap lands both tiles, they strike together and the swap is handed back.
- **Rally** (6): Show where the gold ball will go as you slide under it, and pay less for plain returns, so that aiming is both possible and the point.
- **Swerve** (6): Thin the rocks and light the way through: the next two gates always in sight, and the gap ahead brighter than the stone.
- **Tessellate** (6): Make the join the star: bigger studs, a magnetic pull and a snap when two pieces lock, and colour only where it helps.
- **Slipstream** (5): Pay for where you finish, not for finishing. Two numbers: 100 for the race in place of 150, and the finish time's 100 gone in 5 seconds, not 8.

### Needs a design change (28)

- **Ascend** (6): Make the slide matter: a row you finish stops sliding and locks gold, and the next number is always in a row about to move.
- **Roundabout** (6): Make the wheel turn: part way through, one letter drives off and a new one joins, at the moment the player chooses.
- **Cue Ball** (6): Make the next ball the game: pay a run of called leaves, lit on the cloth before you shoot, in place of the Position points that a beginner already gets on nine pots in ten.
- **Wavefront** (6): Pay for the clever kill, not for every kill: points for a wing brought down through its leader, and far more for speed.
- **The Storm** (6): Never leave anyone watching: a struck spark is back in four seconds. Then make the last-moment dodge the thing you do.
- **Free Cell** (6): Turn the one thing everybody loves about it, the cards flying home at the end, into something you build on purpose and get paid for.
- **Common Ground** (6): Use both thumbs: press the shared picture on both cards together and the two discs slam into one.
- **Grappler** (6): Build the prototype: the pull at the bottom of the swing, kicks off the trunks and the over-the-top wheel.
- **Pinball** (6): Give it one plan: the table calls a shot, lights it, and each call you make in a row is worth more, with a new order of calls every deal.
- **Blockzone** (5): Put the cascade in the player's hands: a charge earned by clearing rows that lets go of the whole stack, so everything loose falls at once.
- **Matchmaker** (5): Let the board move: when a pair goes, the cards above drop into the gap, and everything you remember has to drop with them.
- **Moon Climb** (5): Make the second jump something you earn, and let him spring off the swords instead of only dodging them.
- **Curl Champ** (5): Stop handing over the answer. Start the ghost somewhere wrong, and make each of the four stones a different named shot that needs its own line and its own weight.
- **Colour Flood** (5): Make greed cost something. The two floods should be rivals for the board, not partners in it.
- **Puck Rush** (5): Make the puck go where the stick is swung. Today a shot's direction hangs on a one-pixel difference in where the two discs touch.
- **Orbit** (5): Make the charge a choice you can see: show how far this launch will carry, and make passing planets the way a good player wins, not only a master.
- **Summit** (5): Pay for the run, not for the cards. Long runs should be worth most of the score, and the stock-par points that nobody ever earns should go.
- **Ballpark** (5): Show how close you were, loudly, every time: the gap snaps shut, the miss is measured in the open, and a run of near-perfect marks heats the ruler.
- **Labyrinth** (5): Cut the maze to half the size and fill it with gates on one shared beat, so that a good run is a rhythm.
- **Trio** (5): Teach and reward through light: show which features a trio matched on, and pay more for the rare trio where everything differs.
- **Regions** (5): Draw the link. A thread of light between the two badges that carries one answer across the board.
- **Shikaku** (5): Make it a place: each box you draw becomes a field, a pool or a roof the moment it is right in size, and the finished board is a town.
- **Mosaic** (5): A hundred more pictures a level, each bursting into colour and moving when it is finished.
- **Box Six** (5): Turn the finish into a run: locked cages light up, and the last cage in each box gives a free digit, so that one good deduction sets off the next.
- **Safe Cracker** (5): Make it a safe: a big dial you turn until it clicks, bolts that slide, and keys that are truly scarce.
- **Apex** (4): Make running wide hurt. Until leaving the road at speed spins the car, this should not be in Ranked.
- **Gemstone** (4): Only pay a refill that was called in advance, and build the round around the chests instead of free points.
- **Minefield** (3): Make a mine hurt: each one locks the board for 3 seconds and takes 15 points, with no floor. Do this before any round of it is ranked again.
