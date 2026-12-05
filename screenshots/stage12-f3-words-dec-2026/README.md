# Stage 12 F3 follow-up: the moment name once; the buzzer's words

Display only, no stamp. Stacked on #638.

## 1. The moment name shows once (built)

Bomb Defusal, Double Take and Labyrinth stamp their moment name on the board in their own finish (F2): Clean cut,
Spotted and On par. Until now a perfect run also drew the name twice more: under the logo in the signature beat, and
over the reveal's score. Both of those labels come from `signatureMomentName` (`src/lib/fx/signature.ts`).
`STAMPS_OWN_MOMENT` now turns them off for these three games, so only the stamp shows the name. Every other game is
unchanged.

`moments-390x844.webp` and `moments-375x667.webp` show perfect runs (score 200), one row per game:

| Column | Bomb Defusal and Labyrinth | Double Take |
|---|---|---|
| 1 | the beat at +1.0 s (logo, no name) | +1.7 s |
| 2 | +1.5 s | +1.9 s |
| 3 | the stamp at +2.4 s | the stamp at +2.15 s |
| 4 | the reveal (no name over the score) | the reveal |

## 2. The buzzer's words (not built: Joe to choose)

`buzzers-390x844.webp` and `buzzers-375x667.webp` show each game's buzzer beside its time-out reveal.

The ask was for the buzzer to use the reveal's word. In these seven games that word is a count of what is right. The
buzzer can't make that count: it runs on the phone at the buzzer with the puzzle's public half, and the solution stays
on the server (rule 5). The reveal is the first moment the solution reaches the phone. So the buzzer counts what is on
the board, and putting the reveal's word on that count would print a wrong figure, such as "3 dials right" when it is
really counting clues.

| Game | Buzzer today | Reveal | The ask: buzzer becomes |
|---|---|---|---|
| Safe Cracker | 1 of 4 clues met | 0 of 4 dials right | dials right |
| Loopline | 8 of 15 numbers met | 11 of 22 lines right | lines right |
| Box Six | 11 of 22 squares filled | 11 of 22 squares right | squares right |
| Mosaic | 17 of 34 squares filled | 17 of 34 squares right | squares right |
| Regions | 15 of 31 squares filled | 15 of 31 squares right | squares right |
| Trail | 6 of 26 squares placed | 6 of 26 squares right | squares right |
| Tents and Trees | 6 of 12 tents pitched | 6 of 12 tents right | tents right |

That is seven games, not six. The audit's lines grouped Box Six, Mosaic, Regions and Trail together.

The figures in the table come from these shots. In some games the two numbers happen to match only because nothing
was wrong. Options, each display only:

- **A. Keep as is.** Each screen states what it counts truthfully.
- **B. The buzzer shows no count for these seven.** It shows "At the buzzer" and a share ring with no number, and the
  reveal gives the count.
- **C. The buzzer counts what the rules alone can confirm, in the reveal's own words.**
  - Regions: squares in finished regions.
  - Tents and Trees: tents with a tree and no neighbour.
  - Box Six: squares with no clash.
  - Safe Cracker, Loopline, Mosaic and Trail still can't, so they keep A or B.
- **D. The reveal adopts the buzzer's word as its headline**, with "right" kept in its tally line.
