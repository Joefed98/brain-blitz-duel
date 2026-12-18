# Mosaic · Linked lines

**Verdict: OK.** A fill can match its own clue and every clue on show and still be wrong, because a linked line has to copy or mirror its partner. In the pictured grid, row 2's 3 at columns 5 to 7 fits everything you can see, but column 5 must copy column 4, which has its gap in row 2. It is a real reading step, but on an 8 × 8 it only bites on one or two lines a board, so it sits below Kakuro's supply.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`depthRev 2`, `nonogramDeadlineRev 1`, `notesRev 1`):
- The teal-glass board on cream squares, clues in the gutters, Fill and Cross, undo and restart.
- "Lines matched n/16" over the board; the picture paints in on a win.
- Clean picture 10.

**The upgrade** keeps all of that.
- **New:** a brass chain joins two linked lines along the clue gutter, and the linked line's clue is replaced by a brass chip: "⇄ 1" (this row is row 1 mirrored, left to right) or "= col 4" (this column is a copy of column 4).
- The partner keeps its clue; the linked line has none of its own.
- The chain turns gold when both lines match, red when they can't.

## The rule

- One or two pairs of lines per board are linked: **copy** (=, the same squares in the same order) or **mirror** (⇄, the same squares reversed).
- The linked line shows no clue. Everything else is today's rules.
- A line can be linked to a line of the other direction on Expert only (a row read as a column).

**Cut:** nothing. Clean picture counts wrong squares, which the link now causes more of; it grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: brass chains link two lines, and the linked line shows the chain instead of its clue. Row 4 is row 1 mirrored (its chip reads ⇄ 1); column 5 is a copy of column 4 (= col 4). | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: row 1’s 5 is fixed at columns 3 to 7, so its mirror goes straight into row 4 at columns 2 to 6. One clue, two lines filled. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: row 2’s 3 at columns 5 to 7. It fits every clue on show, but it puts a square in column 5 where column 4 has its gap, so the copy can’t hold. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every line matched, row 4 the mirror of row 1 and column 5 the copy of column 4. Lines matched reads 16/16 as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. Row 2 sat one square left of the copy, column 5 never matched column 4, and the clock ran out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution with both links shown, so the player sees how the hidden clues followed their partners. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on today's live board: the game's fixed intro example (8 × 8, Normal), played with real taps.
- The links are ones the example's answer already has: row 4 is row 1 mirrored, and column 5 equals column 4.
- **Searched, not built:** a line-by-line solver in the gallery session counted the pictures that fit the clues left on show. With row 4's and column 5's clues hidden there are **4 pictures**; with the two links there is **exactly 1**, the example's. (One of the three wrong ones is row 2 at columns 5 to 7, frame 3.)
- Not proved by the game's own solver: the build re-checks with `countNonoSolutions`.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 5 × 5 with one copy link, lines lock once right (today's Easy). |
| Normal | 8 × 8 with two links, one copy and one mirror, as pictured. |
| Hard | 9 × 11 with two links whose partners are far apart, so the link is read across the board, and fewer lines solvable on their own. |
| Expert | 9 × 14 with three links. **New:** a row may be linked to a column (row 3 read left to right is column 6 read top to bottom), on top of today's two-line steps. |

## Scoring (new stamp `nonogramRev 1`, puzzle standard)

- **Today:** 150 + speed up to 40 (full by 60 s) + clean picture 10, −2.5 per wrong square.
- **Proposed:** 150 + speed up to 30 (full by 60 s; Hard and Expert keep their own times) + **clean picture 20**, −5 per wrong square ever filled (a server count from the moves).
- **Unfinished:** up to 120 by the share of squares right, + up to 10 early (at most 130), as today.
- **Older stamps** (no `nonogramRev`) replay and score exactly as today.

## Solver and proof

- `countNonoSolutions` takes the links as constraints: a linked line's candidates are its partner's candidates copied or reversed, and the linked line gets no clue of its own.
- A board is kept only if:
  - it has **one picture with the links**;
  - it has **two or more without them** (the linked lines' clues hidden), so the link is needed;
  - `nonoLogicSolve`, given a link step ("this line is that line reversed"), finishes it at the level's reasoning.
- `generateNonogramLevel` already draws mirror-symmetric pictures, so mirror pairs are common; the generator picks pairs from the answer and hides their clues.

## Multiplayer

- **Seed and moves only:** the seed deals the picture and the links; the answer is today's square timeline.
- **Rival progress at a glance:** lines matched (n of 16), as today.
- **The first 20 seconds:** the long lines (6, 5) still fill at once; the link pays off as soon as the partner is done.

## Decisions for Joe

1. **Both link kinds on Normal, or copy only?** Recommend both (as pictured): the mirror is what makes a fitting fill wrong.
2. **Row-to-column links on Expert only?** Recommend yes: they are hard to read on a phone.
