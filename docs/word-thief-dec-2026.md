# Word Thief (first half, Dec 2026)

Id `wordthief`, Word, the puzzle scoring standard, stamp `thiefRev 1`. **Not registered**: no registry, catalogue,
gameNames, arcadeGroups, levels table, tiles or room pool. This half is the rules, the deal, the server's word check
and grade, the screens, the kits, the check, the pictures and this page. Only the "grow your own" game is built;
stealing from rivals comes later.

## The game

Letters arrive one at a time into a pool, in the same order for everyone. Spell a word from the pool and Enter to
bank it. Tap a banked word to grow it: use every one of its letters, add at least one pool letter and rearrange
(CAT → CART → TRACE); the grown word takes the old one's place. Longer words score more (3 letters 1, 4 letters 2,
5 letters 4, 6 letters 6, 7 letters 9); the bank's points are the sum of its words. Reach the level's goal to finish.

- **The deal** (`generateWordThief(seed, level)`, `src/lib/duel/wordThief.server.ts`): the feed from the room seed
  (weighted English letters, about 40 % vowels, no letter more than 3 times (E 4), none three in a row, rare letters by
  level, Q always followed by U). **Every deal is proved**: the oracle (every word known, one move every 1.2 s, the best
  of eight runs) is graded through the real grader and must reach goal + bonus span; otherwise the feed is drawn again
  from the same seed's stream. The deal's `fullByMs` is the oracle's goal time plus the level's slack.
- **Words are the server's alone**: `answerWords` (dictionary.server.ts: common words, British spellings, no plurals or
  -s verb forms, no proper nouns), 3 to 7 letters, so growing CAT into CATS is refused. The phone never holds a word
  list.
- **The phone** sends its move list (`wt1:CAT@4100,0>CART@9800`: a new word, or a bank slot, `>`, the grown word, each at
  its round-clock ms). Each Enter sends the whole list to the live check (`checkThiefMoves`, the `checkMoves` prop),
  which answers only the bank, points and a verdict per move; what the screen shows banked is the server's answer.
- **The server** (`gradeWordThiefAnswer`, `src/lib/duel/standard/wordThief.server.ts`) replays the list: letters only
  from the pool as it stood at each move's ms, a grow uses all of its word plus a pool letter, no word twice, lengths
  from the level's shortest to 7, moves after the receipt dropped (`latestTapMs`).

## Score (the puzzle standard)

- **Finish** = the bank's net points reach the goal: 150 + speed (up to 30, full when the goal falls by `fullByMs`, then
  even to 0 at the buzzer) + bonus (up to 20 for net points beyond the goal, full at goal + bonus span). The oracle's
  line scores 200 on every deal (wordthief-check).
- **Short of the goal**: 130 × net ÷ goal, at least 0.
- **Net** = points less one for each rejected try beyond the level's free ones. Random letters are almost never words,
  so random tapping and spamming go far below 0 (median 0 and never a finish at every level, below).

## Levels (plain data, `src/lib/duel/wordThiefLevels.ts`)

| Level | Letters | Every | Clock | Shortest word | Rare letters | Goal | Bonus span | Free tries | Speed slack |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 20 | 2.6 s | 90 s | 3 | none | 8 | 6 | 6 | 25 s |
| Normal | 24 | 2.4 s | 90 s | 3 | none | 12 | 6 | 4 | 20 s |
| Hard | 26 | 2.2 s | 80 s | 4 | J X Z | 13 | 5 | 3 | 16 s |
| Expert | 28 | 2.0 s | 75 s | 4 | J Q X Z | 15 | 5 | 2 | 12 s |

A Normal deal carries no `level`. The goals sit under what the oracle reaches on most feeds (its median net: Easy 17,
Normal 21, Hard 21, Expert 23), since the deal must be proved and people know fewer words than the oracle.

## Figures (kits, not targets)

`bun scripts/wordthief-bands.ts --seeds=100` (fresh seeds from 10000). Kit people (`scripts/wordthief-kits.ts`) know a
share of the list by word length (nested), take a seeded time a move, sometimes miss a grow or take the second-best
move, and sometimes send a near miss with two letters swapped first. Medians, then finish rate:

| Level | nothing | random | spam | weak | average | good | great | near | perfect |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 0 | 0 | 0 | 178 · 57 % | 183 · 93 % | 190 · 98 % | 193 · 100 % | 197 · 99 % | 200 |
| Normal | 0 | 0 | 0 | 119 · 29 % | 173 · 51 % | 187 · 82 % | 193 · 88 % | 197 · 96 % | 200 |
| Hard | 0 | 0 | 0 | 120 · 42 % | 177 · 58 % | 191 · 86 % | 197 · 95 % | 200 · 98 % | 200 |
| Expert | 0 | 0 | 0 | 113 · 20 % | 121 · 45 % | 184 · 79 % | 192 · 83 % | 200 · 94 % | 200 |

Measured under the rearrange rule (the oracle and kits never play a suffix grow; every deal re-proved). Before it:
Easy 180 / 183 / 190 / 193 / 200, Normal 108 / 175 / 187 / 193 / 200, Hard 120 / 178 / 191 / 199 / 200, Expert
113 / 121 / 184 / 196 / 200 (weak → near).

Random and spam: best run 0 at every level (net −44 to −78 on average). The kits finish Hard more often than Normal:
Hard's longer feed gives them more letters, and their vocabulary model is by word length only, so the shortest-word
rule costs them little. A figure, reported as found.

## Decisions for Joe

1. **The feed is in the public deal**: the phone needs the letters to draw them, so a cheat could read the next
   letters early. **Joe (Dec 2026): yes**, the server drips the letters on its own clock so phones can't read ahead;
   built in the second half (below).
2. **The live check can be probed**: like Strikeout and Swapword, the phone could ask the live check about words it
   never plays. The stored score still comes only from the submitted list, and every rejected try counts in it.
3. **Words 3 to 7 letters** (the lengths `answerWords` holds). 8-letter words could come from Strikeout's 8-letter list
   later.
4. **A grow must rearrange** (Joe, Dec 2026): a new word that is the old word with letters added on the end (TRACE →
   TRACED, TRACER) is refused with "Rearrange it"; any other word using every old letter plus at least one new one
   (TRACE → CRATER) banks. The oracle and kits never play a suffix grow, and every deal is re-proved under the rule.
5. **Rejected tries cost one point each beyond the free ones** (a bad Enter, a word not in the list, letters not in the
   pool). That is what makes random play pay nothing.
6. Done appears once the goal is reached; otherwise the round runs to the buzzer (letters keep coming, for the bonus).

## Files (all new)

`src/lib/duel/wordThief.ts` (rules, codec, replay, view), `wordThief.server.ts` (words, deal, oracle, live check),
`wordThiefLevels.ts`, `standard/wordThiefRules.ts`, `standard/wordThief.server.ts` (grader), `src/puzzles/wordThief.tsx`
+ `wordThief.css` (stage, intro example, reveal, `wordThiefPuzzleParts`), `scripts/wordthief-kits.ts`,
`wordthief-bands.ts`, `wordthief-check.ts`, `scripts/shots/wordthief-shots.ts` + `wordthief-shots-page.tsx`, and the shared
helpers copied byte for byte from the other first-half PRs (`scripts/new-games-dom.ts`, `scripts/shots/new-games-page.ts`).

Pictures: the first half's pictures were replaced on 18 Dec 2026 by the second half's sheet (below).
`bun scripts/shots/wordthief-shots.ts` still writes first-half style pictures to `screenshots/new-games-dec-2026/`.

## The second half (shared files)

- `src/lib/duel/types.ts`: `"wordthief"` in `PuzzleType`, `WordThiefPuzzleData` in the puzzle union.
- `src/lib/duel/moves.ts`: `ThiefView` in `MovesView`, `"wordthief"` in `MOVES_TYPES`; `moves.server.ts`: route to
  `checkThiefMoves`. The room's and practice's `checkMovesFn` / `practiceCheckMovesFn` then serve it (and the async
  room's), with the stage's `checkMoves` prop wired where the room passes it to Strikeout.
- `src/lib/duel/registry.ts` (definition from `wordThiefPuzzleParts`), then `bun scripts/game-catalogue.ts`.
- `gameNames.ts`: "Word Thief", Word.
- `generate.server.ts` (deal `generateWordThief`), `grade.ts` / `gradeAnswer.server.ts` (dispatch to
  `gradeWordThiefAnswer`).
- `standard/stamps.ts`, `standard/games.server.ts`: the stamp and the grader by name.
- **The dripped feed** (Joe, Dec 2026): `secrets.ts` keeps the feed in the deal's private half; the phone's public
  half carries only the level and timings. The live check (`checkThiefMoves` through `moves.server.ts`) returns the
  letters that have arrived by the server's own round clock (the room's phase start, practice's server-stored start,
  the async room's `started_at`), never one early; the stage draws the pool from those replies (polled on each
  letter's beat). The grader already reads the feed from the private half and the receipt time.
- `GAME_LEVELS` with `THIEF_LEVEL_ABOUT`; `desktopModes.ts` (`wide`), `desktopKeys.ts` (letters, Backspace, Enter,
  Escape).
- `ONLINE_ONLY_TYPES` (the stage asks the server during play, so no offline pack).
- `practiceStamps.data.ts`, `roundMax.ts`, round summaries, `revealHeading.ts`, `instructions.ts` / `introScore.ts`,
  `puzzleBandsText.ts`.
- Moods, game identity, motif, moment name, tile scene, poster, `revealPalette.data.ts`; sound slots `wordthief.*`,
  haptics `CALL_SITES`; practice challenges data.
- Count checks (category-pool, game-catalogue, practice-switch, room-settings legacy digest), CLAUDE.md counts.
- `.github/ci/shards.ts`: wordthief-check runs in about 22 s; give it a fast shard if the catch-all grows long.
- **Joe's esports rule (every screen optimal, no dead space):** use the stage's empty middle: the pool's tiles and
  your banked words larger, filling the play area at 375×667 and 390×844.
- Later: stealing from rivals (a room mode).

## Second half (18 Dec 2026)

Built to the signed gallery (#722 round 1) on today's puzzle frame and registered (Word, `wordthief`).

- **The drip is on the server's clock everywhere.** The letters live only in the deal's private half. The one live
  check (`checkThiefMoves`) cuts the feed to the letters arrived by the round clock: rooms read the room's phase start,
  async rooms (and the Daily, which plays as an async room: `daily.tsx` → `asyncCheckMoves`) read the row's
  `started_at`, practice reads the sealed start token the server issued at round start. With no clock it returns no
  letters. wordthief-check section 7 proves it for every path, every 250 ms from before the start to past the end.
- **After the round** (the reveal, result or standings phase; a finished async row) the check returns only the best
  words the letters held (`thiefAfterView`), for the loss on the board. Nothing else.
- **The reveal** stays today's: the shared reveal (option B, #745) is not on `main` yet. When it lands, Word Thief's
  reveal moves onto it (score at the top) with the other games.
- **Known limit:** like every tap-log game, a phone could backdate a move inside the live check's clock; the server
  only ever lets a word use letters that had arrived by the time it is stamped.
- The bank never cuts a word: when it needs more rows than fit at its smallest tile, it grows and the letter tray's
  tiles shrink by just enough.

### Approved check lines and counts (18 Dec 2026)

Applied with Joe's yes: wordthief-check's five lines (the live view reads the round clock: `checkThiefMoves(p, m,
elapsed)`, its fields add `feed` and `reachedMs`, and a banked word picked for growing is `[data-selected]` in the
bank), round-max-check's `"wordthief"` line, and the counts with Word Thief live: 75 games and 225 stars
(retirement-check, practice-progress-check), 47 puzzle-category games (puzzle-finish-check), 43 puzzles × 8 = 344
phases (puzzle-surface-check). The star total rises in its own migration, `20261218120100_wordthief_star_total.sql`
(`star_total + 3`); retirement-check adds such raises to the merged seed, so the captain can combine several new
games' migrations.

Pictures, build against mockup: `screenshots/word-thief-dec-2026/wordthief-vs-mockup.png`: the signed round 1
mockup (#722) on top, today's stage below at 375×667 and 390×844 (first letters, a word banked, mid-round, the win
with today's reveal, the in-board loss).

The shared finish line (`achieved`, puzzle-finish-check) reads "Tried N words": points need the server's dictionary,
and the phone's half holds no letters, so the line counts the tries in the move list, the same at the buzzer and on
the reveal. The points are the server's stored score on the reveal.

## Later (Joe, 18 Dec 2026)

- **Word Thief's win** moves to the shared reveal (option B, #745) once it reaches `main`.
- **The word tiles** grow to the signed mockup's size in the polish pass.
- "Tried N words" stays the finish line for now (Joe's yes). Joe's review passed Word Thief; #708 stays a draft for
  the captain.
