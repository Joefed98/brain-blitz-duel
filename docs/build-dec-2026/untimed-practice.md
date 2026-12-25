# Practice with no clock (plan, 24 December 2026)

**Accepted by Joe, 25 December 2026: all 16 recommendations as they stand. Not to be built until the current gameplay batch has
shipped.** The proof Joe asked for first is done: [all 47 puzzles pass](#the-proof), with one small fix to make in five of them.

A plan and pictures only. No app code is changed on this branch. Read against `claude/gameplay-batch-dec22` at `31d546b69`.

## In short

- **It works, for 47 of the 60 puzzles.** Two more (Word Thief, Minefield) could follow. Eleven should never have it: all
  eight Speed games, and Common Ground, Three Cups and Landing Lights.
- **The adviser's reading holds**: puzzles only, no score, no stars, nothing counted, "Solved" and the time instead.
  Testing it turned up five things to add:
  1. **Hiding the clock is not enough.** The server ignores moves made after the limit. A slow solve of Lightbender,
     Blueprint, Untangle or Codebreaker would come back as 0. The round itself must be dealt with a very long limit.
  2. **A stuck player needs a way out.** With no buzzer, nothing ends the round, so it needs "Show answer".
  3. **"Solved" doesn't fit Ballpark**, which is about closeness. Its box says "Placed".
  4. **Forage and Trio need a Done button**, because today they play on for extras until the clock stops them.
  5. **An uncounted Practice row still leaks.** The season pass reads every row to decide which games you have played, so an
     untimed round should save no row at all.
- **Name:** "No clock", beside "Timed", straight under the levels.
- **Proved:** the server's grader marks all 47 as solved after 2 hours, at every level. After about 2 h 46 min, five of them
  would lose the solve unless one small thing is fixed first (see [the proof](#the-proof)).
- **Cost:** four pull requests. The biggest part is not the clock: it is fitting "Solved" into 47 different boxes.

## The pictures

Drawn on the live screens of this branch: real deals, solved through the real buttons and graded by the server's code, with the
changes laid over them. The times and "Slips 2" are sample figures.

| | 375 × 667 | 390 × 844 |
| --- | --- | --- |
| Gridlock, game page | <img src="untimed-practice/gridlock-game-page-375x667.webp" width="300"> | <img src="untimed-practice/gridlock-game-page-390x844.webp" width="300"> |
| Gridlock, finish | <img src="untimed-practice/gridlock-finish-375x667.webp" width="300"> | <img src="untimed-practice/gridlock-finish-390x844.webp" width="300"> |
| Box Six, game page | <img src="untimed-practice/box-six-game-page-375x667.webp" width="300"> | <img src="untimed-practice/box-six-game-page-390x844.webp" width="300"> |
| Box Six, finish | <img src="untimed-practice/box-six-finish-375x667.webp" width="300"> | <img src="untimed-practice/box-six-finish-390x844.webp" width="300"> |

Two extra, to show the header during play (still ring, no countdown):

| Gridlock, playing | Box Six, playing |
| --- | --- |
| <img src="untimed-practice/gridlock-play-390x844.webp" width="300"> | <img src="untimed-practice/box-six-play-390x844.webp" width="300"> |

Every difference from today's screens:

- **Game page:** the new Timed / No clock row; "no time limit" in place of "60 seconds"; Best and Stars replaced by one
  message in the same space; "The ranked game" gone from the Normal line; "Play Normal, no clock" on the gold button.
  With Timed chosen, the page is today's page plus the new row.
- **On the small phone** the row pushes "How to play" and "Challenges" below the first screen, so they need a scroll.
- **Header:** the ring stays whole, still and grey. No red digits.
- **Box:** "Solved" where the score was, facts where the points were, "No clock, so no score" as the line. Box Six's box has
  two coins instead of three on its second row.

## 1. Which puzzles suit it

**Yes** = in the first build. **Later** = works, but costs more. **No** = the clock is the game.

### Speed: none of the eight

| Puzzle | Verdict | Why |
| --- | --- | --- |
| Ascend | No | Finding numbers in order. With no clock there is nothing to work out, only looking |
| Don't Break the Chain | No | The time allowed for each tap is the whole game |
| Bonk | No | Targets pop up and hide on a fixed timetable |
| Tenfall | No | Pieces fall on a fixed timetable |
| Pull! | No | Clays fly on a fixed timetable |
| Snap | No | The cards turn themselves over; you react |
| Hundred Metres | No | It is a race |
| True Colours | No | Each card gives you a second or three. Unhurried, the trick stops working |

### Attention: four of the seven

| Puzzle | Verdict | Why |
| --- | --- | --- |
| Double Take | Yes | Spotting differences is still a puzzle at any speed. Wrong taps can still lose it |
| Bomb Defusal | Yes | Pure deduction. The countdown drawn on the bomb's case needs a resting face |
| Matchmaker | Yes | The opening look at the cards stays timed, because memory is the game. The rest is free |
| Labyrinth | Yes | A maze is still a maze. The gates keep opening and shutting; they repeat for ever, so they never run out |
| Common Ground | No | Any pair can be found by looking long enough. The target is a number of pairs against the clock |
| Three Cups | No | Following the shuffle at its own speed is the game |
| Landing Lights | No | Built on the arcade engine, on a fixed timetable |

### Word: eight of the nine

| Puzzle | Verdict | Note |
| --- | --- | --- |
| Nucleus, Interlock, Slider, Lookout, Roundabout | Yes | |
| Strikeout, Swapword | Yes | Can still be lost by running out of strikes or swaps |
| Forage | Yes | Needs Done once the goal is reached |
| Word Thief | Later | Its letters arrive on the server's clock, so a relaxed player would mostly wait for them |

### Number: all six

| Puzzle | Verdict | Note |
| --- | --- | --- |
| Counterweight, Exact, Integer Pyramid, Checkout, Kakuro | Yes | |
| Ballpark | Yes | Never "solved": all 15 numbers get placed. The box says "Placed", with average closeness |

### Pattern: all twelve

| Puzzle | Verdict | Note |
| --- | --- | --- |
| Gridlock, Tessellate, Chroma Lines, Skid, Heave, Topsy-Turvy, Blueprint, Untangle | Yes | |
| Turntable | Yes | Has a clock figure written into its file; check whether today's board uses it |
| Lightbender | Yes | Can still be lost by running out of shots |
| Pipeline | Yes | The water still runs in real time once released. Its screen has 120 seconds written in and must read the round's limit |
| Trio | Yes | Needs Done once the goal is reached |

### Logic: seventeen of the eighteen

| Puzzle | Verdict | Note |
| --- | --- | --- |
| Box Six, Hanoi, Mosaic, Tents and Trees, Shikaku, Lamplighter, Ball Tracker, Trail, Loopline, Regions, Island Link, Crowns, Round Trip | Yes | The best fit in the app |
| Polypotions, Safe Cracker, Colour Flood, Codebreaker | Yes | Any limit on moves, tries or rows stays |
| Minefield | Later | Runs on the arcade engine with a fixed length; a long round means a much longer replay on the server |

**Total: 47 yes, 2 later, 11 no.** Arcade games: none, as the adviser said.

## 2. What the player sees

**In place of the clock.** The ring round the game's picture stays whole, still and grey. No red last ten seconds, no warning
sound or music change. No running count-up either: a clock counting up is still a clock.

**Ending it.** Four ways:

| How | What shows |
| --- | --- |
| Solve it | The game's own winning finish, its box with "Solved", then the answer screen |
| Run out of moves, tries or strikes | The game's own losing finish, "Not solved", then the answer screen |
| Done (Forage, Trio, and Lookout as today) | The winning finish once the goal is met |
| Show answer, in the ⋮ menu, with "Show the answer? This ends the puzzle" | No finish. Straight to the answer screen |

Losing finishes that act out the clock running out are never used here.

**The box.** The same object, in the same place, with the same button:

1. "Solved" in place of the score. No count-up.
2. Two to four facts in place of the points: the time, then what the server already works out for that game. For example,
   Gridlock: Time, Moves, Par. Box Six: Time, Slips.
3. "No clock, so no score".
4. Continue.

**The answer screen.** The same board and answer. No score, points list, stars, "new best", Challenge a friend or "Play Hard"
nudge. Play again deals another puzzle with no clock.

**Time taken** is the server's: from the start it stamped to the answer arriving. It includes time with the phone locked,
because the server cannot see that. Under an hour it reads "7:45"; over that, "1 h 5 min".

## 3. Where the choice sits, and its name

A two-way switch, straight under the four levels, using the same tiles. The page already has a slot for a game's own option
(Tempo's track uses it), but it is lower down and would be hidden on the small phone, so this row goes above the level's line.

- It shows only on the 47 puzzles. The other games' pages don't change.
- Timed is the default. The phone remembers the choice for each game, as it does the level, and the gold button always says it.
- Links, Home, challenges and King of the Hill always open the timed game.

| Option | On the switch | On the button | For and against |
| --- | --- | --- | --- |
| **A. No clock** (recommended) | Timed / No clock | Play Normal, no clock | Says exactly what changes, and fits everywhere |
| B. Take your time | Timed / Take your time | Play Normal, take your time | Warmer, but long for the button and could sound like advice |
| C. Relaxed | Timed / Relaxed | Play Normal, relaxed | Friendly, but sounds like an easier puzzle, which it isn't |

## 4. Hints and undo

**Neither, in the first build.** Show answer is the only new control.

- **Undo:** many of the move-by-move puzzles already have it (Gridlock, Heave, Skid, Topsy-Turvy, Crowns). The agreed rules say never to add one to Exact, Blueprint, Chroma Lines,
  Lightbender, Ball Tracker, Interlock or Tessellate, and Slider's was taken out on purpose. A different set of buttons with
  the clock off would also mean two versions of each game to test.
- **Hints:** probably the most wanted extra, but a good hint is a separate piece of design for each puzzle, and it must come from
  the server because phones never hold the answer. If players use Show answer a lot, start with the Logic grids.
- **Carrying on later:** more useful than either. Today, closing the app loses a Practice board. That matters more when a puzzle
  can take 20 minutes. It is the last, optional step in the build.

## 5. What is stored, and what the server grades

**The deal.** The same dealing code, puzzles, levels and version stamps as timed Practice. After dealing, the server does two
things: sets the round's own limit to 24 hours, and puts a "no clock" mark in the sealed half, which the phone can neither read
nor change. A timed round can't become an untimed one, or the reverse. "Same puzzle again" must carry the mark across.

**Rounds stay identical.** Rooms, the Daily, rated and tournaments use their own dealing path and never see the mark. No version
stamp changes and no stored round is touched.

**The grade.** The phone sends its moves, as now. The server replays them with today's grader, then sends back only: solved or not,
the time, the facts and the answer. The grader still works out a number inside, because speed is part of it, but with a
24-hour limit that number means nothing (a two-hour Box Six scores 177). The server drops it before replying.

**What is saved:** no Practice result. Only the usual fingerprint that stops a deal being answered twice, and one analytics
event of its own kind.

### The proof

Run on 25 December 2026, outside the app and with no app code changed. Real Practice deals were solved far too slowly by scripted
players and marked by the server's own grader. "Solved" means the grader itself called it a correct finish.

**Result: all 47 come back solved under the long limit, at Easy, Normal, Hard and Expert.**

The nine that were still open, on five deals at each level (20 deals a puzzle, 180 in all):

| Puzzle | Solved at 30 min | 2 hours | 3 hours | 23 hours | Same solve at 30 min with today's limit |
| --- | --- | --- | --- | --- | --- |
| Trio | 20 of 20 | 20 | 20 | 20 | 0: moves dropped |
| Ball Tracker | 20 of 20 | 20 | **0** | **0** | 20 |
| Crowns | 20 of 20 | 20 | 20 | 20 | 20 |
| Round Trip | 20 of 20 | 20 | 20 | 20 | 0: moves dropped |
| Turntable | 20 of 20 | 20 | **0** | **0** | 20 |
| Safe Cracker | 20 of 20 | 20 | 20 | 20 | 20 |
| Lamplighter | 20 of 20 | 20 | 20 | 20 | 20 |
| Topsy-Turvy | 20 of 20 | 20 | 20 | 20 | 20 |
| Pipeline | 20 of 20 | 20 | 20 | 20 | 0: moves dropped |

- Each deal was also solved quickly on today's timed round, to show that the scripted player was right: 180 of 180.
- Each was also sent in unfinished, to show that the long limit doesn't pass everything: 0 of 180 came back solved.
- The earlier misses were the scripted players' fault, not the grader's: they didn't know the newest rules of these games.

The other 38 were run again for longer: 36 on one deal at each level, and Gridlock and Chroma Lines on five. All were solved at
about 2 hours (Forage, at 3 to 5 hours). At 20 hours or more, 35 were still solved; Blueprint, Untangle and Codebreaker were not.

**The one fix needed.** Ball Tracker, Turntable, Blueprint, Untangle and Codebreaker read the time of each move as at most seven
digits, which runs out at 2 hours 46 minutes. Any later move is silently thrown away, so a player who left the puzzle open for
an afternoon would come back, solve it, and be told they hadn't. The fix is to allow eight digits. I tried that in a throwaway copy, and all
five were then solved at 20 hours or more, at every level. It should apply to no-clock rounds only, so that every stored round reads
exactly as before. Word Thief has the same limit, if it ever follows.

**What this doesn't prove.** It tests the grader, not the play screens. The screens' own written-in clocks (Pipeline's
especially), phones going to sleep, and very long move lists still need testing in the build.

**Long move lists.** Several games cap how many moves they send. A person taking an hour could reach that
in Polypotions (300), Turntable, Ball Tracker, Trio and Untangle (400 each), Pipeline (450) or Heave (800). The build must test
each cap and never lose a solve silently.

## 6. Staying out of every best, star and statistic

One rule at one point on the server: **if the mark is there, stop before anything is recorded.** That is safer than saving a row
and asking every reader to skip it.

| Place | How it stays out |
| --- | --- |
| Bests, stars, crowns, gems | Worked out from saved Practice rows. No row |
| Challenges, badges, coins (joules), season pass, Joulz Plus counts | Same. The pass's "games played before" list reads every row, even uncounted ones, which is why there must be none |
| Brain profile | Reads counted rows only. No row |
| Leaderboards, King of the Hill | The mark is refused on a hill deal |
| Rated | Recorded runs come from saved Practice deals. None is saved |
| Challenge a friend | Needs a saved round. The button isn't shown |
| This phone's own best, goals and "recently played" | The phone skips those steps too. "Recently played" may include it: see decision 9 |
| Analytics | Its own event, so average scores and round lengths don't move |

One new check would play an untimed round and prove that none of these changed.

## 7. What it means for the levels

- **All four levels work**, with the same boards and rules. Easy to Expert still means something, because every level changes
  the puzzle itself, not only the time.
- **Some levels get closer together.** The clock shortens as the level rises in Nucleus, Interlock, Forage, Lookout,
  Roundabout, Strikeout, Swapword and Bomb Defusal, so their Hard and Expert lose part of their bite. In most Logic
  and Number puzzles it stays the same or gets longer, so little is lost.
- **No star or crown** can be earned. The stars on the level tiles are the timed ones and stay visible.
- **The level's own line** may mention seconds in a few puzzles; with No clock on, those words must go.
- The 24-hour limit is set on the deal, never in the level settings, so the rule that no level runs over 120 seconds stays as it is.

## 8. What it costs to build

| Step | What | Size |
| --- | --- | --- |
| 1. Server | The mark, the long limit, eight-digit move times in five puzzles, the reply with no score, recording nothing, and a check that keeps all 47 proved | Medium |
| 2. The way in, and a first six puzzles | The switch, still ring, Show answer, the answer screen without a score; Gridlock, Box Six, Kakuro, Crowns, Hanoi, Heave | Medium |
| 3. The other 41 | "Solved" and facts in each box; Done for Forage and Trio; Pipeline's written-in clock; Bomb Defusal's resting face; Ballpark's wording | **Large** |
| 4. Optional: carry on later | Save an unfinished board on the phone | Medium |

- **Why step 3 is the big one:** every puzzle has its own box, built for a number of up to three digits. Box Six drops each digit
  onto its own coin. Each needs "Solved" and "Not solved" to look right at both sizes, and Joe's eye on it.
- **No new art, sound or music**, no change to the database, and no real change in running cost: one deal and one grade a round.
- **Online only at first.** Saved offline puzzles are sealed in advance as timed ones. Offline would need its own packs.
- **Not in this build:** Word Thief and Minefield.

## Decisions

Joe accepted every recommendation on 25 December 2026.

| # | Decision | Accepted |
| --- | --- | --- |
| 1 | Build it at all? | **Yes**, after the current gameplay batch has shipped, so the boxes have stopped moving |
| 2 | Which puzzles? | **The 47.** Never the 11. Word Thief and Minefield later, if asked for |
| 3 | The name | **A, "No clock"** |
| 4 | Where it sits | **Straight under the levels**, as drawn, though it pushes two buttons down on the small phone |
| 5 | Default | **Timed**, and remember the choice for each game |
| 6 | In place of the clock | **A still grey ring.** No count-up |
| 7 | Show the time taken at the end? | **Yes**, on the box only. Never compared or kept |
| 8 | Any reward at all? | **None**: no score, stars, bests, challenges, coins or places |
| 9 | May it appear in "recently played" on Home? | **Yes.** It is a shortcut, not a statistic, and it opens the timed game |
| 10 | Show answer for a stuck player? | **Yes**, in the ⋮ menu with one confirmation |
| 11 | Hints or extra undo? | **No** for now |
| 12 | Forage and Trio: add Done? | **Yes**, only with the clock off |
| 13 | Ballpark says "Placed", not "Solved"? | **Yes** |
| 14 | Carry on after closing the app? | **Yes, but last** (step 4), once people are using it |
| 15 | Offline? | **Not at first** |
| 16 | Ship the first six puzzles alone, or wait for all 47? | **Wait for all 47** before players see it. Joe looks at the six first |
