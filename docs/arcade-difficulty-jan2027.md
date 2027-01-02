# The arcade difficulty pass (2 January 2027)

Joe asked for the difficulty levels and the tuning of every live arcade game that no other session was rebuilding to be
measured and put right. This page is the record: how the games were measured, what they scored before and after, and
which stamp each one deals now. What changed in a game is at the top of its own page in `docs/arcade-standard/`.

## What right looks like

On every level a beginner, a good player and a master are clearly apart, each level is a real step up with the same
controls, 200 is something only a master reaches, and a round builds from calm to flat out.

| Level | Beginner | Good player | Master |
| --- | --- | --- | --- |
| Easy | 80 to 130 | 145 to 182 | 188 to 200 |
| Normal | 60 to 100 | 130 to 165 | 185 to 200 |
| Hard | 30 to 85 | 100 to 150 | 175 to 200 |
| Expert | 10 to 65 | 70 to 130 | 160 to 200 |

Joe set the Normal row; the other three are this pass's reading of "harder levels pull the weaker players down more than
the master". A race has its own bands, because an unfinished run pays by distance, and its own rule: a 90 second clock,
a master home with 15 to 20 seconds to spare, a good player with 0 to 10, a beginner most of the way.

## How it is measured

`bun scripts/arcade-difficulty.ts <game> [--level=hard] [--deals=20]` plays three computer players on real dealt rounds
and scores each run with the server's own grade. All three keep to human limits (about 0.25 s to react, 0.15 s to move a
finger). The beginner is slow and gets one decision in six wrong, the good player one in twenty, and the master plans ahead
and almost never slips. They are a guide to the shape of the scores, not a promise about people: nothing here has been
played on a phone.

`scripts/arcade-difficulty-table.ts` prints the table from the saved figures (`docs/arcade-difficulty-jan2027/before.json`
and `after.json`), with every cell outside the bands in bold.

## How older rounds are kept

Every re-tuned game deals a new stamp. `arcade-difficulty-check` replays 248 rounds stored before any change (eight a
game) and compares the server's whole result, proves that the one era pin `arcadePreDifficulty` still deals the stamps
before, and wins the dealt deals at exactly 200 through the server (every deal of every level with `--full`).
