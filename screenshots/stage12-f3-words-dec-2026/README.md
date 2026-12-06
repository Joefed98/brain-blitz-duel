# Stage 12 F3 follow-up: the moment name once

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

## 2. The buzzer's words: no change (Joe chose option A)

The seven games that count one thing at the buzzer and another on the reveal keep their own words: Safe Cracker,
Loopline, Box Six, Mosaic, Regions, Trail and Tents and Trees. The buzzer runs before the solution reaches the phone,
so it counts what is on the board ("clues met", "squares filled"…). The reveal then counts what is right. Each
screen's words are true for what it counts.
