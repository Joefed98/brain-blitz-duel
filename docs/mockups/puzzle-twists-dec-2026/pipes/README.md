# Pipeline · Controlled water release

**Verdict: OK.** Today's puzzle is untouched; the valve adds a race against your own water. A turn that joins a pipe to the network (today's counter goes up) is wrong if the water gets there first and locks it the wrong way round. It bites only near the water front, so it is a timing decision more than a new logic.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`pipesRev 5`, with `puzzleScoreRev 3` and `speedPar 1`):
- Steel pipe tiles on a dark board; tap turns a tile clockwise, a long press or swipe turns it back.
- Pipes joined to the source light blue with water; open ends of the lit network show red caps.
- Turns against par (58 here), "n / 49 connected", Undo and Reset.
- The source tile carries a red valve wheel already.

**The upgrade** keeps all of that.
- **New:** the valve is shut at the start, so no pipe is lit. The counter still says how many pipes are joined.
- **New:** a valve chip under the board: "Valve shut · tap to open", "Valve open · 1 s a step", "Spill · valve shut". The source tile is the tap target.
- **New:** today's lit look now means wet. A wet pipe shows a small padlock and cannot be turned.
- **New:** a spill draws today's loss puddle at the open end.

## The rule

- Turn pipes as today while they are dry.
- Tap the valve when you choose. The water then moves one pipe further along joined pipes every second.
- A wet pipe locks.
- If the water reaches an open end, it spills: the valve shuts and the water drains back over 3 s. Every pipe unlocks and you can try again. The clock keeps running.
- **Finish:** every pipe wet and no open end. The clock stops when the last pipe fills, so opening the valve early saves up to the network's depth in seconds (12 s on this board). Opening it late is safe but slow.

**Cut:** nothing. Today's only extra is par turns, which counts turns, a real decision. It grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: the valve on the source starts shut. Turn pipes while they are dry; tap the valve when you choose. The water then moves one pipe on every second, and a wet pipe locks. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the corner round the source set first, then the valve opened. The water follows pipes already right while the next ones are turned just ahead of it. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: one tap turns the pipe above the water so it joins (today’s counter goes up). The water runs in and locks it, and its other arm faces the side of a straight: a spill. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every pipe right and the water reaches the last one with no spill. The board fills as today, and its edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The locked pipe spilled and shut the valve, draining it back cost the time, and the clock ran out with the top half dry. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution full of water, the red wheel marking the valve, and the summary row saying when it was opened. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the live intro example (7 × 7, source bottom right), with real taps.
- Wet and dry pipes are worked out from the solution: each pipe's water distance from the source along the solved network (`source/live/games/pipes.ts`).
- The average move is checked against the board: the pipe above the water (row 5, column 6) is dealt └. One tap gives ┌, which joins the wet pipe below it, but its east arm faces a north-south straight. The solution needs two taps (┐).
- Not proved beyond that: the frames show one line of play. A generator for the twist is not needed (today's boards serve).

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 5 × 5, slow water (2 s a step), and a spill drains in 1 s. Learning to open the valve before the end. |
| Normal | 7 × 7, 1 s a step, 3 s to drain a spill. |
| Hard | 8 × 8. **New:** the water speeds up to 0.5 s a step once half the board is wet, so an early valve is a bigger risk late on. |
| Expert | 8 × 11. **New:** the valve cannot be shut: a spill floods the board, and the round ends there with the unfinished credit. |

## Scoring (new stamp `pipesRev 6`, puzzle standard)

- **Today:** speed 40 (full by 60 s; Hard 70 s, Expert 96 s) + par turns 10.
- **Finish:** 150 + speed up to 30 (full by 60 s, timed to the last pipe filling) + **par turns 20** (full at par, 0 at twice par, as today). Spills cost only time.
- **Unfinished:** up to 120 by share of tiles turned to the solution (today's measure), + up to 10 early (at most 130).
- **Older stamps:** `pipesRev` 1 to 5 replay as today.

## Solver and proof

- Today's boards and par stand as they are (`pipesSolve.server.ts`, the stored solution and par).
- The server replays the tap log with times: valve tap, turns, and the water's spread each second (pure from the log, no wall clock). A turn on a wet pipe is refused by the replay as by the phone.
- The water's order is fixed by the board: breadth-first from the source along joined pipes. The proof needed for each build: the replay of the fewest-turns line with the valve opened first reaches 200 (the solution is never wrong, so it never spills).

## Multiplayer

- **Seed and moves only:** the seed deals today's board; the answer is today's tap log plus the valve tap time.
- **Rival progress at a glance:** valve open or shut, and pipes wet (n of 49).
- **The first 20 seconds:** the corner round the source is forced, as today; who opens the valve first is visible at once.

## Decisions for Joe

1. **Joined but dry.** Today lights the joined network; with the valve shut nothing lights. Keep a faint outline on joined dry pipes? Recommended: no, the counter says it; the glow stays the water.
2. **Water speed on Normal.** 1 s a step (12 s to fill this board) or 0.5 s? Recommended: 1 s, so early opening is worth real seconds.
3. **Spill.** Drain and retry (recommended, Easy to Hard) or end the board (Expert only)?
