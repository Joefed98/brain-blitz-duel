# Free Cell (`freecell`) on the arcade scoring standard (freecellRev 9, 2 Jan 2027; freecellRev 8, 22 Dec 2026; rev 5 7 Nov 2026; rev 4 3 Nov 2026; rev 3 1 Nov 2026; rev 2 31 Oct 2026; rev 1 30 Oct 2026)

## freecellRev 9 (2 Jan 2027, the difficulty pass: what rooms deal)

freecellRev 8's play, costs and 120 seconds, on deals a level apart, with a newcomer able to finish Easy
(`docs/arcade-difficulty-jan2027.md`).

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Cards (Ace to) | 28 (7) | 36 (9) | 40 (10) | 44 (Jack) |
| Free cells | 5 | 5 | 4 | 2 |
| Par | 9 to 16 | 15 to 25 | Normal's of before | 24 to 36 |
| Speed full by, nothing at (s) | 15, 60 | 28, 90 | 36, 85 | 42, 112 |
| freecellRev 8: cards, cells | 32, 5 | 40, 4 | 40, 3 | 48, 2 |

| Part | Max | How |
| --- | --- | --- |
| Cards home (core) | 90 | every card home alike |
| Efficiency | 40 | a finish only: full in up to a quarter more moves than par, falling to nothing at one and a half times par |
| Speed | 70 | a finish only, on the level's figures above |

- **The deals:** `freecellDealsV9.data.ts` (`scripts/freecell-reach-bank.ts`, 120 a level, each solved on the start rooms play); Hard plays
  Normal's 300 of before. Every one replays its stored line to 200 through the server (arcade-difficulty-check freecell).
- Pin `arcadePreDifficulty` deals freecellRev 8.

Two sets of computer hands, 20 deals a level (`bun scripts/arcade-difficulty.ts freecell [--second] [--before]`). The first beginner plays what is
in front of it; the second looks two moves ahead.

| | Level | Beginner / good / master, middle score | Average | Master beats good on the same deal | Master at 200 |
|---|---|---|---|---|---|
| Before | Easy | 143 / 188 / 193.5 | 139 / 182 / 189 | 12 of 20 | 8 |
| Before | Normal | 52 / 171 / 186.5 | 65 / 159 / 184 | 19 of 20 | 2 |
| Before | Hard | 40.5 / 160 / 183.5 | 62 / 149 / 181 | 18 of 20 | 2 |
| Before | Expert | 21 / 37.5 / 170 | 18 / 48 / 169 | 20 of 20 | 0 |
| Now | Easy | 128 / 174 / 200 | 123 / 160 / 196 | 20 of 20 | 14 |
| Now | Normal | 60 / 137 / 200 | 72 / 140 / 195 | 20 of 20 | 15 |
| Now | Hard | 36 / 133 / 200 | 46 / 129 / 197 | 20 of 20 | 15 |
| Now | Expert | 19 / 122 / 194 | 19 / 92 / 186 | 20 of 20 | 7 |
| Before, second hands | Easy | 134 / 200 / 200 | 132 / 187 / 200 | 8 of 20 | 19 |
| Before, second hands | Normal | 66 / 189 / 200 | 84 / 173 / 196 | 20 of 20 | 15 |
| Before, second hands | Hard | 43.5 / 183.5 / 200 | 71 / 155 / 199 | 20 of 20 | 19 |
| Before, second hands | Expert | 13 / 65 / 200 | 20 / 95 / 189 | 18 of 20 | 13 |
| Now, second hands | Easy | 106 / 174 / 200 | 117 / 170 / 199 | 20 of 20 | 19 |
| Now, second hands | Normal | 82.5 / 164.5 / 200 | 80 / 157 / 200 | 20 of 20 | 20 |
| Now, second hands | Hard | 45.5 / 154 / 200 | 61 / 143 / 198 | 20 of 20 | 19 |
| Now, second hands | Expert | 16 / 136 / 200 | 18 / 100 / 191 | 19 of 20 | 17 |

## freecellRev 8 (22 Dec 2026, `docs/gameplay/games/freecell.md`)

The deals and the play are freecellRev 7's at every level (120 s; cards and free cells 32/5, 40/4, 40/3, 48/2). What changed
is what things cost, and what pays:

| Part | Max | How |
| --- | --- | --- |
| Cards home (core) | 130 | `stdLine(130, home, cards)`: every card home alike; nothing for sorted runs |
| Efficiency | 50 | finished only: full through the deal's par, falling evenly to 0 at 1.5 × par, the same at every level |
| Speed | 20 | finished only: full by the level's figure (`FC_V8_SPEED_FULL_S`, **Trial**: Easy 60, Normal 32, Hard 33, Expert 40 s, rev 7's), 0 at the buzzer |

- **One set of costs at every level:** a card or a legal group moved is one move; an Undo and a Reset are one move each,
  without limit, and the moves before them stay counted. Cards that fly home by themselves and taps that move nothing cost
  nothing. The two buttons say "1 move". (Before: Easy's undo was free and Expert had three.)
- **Hints are Practice's alone**, at every level: the Hint button is drawn there only, works out its move on the phone and is
  not an input, so no log can carry one and no score reads one.
- **Storage preview:** a press on a run says how many free cells moving it needs and how many there are (`fcStorage`).
- **200 on every deal:** all 660 bank deals (120, 300, 120, 120) replay their stored par line to exactly 200 through
  `gradeSubmission`, inside the full-speed time (freecell-costs-check).
- **Buried low cards** (cards lying on an Ace or a Two, mean): Easy 1.72, Normal 2.18, Hard 2.24, Expert 2.54; mean par 15.6,
  25.1, 26.3, 34.7.
- Bots under human limits, mean score (24 deals a level; Expert 8), weak / average / good / great / near-perfect:
  Easy 138 168 171 178 180; Normal 51 104 166 174 178; Hard 41 95 142 157 180; Expert 23 34 61 146 155. Bots, not people.
- Pin `freecellPreCosts` deals freecellRev 7. Revisions 1 to 7 replay as before (the check compares a sum recorded on main).

## freecellRev 5 (7 Nov 2026, scoring audit issue 6: what rooms dealt then)

The audit (`docs/audit-nov-2026/scoring.md`, issues 6 and 22) found rev 4 kept 140 of the 200 for a finish (par 50,
speed 90), and its core stopped rising at 50 units (25 of the 40 cards home), so 39 home scored the same 60 as 25.
Rev 5 keeps rev 4's deal, bank, pars and play, moves half the speed onto the cards and lets the core rise to the last
card:

| Part | Max | How |
| --- | --- | --- |
| Cards (core) | 105 | `stdLine(105, 2 × home + sorted, 80)`: full with all 40 home (rev 4: 60, full at 50 units) |
| Par moves | 50 | finished only: full at par, 0 at 1.5 × par (unchanged, now in whole numbers) |
| Speed | 45 | finished only: full by 32 s, 0 at the buzzer, in whole numbers (`stdSpeedInt`; rev 4: 90 with `stdSpeed`) |

- **Proportional:** a card home adds 2 units (about 2.6 points) right up to the 40th; 39 home scores 102 against 25
  home's 65. An unfinished position holds 78 units at most (39 home, or 38 home and a sorted pair), so its core is at
  most 102, below any finish's 105. 95 points (was 140) wait for the finish.
- **No inversions:** a card going home never lowers the score (it gains 2 units and takes at most 2 from a sorted run);
  a card taken off a sorted run to a free cell still gives back its half unit, as on every revision.
- **Whole-number lines (issue 22):** speed `floor(45 × (7200 − t) ÷ 5280)`, par `floor(50 × (3 × par − 2 × moves) ÷ par)`.
- **200 on every deal:** all 300 bank deals' par lines replay to exactly 200 on rev 5 through the server replay
  (cards-nov7-check); arcade-standard-check's entry plays five.

Skill bands (`bun scripts/cards-bands.ts freecell --seeds=60 --from=10000`, fresh seeds; the same runs on both stamps):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| rev 4 median (before) | 40 | 88 | 124 | 150 | 174 | 189 | 200 |
| **rev 5 median** | **44** | **123** | **147** | **162** | **175** | **189** | **200** |
| rev 4 p10–p90 | 21–78 | 36–129 | 63–164 | 120–186 | 138–199 | 155–200 | 200 |
| rev 5 p10–p90 | 23–118 | 39–155 | 106–177 | 142–192 | 144–199 | 158–200 | 200 |
| finished | 7/60 | 41/60 | 56/60 | 60/60 | 60/60 | 60/60 | 60/60 |

*For Joe:* the average level rises most (88 → 123): two thirds of its runs finish late and slowly, and they now keep
the 45 points moved off speed. If that is too generous, the next stamp can trim the cards part and give it back to par.

Older stamps replay and score exactly as before: 70 runs recorded on main before the change (Free Cell rev 4, Summit
rev 2, Thirteen rev 1; `scripts/fixtures/cards-nov7-legacy.json`, `scripts/cards-nov7-legacy-record.ts`) replay to the
same score, final-state checksum and tick (cards-nov7-check). Checks written for the older stamps can deal them with
`pinCardsPreShare(true)` (`src/lib/duel/arcade.server.ts`).

## freecellRev 4 (3 Nov 2026, Joe's Cards & Board batch)

- **A smaller deal so a whole game fits the 2-minute round:** Ace to 10 in each suit (40 cards), eight columns of five,
  the same four free cells and four home piles. The deal is the same seeded shuffle as before with the Jacks, Queens and
  Kings taken out (`fcDealCols(seed, 4)`), dealt five to a column. Rev 3's play otherwise (Undo, Reset, the flying safe
  auto moves) and the same 120 s run.
- **Every deal proven solvable:** its own bank, `src/lib/arcade/cards/freecellDealsV4.data.ts` (300 deals, none left
  out), built by `bun scripts/freecell-bank.ts --rev=4` with the bank's solver; par is the shortest line found (13–36
  moves, median 25); the lines are `scripts/fixtures/freecell-solutions-v4.json` (checks and bots only).
  `--rev=4 --check` rebuilds both byte for byte (cards-check at full depth). cards-check replays all 300 par lines
  through the server's replay to all 40 home and exactly 200.
- **Re-fitted parts** (to the skill-band targets on room seeds 0–99 and fresh seeds 10000–10099): on 40 cards even
  average players often finish, so finishing well pays.

| Part | Max | How it pays |
| --- | ---: | --- |
| Cards (core) | 60 | `stdLine(60, 2 × home + sorted, 50)`: full at 50 units (25 of the 40 home) |
| Par moves | 50 | finished only: full at par, 0 at 1.5 × par (rev 3: 30, 0 at twice par) |
| Speed | 90 | finished only: full by 32 s, 0 at the buzzer (rev 3: 30, full by 66 s) |

Measured (`bun scripts/cards-bands.ts freecell --seeds=100`, room seeds 0–99; fresh 10000–10099 in brackets):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| rev 3 median (before) | 41 | 72 | 121 | 170 | 188 | 194 | 200 |
| **rev 4 median** | **43** (42) | **96** (85) | **134** (131) | **156** (152) | **176** (176) | **188** (185) | **200** (200) |
| rev 4 p10–p90 | 27–90 | 37–134 | 93–165 | 126–181 | 148–199 | 163–200 | 200 |
| finished | 16/100 | 73/100 | 99/100 | 100/100 | 100/100 | 100/100 | 100/100 |
| finish, median | 112.7 s | 94.5 s | 71.7 s | 52.7 s | 36.7 s | 27.9 s | 16.1 s |

Speed's "full by" (32 s) sits between the near-perfect (37 s) and elite (28 s) median finishes: chosen by the fit, not
one level's median. Rev 3 runs replay unchanged: 20 rev-3 runs recorded on main (`scripts/fixtures/cards-nov3-legacy.json`)
replay to the same score and final state (cards-check).


Shown as **Free Cell** since 31 Oct 2026 (was FreeCell; the id stays `freecell`).

## freecellRev 3 (1 Nov 2026, Joe's tuning: what rooms deal)

- **The same play and round length** as rev 2 (120 s run, Undo and Reset, the same bank deals and pars).
- **More scoring room:** the core (cards home two units each, cards in sorted runs one unit each) is full at
  **54 units** (`FC_CORE_UNITS_V3`, about 20 cards home and a dozen sorted) instead of all 52 home (104 units). 54 is the
  near-perfect bots' median core units **60 s into the run** (`bun scripts/cards-bands.ts freecell --seeds=100 --at=60`),
  before the final run of cards home.
  *Assumption (noted in the PR):* the brief asked for the core to be full "at the near-flawless median within the time".
  Read literally that is unchanged (the near-perfect median finishes, so its median at the buzzer is the full 104), so the
  figure is that level's median at the half-way mark, where its run is still building. Joe will measure on the phone.
- Par (30) and speed (30, full by 66 s) unchanged, finished runs only. Parts total 200; every bank deal's par line
  reaches 200 on rev 3 (cards-check).
- **Auto-move home:** the standard safe auto-move was already there on every revision (aces and twos, and a card whose
  lower cards of the other colour are home, after every move and at the deal; not counted as moves). On rev 3 the sim
  keeps each auto move's card and where it came from (`fly`, `flyTick`; display only, outside the checksum) and the art
  flies the cards home: each leaves 2 ticks after the one before and lands in 8 (`fcFlights`), the home pile showing the
  card under the first still in the air. Nothing flies once the run is over (the clock stops).
- Rev 2 runs replay unchanged: 16 rev-2 bot runs recorded on main (`scripts/fixtures/tuning-nov1-legacy.json`,
  `scripts/tuning-nov1-legacy-record.ts`) replay to the same score and final state (cards-check).

Measured (`bun scripts/cards-bands.ts freecell --seeds=100 --at=60`; the bots never undo):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| rev 2 median (p10–p90) | 21 (8–41) | 37 (17–63) | 63 (13–170) | 170 (75–191) | 188 (173–197) | 194 (189–198) | 200 |
| **rev 3 median (p10–p90)** | **41** (15–80) | **72** (33–121) | **121** (25–170) | **170** (140–191) | **188** (173–197) | **194** (189–198) | **200** |
| core units at 60 s | 10 | 14 | 21 | 32 | **54** | 104 | 104 |
| finished | 0/100 | 0/100 | 18/100 | 83/100 | 95/100 | 97/100 | 100/100 |

## freecellRev 2 (31 Oct 2026): Undo, Reset and the refused move's note

- **Undo** (input kind 3, the ↶ button in the HUD row left of HOME): back to the position before the last move (or the
  last Reset). Unlimited. Each undo counts as a move for par (the move undone still counts too); the clock runs on.
- **Reset** (kind 4, the ⟲ button right of HOME): back to the deal. It counts as one move, the clock runs on, and it can
  be undone (the position reset from goes on the undo stack). A reset on the deal itself does nothing.
- An Undo with nothing to undo, or a Reset on the deal, is not a move and not a refusal.
- A move refused for want of free cells or empty columns shows a short toast under the free cells for 1.6 s:
  "Need a free cell to move 2 cards" (or "Need 2 free cells to move 3 cards"; `fcCapacityShort`, `fcNoteText`). A tap
  asks of every column the run could build on (or an empty one); a drag of the column named. Display only (state fields
  `note`, `noteNeed`, `noteCells`, `noteTick`, outside the checksum).
- Undo and Reset are in the move log, so the server's replay matches (`freecellGameV2`, its own input ranges; the
  checkpoint adds the undo stack's depth). Rev-1 runs replay on `freecellGameV1` exactly as before: 24 rev-1 runs recorded
  on main replay to the same score and final state (cards-check, `scripts/fixtures/cards-rev1-legacy.json`), and a rev-1
  log's Undo is not an input.
- Scoring is rev 1's parts unchanged (core 140, par 30, speed 30). Every bank deal's par line reaches 200 on rev 2.

Re-measured on rev 2 (`bun scripts/cards-bands.ts freecell --seeds=100`; the bots never undo): speed stays full by
**66 s** (near-perfect median finish 66.2 s).

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| score, median (p10–p90) | 21 (8–41) | 37 (17–63) | 63 (13–170) | 170 (75–191) | 188 (173–197) | 194 (189–198) | 200 |
| finished | 0/100 | 0/100 | 18/100 | 83/100 | 95/100 | 97/100 | 100/100 |
| finish, median | — | — | 112.7 s | 94.2 s | 66.2 s | 51.4 s | 26.4 s |

# Rev 1 (30 Oct 2026)


A new Arcade game in the Cards & Board group, born on the standard: `freecell`, 120 s run (123 s round clock).

## The stamp and the deal

`freecellRev 1` (`FC_REV`, spec `FC_STD_SPEC`, parts `freecellStdParts`, `src/lib/arcade/cards/freecell.ts`). Rooms deal
a bank index (`generateFreecell`, the room's seeded draw over `FC_DEALS.length`), so every player gets the same deal and
par; nothing random happens after the deal. The bank (`freecellDeals.data.ts`, 300 deals) is built by
`bun scripts/freecell-bank.ts`: deal seeds 1, 2, 3, … dealt round-robin into eight columns by the engine's seeded
shuffle, each solved by weighted A* over the sim's own rules (`scripts/cards/freecellSolver.ts`, weights 4 → 1, 150,000
nodes each) with the shortest line found kept as par (29–60 moves, median 42; no seed had to be dropped). The lines
are `scripts/fixtures/freecell-solutions.json` (checks and bots only, never shipped). `--check` rebuilds both byte for
byte (cards-check runs it at full depth). Par is the fewest moves the solver found, not a proven minimum.

## Rules

Eight columns build down in alternating colours; four free cells hold one card each; home piles build up by suit from
the Ace. A move is one input: a tap (kind 1: pile, index) moves the card and the run on it to its best legal spot (home
for a single card that can go; a column it builds on, the next columns round from its own; an empty column, never a
whole column; a free cell for a single card); a drag (kind 2: pile, index, destination) moves it to the pile named.
Multi-card moves carry up to (free cells + 1) × 2^(empty columns), one empty column fewer when moving into one. After
every move, and at the deal, safe cards go home by themselves (Aces and twos, and a card whose lower cards of the other
colour are home); they are not moves. A tap that can do nothing is refused (counted, no cost).

## Layout (30 Oct 2026 legibility pass)

Free cells (top) and home piles (bottom, faint suit symbols) are the size of the column cards (48 × 68), so the
columns get the room: each column steps 40 px a card and compresses only when it would reach the home piles. Cards
narrower than pip size draw the large index (rank and suit side by side across the top strip, and mirrored at the
bottom), so an overlapped card reads at a glance.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Cards (core) | 140 | `stdLine(140, 2 × home + sorted, 104)`: two units a card home, one a card in a sorted run (a column's run from its base card up, two cards or more); full with all 52 home |
| Par moves | 30 | finished only: `stdSpeed(30, moves, par, 2 × par)`, full at par, 0 at twice par |
| Speed | 30 | finished only: `stdSpeed(30, finish tick, 66 s, 120 s)`, full by 66 s, 0 at the buzzer |

Score = `stdScore(parts, acted)`: 0 with no input, else the sum held to 1…200.

## Measured

Speed's "full by" is the near-perfect bots' median finish: **66.1 s** on room seeds 0–59 (`bun scripts/cards-bands.ts
freecell`), set to 66 s. The brief's guide was about 75 s. The bots (`scripts/arcade-skill-bands/bots/freecell.ts`)
think about 3 s a move at the average level (× each level's think scale), slip into a move off their plan now and then
and plan again; weaker levels plan with a greedier, smaller search (longer plans). Flawless plays the bank's par line.

| Seeds | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0–59, median (p10–p90) | 22 (10–43) | 41 (17–63) | 63 (16–170) | 170 (95–191) | 188 (174–197) | 194 (189–198) | 200 |
| finished | 0/60 | 0/60 | 9/60 | 51/60 | 58/60 | 59/60 | 60/60 |
| finish median | — | — | 104.6 s | 94.2 s | 66.1 s | 50.0 s | 25.9 s |

Every bank deal reaches 200: cards-check replays all 300 par lines through the server's replay (a move every 20 ticks)
to exactly 200 with the bank's par.

## Assumptions

- No group map on main: FreeCell sits in the Arcade category; its tile keeps the Arcade border (the Cards & Board pink
  waits for the group map).
- "Cards in correct sorted runs" is read as each column's run from its base card up (two or more cards); a run stacked on
  an unsorted card does not count until the cards under it are sorted.
- Weak and average bots rarely finish in two minutes; FreeCell's core is what pays them.

## Levels (the Cards & Board overhaul, stage 3, 15 Nov 2026)

Normal is freecellRev 5 exactly. A level deal carries `level` and freecellRev 5; its game is `freecellLevelGame(level)`
(`FC_LEVEL_RULES` in freecell.ts), dealt from its own solved bank (`freecellDealsLevels.data.ts`,
`bun scripts/freecell-level-bank.ts [--check]`, solutions in `scripts/fixtures/freecell-solutions-levels.json`).

| Level | Deal | Free cells | Undo | Hints | Par 0 at | Speed full by |
|---|---|---|---|---|---|---|
| Easy | 32 cards (Ace–8), deal seeds 1, 2, 3 … | 5 (the fifth is pile 13) | free, unlimited | free; the glow shows by itself after 8 s idle | 2 × par | 60 s |
| Normal | today (40 cards) | 4 | a move, unlimited | none | 1.5 × par | 32 s |
| Hard | 52 cards, the 120 shortest of the Normal-era bank's seeds re-solved (par 29–41) | 4 | a move, unlimited | 5 points each | 1.25 × par | 25 s |
| Expert | 52 cards, the same seeds solved with 3 cells, the 120 shortest (par 32–43) | 3 | a move, 3 at most | one | 1.25 × par | 25 s |

Parts on every level: cards 105 (all home), par 50, speed 45; a hint's cost comes off the cards part. The elite bot finishes
52-card deals in about 47–52 s, so Hard keeps 52 cards (the brief's 48-card fallback is not needed).

## D6 levels (27 Nov 2026)

Measured with the ladder tool (`scripts/d6-ladder.ts`: the average player, and the realistic elite held to HUMAN_LIMITS,
on 96 room deals a level). The figures are a report, not a target: a person playtests the levels and Joe tunes them in
a later scoring session (Joe, 27 Nov 2026). What the checks prove is that every deal at every level can be completed.

- **Normal stamp:** freecellRev 6 (Normal: Par moves full within an eighth over par).
- **The lever:** cards and free cells: 32 on 5 / 40 on 4 (Normal) / 40 on 3 / 48 on 2 (deals solved in 38 moves or fewer).
- **Average player, Easy / Normal / Hard / Expert:** 184.8 / 119.5 / 89.8 / 32.4.
- **The elite at 200:** 61 / 45 / 32 / 25 %.

Every older stamp, and every level round dealt before D6 (the era pin `d6PreLevels`), replays and scores exactly as
before. The level settings live in the sim and are mirrored in `src/lib/levels/gameLevels.ts`; D6's checks
(`d6-normal-stamps-check`, `d6-cards-levels-check`, `d6-sports-levels-check`, `d6-strategy-levels-check`) prove the
deals, the proofs and the mirror.
