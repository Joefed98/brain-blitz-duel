# Five Hands on the arcade scoring standard (fiveHandsRev 6, 2 Jan 2027; rev 5, 22 Dec 2026; rev 4 23 Nov 2026; rev 3, 3 Nov 2026; rev 2 1 Nov 2026; rev 1 31 Oct 2026)

## Rev 6 (finishing quickly pays, 2 Jan 2027: what rooms deal)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). On fiveHandsRev 5 the hand points were the score, and a good player's hands are
nearly as good as a master's: what a master does is see them at once. **`fiveHandsRev 6`** (`FH_REV_TIMED`) is rev 5's table, decks, clocks
and hands, scored on two parts:

| Part | Max | How |
| --- | --- | --- |
| Hand points (core) | 150 | the rows' hands and the column's on a straight line, all of it at 200 hand points |
| Speed | 50 | name the column within 30 s for all of it, falling to nothing at 75 s, times the share of the 200 hand points made |

- The share keeps haste honest: a grid filled at random in a few seconds earns about 40 for its hands and 15 for its speed.
- **The decks are rev 5's**, 200 a level, each with a line worth 200 hand points or more. The same lines, a card every 0.4 s, score exactly 200
  on all 800 through the server's grade (`arcade-difficulty-check fivehands --full`).
- `arcadePreDifficulty` deals fiveHandsRev 5. Rounds on the stamps before replay and grade as before.

## fiveHandsRev 5 (22 Dec 2026, `docs/gameplay/games/fivehands.md`)

The draft (`src/lib/arcade/cards/fiveHandsDraft.ts`), a new game on the same table:

- **The deal:** five cards on the grid's diagonal, then twenty pairs. Each turn takes one card of the pair into any empty
  square; the other goes on the discards, all kept in sight. The next pair is always shown. No order is forced.
- **The end:** a full grid, then one tap names a column (kind 2, as before). The clock runs until then.
- **Score:** the complete rows' hand points plus the named column's, capped at 200, never multiplied (`FH_STD_SPEC_V5`,
  one part). `FH_HANDS_V3`'s table (pair 15 … straight flush 50) at every level. At the buzzer only complete rows count;
  a column can only be named on a full grid, so an incomplete column never counts.
- **Input kind 4** (`FH_INPUT_DRAFT`): a the card (0 left, 1 right), b the square (0–24, row by row).
- **Trial values**, all in `fiveHandsDraft.ts`: `FH_DRAFT_SECONDS` 120 / 90 / 75 / 60 and `FH_DRAFT_GUIDE_SQUARES` 2 (Easy
  marks the squares that suit the card in hand; no hints anywhere). The levels' decks: `FH_DRAFT_BANDS` and
  `FH_DRAFT_DECKS_A_LEVEL` in `scripts/fivehands-draft-decks.ts`.
- **The decks** (`src/lib/duel/fiveHandsDraftDecks.server.ts`, 200 a level) are sorted by what a careful player who never
  looks past the next pair makes of them (mean hand points: Easy 193 and up, Normal 178–190, Hard 166–176, Expert
  130–163). Each has a proof line (`scripts/fixtures/fivehands-draft-decks.json`) scoring exactly 200 through
  `gradeSubmission`, so fiveHandsRev 5 doesn't need the "not 200 on every deck" exception; it stays for the older stamps.
- **Practice** offers "Same deal again" on the reveal (`src/lib/duel/practiceSameDeal.ts`): graded, never counted.
- fiveHandsRev 1 to 4 replay and score as before (fivehands-draft-check holds a sum of 132 runs recorded on main). The era
  pin `fivehandsPreDraft` deals fiveHandsRev 4.

Mean scores (fivehands-draft-check; bots, not people):

| Level | Random | Weak | Average | Good | Great |
| --- | --- | --- | --- | --- | --- |
| Easy | 58 | 153 | 187 | 199 | 195 |
| Normal | 57 | 144 | 180 | 192 | 188 |
| Hard | 58 | 143 | 172 | 178 | 187 |
| Expert | 55 | 138 | 160 | 164 | 181 |

## fiveHandsRev 3 (3 Nov 2026, Joe's Cards & Board batch: what rooms dealt)

**A deliberate exception to "200 on every deal"** (arcade-standard-check's `NOT_200_ON_EVERY_DEAL`, the only entry).

- **Flat hand values** (`FH_HANDS_V3`, `fhRowHand(row, 3)`): high card 0, pair 15, two pair 20, three of a kind 25,
  straight 30, flush 35, full house 40, four of a kind 45, straight flush 50.
- **The bonus column (Joe's choice, same day):** once all five rows are complete, the five columns light up as tappable
  over "PICK A COLUMN TO ADD" (no column's points shown); one tap picks a column (slot k of every row, a five-card hand;
  input kind 2, `FH_INPUT_PICK`, `fhPicking`) and the run ends on the pick. The clock runs on until then; if the buzzer
  comes first no column counts. A pick before the rows are complete, or a second pick, is refused. After the pick the
  chosen column stays lit and its hand and points show in the card's place ("COLUMN 3 · PAIR +15"); the reveal names it
  as the sixth hand (tile "Sixth hand (column)", the breakdown line "rows + column").
- **Score = (the five rows' hand points + the chosen column's) × 1.4, capped at 200** (Joe's decision, 3 Nov 2026, after
  the measurements below; integer `floor(points × 7 ÷ 5)`, `fhScoreV3`, so 143 hand points score the full 200 and 142
  score 198); anyone who plays scores at least 1, no input 0. One part (`FH_STD_SPEC`: Hand points, max 200, full at
  `FH_CORE_FULL_V3` 143; `fhTotalV3`).
- **The columns are complete hands, and fixed by the deck.** Rows fill evenly (every row takes one card before any takes
  the next), so slot k of every row is filled in the same round: column 1 always holds the five dealt cards and column
  k + 1 round k's five cards, whatever the placement. Placement never changes a column's hand; the pick's skill is reading
  the five columns (cards-check proves it on a run).
- **The deal:** the seed's first shuffle, dealt as it is (rev 1's first-attempt deck; no reshuffle, no 200 witness). The
  checks and the flawless bot use the deck's **exact** best (`scripts/cards/fiveHandsBest.ts`: branch and bound over the
  four rounds' orders for the rows, about 1 s a deck, plus the best column).
- Bots: every level but flawless reads the columns for about twice a card's thinking time (so a slow player can run out
  of clock) and picks through its judgement on the columns' points (a slip picks any column); flawless picks the best at
  once.
- Same deck order and 60 s run. Rev 1 and rev 2 runs replay unchanged: 25 rev-2 runs recorded on main
  (`scripts/fixtures/cards-nov3-legacy.json`, `scripts/cards-nov3-legacy-record.ts`) replay to the same score and final
  state (cards-check). A rev-2 log's kind-2 input is not an input.

**Can perfect play reach 200?** With × 1.4, the deck's best must reach 143 hand points: the flawless run (the exact best)
scores 200 on **165 of 200** fresh seeds (median 200, p10–p90 196–200). Without the multiplier only 1 of 200 decks could
(the exact best's median 155–160 hand points), so the `NOT_200_ON_EVERY_DEAL` exemption stays.

Measured (`bun scripts/cards-bands.ts fivehands --seeds=200 --from=10000`, fresh seeds; room seeds 0–199 in brackets):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| rev 2 median (before, room seeds) | 61 | 122 | 142 | 142 | 163 | 183 | 200 |
| rows only (the first rev-3 push, fresh) | 50 | 70 | 80 | 80 | 85 | 90 | 140 |
| with the column, no multiplier | 50 (45) | 80 (85) | 95 (95) | 95 (100) | 100 (100) | 105 (105) | 155 (155) |
| **rev 3 as dealt: with the column, × 1.4** | **70** (63) | **112** (119) | **133** (133) | **133** (140) | **140** (140) | **147** (147) | **200** (200) |
| rev 3 p10–p90 | 42–105 | 77–161 | 98–168 | 105–175 | 98–175 | 112–182 | 196–200 |
| rev 3 mean | 71.3 | 116.8 | 131.6 | 135.2 | 137.7 | 149.9 | 198.2 |
| runs with a column picked | 1/200 | 170/200 | 200/200 | 200/200 | 200/200 | 200/200 | 200/200 |
| targets | 30–60 | ~90 | 120–140 | ~160 | ~175 | 185–195 | 200 |

**Against the targets** (× 1.4, fresh seeds): good (133) lands in 120–140 and flawless at 200; weak is 70 (10 over
30–60), average 112 (over ~90), great 133 (under ~160), near-perfect 140 (under ~175) and elite 147 (under 185–195).
Good, great and near-perfect sit within 7 points of each other: every hand step is 5 hand points (7 after × 1.4), and
the placement bots below elite differ little in the hands they make. The × 1.2 alternative (not dealt) gave 60, 96, 114,
114, 120, 126 and 186, with flawless at 200 on 45 of 200 seeds.

## fiveHandsRev 2 (1 Nov 2026, Joe's tuning: what rooms deal)

**Today's values and medians (rev 1, before):** pair 3, two pair 6, three of a kind 8, straight 10, flush 11, full house
13, four of a kind 15, straight flush 16; hand points 160 (full at 23, the elite median) + made hands 40 (8 a row).
Medians weak → flawless (100 room seeds): **86, 136, 150, 157, 178, 192, 200**.

- **New hand values** (`FH_HANDS_V2`, `fhRowHand(row, 2)`): high card 0, pair 5, two pair 10, three of a kind 20,
  straight 25, flush 35, full house 50, four of a kind 60, straight flush 75.
- **One part:** the score is the five rows' hand points alone, on a straight line to 200 (`stdLine(200, total,
  FH_CORE_FULL_V2)`), full at **49** rev-2 hand points, capped at 200; anyone who plays scores at least 1. No made-hands part, no speed part, no row-order rule.
- **The same per-seed approach as rev 1:** the deck is rev 1's seeded shuffle and its witness (an arrangement of your 20
  cards, the only freedom being the order within each round of five) is climbed on the rev-2 table; a deck whose witness
  does not reach the full figure is reshuffled (the next attempt's seed), so every dealt deck lets perfect play reach
  exactly 200. Rev 1 also needed all five hands made; rev 2 needs only the full figure. 293 of seeds 0–299 deal
  rev 1's very deck (cards-check). Witness totals over seeds 0–299 before the reshuffle: min 30, p10 55, median 100,
  p90 135, max 185.
- **The full figure, 49** (Joe's decision, 2 Nov 2026): set from the skill bands so the near-perfect median lands at
  160–165 (163). The near-perfect bots' median is 40 hand points, the elite 45. History: the first push used 46
  (near-perfect 173); a follow-up scored each deck against its own exact best, which was dropped because placement is
  blind and the steep table makes points depend on card order, not deck richness (players' points correlated 0.1–0.35
  with the deck's best; every level fell under 80).
- Same play, deck order and 60 s run. Rev 1 runs replay unchanged: 25 rev-1 runs recorded on main
  (`scripts/fixtures/tuning-nov1-legacy.json`) replay to the same score and final state (cards-check).

Measured (`bun scripts/cards-bands.ts fivehands --seeds=200`, room seeds 0–199; the bots weigh the steep table's draws:
flush × 3.2, straight × 2.5, ranks × 2):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| rev 1 median (100 seeds) | 86 | 136 | 150 | 157 | 178 | 192 | 200 |
| rev 1 p10–p90 | 57–171 | 78–200 | 86–200 | 99–193 | 107–200 | 136–200 | 200 |
| fixed 46 median | 65 | 130 | 152 | 152 | 173 | 195 | 200 |
| fixed 46 p10–p90 | 21–173 | 43–200 | 65–200 | 65–200 | 65–200 | 86–200 | 200 |
| **fixed 49 median (dealt)** | **61** | **122** | **142** | **142** | **163** | **183** | **200** |
| fixed 49 p10–p90 | 20–163 | 40–200 | 61–200 | 61–200 | 61–200 | 81–200 | 200 |
| fixed 49 mean | 74.7 | 119.2 | 137.5 | 140.7 | 146.1 | 162.7 | 200 |
| hand points, median | 15 | 30 | 35 | 35 | 40 | 45 | 95 |

Fresh seeds (10000–10199) on 49 give the same medians (61, 122, 142, 142, 163, 183, 200); near-perfect p10–p90 81–200,
elite 102–200.

**The deal matters a lot at the top (reported as asked).** With the steep table a run's score is decided mostly by
whether the deck brings the cards for a straight, a flush or a full house: the near-perfect level's p10–p90 is 61–200
and the elite's 81–200, so on a thin deck even very good placement scores 60–80, and on a rich one an average player can
reach 200. Better play still scores clearly higher on average (means rise 75 → 119 → 138 → 141 → 146 → 163 → 200).
Good and great share a median (35 hand points, the 5-point steps); their means differ. In a room everyone has the same
deck, so the ranking between players is still fair; only scores between different rounds swing with the deal.


A new Arcade game in the Cards & Board group (`src/lib/duel/arcadeGroups.ts`), born on the standard: `fivehands`,
60 s run (63 s round clock). Sim `src/lib/arcade/cards/fiveHands.ts`, art `fiveHands.renderer.ts` (the shared card
renderer and felt), stage `src/puzzles/fiveHands.tsx`, replay `replayFiveHandsRun` (`src/lib/duel/cards.ts`).

## Rules

- A seeded 52-card deck, the same for everyone in a room. Five cards are dealt, one into the leftmost slot of each of
  the five rows.
- Then 20 turns. Each turn turns up two cards: **yours** (shown large in the middle; tap a row, or drag the card onto
  it, to place it in that row's next slot; once placed it can't move) and a **discard**, "taken by an opponent", which
  goes face up onto the discard row along the bottom: two rows of ten, overlapping side by side, oldest top left, each
  showing the shared renderer's large index (rank and suit across the top strip).
- **Even filling:** a row takes its next card only once every row holds as many. After turn 5 every row has 2 cards,
  after turn 10 three, and so on. Rows already filled for the round are greyed out; a tap on one is refused (the
  shared miss pulse) and changes nothing.
- 45 of the 52 cards are seen by the end (5 dealt, 20 placed, 20 discarded).
- Only the five rows score, as poker hands (`psHand`, shared with Full House): pair 3, two pair 6, three of a kind 8,
  straight 10, flush 11, full house 13, four of a kind 15, straight flush 16. A badge at the end of each row lights gold
  with the hand and its points. At the buzzer every row scores as it stands (a short row can hold a pair, two pair,
  trips or four of a kind, never a straight or flush).
- No instruction text on the play screen: HUD chips (POINTS, TURN n/20, HANDS n/5), the rows, your card with the
  deck count and the discards.

The discard of a turn turns up with your card (so you can count it before placing); assumption noted in the PR.

## The deal and the proof of 200

`fhBuildDeal(seed)`: the deck is shuffled from the seed (`shuffledDeck`, the engine's PRNG), then its **witness** is
searched: an arrangement of your 20 cards into the rows. The rules leave only one freedom, the order within each round
of five turns (each row takes exactly one of them), so the witness is four permutations of five. A seeded hill climb
(4,000 steps: swap two rows' cards within one round, kept when the two rows are no worse; a row with no hand costs 24)
looks for one that makes a pair or better in all five rows and reaches the core's full figure. A deck without one is
reshuffled (the next attempt's seed). So every dealt deck lets perfect play reach exactly 200: the witness fills the
core (≥ 23 hand points) and makes five hands. Witness totals over seeds 0–299: min 23, median 43, max 55 (the climb
only needs to reach 23). About 20 ms a deal here; the deal is cached per seed (eight kept).

cards-check replays the witness through the server's replay to exactly 200 on every tuning seed (0–59), every fresh
seed (10000–10199) and 200 room-style seeds; arcade-standard-check replays six more.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Hand points (core) | 160 | `stdLine(160, total, 23)`: a straight line, full at 23 hand points |
| Made hands | 40 | 8 for each row with a pair or better |

No speed part, so no "full by" time. Any played run scores at least 1; no input 0.

## Measured (`bun scripts/cards-bands.ts fivehands --seeds=100`, room seeds 0–99)

The core is full at the **elite** bots' median hand points (Joe: top marks need elite placement): **23**.

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| score, median (p10–p90) | 86 (57–171) | 136 (78–200) | 150 (86–200) | 157 (99–193) | 178 (107–200) | 192 (136–200) | 200 |
| hand points, median | 9 | 15 | 17 | 18 | 20 | **23** | 36 |
| all 20 placed | 6/100 | 96/100 | 100/100 | 100/100 | 100/100 | 100/100 | 100/100 |
| finish, median | 58.2 s | 50.6 s | 37.3 s | 27.5 s | 19.9 s | 15.8 s | 9.9 s |

Bots (`scripts/arcade-skill-bands/bots/fivehands.ts`): every level below elite places by sight (each open row valued by
the hand it makes now and what it keeps open, with the outs already seen counted off), about 2.3 s a card at the
average level, blurred by the level's judgement, with the odd tap on a greyed row. Elite plans ahead: each open row is
valued by 16 rollouts of the unseen cards (the remaining turns' cards and discards, placed by the sight rule under the
even-filling rule). Flawless taps the witness.

## Assumptions

- The weak level (3.1 s a card) runs out of time on most seeds; its rows score as they stand.
- The made-hands part pays 8 a row (40 for five), so a run that makes five pairs and little else still scores well
  (about 120); the spread is in the core.

## Levels (the Cards & Board overhaul, stage 3, 15 Nov 2026)

Normal is fiveHandsRev 3 exactly. A level deal carries `level`, fiveHandsRev 3 and its own `timeLimitMs` (the run plus
the arcade phase's 3 s); its game is `fiveHandsLevelGame(level)` (`FH_LEVEL_RULES`), the same deck from the seed.

| Level | Multiplier | Clock | Hand table | Shown | Hints |
|---|---|---|---|---|---|
| Easy | × 1.6 | 75 s | today's | the next two cards; each column's value while picking | free; the glow shows by itself after 8 s idle |
| Normal | × 1.4 | 60 s | today's | today | none |
| Hard | × 1.4 | 50 s | stricter: a pair 10 (`FH_TABLE_HARD`) | — | −5 each |
| Expert | × 1.3 | 45 s | strictest: a pair 10, two pair 15 (`FH_TABLE_EXPERT`) | — | one |

Score: floor(hand points × the multiplier) less the hints' cost, capped at 200. Still the standard's named exception:
not every deck reaches 200.

Today's table pays a pair 15 and two pair 20; Hard's and Expert's stricter tables (16 Nov 2026, Joe: Hard must be a real
step from Normal) make the rows' made hands matter, not just pairs. The deck is the same at every level.

**For Joe's scoring review:** Normal is unchanged (fiveHandsRev 3). On 40 deals the elite bot averages about 154–161 on
Normal and 172–177 on Easy, and a player held to human limits 136 and 154; Normal is the hardest Normal of the five card
games for a strong player, left as it is on purpose (Joe, 16 Nov 2026).

## D6 levels (27 Nov 2026)

Measured with the ladder tool (`scripts/d6-ladder.ts`: the average player, and the realistic elite held to HUMAN_LIMITS,
on 96 room deals a level). The figures are a report, not a target: a person playtests the levels and Joe tunes them in
a later scoring session (Joe, 27 Nov 2026). What the checks prove is that every deal at every level can be completed.

- **Normal stamp:** fiveHandsRev 4 (Normal: hand points full at 112 against the elite median; × 1.4 and the bonus column kept).
- **The lever:** time for the twenty cards: 90 / 60 (Normal) / 42 / 30 s.
- **Average player, Easy / Normal / Hard / Expert:** 170 / 147 / 71 / 33.
- **The elite at 200:** 79 / 43 / 35 / 21 %.

Every older stamp, and every level round dealt before D6 (the era pin `d6PreLevels`), replays and scores exactly as
before. The level settings live in the sim and are mirrored in `src/lib/levels/gameLevels.ts`; D6's checks
(`d6-normal-stamps-check`, `d6-cards-levels-check`, `d6-sports-levels-check`, `d6-strategy-levels-check`) prove the
deals, the proofs and the mirror.
