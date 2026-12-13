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
| Easy | 0 | 0 | 0 | 180 · 62 % | 183 · 90 % | 190 · 97 % | 193 · 100 % | 200 · 99 % | 200 |
| Normal | 0 | 0 | 0 | 108 · 29 % | 175 · 52 % | 187 · 83 % | 193 · 90 % | 200 · 97 % | 200 |
| Hard | 0 | 0 | 0 | 120 · 42 % | 178 · 60 % | 191 · 86 % | 199 · 95 % | 200 · 98 % | 200 |
| Expert | 0 | 0 | 0 | 113 · 20 % | 121 · 44 % | 184 · 79 % | 196 · 85 % | 200 · 94 % | 200 |

Random and spam: best run 0 at every level (net −44 to −78 on average). The kits finish Hard more often than Normal:
Hard's longer feed gives them more letters, and their vocabulary model is by word length only, so the shortest-word
rule costs them little. A figure, reported as found.

## Decisions for Joe

1. **The feed is in the public deal**: the phone needs the letters to draw them, so a cheat could read the next
   letters early. A dripped feed (letters sent by the server's live check on the server's clock) would close that; it
   needs the second half's wiring. Question for Joe: worth doing before rooms?
2. **The live check can be probed**: like Strikeout and Swapword, the phone could ask the live check about words it
   never plays. The stored score still comes only from the submitted list, and every rejected try counts in it.
3. **Words 3 to 7 letters** (the lengths `answerWords` holds). 8-letter words could come from Strikeout's 8-letter list
   later.
4. **A grow may keep its word's spelling inside it** (TRACE → TRACED is allowed where the list has it); plurals and -s
   forms are already out of the list. Classic word-steal games demand a rearrangement; say if you want that rule.
5. **Rejected tries cost one point each beyond the free ones** (a bad Enter, a word not in the list, letters not in the
   pool). That is what makes random play pay nothing.
6. Done appears once the goal is reached; otherwise the round runs to the buzzer (letters keep coming, for the bonus).

## Files (all new)

`src/lib/duel/wordThief.ts` (rules, codec, replay, view), `wordThief.server.ts` (words, deal, oracle, live check),
`wordThiefLevels.ts`, `standard/wordThiefRules.ts`, `standard/wordThief.server.ts` (grader), `src/puzzles/wordThief.tsx`
+ `wordThief.css` (stage, intro example, reveal, `wordThiefPuzzleParts`), `scripts/wordthief-kits.ts`,
`wordthief-bands.ts`, `wordthief-check.ts`, `scripts/shots/wordthief-shots.ts` + `wordthief-shots-page.tsx`, and the shared
helpers copied byte for byte from the other first-half PRs (`scripts/new-games-dom.ts`, `scripts/shots/new-games-page.ts`).

Pictures: `screenshots/new-games-dec-2026/wordthief-*.png` (first letters, a word banked, a grow being built, the grown
word, a refused try, the reveal, the intro at 375×667 and 390×844), from `bun scripts/shots/wordthief-shots.ts`.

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
- `secrets.ts`: nothing private in the deal (the feed is public; see decision 1).
- `GAME_LEVELS` with `THIEF_LEVEL_ABOUT`; `desktopModes.ts` (`wide`), `desktopKeys.ts` (letters, Backspace, Enter,
  Escape).
- `ONLINE_ONLY_TYPES` (the stage asks the server during play, so no offline pack).
- `practiceStamps.data.ts`, `roundMax.ts`, round summaries, `revealHeading.ts`, `instructions.ts` / `introScore.ts`,
  `puzzleBandsText.ts`.
- Moods, game identity, motif, moment name, tile scene, poster, `revealPalette.data.ts`; sound slots `wordthief.*`,
  haptics `CALL_SITES`; practice challenges data.
- Count checks (category-pool, game-catalogue, practice-switch, room-settings legacy digest), CLAUDE.md counts.
- `.github/ci/shards.ts`: wordthief-check runs in about 22 s; give it a fast shard if the catch-all grows long.
- Later: stealing from rivals (a room mode) and the dripped feed.
