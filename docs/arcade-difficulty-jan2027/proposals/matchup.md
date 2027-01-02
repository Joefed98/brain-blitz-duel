# Gemstone: call the drop (proposal, nothing built)

**The problem.** A computer that never thinks, and just plays the first match it finds from the top of the board, scores 150 on every level. That is level with a good player on Normal and above one on Hard and Expert. The same rule reading from the bottom of the board is stronger still: 200 on Normal. Both are fast: they swap half a second after the board stops. (Waiting for the hint the game really shows, and playing only that, scores 24 on Normal. The fault is speed, not the hint.)

**Why.** Everything the score counts grows with the number of swaps. In 90 seconds the rule makes 75 swaps and a good player makes 39. So the rule clears more gems, meets more colour goals and gets more refills by luck than somebody who looks.

**What I tried with tuning alone** (80 boards a level, the middle score, thoughtless rule against good player)

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Today | 150 / 168 | 150 / 149 | 150 / 142 | 150 / 119 |
| Pay moved from gems, goals and refills to chests (paid row by row) and to lines of 4 and 5 | 84 / 154 | 100 / 148 | 123 / 126 | 123 / 116 |
| Goal sizes and "full at" figures moved, master still at 185 on Normal | | 125 / 145 | | |

The bar is 40 below good on Normal and 30 below on Hard and Expert. Tuning gets there on Easy and comes close on Normal only by cutting the master's average from 186 to 170, and the rule that reads from the bottom still scores about 150. On Hard and Expert nothing reached it: there the rule beats a good player at everything the game counts. None of this is in the game. It stays as it was.

**The one change.** Only a refill you called in advance scores.

1. Above each column you can already see the next gems. Tap one of those columns before you swap. It lights up.
2. Make your swap. If a gem from the lit column falls in and lands in a line of its own, it bursts as a **called refill** and the column flashes gold.
3. If it does not, the light goes out and that call is spent. You have 30 calls a round on Normal (36 Easy, 24 Hard, 20 Expert), shown as a number beside the tray.

Lines made by luck still clear gems and still count for goals, but earn nothing as refills. Points: called refills 100, goals 40, chests 40, gems 20 (today 40, 60, 50, 50).

**Why it works.** Speed cannot fill it. The blind rules land 1 to 4 calls in 30, because calling at random nearly always misses. A player who looks up lands 17.

**What it should score** (a rough model on 40 boards a level; its players read only the gems the tray shows)

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Rule, from the top | 76 | 75 | 78 | 72 |
| Rule, from the bottom | 121 | 100 | 98 | 92 |
| Beginner (spots half the easy calls) | 77 | 57 | 70 | 69 |
| Good | 171 | 155 | 160 | 160 |
| Master | 200 | 180 | 180 | 180 |

Hard and Expert would then be tuned down for a good player. That is ordinary tuning.

**Smallest version.** The tap on the tray, the lit column, the count of calls left, and the new points. The board, the tray, chests, ice, stones and the levels stay. It needs a new stamp, new proved boards and a new practice demo.

**The risk.** It is one more thing to learn. A newcomer who never calls would score about 60 on Normal, so on Easy the tray should glow when a call would land. The tap must also be easy to hit: the tray is small, and a missed tap would feel unfair. Try it on a phone before the rest is built.

**If you say no.** The game stays as it is now. It would be better left out of ranked play than dealt there, because the fastest thumb wins.

Drawing: `matchup.svg` beside this page.
