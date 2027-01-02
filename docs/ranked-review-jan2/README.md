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

**Still to come:** blockfall, pinball, snake, wavefront, curling, downhill, slipstream, puckrush, racing, freecell, tripeaks, vertigo, swerve, storm, divide, matchup, bubble, circuit.

## Every game, worst first

| # | Game | Overall | Fun | Skill | Clarity | Look | Feel | Goes in | The fix |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [Minefield](#minefield) | **3** | 5 | 3 | 8 | 7 | 7 | Needs a design change | Make a mine hurt: each one locks the board for 3 seconds and takes 15 points, with no floor. Do this before any round of it is ranked again. |
| 2 | [Safe Cracker](#safe-cracker) | **5** | 5 | 5 | 6 | 6 | 5 | Needs a design change | Make it a safe: a big dial you turn until it clicks, bolts that slide, and keys that are truly scarce. |
| 3 | [Box Six](#box-six) | **5** | 5 | 7 | 6 | 4 | 6 | Needs a design change | Turn the finish into a run: locked cages light up, and the last cage in each box gives a free digit, so that one good deduction sets off the next. |
| 4 | [Mosaic](#mosaic) | **5** | 6 | 5 | 5 | 6 | 6 | Needs a design change | A hundred more pictures a level, each bursting into colour and moving when it is finished. |
| 5 | [Shikaku](#shikaku) | **5** | 5 | 7 | 6 | 4 | 6 | Needs a design change | Make it a place: each box you draw becomes a field, a pool or a roof the moment it is right in size, and the finished board is a town. |
| 6 | [Regions](#regions) | **5** | 5 | 7 | 4 | 6 | 7 | Needs a design change | Draw the link. A thread of light between the two badges that carries one answer across the board. |
| 7 | [Trio](#trio) | **5** | 5 | 8 | 4 | 6 | 6 | Needs a design change | Teach and reward through light: show which features a trio matched on, and pay more for the rare trio where everything differs. |
| 8 | [Labyrinth](#labyrinth) | **5** | 5 | 6 | 7 | 6 | 6 | Needs a design change | Cut the maze to half the size and fill it with gates on one shared beat, so that a good run is a rhythm. |
| 9 | [Ballpark](#ballpark) | **5** | 5 | 7 | 7 | 6 | 6 | Needs a design change | Show how close you were, loudly, every time: the gap snaps shut, the miss is measured in the open, and a run of near-perfect marks heats the ruler. |
| 10 | [Orbit](#orbit) | **5** | 6 | 5 | 7 | 8 | 6 | Needs a design change | Make the charge a choice you can see: show how far this launch will carry, and make passing planets the way a good player wins, not only a master. |
| 11 | [Colour Flood](#colour-flood) | **5** | 6 | 4 | 7 | 8 | 8 | Needs a design change | Make greed cost something. The two floods should be rivals for the board, not partners in it. |
| 12 | [Moon Climb](#moon-climb) | **5** | 6 | 4 | 8 | 8 | 7 | Needs a design change | Make the second jump something you earn, and let him spring off the swords instead of only dodging them. |
| 13 | [Matchmaker](#matchmaker) | **5** | 5 | 7 | 9 | 7 | 6 | Needs a design change | Let the board move: when a pair goes, the cards above drop into the gap, and everything you remember has to drop with them. |
| 14 | [Tessellate](#tessellate) | **6** | 6 | 7 | 6 | 6 | 6 | Needs tuning only | Make the join the star: bigger studs, a magnetic pull and a snap when two pieces lock, and colour only where it helps. |
| 15 | [Grappler](#grappler) | **6** | 6 | 7 | 7 | 8 | 6 | Needs a design change | Build the prototype: the pull at the bottom of the swing, kicks off the trunks and the over-the-top wheel. |
| 16 | [Common Ground](#common-ground) | **6** | 7 | 6 | 9 | 7 | 6 | Needs a design change | Use both thumbs: press the shared picture on both cards together and the two discs slam into one. |
| 17 | [Rally](#rally) | **6** | 6 | 7 | 6 | 9 | 7 | Needs tuning only | Show where the gold ball will go as you slide under it, and pay less for plain returns, so that aiming is both possible and the point. |
| 18 | [Swapword](#swapword) | **6** | 6 | 7 | 7 | 8 | 7 | Needs tuning only | Name and reward the double: when one swap lands both tiles, they strike together and the swap is handed back. |
| 19 | [Crowns](#crowns) | **6** | 7 | 7 | 8 | 7 | 7 | Needs tuning only | Let a crown rule: when one is placed right, its row, column and neighbours fall dark by themselves, and the last crown sets the whole court alight. |
| 20 | [Cue Ball](#cue-ball) | **6** | 7 | 8 | 6 | 8 | 7 | Needs a design change | Make the next ball the game: pay a run of called leaves, lit on the cloth before you shoot, in place of the Position points that a beginner already gets on nine pots in ten. |
| 21 | [Roundabout](#roundabout) | **6** | 6 | 7 | 9 | 7 | 7 | Needs a design change | Make the wheel turn: part way through, one letter drives off and a new one joins, at the moment the player chooses. |
| 22 | [Ascend](#ascend) | **6** | 6 | 7 | 9 | 8 | 7 | Needs a design change | Make the slide matter: a row you finish stops sliding and locks gold, and the next number is always in a row about to move. |
| 23 | [Exact](#exact) | **6** | 6 | 8 | 8 | 8 | 7 | Needs tuning only | Make a useful number ring. When a step makes a factor of the target, the tile lights and chimes, so the hidden skill becomes the thing you play. |
| 24 | [Hover](#hover) | **7** | 7 | 8 | 5 | 8 | 7 | Needs tuning only | Teach the skip on the first ledge of every race, and make the four levels actually differ. At present a good player scores 164, 155, 162 and 168 from Easy to Expert. |
| 25 | [Bonk](#bonk) | **7** | 7 | 7 | 8 | 7 | 7 | Needs tuning only | Fill the field. By the last 15 seconds three or four heads should be up at once, with the change of hat landing in the middle of them. |
| 26 | [Pipeline](#pipeline) | **7** | 7 | 7 | 7 | 8 | 7 | Needs tuning only | Let the water run from 20 seconds, not 35, and make the last joint before it arrives the big moment. |
| 27 | [Counterweight](#counterweight) | **7** | 7 | 8 | 7 | 8 | 7 | Needs tuning only | Let the beam do the talking: real swing and creak by how wrong it is, a hush and a click when it comes level, and no clipped weights. |
| 28 | [Strikeout](#strikeout) | **7** | 7 | 8 | 8 | 7 | 7 | Needs tuning only | Make "Solve" the star: name a word with letters still hidden and every hidden letter bursts open, with a strike handed back for three or more. |
| 29 | [Breaker](#breaker) | **7** | 7 | 8 | 7 | 8 | 8 | Needs tuning only | Say "stand still to charge" on the first ball and let the player see the charge fill, then cut the dead wait for the last three bricks. |
| 30 | [Gridlock](#gridlock) | **7** | 7 | 8 | 8 | 8 | 8 | Needs tuning only | When the last car noses in, let them all go: engines, lights, gates up, everyone drives out together. |
| 31 | [One Match](#one-match) | **8** | 8 | 7 | 8 | 9 | 8 | Needs tuning only | Let the player see the chain before striking on Easy, and make the last bomb of a full chain go off in slow motion. |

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

**How this was measured.** 20 deals a level. The computer players read only what a player can see: the repo's own board-reading bot at weak, good and near-perfect. The tapper knows nothing at all. Every run was replayed and scored by the server code. Also played in the browser at 390x844 on Normal, by real touches, where a careful round finished on 194 with no faults seen.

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

**How this was measured.** 20 deals a level, graded by the server code, with computer players I wrote for the current rules (the repo's own player for this game never opens a clue and scores 0). To work out a dial takes them 11, 4.5 or 2.2 seconds. Those times are my guess and a real beginner may be much slower, so trust the comparison between careful and careless keys more than the totals. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 20 deals a level with the repo's Trio computer players (a trio every 14, 6.5 or 3.8 seconds with 25, 6 or 1 slips in 100), graded by the server code. They are told where the trios are. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 12 deals a level with the repo's computer players, graded by the server code: the good and master players know the route and pay for it in reading time. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert, to the second question: the scripted hand stopped at the naming turn and was then repaired.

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

**7. Reads at a glance?** The next planet, yes. The rocket, no: it is about 22 px long on a 390 px screen, smaller than the planets' cloud patterns, and it is the hero. The far half of the road is a heap of coloured beads that says "long way" and nothing more. Belts are faint dotted arcs.

**8. Premium?** Yes, nearly the best here: lit planets, glowing orbits, the sun growing as you climb, a hot trail. The rocket is the one plain thing in it.

**9. Faults.** A miss or a crash sends you back up to five planets and then holds you still, and the score does not move: in the round watched, it stayed on 17 from second 5 to second 16. To a player that looks stuck. In the browser this was the slowest to draw of the first three games; one round ran so slowly that the clock beat it at 103 points.

**10. Exciting?** The sun filling the sky at the end is a fine last ten seconds. Before that, the rhythm is steady, one planet after another, forty times. A black hole that throws you five planets on is the moment to talk about, and there are at most two on a Normal course.

**What is wrong.** The design wants you to weigh power against time. The numbers say nobody should: the wait costs more than the power gives until you are nearly perfect. The good player passes only four or five planets in a whole race.

**The smallest change that would make it great.** 1) Draw the flight: a short bright line ahead of the rocket, growing with the charge, that lights up the planet it would reach. Waiting then visibly turns "the next planet" into "the one after". 2) Make that worth it: fill the charge in 70 ticks on Normal rather than 110, and let a flight that passes a planet keep its speed into a chain ("2 passed", "3 passed", each faster). 3) Send a miss back one planet, not to the last of five, with the short hold as the whole cost. 4) Half as many planets, each twice as big, and a rocket of at least 40 px. Prototype 1 and 2 on the present courses; pass it when the one-line rule scores 40 less than the good player on Normal.

**How this was measured.** 24 dealt courses a level, the repo's own Orbit pilots replayed through the server's grade, plus five one-line rules. The good player's round on Normal watched in Chrome at 390x844 up to 60 s, where the slow machine cut it short; six touch gestures by real touch events. I had read the rules before the first look. Not known: real lag and real frame rate on a phone.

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

**How this was measured.** 24 deals a level, graded by the server code. The beginner, good and master players come from the repo's puzzle kit and follow the best known answer at human pace; the two "takes most" rules are mine and see only the board. Played by real touches at 390x844 on Normal and Expert.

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

**9. Faults.** The red lantern that carries the score drops over the hero at the moment he lands on the roof. The second-thumb tap above. In the test browser it ran at 30 to 20 frames a second where Grappler ran at 60. That is software drawing on a busy machine, so it is only a hint that this one is heavier.

**10. Exciting?** The pace is good and the moon helps. But there is no fear: a hit drops him a few metres and he is off again. Nothing in the last ten seconds is different from the first.

**What is wrong.** The crouch was the skill: wait and go high, or go now and go low. Since the second jump began to give full lift whatever came before it, a hasty tap followed by another tap is nearly as good as a judged one. So the thinking has gone out of it.

**The smallest change that would make it great.** 1) The second jump's lift should follow the crouch: full after a full crouch, a hop after a hasty leap. 2) New signature: **run up the swords**. Land on the flat of a blade and he springs off it, half as high again as a full crouch, with a bend and a clang; touch its edge from the side or below and it knocks him down, as now. The danger becomes the fast way up, and a run of three swords in a row is the thing people will show each other. 3) On Normal, a hit costs two seconds of climb, not one. 4) Stars half as big again, with a bright rim and a whistle before they come. Prototype the sword spring first, and do not pass it until the eyes-shut drummer scores under 90 on Normal.

**How this was measured.** 24 dealt towers a level, the repo's own Moon Climb computer players replayed through the server's grade, plus six one-line rules and drummers. Whole rounds of the good player and the beginner on Normal, and shorter looks at the other levels, watched in Chrome at 390x844; six touch gestures by real touch events. I had read the rules before the first look. Not known: how it runs or feels on a phone.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 dealt courses a level, the repo's own Grappler computer players (beginner, good, near-perfect) replayed through the server's grade, plus five one-line rules. One whole round each of the good player and the beginner, and half a minute of Easy and Hard, watched in Chrome at 390x844; nine touch gestures by real touch events on Normal. I had read the rules before the first look, so point 1 is less fresh than it should be. Not known: how any of it feels on a phone, and how the prototype plays.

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

**How this was measured.** 20 deals a level, three computer players I wrote, graded by the server code. Finding the picture is a search whose time grows with the pictures on a card, at speeds I estimated, with slips. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 20 courts a level, scored by the server code. The three players are mine: they differ in reaction (0.38, 0.23, 0.16 s), in how far out the paddle lands (13, 6, 2.5 px) and in how often they aim. The simple rules use a perfect hand, so a person following them would score less. Not known: how exactly a real thumb can place the paddle, which decides whether aiming is fair.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 20 deals a level, graded by the server code, with computer players I wrote. A crown takes 9, 4.2 or 2 seconds on a 7 by 7 board, longer on a wider one, plus time for each "what if" that the repo's own person-like solver needs on that board. Played by real touches at 390x844 on Normal and Expert.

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

**6. Controls.** The aim is fine enough (0.03° a pixel when slow). Driving the game's own cue code with timed strokes: a 0.18 second flick, a pull past full and an eased-off pull all gave the power they should. But a pull of 80 px pushed gently half way and let go gives no shot, and so does stopping 5 px short of the white. Both are what a careful player does on a soft shot. The grip is only 30 px each side of the cue; outside it a pull turns the aim instead.

**7. Reads at a glance?** The balls do. The pocket you are aiming at often does not: from the low camera, in two of the five aiming pictures the pocket was off the screen, and the only way to see it was a map 88 px wide in the corner. In another the top third was empty dark floor. Spots and stripes are told apart easily on the table.

**8. Premium?** Yes. Real-looking cloth, lit wood, numbered balls that turn as they roll, a camera that lifts with the strike. The room round the table is a flat brown void, and that is the part that looks unfinished.

**9. Faults.** The header shows a score of 1 after a shot that pots nothing, which looks like a bug. The intro still shows a flat table lying sideways that looks nothing like the game you are about to play (`docs/arcade-standard/pool.md` says the demo is waiting to be recorded). Smallest text 20 px in play, 12 px on the intro.

**10. Exciting?** Quietly. The good player potted the black on one table in three, usually with seconds left, and that is a real finish. Until then each pot pays the same 20, so nothing builds.

**What is wrong.** Nothing is broken. It is a fine game of pool with no reason to choose it over any other, and a scoring part that could have been that reason pays for almost anything.

**The smallest change that would make it great.** Prototype "call the leave". While you aim, the ball you would be left with glows, and a soft patch on the cloth shows where the white must stop to get it: an easy next pot means a cut under 30° with both balls close, not today's 70° from anywhere. Land in the patch and the run goes up by one, shown as a chain of lit balls in the tray; miss and the chain breaks. Move 30 points from the balls to the run (110, 30, 60). On 14 of the same tables that stricter test was met by 12% of the beginner's pots, 8% of the good player's and 35% of the master's, so it separates people where today's does not. Alongside it, as tuning: tilt the camera up until the target pocket is always in the picture, ring your own balls for the first two seconds, and let a push that is let go past half way always finish the stroke.

**How this was measured.** 24 tables a level, graded by the server code; the players are this review's own, with their aim error judged off the drawn object-ball line. The strokes were run through the game's cue code, not through the browser: the shared machine was too busy to draw the 3D table fast enough for touches to mean anything. Two full runs in the browser were cut short by the test server, so the finish was not seen. Not known: how the 30 px grip feels under a real thumb.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**5. Levels.** They do not do their job. Good player: 164, 155, 162, 168 from Easy to Expert. Master: 176, 175, 177, 182. Beginner: 91, 90, 94, 92. Expert is the best place for a good player to score. Base speed rises with the level, the course hardly lengthens, so the faster ship simply gets further. The rebuild's own table shows the same thing and does not remark on it.

**6. Controls.** Exact. Nine gestures, among them a 20 ms dab, two thumbs 60 ms apart, and a touch 2 px from the middle line, were all recorded as meant, 2 to 5 ticks after the finger including the test rig's own delay. A thumb that slides across the middle keeps its first engine, which is right.

**7. Reads at a glance?** Mostly. The ledges are huge and bright. The saucer is small: about 22 px across on a 390 px screen, and when it is tipped over you have to look twice to see which way is up. The walls that kill you glow as strongly down their sides as the ledges you want to touch.

**8. Premium?** Yes. Deep neon brick, a warm exhaust, a ring of light and a ripple at each skip, a gantry with real start lights, a chequered finish with a searchlight. The nebula behind never moves at all, only the stars drift, which quietly takes away from the speed.

**9. Faults.** No errors, nothing overlapping, smallest text 18 px in play. The finish card says "Scoring…" over the saucer's dome and covers most of the finish line. Crashes add up: the good player crashed 7 times a race on Normal and was held still for 0.5 to 1.5 s each time (`HK_HOLD`, `src/lib/arcade/hoverSkim.ts`).

**10. Exciting?** Yes for anyone good enough to be near the line at 80 seconds: 6 good races in 10 finish, most with a few seconds to spare. For a beginner the progress bar stops near 60% every time, so the last ten seconds are about nothing.

**What is wrong.** The learning curve starts with a wall. The beginner's best effort pays the same as noise, the game never says what it is about, and the levels are four names for one difficulty.

**The smallest change that would make it great.** Three numbers and one drawing. (1) Open every course with one long, low, unmissable ledge straight after the lights, with the beat drawn on it: three landing marks a hop apart, so that simply letting go at the start gives a first skip and its burst. (2) Make a first skip pay more than now (12 px a second at present against 24 for the fifth), so that a beginner's two or three lucky ones are felt. (3) Lengthen Hard by about 8% and Expert by about 15%, so that the good player finishes about half the time on Hard and one time in five on Expert, and his score falls with the level. Then dim the glow on the sides of walls so that only what can be skipped off shines.

**How this was measured.** 20 courses a level, graded by the server code. Good and master are the repo's own pilots, which search the real physics one screen ahead; the beginner is mine and uses both thumbs or none, 0.38 s late. I got lower scores for a beginner than the rebuild's report (90 against 109) because its beginner already tips and rolls; with that one I get 111. The good and master figures agree. Not known: whether real thumbs can hold the one-press-a-hop beat.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 20 deals a level with computer players I wrote for the current rules (2.6, 1.4 and 0.8 seconds a pipe), graded by the server code. They always know which way a pipe should face, so they measure pace and the bet, not the working out. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

### Breaker

<img src="pics/breaker.jpg" width="260" alt="Breaker in play at 390 by 844">

**The best-looking brick breaker I could ask for, with a clever twist that is worth 70 points and is never mentioned. Without it, it is Breakout.**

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

**1. Clear in ten seconds?** The basic game, yes, in two: a wall, a ball, a paddle. Everyone alive knows it. The twist, no. The intro says "Clear the wall before time is up. Drag the paddle; tap to launch." The only trace of charging is a score chip that says "Charged hits 60". My first guess was that the paddle turning gold meant I had picked something up.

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

**How this was measured.** 24 walls a level through the server's own scoring, with the repo's charging computer player at three strengths and four simple rules of mine. Real touches at 390x844 on Normal. The repo's own table says the same about never standing still. Not known: whether a real thumb can stay within the 2 px that counts as still.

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

**How this was measured.** 24 deals a level, three computer players from the repo's puzzle kit, each answer graded by the server code. They play toward the known answer with human pace and slips, so they measure speed and care, not whether a person can find the idea. Played by real touches at 390x844 on Normal and Expert.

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

**How this was measured.** 20 deals a level, replayed by the server code, with computer players I wrote. They trace a few sparks in their heads, each taking time that grows with the length of the chain, and make mistakes as they trace. How long a person needs is my estimate, so the totals may be off; the order of the levels is safer.

## The three lists

### Ready (0)

None.

### Needs tuning only (13)

- **One Match** (8): Let the player see the chain before striking on Easy, and make the last bomb of a full chain go off in slow motion.
- **Gridlock** (7): When the last car noses in, let them all go: engines, lights, gates up, everyone drives out together.
- **Breaker** (7): Say "stand still to charge" on the first ball and let the player see the charge fill, then cut the dead wait for the last three bricks.
- **Strikeout** (7): Make "Solve" the star: name a word with letters still hidden and every hidden letter bursts open, with a strike handed back for three or more.
- **Counterweight** (7): Let the beam do the talking: real swing and creak by how wrong it is, a hush and a click when it comes level, and no clipped weights.
- **Pipeline** (7): Let the water run from 20 seconds, not 35, and make the last joint before it arrives the big moment.
- **Bonk** (7): Fill the field. By the last 15 seconds three or four heads should be up at once, with the change of hat landing in the middle of them.
- **Hover** (7): Teach the skip on the first ledge of every race, and make the four levels actually differ. At present a good player scores 164, 155, 162 and 168 from Easy to Expert.
- **Exact** (6): Make a useful number ring. When a step makes a factor of the target, the tile lights and chimes, so the hidden skill becomes the thing you play.
- **Crowns** (6): Let a crown rule: when one is placed right, its row, column and neighbours fall dark by themselves, and the last crown sets the whole court alight.
- **Swapword** (6): Name and reward the double: when one swap lands both tiles, they strike together and the swap is handed back.
- **Rally** (6): Show where the gold ball will go as you slide under it, and pay less for plain returns, so that aiming is both possible and the point.
- **Tessellate** (6): Make the join the star: bigger studs, a magnetic pull and a snap when two pieces lock, and colour only where it helps.

### Needs a design change (18)

- **Ascend** (6): Make the slide matter: a row you finish stops sliding and locks gold, and the next number is always in a row about to move.
- **Roundabout** (6): Make the wheel turn: part way through, one letter drives off and a new one joins, at the moment the player chooses.
- **Cue Ball** (6): Make the next ball the game: pay a run of called leaves, lit on the cloth before you shoot, in place of the Position points that a beginner already gets on nine pots in ten.
- **Common Ground** (6): Use both thumbs: press the shared picture on both cards together and the two discs slam into one.
- **Grappler** (6): Build the prototype: the pull at the bottom of the swing, kicks off the trunks and the over-the-top wheel.
- **Matchmaker** (5): Let the board move: when a pair goes, the cards above drop into the gap, and everything you remember has to drop with them.
- **Moon Climb** (5): Make the second jump something you earn, and let him spring off the swords instead of only dodging them.
- **Colour Flood** (5): Make greed cost something. The two floods should be rivals for the board, not partners in it.
- **Orbit** (5): Make the charge a choice you can see: show how far this launch will carry, and make passing planets the way a good player wins, not only a master.
- **Ballpark** (5): Show how close you were, loudly, every time: the gap snaps shut, the miss is measured in the open, and a run of near-perfect marks heats the ruler.
- **Labyrinth** (5): Cut the maze to half the size and fill it with gates on one shared beat, so that a good run is a rhythm.
- **Trio** (5): Teach and reward through light: show which features a trio matched on, and pay more for the rare trio where everything differs.
- **Regions** (5): Draw the link. A thread of light between the two badges that carries one answer across the board.
- **Shikaku** (5): Make it a place: each box you draw becomes a field, a pool or a roof the moment it is right in size, and the finished board is a town.
- **Mosaic** (5): A hundred more pictures a level, each bursting into colour and moving when it is finished.
- **Box Six** (5): Turn the finish into a run: locked cages light up, and the last cage in each box gives a free digit, so that one good deduction sets off the next.
- **Safe Cracker** (5): Make it a safe: a big dial you turn until it clicks, bolts that slide, and keys that are truly scarce.
- **Minefield** (3): Make a mine hurt: each one locks the board for 3 seconds and takes 15 points, with no floor. Do this before any round of it is ranked again.
