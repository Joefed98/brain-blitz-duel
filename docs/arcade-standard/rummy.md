# Rummy Rush on the arcade scoring standard (rummyRev 2, 22 Dec 2026)

**Retired on 31 Dec 2026** (Joe, `docs/roster-moves-dec26.md` section 8), with nine others: in `RETIRED_TYPES`, so nothing new deals it. Its stored
rounds replay and score as before, and its checks stay.

Built from `docs/gameplay/games/rummy.md`. rummyRev 1 (below, from "rummyRev 1") still replays and scores as it did.

## The score (`RUMMY_STD_SPEC_V2`, sums to 200)

| Part | Max | How |
|---|---|---|
| Combined cards | 140 | 20 for each of the seven cards in a non-overlapping set or run |
| Turn par | 60 | Going out within the deal's par in turns; 5 less for each turn over, to 0. Nothing without going out |

No speed or going-out part. No input scores 0, any played run at least 1. At time only the combined cards count.

## What changed in play

- Every level may draw the stock or the discard, and every level lays the best groups out.
- Nothing recommends a draw: the ONE AWAY prompt and the lit winning discard are rummyRev 1's only.
- The deal's par has its own plaque (TURN / PAR / STOCK / MELDED).
- Easy opens with one completed triple; Normal, Hard and Expert open with nothing combined.

## Trial values

`RUMMY_V2_SECONDS` (120 / 90 / 75 / 60) and `RUMMY_V2_PAR_SLACK` (0) in `src/lib/arcade/cards/rummyLevels.ts`; the par's
rank and each level's bands in `scripts/rummy-bank-v2.ts` (`RUMMY_PAR_RANK`, `RULES`; rebuild the deals after a change).

## The deals and the par

`scripts/rummy-panel.ts` plays each candidate shuffle in sixteen careful styles that see only the hand and the cards
already shown, never the stock. Par is the fourth fewest turns any of them takes, and the proof line is the quickest, so
200 never needs a hidden card. 200 deals a level (`rummyDealsV2.data.ts`; lines in
`scripts/fixtures/rummy-solutions-v2.json`, never shipped):

| Level | Opens with | Par | Rebuilding (the middle style's turns past par) | Cards wanted by a set and a run |
|---|---|---|---|---|
| Easy | one triple | 3–10 | 0–2 | any |
| Normal | nothing | 6–12 | 0–4 | any |
| Hard | nothing | 8–13 | 5–9 | at least 1 |
| Expert | nothing | 8–13 | 10 or more | at least 1 |

`scripts/rummy-par-check.ts` replays all 800 proof lines to 200 through `gradeSubmission`, and holds the level order.

## Kit players (every deal; mean score)

| Kit | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| weak | 168 | 139 | 115 | 98 |
| average | 181 | 174 | 144 | 138 |
| good | 191 | 187 | 169 | 157 |
| great | 194 | 189 | 173 | 168 |
| near | 195 | 190 | 175 | 173 |

The reported inversion (good players scoring lower on Normal than Hard) is gone in these runs. Hard and Expert are close
for the best kits: Expert's shorter clock costs them little. These are bots, not people.

---

# rummyRev 1 (Dec 2026)

Joe's idea, our own name, rules and look: a quick solo rummy on the Cards & Board table, in the Cards & Board group,
born on the standard. The first half (draft PR #699) wrote the sim, bank, replay and scoring in new files; the second
half registered it and built the signed gallery look (docs/mockups/rummyrush-gallery/, on the Cards & Board table #713).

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

## Levels (`src/lib/arcade/cards/rummyLevels.ts`, mirrored in `GAME_LEVELS`; rummy-check proves the two the same)

| Level | Clock | Draw from discard | Deals (witness turns) | Quick out full / 0 | Speed full by | Melds shown |
|---|---|---|---|---|---|---|
| Easy | 120 s | yes | 1–7 | 10 / 36 | 60 s | yes |
| Normal | 90 s | yes | 1–10 | 10 / 30 | 40 s | yes |
| Hard | 75 s | yes | 9–12 | 12 / 30 | 40 s | no |
| Expert | 60 s | stock only | 1–12 (stock-only witness) | 12 / 28 | 35 s | no |

## Every deal goes out (the proof)

`scripts/rummy-bank.ts` searches 4200 candidate shuffles with an all-seeing beam search (`rummySolve`, beam 400, ten
turns of look-ahead, at most 12 turns) and keeps the first 300 whose opening hand already holds a meld (Joe, 18 Dec 2026:
every deal opens with a meld on the table, as the signed mockup; about 13 % of shuffles do), not already out at the deal,
whose search goes out
(`src/lib/arcade/cards/rummyDeals.data.ts`: shuffle seed, turns with the discard, turns from the stock only; lines in
`scripts/fixtures/rummy-solutions.json`, never shipped). `--check` rebuilds it byte for byte (passes, ~70 s). Each
level deals only bank entries whose witness fits its band (Easy 104, Normal 217, Hard 166, Expert 265). A puzzle seed below
the level's count picks that deal; a larger one (a room's) is mixed first, so seeds in a step that shares a factor with
the count still spread over every deal. rummy-check checks every bank deal opens with a meld, and replays every witness
line at every level through the server replay (`replayRummyRun`), requiring exactly 200 with every part at its maximum:
752 lines.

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

## Every dealt deal reaches 200 through the rooms' path

rummy-check section 3b deals through `generatePuzzle("rummy", { level })` and grades with the server's own
`gradeSubmission`: every bank deal at every level it is dealt at scores its witness 200 (752 deals), the stored turn log
has one entry a turn, and 24 room seeds a level land on a level deal the witness clears.

## The look (the second half, the signed gallery)

- The table fills the play space (Joe, 18 Dec 2026): on the phone's play screen the stage draws it at its slot's own shape
  (`fillSlot`, `renderAtCanvasSize`), 414 units wide and as tall as the slot, so the felt runs edge to edge and down to the
  home bar. `rummyGeom(h)` scales the cards and the gaps with that height (0.75–1.25 of the 772-unit design), so a taller
  phone gets bigger cards, not empty felt; taps map through the same height. Reveals, intros, replays and checks keep the
  414 × 772 world, where the geometry is the design's exactly. rummy-check 4b checks every card stays on the felt and a tap
  on each card's visible part picks it at view heights 620–1000.

- The Cards & Board table: wood rail, lit green felt, brass plaques TURN / STOCK / MELDED, the stock and discard piles
  104 wide, engraved labels, a prompt pill under them (DRAW, DISCARD, ONE AWAY · 9♥ OR 9♠ on Easy and Normal, the red
  TIME / STOCK EMPTY line at the end).
- Easy and Normal lay the melds out as tagged spreads on mats ("RUN · 4–7 ♠", "SET · NINES"), the loose cards in a row
  under them; Hard and Expert show the hand in one row by suit ("YOUR HAND · n CARDS"). The drawn card sits lifted.
- Going out: each meld on its own lit mat, sparks and "RUMMY! · OUT IN n TURNS" for 1.6 s, then RUN BANKED with the
  parts, held 1.5 s more to read. The buzzer (and an empty stock): the melds laid out on lit mats at every level (Hard and
  Expert too), the leftovers dimmed and ringed red as the gallery's (a 2 px ring and a 12 px red glow over the card), "LEFT IN HAND · n CARDS · p PTS" for 0.5 s, then RUN BANKED, 2.4 s in all so it
  lands before the round's clock hands over to the reveal. The stage holds the finish (`rummyEndHoldMs`).
- The reveal's run picture (`RummyRunPicture`): the final table on a small felt (spreads tagged, leftovers dimmed with
  their points), YOUR TURNS (each turn's thrown card, a grey dot for the stock or a pink one for the pile, a gold bar for
  the cards in melds after it, the last lit when out), and Melded / Turns / Out in (or Left). The replay's turn log is
  stored on the round (`extra.turnLog`: from, thrown card, cards melded; display only, no stamp).

## Sounds (library recordings until Joe's files)

`rummy.shuffle` (cards_shuffle), `rummy.draw` (cards_deal), `rummy.discard` (cards_place), `rummy.meld`
(tripeaks_peak: a discard that lifts the cards in melds), `rummy.invalid` (cards_invalid), `rummy.out` (freecell_win),
`rummy.buzzer` (moment.cards.stuck). All seven want recordings.

## Files

`src/lib/arcade/cards/rummy.ts` (sim), `rummySolver.ts`, `rummyDeals.data.ts`, `rummyLevels.ts`, `rummy.renderer.ts`;
`src/lib/duel/rummy.ts` (puzzle data, run encoding, replay, grading); `src/puzzles/rummy.tsx` (stage, run picture,
reveal, intro example); `src/lib/arcade/standard/rummy.ts`; scripts `rummy-bank.ts`, `rummy-kits.ts`, `rummy-bands.ts`,
`rummy-check.ts`, `arcade-standard/rummy.ts`, `new-games-dom.ts`, `shots/rummy-shots.ts`, `shots/rummy-compare.ts` (the
build beside the gallery, every level, both sizes). Nothing has been tried on a phone.
