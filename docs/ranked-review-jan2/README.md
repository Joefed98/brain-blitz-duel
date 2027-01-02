# The Ranked roster, reviewed (2 January 2027)

An independent look at the 49 games in `RANKED_ROSTER`, as `claude/batch-dec30` deals them. No game was changed. The review is in progress: pages are added as each game is finished, and marks may move by one when all 49 can be set side by side.

**Nothing here was tested on a phone.** Games were played in a real browser (Chromium at 390 by 844) with scripted touches, and scored by the server's own code with computer players. Frame times from this machine say nothing about a phone.

**Marks:** 4 or less would hurt Ranked. 5 works but is forgettable. 6 is fine. 7 is good. 8 is great and ready. 9 is among the best phone games of its kind. A game with no idea of its own can't pass 6, and a game beaten by a one-line rule can't pass 5.

**Still to come:** target, balance, whack, maze, pairmatch, commonground, pipes, blockparty, trio, unblock, queens, onematch, shikaku, flood, safe, sudoku, nonogram, fillomino, hover, breaker, rally, blockfall, pinball, snake, wavefront, pool, curling, downhill, slipstream, puckrush, racing, freecell, tripeaks, swing, ricochet, orbit, vertigo, swerve, storm, divide, matchup, bubble, circuit.

## Every game, worst first

| # | Game | Overall | Fun | Skill | Clarity | Look | Feel | Goes in | The fix |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [Minefield](#minefield) | **3** | 5 | 3 | 8 | 7 | 7 | Needs a design change | Make a mine hurt: each one locks the board for 3 seconds and takes 15 points, with no floor. Do this before any round of it is ranked again. |
| 2 | [Ballpark](#ballpark) | **5** | 5 | 7 | 7 | 6 | 6 | Needs a design change | Show how close you were, loudly, every time: the gap snaps shut, the miss is measured in the open, and a run of near-perfect marks heats the ruler. |
| 3 | [Swapword](#swapword) | **6** | 6 | 7 | 7 | 8 | 7 | Needs tuning only | Name and reward the double: when one swap lands both tiles, they strike together and the swap is handed back. |
| 4 | [Roundabout](#roundabout) | **6** | 6 | 7 | 9 | 7 | 7 | Needs a design change | Make the wheel turn: part way through, one letter drives off and a new one joins, at the moment the player chooses. |
| 5 | [Ascend](#ascend) | **6** | 6 | 7 | 9 | 8 | 7 | Needs a design change | Make the slide matter: a row you finish stops sliding and locks gold, and the next number is always in a row about to move. |
| 6 | [Strikeout](#strikeout) | **7** | 7 | 8 | 8 | 7 | 7 | Needs tuning only | Make "Solve" the star: name a word with letters still hidden and every hidden letter bursts open, with a strike handed back for three or more. |

## A page a game

### Minefield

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

**How this was measured.** 20 deals a level. The computer players read only what a player can see: the repo's own board-reading bot at weak, good and near-perfect. The tapper knows nothing at all. Every run was replayed and scored by the server code.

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
| Rule: spam | 0 (0–0) | 0 (0–0) | 0 (0–0) | 0 (0–0) |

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

## The three lists

### Ready (0)

None.

### Needs tuning only (2)

- **Strikeout** (7): Make "Solve" the star: name a word with letters still hidden and every hidden letter bursts open, with a strike handed back for three or more.
- **Swapword** (6): Name and reward the double: when one swap lands both tiles, they strike together and the swap is handed back.

### Needs a design change (4)

- **Ascend** (6): Make the slide matter: a row you finish stops sliding and locks gold, and the next number is always in a row about to move.
- **Roundabout** (6): Make the wheel turn: part way through, one letter drives off and a new one joins, at the moment the player chooses.
- **Ballpark** (5): Show how close you were, loudly, every time: the gap snaps shut, the miss is measured in the open, and a run of near-perfect marks heats the ruler.
- **Minefield** (3): Make a mine hurt: each one locks the board for 3 seconds and takes 15 points, with no floor. Do this before any round of it is ranked again.
