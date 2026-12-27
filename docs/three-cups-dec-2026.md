# Three Cups (Dec 2026)

Id `cups`, Attention, the puzzle scoring standard, stamp `cupsRev 1`. The first half was the rules, the deal, the
grader, the screens, the kits, the check, the pictures and this page; the second half (18 Dec 2026, below) registers
it, draws the stage in the signed look inside the puzzle frame and proves every deal reaches 200 on the server.

## The game

A charge goes under one cup in full view, the cups go down, and the cups swap. Pick the cup with the charge. Each
round is faster and has more swaps; a 4th cup joins and later a 5th; some moves are fake swaps (two cups start to
cross, reach 40 % of the way, and go back). A round's pick window is 5 s; the next round starts 0.9 s after the pick
(player-paced, so a quick player finishes early and scores speed). The run ends on the miss past the level's allowed
ones (the third at Easy, Normal and Hard, the second at Expert: "out of misses"). Each level has a fixed clock, 120 s or
under, and its rounds are fitted inside it (below).

- **The deal** (`generateCups(seed, level)`, `src/lib/duel/cups.server.ts`): every round's cup count, start cup, swap
  pairs, fakes and swap speed come from the room seed, so every player sees the same shuffles. Fakes: at most two a
  round, never a round's first move, only from the level's `fakesFrom` round; the same pair never swaps twice running.
  `cupsDealProblems` refuses a malformed deal.
- **The phone** animates the stored schedule (`cupsPoses`) and sends only its picks with the round clock's time:
  `cups1:slot@ms,...` (`encodeCupsLog`).
- **The server** (`gradeCupsAnswer`, `src/lib/duel/standard/cups.server.ts`) replays the log against the stored deal
  (`replayCups`): a pick counts only inside its round's window and is cut at the receipt (`latestTapMs`); everything
  after it follows from the server's replay. The answer per round (`cupsAnswerOf`) is worked out from the deal.

Later (not built): a room / TV mode in which a wrong pick knocks you out.

## Score (the puzzle standard)

- **Finish** = every round played with at most `allowedErrors` wrong or missed picks:
  150 + speed (up to 30, `speedPoints`, full when finished by `cupsFullByMs`, every round picked 0.7 s after the cups stop, then even to 0 at the buzzer) + clean bonus (20, less 8 a wrong or missed pick). Perfect play scores
  200 on every deal (cups-check, 100 seeds a level).
- **Short of a finish** (out of misses, or the buzzer): 130 × (right − wrong) ÷ rounds, at least 0, so below 150. Misses cost nothing beyond the pick they lose;
  each wrong pick cancels a right one, so guessing never pays.
- **Random play never pays**: a guesser's expected credit is negative (one in 3–5 right), so it floors at 0, and the
  chance a pure guesser finishes is worked out exactly (`cupsGuessFinishChance`) and held under 1 in 1,000 at every
  level by cups-check.

## Levels (plain data, `src/lib/duel/cupsLevels.ts`)

| Level | Rounds | 4th cup from | 5th cup from | Swaps (first → last) | Swap time ms | Fakes | Fakes from | Allowed misses | Clock (slowest legal run) |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 12 | round 6 | — | 2 → 6 | 650 → 380 | 1 | round 4 | 2 | 115 s (114.3 s) |
| Normal | 12 | round 4 | round 8 | 3 → 9 | 560 → 260 | 3 | round 3 | 2 | 120 s (119.3 s) |
| Hard | 12 | round 3 | round 7 | 4 → 10 | 480 → 220 | 4 | round 2 | 2 | 120 s (119.8 s) |
| Expert | 12 | round 2 | round 6 | 5 → 11 | 420 → 180 | 6 | round 2 | 1 | 120 s (119.7 s) |

The cup rounds above are 0-based. The slowest legal run is every pick at the last moment of its 5 s window, with the
fakes in the slowest rounds they may take, plus a second spare; cups-check works it out from the table and every deal
refuses a slower run (`cupsDealProblems`).

A Normal deal carries no `level`; the others are stamped `level`.

## Figures (kits, not targets)

`bun scripts/cups-bands.ts --seeds=100` (fresh seeds from 10000). Kit people (`scripts/cups-kits.ts`) lose track
with a base chance plus more for each 100 ms a swap is under their comfort speed and for each extra cup, are fooled
by a fake with a set chance, and pick after a reaction time. Medians, then finish rate:

| Level | nothing | random | spam | weak | average | good | great | near | perfect |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 0 | 0 (max 43) | 0 (max 33) | 178 · 64 % | 189 · 91 % | 198 · 100 % | 200 · 99 % | 200 · 100 % | 200 |
| Normal | 0 | 0 (max 54) | 0 (max 33) | 33 · 18 % | 65 · 41 % | 191 · 86 % | 199 · 98 % | 200 · 100 % | 200 |
| Hard | 0 | 0 (max 43) | 0 (max 33) | 22 · 4 % | 54 · 38 % | 190 · 78 % | 192 · 91 % | 200 · 100 % | 200 |
| Expert | 0 | 0 (max 33) | 0 (max 22) | 11 · 0 % | 22 · 1 % | 65 · 23 % | 192 · 69 % | 200 · 95 % | 200 |

Random and spam never finish at any level; their best lucky run is unfinished credit (54 at most). Re-run 18 Dec 2026
with the run ending out of misses, the 0.9 s result and Expert's 12 rounds: a lucky early streak now keeps its credit
(the wrong picks stop at the miss that ends the run), so the guessers' best rose a little; the medians are still 0.

## Decisions for Joe

1. **Easy was 9 rounds with 3 misses allowed**; there a pure guesser finished about 2 % of the time (spam 6 %, up to
   180 points), which breaks "random play never pays". Easy is now 12 rounds with 2 misses allowed (a guesser finishes
   0.015 %).
2. **The deal is public by nature**: the phone must animate the swaps, so it holds the schedule (as Ball Tracker
   does). A player could in principle read it; the server still grades only the picks and their times.
3. **A miss costs nothing extra**, a wrong pick costs a right one (in unfinished credit). Both count against the
   allowed misses for a finish.
4. Player-paced rounds: the clock runs on, so a fast player banks speed points.

## Files (all new)

`src/lib/duel/cups.ts` (rules, codec, replay, poses), `cups.server.ts` (deal), `cupsLevels.ts`,
`standard/cupsRules.ts`, `standard/cups.server.ts` (grader), `src/puzzles/cups.tsx` + `cups.css` (stage, intro
example, reveal, definition parts `cupsPuzzleParts`), `scripts/cups-kits.ts`, `cups-bands.ts`, `cups-check.ts`,
`scripts/shots/cups-shots.ts` + `cups-shots-page.tsx`, and the shared helpers copied byte for byte from the Hundred
Metres PR (`scripts/new-games-dom.ts`, `scripts/shots/new-games-page.ts`).

Pictures: `screenshots/new-games-dec-2026/cups-*.png` (show, swap, pick, wrong, five cups, reveal, intro at 375×667
and 390×844), from `bun scripts/shots/cups-shots.ts`.

## The second half: the plan (shared files)

- `src/lib/duel/types.ts`: `"cups"` in `PuzzleType`, `CupsPuzzleData` in the puzzle data union.
- `src/lib/duel/registry.ts`: the definition from `cupsPuzzleParts`; then `bun scripts/game-catalogue.ts`
  (`catalogue.data.ts`, `gameModules.ts`).
- `src/lib/duel/gameNames.ts`: "Three Cups"; category Attention.
- `generate.server.ts`: deal `generateCups(seed, level)`; `grade.ts` / `gradeAnswer.server.ts`: dispatch to
  `gradeCupsAnswer`.
- `standard/stamps.ts` and `standard/games.server.ts`: the standard stamp (`cupsRev` 1, born on the standard) and its
  grader by name.
- `secrets.ts` / the public-private split: nothing private (the deal is public), declare it so.
- `GAME_LEVELS` (`src/lib/levels/`): the four levels and `CUPS_LEVEL_ABOUT` lines.
- `desktopModes.ts` (`wide`), `desktopKeys.ts` (keys 1–5).
- `practiceStamps.data.ts` (`bun scripts/practice-stamps.ts`), `roundMax.ts` (200).
- Round summaries, `revealHeading.ts`, `instructions.ts` / `introScore.ts` (score text), `puzzleBandsText.ts`.
- Moods (`src/lib/games/moods.ts`), game identity, motif (motifs.py and build), moment name, tile scene, poster,
  `revealPalette.data.ts`, `alsoIn.ts` if any.
- Sounds (manifest slots `cups.*`), haptics call sites (`haptics-check` `CALL_SITES`).
- Practice challenges data, offline packs (nothing asks the server mid-round, so packable).
- Count checks (category-pool, game-catalogue, practice-switch, room-settings legacy digest), CLAUDE.md counts.
- `.github/ci/shards.ts` only if cups-check grows slow (it runs in ~2 s today).
- **Joe's esports rule (every screen optimal, no dead space):** the cups bigger, filling the play area at 375×667 and
  390×844.

## The second half (18 Dec 2026)

- **The stage** is the signed Attention gallery's round 3 (three-cups.html, Joe 14 Dec 2026): `src/puzzles/cupsScene.ts`
  draws the felt table, stitched mat, spotlight, lit cups and charge on one canvas; `cups.tsx` puts it in the puzzle
  frame (the round as the big figure, Misses pips and one hint pill under the board, the in-board win and loss through
  `useBoardFinish`). Taps land on one transparent button a slot (keys 1–5 on a computer). The deal, replay and score
  are unchanged (`cupsRev 1`).
- **Registered** in every table the "When you change…" list names (types, registry and catalogue, names, levels,
  deal, grade, the standard's stamp and grader, secrets, desktop modes and keys, round max, help and intro text,
  summaries, motif, identity, moment ("Never lost it"), mood (warm-up), tile and poster, reveal palette, game guide,
  practice stamps, two Classic practice challenges, thumb row `none`, the goal line). Sounds: silent slots
  (`docs/sound-cues/three-cups.md`, the identity's `cups.signature` / `cups.finish`, `music_attention_cups`).
- **Proof**: `scripts/cups-server-check.ts` deals 1,000 room seeds a level through the room deal and grades a perfect
  run through `gradeRound` (and Practice's `gradeAnswer`): 200 on every one at Easy, Normal, Hard and Expert, also at
  0.7 s picks; the Daily draws it and scores 200.
- Pictures: `screenshots/step2-dec-2026/` (`bun scripts/shots/step2-sheets.ts --attention=<gallery checkout>`).

## Joe's step-2 answers (18 Dec 2026)

Still `cupsRev 1` (never dealt to anyone, so Joe asked for no new stamp; the rules changed in place):

- **A fixed clock per level**, 120 s or under (Easy 115 s, Normal, Hard and Expert 120 s; `cupsLevels.ts`
  `timeLimitMs`, stored in the deal), the rounds fitted inside it with the 5 s pick kept: the result between rounds is
  0.9 s (was 1.1 s) and Expert is 12 rounds of 5 → 11 swaps (was 14 of 5 → 12, 143 s at its slowest).
- **Out of misses**: the run ends on the miss past the allowed ones (`replayCups` `out`); the server reads nothing after
  it, the phone sends its log then, and the score is the unfinished credit, below 150. A "One miss too many ends the
  run" line joins the help.
- **The win** is the signed frame's lit cups and gold rings; the warm wash over the table is gone (puzzle-frame-check's
  win light is met by the cups and rings alone). The loss no longer dims the table (Joe, 18 Dec 2026): the red ✗ and the cyan route stay, as the mockup. To keep the win 12 points brighter than the loss (puzzle-frame-check), the win now lights each cup fully (lit 1, was 0.6).

## Eight heats (`cupsRev 3`, 26 Dec 2026, the batch after gameplay-batch-dec22)

The outside review's note: tracking improves, but waiting doesn't, and 120 s is too passive. Eight heats of exactly nine seconds
on a beat no pick moves (`src/lib/duel/attentionPlay/cupsHeats.ts`; the beat is stored in the deal, `play.heat`), finish on seven,
74 s in all. From heat 5 on Normal (4 Hard, 3 Expert, never Easy) two pairs swap at once. Scoring keeps its parts: 150, pick speed
30, clean picks 20 less 8. Guessing every heat finishes 0.080 / 0.056 / 0.036 / 0.023 % of runs (Easy to Expert). Stamps 1 and 2
deal, replay and grade as before (`scripts/puzzles-a-check.ts cups`, `cups-check`, `attention-play-check cups`).
