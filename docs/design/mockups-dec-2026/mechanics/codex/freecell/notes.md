# Free Cell  ·  Cards & Board  /  87

Strong already. An empty column is valuable enough to plan several moves around. Keep the open tableau and every legal card transfer.

**My pick is Moving vacancy.** A good player empties a column. A master knows exactly when to fill it again.

[Open the three strips](sheet.jpg)

130 for cards home, 30 for move efficiency and 40 for managing space. Each row is a separate proposal.

## A · Borrowed cell

Expose the ace → Take the loan → Park the blocker → Repay on the next home

- **Play**  Bank a legal foundation move to unlock one temporary cell for three tableau moves. Return its occupant before moving home again or the loan rewinds at full move cost.
- **Mastery**  Stage a long alternating run so the parked card becomes its new bottom before the loan closes.
- **Score**  20 per repaid loan freeing an entire column, two loans.
- **Versus**  Race identical deals. Rewinding a failed loan costs moves and time.

## B · Moving vacancy

Clear a column → Stack a legal run → Transfer the column → Use the new vacancy

- **Play**  Declare a vacant column as a relay. Fill it with a legal run that empties another column and use that new space on the following move.
- **Mastery**  Build the donor column backwards while preserving the empty cells needed to carry the run.
- **Score**  10 per relocation followed by a different legal run into the new vacancy, four distinct donors.
- **Versus**  Race the same deal. A travelling vacancy speeds up both transfers.

## C · Hands off

Reserve one cell → Expose the low card → Route through a column → Send the card home

- **Play**  Tap an empty cell to put it out of use until the next five cards go home. Unlock early to abandon the call.
- **Mastery**  Choose a stretch where the lost capacity forces no extra shuffles and avoid triggering the next home chain too early.
- **Score**  10 per completed five-card reservation, four separate stretches.
- **Versus**  Race with the same foundations. A cramped stretch loses time.

## Deal check for Moving vacancy

Find four donor columns that can be emptied legally into another column and immediately reused. Verify real transfer capacity before each move and count every transfer toward move par.

### Replay and art

Signed plate from [codex/cards-board-directions-dec26](https://github.com/Joefed98/brain-blitz-duel/tree/codex/cards-board-directions-dec26/docs/design/mockups-dec-2026/cards-board/review-fix/freecell/), `freecell-mid-390x844.png`. See [the deal and scoring rules](../README.md) for the joint 200 test.

Local Practice probe at 390 × 844 on `b6cdac5858` using scripted controls. The stage reported tick 501 at the last sample. This run exercised the existing build. The deal check above is a proposed acceptance test.
