# Rummy Rush, the first half (Dec 2026)

Joe's idea, our own name, rules and look: a quick solo rummy on the Cards & Board felt. This first half is in new files
only. Nothing is registered: no room, practice list, catalogue or level picker shows the game yet.

## The game

- Seven cards in hand, one face up on the discard, the rest face down in the stock. Everyone in a room draws the same
  cards in the same order: the whole deck comes from the room seed (`rummyDealOf(seed, level)`), nothing random after it.
- A turn: tap the stock or the discard to draw (eight in hand), then tap a card to discard (seven again).
- Melds: a set is three or four of one rank in different suits; a run is three or more of one suit in order (Ace low,
  no wrapping past the King). Seven cards go out as 3 + 4 or a run of seven.
- You go out the moment the seven left after your discard are all in melds. Going out ends the run.
- The buzzer: your best arrangement of the seven counts (`rummyArrange`: most cards melded, then fewest points left).
- You may not throw back the card you just took from the discard. An empty stock ends the run between turns.

## Scoring (arcade scoring standard, `rummyRev` 1, parts sum to 200)

| Part | Max | How |
|---|---|---|
| Melded | 110 | Cards of your final seven in melds, on a straight line (7 only when out) |
| Went out | 20 | Going out at all |
| Quick out | 40 | Fewer turns to go out (`stdSpeedInt`, full at the level's `quickFull` turns, 0 at `quickZero`) |
| Speed | 30 | Going out sooner on the clock (full by the level's `speedFullS`, 0 at the buzzer) |

No input scores 0; any played run at least 1 (`stdFinal`). A run that misses going out is held to six cards' worth of
Melded, so going out is always worth more than any hand left over.

## Levels (`src/lib/arcade/cards/rummyLevels.ts`, not yet in GAME_LEVELS)

| Level | Clock | Draw from discard | Deals (witness turns) | Quick out full / 0 | Speed full by | Melds shown |
|---|---|---|---|---|---|---|
| Easy | 120 s | yes | 1–7 | 10 / 36 | 60 s | yes |
| Normal | 90 s | yes | 1–10 | 10 / 30 | 40 s | yes |
| Hard | 75 s | yes | 9–12 | 12 / 30 | 40 s | no |
| Expert | 60 s | stock only | 1–12 (stock-only witness) | 12 / 28 | 35 s | no |

## Every deal goes out (the proof)

`scripts/rummy-bank.ts` searches 720 candidate shuffles with an all-seeing beam search (`rummySolve`, beam 400, ten
turns of look-ahead, at most 12 turns) and keeps the first 300 not already out at the deal whose search goes out
(`src/lib/arcade/cards/rummyDeals.data.ts`: shuffle seed, turns with the discard, turns from the stock only; lines in
`scripts/fixtures/rummy-solutions.json`, never shipped). `--check` rebuilds it byte for byte (passes, ~3 min). Each
level deals only bank entries whose witness fits its band. rummy-check replays every witness line at every level through
the server replay (`replayRummyRun`) and requires exactly 200 with every part at its maximum: 713 lines.

## Kit players (60 fresh seeds from 10000; figures only, not tuned toward targets)

Medians, with the share that went out.

| Kit | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| nothing | 0 | 0 | 0 | 0 |
| random | 1 (0 %) | 1 (2 %) | 1 (0 %) | 1 (0 %) |
| weak | 193 (63 %) | 94 (40 %) | 94 (20 %) | 94 (28 %) |
| average | 198 (85 %) | 180 (70 %) | 94 (43 %) | 94 (47 %) |
| good | 200 (98 %) | 188 (93 %) | 166 (70 %) | 177 (67 %) |
| great | 200 (100 %) | 192 (98 %) | 184 (93 %) | 189 (82 %) |
| near | 200 (100 %) | 192 (98 %) | 184 (100 %) | 190 (97 %) |
| witness | 200 | 200 | 200 | 200 |

The kits see only their own hand and the discard (`scripts/rummy-kits.ts`; draw and discard seconds, a careless share,
and whether they count outs). `bun scripts/rummy-bands.ts [--seeds=60]` prints the full table.

## Files

`src/lib/arcade/cards/rummy.ts` (sim), `rummySolver.ts`, `rummyDeals.data.ts`, `rummyLevels.ts`, `rummy.renderer.ts`;
`src/lib/duel/rummy.ts` (puzzle data, run encoding, replay, grading); `src/puzzles/rummy.tsx` (stage, reveal, intro
example, `rummyPuzzleParts`); scripts `rummy-bank.ts`, `rummy-kits.ts`, `rummy-bands.ts`, `rummy-check.ts`,
`new-games-dom.ts`, `shots/rummy-shots.ts` (+ page, `shots/new-games-page.ts`). Pictures in
`screenshots/new-games-dec-2026/rummy-*.png` (375×667 and 390×844). Nothing has been tried on a phone.
