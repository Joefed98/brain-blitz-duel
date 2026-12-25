# Minefield · Scanners

**Verdict: OK.** Where you drop a scanner is a real choice, and a perfectly true scan can be the wrong move: spent beside the opening, where the numbers already settle the squares, it leaves nothing for the pocket that needs it. But it only works if the deal holds a pocket logic can't settle, so the generator has to build those on purpose (today's boards need no scanner).

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`minesRev 3` on Normal, `minesHoldRev 1`; the arcade engine, scored on the arcade standard):
- The cream tiles in the metal frame, the Safe / mines left / hits / level chips, and the Reveal / Flag switch.
- Every board is cleared by logic from the opening (`minesSolve`), never a guess.
- Safe squares 150 + **No mines hit 20** + speed 30, and −5 a mine hit.

**The upgrade** keeps the board, chips, opening and chord taps.
- **New:** the switch gains a third segment, **Scan**, with the scanners left on a brass counter (2 a round on Normal).
- A scan draws a brass frame round the 3 × 3 and a brass dial with its mine count. Nothing opens; the frame stays on the board.

## The rule

- In Scan mode a tap on any square (hidden or open) shows how many mines its 3 × 3 holds. It opens nothing and costs nothing but the scanner.
- The twist's deals each hold one pocket (two on Expert) that the numbers can't settle: without a scan there, the last squares are a guess.
- A scan that reads 0 makes the whole 3 × 3 safe to tap.
- Everything else is today's rules.

**Cut:** No mines hit (up to 20, all of it lost on the first mine). It rewarded the same thing as the −5 a mine, twice; they become one clean line below.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: two scanners a round. Drop one on a square and its 3 × 3 lights up with how many mines it holds, without opening anything. Where you spend them is the decision. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: a scan on the far corner the numbers won’t reach for a while. It reads 0, so all nine squares are safe: one tap there is a second opening. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: a scan next to the opening. It is legal and reads true (1), but the 1s beside it already settle those squares, so a scanner is spent for nothing and the pocket in the top-left corner will need a guess. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every safe square open, the corner scanned and the pocket settled with the second scanner. The board clears as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. With no scanner left the top-left pocket was a guess; the guess hit a mine and the clock ran out before the board cleared. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the cleared board with both scans drawn where they were dropped. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on today's live board: the fixed intro example (seed 2107625504, Normal, 10 × 16, 16 mines), played with real taps in the logical order `minesSolve` gives.
- Every scan count drawn is the real count of the example's mines (top-right corner 0, beside the opening 1, top-left corner 1).
- **Not proved, and partly illustrative:** today's deal needs no scanner (logic clears it from the opening). The "pocket" in frames 3 to 5 is where a twist deal would put one; on this board the numbers would in fact reach it.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 8 × 12, 9 mines, 2 scanners and no pocket: scans are a free safety net, to learn the tool. |
| Normal | 10 × 16, 16 mines, 2 scanners, one pocket. |
| Hard | 10 × 16, 26 mines, 2 scanners, one pocket away from the opening, so it is found late. |
| Expert | 10 × 16, 40 mines, 3 scanners, two pockets. **New:** a scan reads a line of 5 instead of a 3 × 3 (row or column, the player turns it), so where it points matters too. |

## Scoring (new stamp `minesRev 8`, puzzle standard)

- **Today (arcade standard):** safe squares 150 + No mines hit 20 (lost on the first mine) + speed 30 (Normal full by 37 s), −5 a mine hit.
- **Proposed:** finish (every safe square open) 150 + speed up to 30 (each level's own "full by", as today) + **clean 20**, −5 per mine hit (a server count from the replay). Scanners left over score nothing.
- **Unfinished:** up to 120 by the share of safe squares opened beyond the opening, + up to 10 early, less 5 a mine (at most 130). Today an almost-clear board can score near 150 unfinished; this brings it under the finish.
- **Older stamps** (`minesRev` 1 to 7) replay and score exactly as today.

## Solver and proof

- `minesSolve` gains the scan as a move: a scan adds a sum constraint on its 3 × 3 (a line of 5 on Expert) to the pair and total rules it already uses.
- `minesBoard` keeps a deal only if:
  - logic alone **stalls** with squares left (the pocket);
  - some placement of the level's scanners lets logic clear the board, and the solver records the best placement;
  - a scan spent beside the opening (any 3 × 3 whose squares the opening's numbers already settle) leaves it unclearable, so the choice matters.
- The scan is a new input on the arcade engine (`b` 2 on the tap input), recorded on its tick and replayed by the server, like Reveal and Flag.

## Multiplayer

- **Seed and moves only:** the seed deals the board and the pocket; scans are inputs in the log, replayed on the server.
- **Rival progress at a glance:** safe squares open (n of 93), as today, plus scanners left on the race strip's dot.
- **The first 20 seconds:** the opening plays as today; a good player scans the far corner early for a second opening.

## Decisions for Joe

1. **Deal pockets on purpose (boards that need a scan), or keep today's logic-only boards with scans as a speed tool?** Recommend pockets: without them the scanner changes nothing a strong player does.
2. **Two scanners on Normal and Hard, three on Expert?** Recommend yes.
3. **Expert's line-of-5 scan?** Recommend yes, but it is the first thing to drop if Expert gets crowded.
