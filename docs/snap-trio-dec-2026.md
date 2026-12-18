# Snap and Trio, first half (11 Dec 2026)

Two new Solo games, born on the puzzle scoring standard (150 + speed + bonus, at most 200). This is the first half: rules,
deal, grade, stage / reveal / intro example and checks, all in **new files**. Nothing is registered, so nothing here is
dealt, shown or graded in the live app yet; the second half (after the open fix PRs merge) wires them in (list below).

Joe's decisions of 11 Dec 2026 are in the code as named constants, each with a comment, and every number is a starting
point: `src/lib/duel/standard/snapRules.ts`, `src/lib/duel/standard/trioRules.ts` (scoring), `src/lib/duel/snap.ts`
(timings), `src/lib/duel/trio.ts` (table, lock).

## Snap (Speed, `snapRev` 1)

Cards flip onto a pile one at a time, faster and faster; tap when the new card matches the one before. The rule changes:
first the number, then the colour, then two cards adding to ten. Everyone gets the same cards and timings (the deal is the
whole run, stored; `generateSnap(seed)`).

- **The run:** 60 cards in three stretches of 20, one rule each; 7 matches a stretch (never two in a row, never on a
  stretch's first card), 5 look-alike lures a stretch (the rule before's habit, or a near ten); the gap after each card
  falls from 1,400 ms to 650 ms; a 1.8 s lead-in and a 1.4 s pause before the second and third rule; a 70 s clock (the
  last window closes at about 65.9 s).
- **The answer is a tap log**, `log1:t,t,t`, tapLog.ts's format (`decodeTapTimes`: repaired and counted, never trusted).
  The server walks it against the stored deal (`replaySnap`): a tap answers card k when it lands in
  [flip + 150 ms, flip + gap + 150 ms) (no one reacts in under 150 ms, so an earlier tap is for the card before); a hit is
  a tap on a match nobody has tapped; any other tap in a window is wrong (a bounce inside 250 ms counts once); a tap
  outside every window (lead-in, rule pause, after the run) counts for nothing. Reaction per match, misses and wrong taps
  are the server's; the phone never sends a score.
- **Score** (`gradeSnapLog`, `gradeSnapAnswer`): finish = at most 2 misses and 3 wrong taps = 150 + speed (30, from the
  average reaction: full at 300 ms, none at 900 ms, a miss counting as 900 ms) + clean taps (20, 7 off per wrong tap);
  short of a finish, up to 130 by (matches caught − wrong taps) ÷ matches.

## Trio (Pattern, `trioRev` 1; Easy = `level: "easy"`)

Twelve cards differ in shape, colour, number and fill; a trio is three cards where each of the four is all the same or all
different. Find as many as you can in 90 s; a taken trio is replaced from the seeded deck; a wrong claim locks the table
for 3 s. Easy uses three differences (no fill) and a deck of 27.

- **Our own look:** three shapes of our own (a bolt, a wedge, a crest), one to three of them, three colours from the
  player-colour tokens, three fills (solid, outline, double outline). I read "our own shapes and name" as: our own shape
  set and our own words (trio, bolt, wedge, crest), nothing from any existing card game.
- **The deal** (`generateTrio(seed, level)`): the whole 81-card deck (Easy 27) shuffled from the seed; public, as the
  phone draws it. Replacements come from the deck in order: the next two cards, then the first card after them that leaves
  the table with a trio (skipped cards keep their place), so all players draw the same cards in the same order.
- **The proof** (`proveTrioDeal`): every table dealt holds at least one trio, whichever trios the player takes. The first
  table is repaired until it holds one, and the proof walks every claim sequence (every trio on every table, memoised on
  the table and queue) as deep as the goal needs (the table before each of the goal's claims) through the same
  `trioClaim` the replay uses; a deck that fails is thrown away and the next seeded shuffle tried. Easy's 27-card deck is
  always provable (any 12 of 27 cards hold a trio). Past the goal ("keep going"), the replacement rule keeps a trio on the
  table for as long as the deck has cards to choose from (checked on random games in trio-check); the deck's last few
  replacements have no choice, so a table can run dry late (Normal: after 20 or more claims in the random games; Easy: after 6–9).
- **The answer is a claim log**, `log1:a.b.c@t,…` (the three table slots and the round-clock ms). `decodeTrioClaims`
  repairs it the way tapLog.ts does (reordered, early, late, over-cap or unreadable claims counted); `replayTrio` replays
  it: a claim inside the 3 s lock is ignored, a non-trio (or malformed slots) is wrong and locks, a trio is found.
- **Score** (`gradeTrioLog`, `gradeTrioAnswer`): goal = 10 trios (Easy 6) = a finish = 150 + speed (30: full if the goal
  is reached by 40 s of play, then evenly to none at the buzzer; Easy 30 s) + bonus 20 (trios beyond the goal, up to 16,
  full at 6 more, Easy 3; and a clean table, up to 4, 2 off per wrong claim); short of the goal, up to 130 by
  (trios found − half a trio per wrong claim) ÷ goal.

## Kit players' figures (figures only; nothing was tuned toward them)

`bun scripts/snap-trio-bands.ts --seeds=60` (fresh seeds from 10,000; Easy on 8 seeds because its best-line oracle is
slow). Kit specs are my own guesses at what people do and are in `scripts/snap-trio-kits.ts`.

```
Snap (Speed), 60 fresh seeds from 10000; kit specs: reaction mean ms / miss share / wrong share
nothing   min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean misses 21.0, wrong 0.0, avg reaction - ms
random    min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean misses 11.2, wrong 22.5, avg reaction 581 ms
spam      min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean misses 0.0, wrong 39.0, avg reaction 400 ms
weak      min  25  p25  56  median  68  p75  74  max  99  finished   0 %  mean misses 6.1, wrong 4.4, avg reaction 688 ms (spec 700/0.25/0.1)
average   min  68  p25  93  median  99  p75 166  max 186  finished  27 %  mean misses 3.1, wrong 2.0, avg reaction 564 ms (spec 560/0.12/0.05)
good      min  80  p25 175  median 179  p75 189  max 192  finished  83 %  mean misses 1.3, wrong 1.2, avg reaction 470 ms (spec 470/0.06/0.03)
great     min 111  p25 187  median 193  p75 194  max 197  finished  97 %  mean misses 0.7, wrong 0.6, avg reaction 400 ms (spec 400/0.03/0.015)
near      min 184  p25 196  median 198  p75 198  max 199  finished 100 %  mean misses 0.3, wrong 0.2, avg reaction 341 ms (spec 340/0.01/0.005)
perfect   min 200  p25 200  median 200  p75 200  max 200  finished 100 %  mean misses 0.0, wrong 0.0, avg reaction 250 ms (spec 250/0/0)

Trio (Pattern), normal, 60 fresh seeds from 10000; kit specs: seconds to find a trio / wrong share
nothing   min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean trios 0.0, wrong 0.0
random    min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean trios 0.2, wrong 21.8
spam      min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean trios 0.3, wrong 29.0
weak      min   0  p25  26  median  46  p75  59  max  78  finished   0 %  mean trios 4.0, wrong 1.4 (spec 14 s / 0.25)
average   min  46  p25  78  median  91  p75 111  max 161  finished  13 %  mean trios 7.8, wrong 1.2 (spec 9 s / 0.12)
good      min  98  p25 161  median 168  p75 177  max 186  finished  95 %  mean trios 11.9, wrong 0.8 (spec 6.5 s / 0.06)
great     min 174  p25 189  median 192  p75 195  max 199  finished 100 %  mean trios 16.9, wrong 0.6 (spec 4.8 s / 0.03)
near      min 193  p25 199  median 200  p75 200  max 200  finished 100 %  mean trios 22.3, wrong 0.1 (spec 3.8 s / 0.01)
perfect   min 200  p25 200  median 200  p75 200  max 200  finished 100 %  mean trios 24.4, wrong 0.0 (spec 3 s / 0)

Trio (Pattern), easy, 8 fresh seeds from 10000; kit specs: seconds to find a trio / wrong share
nothing   min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean trios 0.0, wrong 0.0
random    min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean trios 0.8, wrong 21.5
spam      min   0  p25   0  median   0  p75   0  max   0  finished   0 %  mean trios 1.4, wrong 29.0
weak      min  65  p25  87  median  98  p75  98  max 156  finished  13 %  mean trios 4.9, wrong 1.3 (spec 14 s / 0.25)
average   min 155  p25 164  median 178  p75 185  max 185  finished 100 %  mean trios 7.5, wrong 1.4 (spec 9 s / 0.12)
good      min 180  p25 185  median 186  p75 196  max 198  finished 100 %  mean trios 8.0, wrong 0.4 (spec 6.5 s / 0.06)
great     min 186  p25 189  median 200  p75 200  max 200  finished 100 %  mean trios 8.3, wrong 0.3 (spec 4.8 s / 0.03)
near      min 184  p25 189  median 200  p75 200  max 200  finished 100 %  mean trios 8.1, wrong 0.0 (spec 3.8 s / 0.01)
perfect   min 200  p25 200  median 200  p75 200  max 200  finished 100 %  mean trios 9.0, wrong 0.0 (spec 3 s / 0)
```

## Checks

- `bun scripts/snap-check.ts` (~1 s): the deal on 240 seeds, reading a log, the grade, the stage / reveal / intro example
  in happy-dom on a stand-in clock.
- `bun scripts/trio-check.ts` (~25 s): the deal and proof on 150 seeds, the rules by brute force, random games, the log
  and the lock to the millisecond, the grade, the screens.
- Both run 10 times with `bun scripts/repeat-check.ts <check> 10`: 10 of 10 passed each.
- Shared helpers: `scripts/snap-trio-kits.ts` (kit players), `scripts/snap-trio-dom.ts` (happy-dom page),
  `scripts/snap-trio-bands.ts` (the figures report, a tool).

## What the second half must change (shared files this PR does not touch)

Registration and types
- `src/lib/duel/types.ts`: add `"snap"` and `"trio"` to `PuzzleType` and `SnapPuzzleData` / `TrioPuzzleData` to `PuzzleData`
  (the interfaces live in `snap.ts` / `trio.ts`; move or re-export them, and `src/puzzles/*.tsx` can then drop the
  `snapDealOf` / `trioDealOf` readers).
- `src/lib/duel/registry.ts`: `snapPuzzle` (category `speed`, `generate: () => generateSnap(…)`) and `trioPuzzle`
  (category `pattern`) built from `snapPuzzleParts` / `trioPuzzleParts` in `src/puzzles/snap.tsx` / `trio.tsx`
  (everything but `key`, `category` and `generate`).
- `src/lib/duel/catalogue.ts`, `catalogue.data.ts`, `gameModules.ts`: run `bun scripts/game-catalogue.ts`
  (game-catalogue-check fails until it is run); `gameNames.ts`: display names Snap and Trio.
- `src/lib/duel/generate.server.ts`: `generatePuzzle` branches (`generateSnap(gameSeed(type, context))`,
  `generateTrio(gameSeed(type, context), level)`) and the `gradeAnswer` dispatch
  (`gradeSnapAnswer(puzzle, answer, receivedMsRemaining)` / `gradeTrioAnswer(…)` from
  `src/lib/duel/standard/snap.server.ts` / `trio.server.ts`, imported by name). `src/lib/duel/standard/stamps.ts`
  (`STANDARD_STAMPS`, `live` 0) if the standard's `usesStandard` should name them. The deal is public, so
  `secrets.ts` needs only a "no private half" line for each.
- Practice and rooms: `practiceStamps.data.ts` (`bun scripts/practice-stamps.ts`), `roundMax.ts` (200 each),
  `roundSummaries.ts`, `progressFigures.ts`, `revealHeading.ts`, `grade.ts` (the per-type summary switch),
  `instructions.ts` / `introScore.ts` (use `snapScoreLines()` / `trioScoreLines()` and the `instructions` in the parts).
- `GAME_LEVELS` (Trio Easy; Snap has no levels), `src/lib/games/moods.ts` (a mood each), `desktopModes.ts` (`WIDE_PUZZLE`
  for Trio; Snap's `tall`/`wide` as chosen), `desktopKeys.ts`, `gameFrame/thumbRow.ts` and `desktopButtons.ts` if the
  stages want them.
Look and sound
- Game identity (`gameIdentity/games.data.ts`, `words/moments.ts`), motifs (`bun scripts/game-motifs-build.ts` after
  adding to `motifs.py`), tiles and posters (`bun scripts/shots/tile-scenes.ts`), `revealPalette.data.ts`
  (`bun scripts/reveal-palette.ts`), `fx/theme.ts` (a music bed), `fx/manifest.ts` (sound slots: this PR plays no sound),
  `scoreRowParts.data.ts`.
Checks that count games change when these land: category-pool-check, room-settings-check's legacy digest,
practice-switch-check, round-max-check, tile-scenes-check, game-motifs-check, game-identity-check,
sound-manifest-check, intro-score-text-check, CLAUDE.md's counts.

Not done here (second half or Joe): intro demos (none recorded), tile and poster art, sounds, the music bed, a mood,
and a look at both stages on a phone (nothing here was seen on a device; only happy-dom and the checks ran).

## Trio's second half (18 Dec 2026)

Built to the signed gallery (rounds 2, 3 and 3b) on today's puzzle frame and registered (Pattern, `trio`). Trio was
never dealt, so its changes are in place on `trioRev` 1.

- **Four levels** (Joe's round 3 table): Easy 12 cards, 3 features (count always one), goal 6; Normal 12 / 4 / 10;
  Hard 12 / 4 / 12; Expert 9 cards / 4 / 10. The count is a feature on Normal, Hard and Expert (81 cards); Easy deals
  the 27 one-mark cards.
- **The marks** (round 3b): a fatter bolt, a wedge and a crest, each filling its box; solid with a light keyline,
  hollow with a 3 px line round an empty middle, striped with four bold bars; one to three stacked per card.
- **Proofs:** every dealt table holds a trio as deep as the goal at every level; every deal at every level reaches 200
  through `generatePuzzle` and `gradeAnswer` (trio-check 4b); the Daily draws Trio (4c).
- **Starting numbers, to retune:** Hard speed full by 50 s and extras full at 5 more; Expert 55 s and 4 more. The kit
  bots score Expert about like Normal, but they find trios at the same pace on a nine-card table, where people will be
  slower.
- **The reveal** stays today's until the shared reveal (option B, #745) reaches `main`.
- **Card glows** (picked, found, wrong, the win's glow) are drawn on each card's `::after`, and the card's own shadow
  keeps the plain card's reach in every state. The frame reads every outer shadow on the board, so a glowing top-row
  card used to make the board read about 30 px taller and the big figure dropped out mid-round.
- **Applied with Joe's yes (18 Dec 2026):** trio-check's three changed lines (deck codes below 81, the striped crest's
  name, instructions from `PUZZLE_INSTRUCTIONS`), round-max-check's `"trio"` line, and the counts with Snap and Trio
  live: 76 games and 228 stars (retirement-check, practice-progress-check), 48 puzzle-category games
  (puzzle-finish-check), 44 puzzles × 8 = 352 phases (puzzle-surface-check). The star total rises in its own migration,
  `20261218120000_snap_trio_star_total.sql` (`star_total + 6`); retirement-check now adds such raises to the merged
  seed, so the captain can combine several new games' migrations.
- **Pictures, build against mockup:** `screenshots/snap-trio-dec-2026/`: `snap-vs-mockup.png` (the signed gallery on
  top, today's stage below), `trio-3b.png` (the 81-card sheet beside the gallery board) and `trio-today.png` (Normal in
  play, win and loss at 375×667 and 390×844, and a board at each level). The signed galleries stay in
  `screenshots/snap-gallery/` and `screenshots/trio-gallery/`.

## Later (Joe, 18 Dec 2026)

- **Snap's loss** moves to the shared reveal (option B, #745) once it reaches `main`.
- Joe's review passed Snap and Trio; #693 stays a draft for the captain.
