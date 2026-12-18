# Colour Flood · Two fronts

**Verdict: OK.** A colour that suits one front can lock the other front out of the colour it needed most. In the pictured board, Yellow is a better tap for the top-left front than the great move (+6 squares against +5), and it is still the wrong one.

**The risk:** once the fronts join, it is today's game again, so the twist lives in the first half of the round. On boards where the fronts meet early it barely matters, and the deal filter has to keep them apart.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`floodWideRev 1`):
- A 10 × 14 board of glossy paint in 5 colours, flooded from the top-left.
- A move limit of par + 6.
- Par moves 40 and speed 10.

**The upgrade** keeps the paint, the tray, the white rim round the flooded pool, and the wave and dry-paint finishes.
- **New:** a second front from the bottom-right, marked ↖ and ↘ in the corners.
- **New:** two rows of paint pots, one per front. The pot holding the other front's colour shows a lock.

The gallery draws the paint as single pills. Today's merged blobs would stay.

## The rule

- Each tap repaints **one** front, which then grows into touching squares of that colour.
- **A front can't take the other front's current colour.**
- **When the fronts touch, they join:** the whole joined region takes the colour just tapped, one row of pots remains, and the game goes on as today.
- Every tap counts as a move. The move limit is par + 6, as today.

**Cut:** nothing is points-only today. Par moves (40) and speed (10) are re-split to 20 and 30.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: two fronts, top-left ↖ and bottom-right ↘, each with its own row of pots. Each tap paints one front; a front can’t take the other’s colour (the lock). When the fronts touch they join. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: ↖ takes Orange and leaves Yellow free, the colour ↘ needs next (dashed: 13 squares for ↘). | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: ↖ takes Yellow, a fair tap for ↖ (+6), but it locks Yellow away from ↘, who needed it most. This line needs 16 moves, not 13. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: the fronts met mid-board and the whole board is one colour in 13 moves, par. The wave plays as today and the edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line, then taps that gained little. The move limit (par + 6) ran out with 65% flooded; the paint runs dry as today. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the board as you left it, with the par line one tab away. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the frames were made:**
- Every frame is simulated with the rule above on one seeded board.
- The seed was picked by a small search for a board where the tempting tap is the wrong one.
- The "par" shown (13) is the gallery's two-step look-ahead line, not a proven minimum. The average line needs 16.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 10 × 10, 4 colours, two fronts with no lock. Learn steering two corners. |
| Normal | 10 × 14, 5 colours, the lock. |
| Hard | 10 × 17, 6 colours, the lock (today's Hard board). |
| Expert | 10 × 24, 6 colours, stones (today's Expert), the lock. **New:** the fronts may only join by a tap that matches colours across the meeting line (no automatic join on touch). |

## Scoring (new stamp `floodWideRev 2`, puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 30 s) + **par moves 20**, 0 at the limit (par + 6).
- **Unfinished:** 120 × flooded share × today's waste factor + up to 10 early (at most 130).
- **Older stamps:** `floodWideRev` 1 and older replay as today.

## Solver and proof

The par is the exact minimum, found by today's A* and IDA* (`floodLevelMinimum`) with the search state extended to two regions, their two colours and whether they have joined.
- **Branching:** up to 8 taps before the join (2 fronts × 4 legal colours), then as today. The bank is built offline as today.

A board is kept only if:
- today's cycle filter passes for each front: tapping the colours round in order, alternating fronts, must not finish within par + 2;
- some best tap for one front locks the other out of its own best colour, so the lock is a real decision;
- the fronts can't join before move 4 on Normal.

## Multiplayer

- **Seed and moves only:** the seed picks the board; the answer is a list of (front, colour) taps, which the server replays.
- **Rival progress at a glance:** the share of the board flooded, in per cent, as the race strip shows in frame 2.
- **The first 20 seconds:** every tap grows the pool, so the strip moves from the first second.
