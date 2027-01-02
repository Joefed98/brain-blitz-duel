# History: Puzzles

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). Puzzle scoring (`puzzleScoreRev` 2 and 3, the standard, partial credit), Word, Number, Logic, Pattern and Attention batches, overhauls, levels, intro demos and the puzzle frame.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

- `src/puzzles/<game>.tsx` — one module per puzzle type (UI + definition), registered in
  `src/lib/duel/registry.ts` (`RETIRED_TYPES` = practice-only, now in `catalogue.ts`); **then run
  `bun scripts/game-catalogue.ts`** (game-catalogue-check fails until the catalogue and loaders match).
- Strikeout, Cryptogrid and Swapword (`strikeout`, `codeword`, `swapword`): answers from
  `commonWords.server.ts` (SCOWL sizes ≤ 35, built by `scripts/common-words-build.ts`) through
  `answerWords()` in `dictionary.server.ts` (Strikeout `strikeoutRev 2`'s 8-letter answers from
  `strikeoutWords.server.ts`, `scripts/strikeout-words-build.ts`, same rules); boards from the room seed (`wordSeed.server.ts`;
  Cryptogrid from the 1,000-board bank `codewordBank.server.ts`, `scripts/codeword-bank.ts`).
  Live feedback comes from `checkMovesFn` / `practiceCheckMovesFn` (`moves.server.ts`): the phone
  sends its whole move list and gets back only the board view. Shared QWERTY keypad:
  `src/components/puzzles/LetterKeypad.tsx`.
- **Scoring report batch 2** (20 Oct 2026, `docs/scoring-targets.md` "Scoring report batch 2"; open, speed and
  engine games, no arcade curve or bot changed): Nucleus `wordsmithRev 2` (one curve on word points,
  `WORDSMITH_V2_CURVE`, 140 at most without a word using every tile), Forage `wordHuntRev 2` (the phone sends rejected
  traces as `!cells` after the words; misses beyond 10 + 2 per word cost 3 % each; the traced word shows in the
  `AcceptedWordChip` row), Flash and Bang On `tapRev 4` (one curve each; Flash's decoy cut in `replayFlash` past half
  the decoys tapped), Tenfall `tenRev 3` (tenRev 1's raw score, overshoots beyond 4 cost 5), Pull! `clayRev 8`
  (quick-hit part, `clayQuickScore`), Mixed Signals `clashRev 7` (`CLASH_GREAT_MAP`: unfinished at most 110, a finish
  120+); Letterfall is practice only. The new open-game stamps score on their own curve: their rev-2 knots row is the
  identity (`REV2_IDENTITY_KNOTS` in `puzzleScoreRev2.ts`). `WORDSMITH_REV_TARGET` / `WORDHUNT_REV_TARGET` are the dealt
  stamps (2); the rev-1 curves are `WORDSMITH_REV_CURVE` / `WORDHUNT_REV_CURVE`. Help (`instructions.ts`) and intro
  (`introScore.ts`) texts state the new stamps; Nucleus' and Forage's found words (and Forage's misses) are stage state
  (`useStageState`), so a room reload keeps them. Known exceptions: Tenfall's average 97 (raw shape, to revisit with
  beta data); Forage's misses are reported by the phone. scoring-batch2-check (~10 s,
  `scripts/fixtures/scoring-batch2-runs.json.gz`, `--record` to re-record).
- **Puzzle helper, `puzzleScoreRev 3`** (20 Oct 2026, batch 1 of `docs/scoring-report-oct-2026.md`; results, misses
  and decisions in `docs/scoring-rev3-oct-2026.md`): every finish puzzle scores unfinished = min(110, 110 × progress ÷
  oneShort) and a correct finish = 120 + 30 × min(1, time-left share ÷ fastShare) × efficiency (`puzzleScoreRev3.ts`,
  per-game `fastShare` 0.40–0.75 and `oneShort`; mistakes only cut the 30); progress from `puzzleProgress.ts`
  (server-only: Slider's rows 30/70/90/110, Trail's path, Counterweight/Operator/Brimful credit inside the current
  step, Strikeout's fifth word, Interlock's words being built, Exact's distance, solver distance on Turntable,
  Gridlock, Jumbled, Blackout and Hanoi with best-reached tables cached per board, a push bound on Heave; the rest rev
  1's credit), stored as `extra.progressShare` (finishes: `time`, `efficiency`). Open games keep rev 2's curves. Help
  and intro numbers come from `puzzleBandsText.ts` (`DEALT_LIMIT_S`, "150 if you finish in about N s with no
  mistakes"). Checks proving rev 2 pin new deals to it (`pinDealtPuzzleScoreRev(2)`). scoring-rev3-check (~6 s) on
  `scripts/fixtures/scoring-rev3-runs.json.gz` (`bun scripts/scoring-rev3-record.ts`). `scripts/scoring-report.ts
  --combine=<dir> --rev3-doc=docs/scoring-rev3-oct-2026.md` rewrites the results tables. Same batch: Interlock's Done
  needs all 15 tiles (rev 3 grades a short grid as progress) and word tiles get Slider's gold border; Colour Flood
  `floodRev 3` deals a pool no colour cycling can finish (flood-cycle-check); Strikeout `strikeoutRev 4` (12 strikes),
  Cryptogrid `codewordRev 3` (a sixth starting letter), Swapword `swapwordRev 3` (minimum + 8), Lookout
  `wordSearchRev 2` (no theme-name words, `wordSearchBankRev2.server.ts`); a room round's stage state is saved with
  the draft (`stageState.ts` `persistStageState`, puzzles only), so a reload continues the board
  (stage-state-reload-check).
- **Puzzle top-up** (26 Oct 2026, `docs/depth/topup-oct-2026.md`; puzzles only, no arcade game): 22 puzzles raised to 200
  whose near-perfect play sat under the bar retuned on new stamps (Flash and Bang On `tapRev` 6, `chainDepthRev` 2,
  `clashRev` 9, `scanRev` 3, `countRev` 4, `wordsmithRev` 4, `tileGridRev` 2, `wordSlideRev` 2, `wordHuntRev` 4,
  `strikeoutRev` 6, `swapwordRev` 5, `wheelRev` 3, `depthRev` 2 for Safe Cracker, Box Six, Colour Flood and Shikaku,
  stamp 2 for Tessellate, Pipeline, Lightbender, Turntable and Heave); the same boards and play, partial credit so trying
  play never scores 0. `pinPreTopup` (`src/lib/duel/depthTopup.ts`) deals the stamps before it for the batch checks;
  `bun scripts/depth-topup-bands.ts` measures every game on tuning and fresh seeds; depth-topup-check (~95 s, halves on
  shards a and b) proves legacy grades, deals and the bar. Lookout is left unchanged (its bonus word is found in under
  half of near-perfect runs).
- **Joe's phone notes** (27 Oct 2026, `docs/phone-notes-oct-2026.md`; scoring formulas unchanged): Swapword
  `swapwordRev 6` (4 more swaps), Counterweight `balanceRev 3` and Brimful `measureRev 3` (1.5× the hangs and pours),
  Topsy-Turvy `gravityRev 4` (2× the tilts; a ball home blocks), Bonk `whackRev 4` (the diamond up 450 ms), Labyrinth
  `mazeRev 2` (stars anywhere reachable), Matchmaker `pairRev 2` (the gold pair pays in the first 30 s; the answer
  carries the gold match's time, `@ms`), Jumbled shown as **Gradient** (`tiles`, `tilesRev 4`: swaps, tiles lock once
  home, a colour scheme per round from `gradientPalette.ts`); Trail is a Logic game; look only: Strikeout's solved
  words above the tiles, Flash's light-orange trap, a softer Chain glow, Mixed Signals' words shrunk to fit their lane,
  slimmer Hanoi discs. New stamps come from `dealtNotesRev` (`phoneNotes.ts`); checks written for older stamps pin
  them with `pinPrePhoneNotes(true)`. phone-notes-check (~4 s) proves it. The Topsy-Turvy, Gradient and Bonk intro
  demos stay stopped until re-recorded on the new stamps.
- **The puzzle scoring standard** (27 Oct 2026, `docs/scoring-standard.md`; one PR per category): one shape for 45
  puzzles (Nucleus, Forage, Flash, Bang On, Bonk and Pull! stay outside): a finish is 150 + speed + bonus (max 200; speed
  full by the game's "full by" time, then even to 0 at the buzzer; par bonuses full at par, 0 at twice par; clean
  bonuses less a fixed amount a mistake), unfinished credit at most 130 with "how early" extras. Each game's own live
  stamp moves up by one (`STANDARD_STAMPS` in `src/lib/duel/standard/stamps.ts`, dealt by `dealStandard` in
  `generatePuzzle`; checks written for older stamps pin them with `pinPreStandard(true)`); `gradeAnswer` sends a standard
  puzzle to `standard/grade.server.ts` (each category's module: `word`, `number`, `attention`, `pattern`, `logic`
  `.server.ts`) before the depth path, which still scores every older puzzle. The shape's arithmetic is
  `standard/shape.ts`. Part times: on a timed standard stamp the stage wrapper (`FeedbackStage`) appends a draft
  timeline (`standard/timeline.ts`: every draft with its round-clock time, kept on the device as `duelz.timeline.v1:`);
  `gradeAnswer` splits it off, grades and stores the plain answer, and the grader rebuilds the drafts for the early
  extras and the history-based clean bonuses (none without a valid timeline). standard-legacy-check regrades 5,400
  cases recorded on main 158fd83 (`scripts/standard-legacy-record.ts`); standard-shape-check, standard-timeline-check
  and one `standard-<group>-check` per group prove the rest; `bun scripts/standard-bands.ts [types]` is the sanity
  report (kit players nothing → near-perfect). The graders are imported by name (`STANDARD_GAMES` in `standard/games.server.ts`): until 29 Oct 2026 they were
  registered by bare side-effect imports, which the production build drops (`"sideEffects": false`), so the live app
  graded every standard puzzle on the older path. **Never register anything by a bare `import "./x"`.**
  standard-live-check (~3 min, `play9`) builds the app for production and plays practice rounds in Chromium and room
  rounds on the built bundle, failing unless the server stores the standard's 150 base, and grades every stored arcade
  run through the built bundle; no-side-effect-imports-check (~1 s) fails on any bare side-effect import under `src/`.
- **Joe's puzzle notes** (28 Oct 2026, `docs/puzzle-notes-oct-2026.md`; scoring formulas unchanged): Slider
  `wordSlideRev 4` (with four rows locked as words, tap two tiles of the last row to swap them; a move; the server
  applies a swap only while every locked row is a dictionary word, `replayWordSlideFor`), Tally `countRev 6` (tray 2
  asks, seeded, a colour and a shape, a shape alone or a colour alone; `ask` on the stage); look only: Strikeout's solved
  words centred between the top bar and the tiles (the tiles keep their place), Integer Pyramid's stones turning gold
  bottom row first on every completed pyramid, Flash's summary without the flash count. Stamps one above the standard's
  (`dealPuzzleNotes` in `puzzleNotes.ts`, after `dealStandard`); checks written for the standard's pin them with
  `pinPrePuzzleNotes(true)`. puzzle-notes-check (~5 s); shots `bun scripts/shots/puzzle-notes-shots.ts`.
- **New grid puzzles: Fences, Fillomino, Bridges (Logic) and Kakuro (Number)** (1 Nov 2026; `docs/scoring-standard.md`
  "New grid puzzles born on the standard"): dealt in rooms from the start, born on the puzzle scoring standard at their own
  stamps (`fencesRev` / `fillominoRev` / `bridgesRev` / `kakuroRev` 1; `STANDARD_STAMPS` with `live` 0). Rules and answer
  encodings in `src/lib/duel/<game>.ts` (shared), the seeded generator and the solver that proves exactly one solution and
  grades difficulty in `<game>.server.ts` (built from the room seed salted by type, `gameSeed`), the stage, reveal and fixed
  intro example in `src/puzzles/<game>.tsx`, the look in `src/polish-logic/<game>.css`. One grader for all four,
  `standard/grid.server.ts` (numbers `gridRules.ts`, texts `gridText.ts`): unfinished credit counts the solution's items
  placed *less* the wrong ones, so guessing never pays; the verdict and progress for summaries and reveals come from
  `gridPuzzles.ts`. Kits `scripts/puzzle-fairness/kits-<game>.ts`, checks `scripts/<game>-check.ts`, script helpers
  `scripts/grid-puzzles-lib.ts`; standard-live-check plays all four and grades a room round of each on the production
  build. Intro demos not yet recorded (stills).
- **Puzzle batch** (3 Nov 2026, `docs/puzzle-batch-nov-2026.md`): display names **Regions** (`fillomino`), **Island
  Link** (`bridges`) and **Loopline** (`fences`), ids and stamps unchanged. Regions plays number first (a 1–9 pad and an
  eraser: pick a number, then tap or drag squares; a square already holding it clears), tints a group of N squares of N
  softly with touching tinted regions always in different shades (right size, never "correct"), and has Undo and Reset;
  Island Link and Loopline get Undo and Reset in the actions row; no scoring change for the three. Labyrinth `mazeRev 4`,
  Topsy-Turvy `gravityRev 6` and Skid `slideRev 3` (`src/lib/duel/parMoves.ts`, `dealParMoves` after the puzzle notes):
  the standard stamp's board with no stars or gems (Topsy-Turvy's stored routes the shortest without stars), a finish
  150 + up to 30 speed + up to 20 par moves (full at par, 0 at twice par), unfinished unchanged; checks written for the
  standard's stamps pin it off with `pinPreParMoves(true)`. puzzle-batch-nov-check (~50 s) proves the deals, 174 answers
  recorded on main regrading exactly (`scripts/fixtures/puzzle-batch-nov-legacy.json.gz`,
  `scripts/puzzle-batch-nov-record.ts`), a flawless solve at 200, the par line, unfinished unchanged, the bands weak →
  flawless and that guessing never pays.
- **Puzzle polish** (3 Nov 2026, Joe's audit of the six puzzle categories; `docs/puzzle-polish-nov-2026.md`): status
  lines in every game touched are separate label-and-value pills (`HudPills`, `src/components/puzzles/HudPills.tsx`; a
  limit counter passes `limit` so `data-move-limit` stays). **Operator** `gapsRev 1` (`operatorGaps.ts`, builder
  `operatorGaps.server.ts`, screen `src/puzzles/equationGaps.tsx`): equation 1 signs, 2 numbers from a tray of five (two
  decoys, each used once), 3 and 4 mixed (gold circles take a sign, teal squares a number; 4 keeps × and ÷); any true fill
  counts (worked out left to right, whole steps), each built with one to three answers (equation 1 exactly one), answers
  `gapAnswers` server-side; `pinPreOperatorGaps(true)` deals the signs-only stamp; the intro demo stays stopped until
  recorded on gapsRev 1. **Labyrinth** `mazeRev 5`, **Topsy-Turvy** `gravityRev 7`, **Skid** `slideRev 4` (`parMoves.ts`):
  the puzzle batch's boards with `par` stored and shown ("Moves" / "Par" pills, `shownPar`), speed full by 32 / 32 / 30 s,
  par points 0 at 1.5× par; `pinPreParStrict(true)` deals the batch's stamps. Skid, Chroma Lines and Tessellate's
  "150 at par" in the audit was the dev intro example dealt without live stamps (now the live deal at the example seed,
  `practice.functions.ts`), not a live scoring bug. puzzle-polish-nov-check (~4 min; legacy
  `scripts/fixtures/puzzle-polish-nov-legacy.json.gz`, `scripts/puzzle-polish-nov-record.ts`); bands
  `bun scripts/puzzle-polish-bands.ts --seeds=60`.
- **Word scoring fix** (7 Nov 2026, `docs/word-scoring-nov-2026.md`, Code audit 5 issues 10 and 17; `wordNov7.ts`,
  `dealWordNov7` last in `generatePuzzle`): Interlock `tileGridRev 4` (big words scaled to the deal's own maximum, so
  the dealt solution scores 200; unfinished tiles: in a real word or placed as in the answer grid, shifted or turned,
  less tiles off it), Slider `wordSlideRev 5` (unfinished credit 120 × slides closer to the dealt words ÷ the start's
  distance, `wordSlideDistance.server.ts`, or 24 a row made into another real word; no early extras), Lookout
  `wordSearchRev 5` (max(0, words + bonus − penalty)). Checks written for the older stamps pin `pinPreWordNov7(true)`.
  word-nov7-check (~16 s; legacy `scripts/fixtures/word-nov7-legacy.json.gz`, `scripts/word-nov7-record.ts`); report
  `bun scripts/word-nov7-bands.ts [--pin]`.
- **Speed and Pipeline scoring fix** (7 Nov 2026, `docs/speed-pipes-scoring-nov-2026.md`, Code audit 5 issues 9, 18
  and 23h; `speedPipesNov7.ts`): Flash and Bang On `tapRev 7` (each flash or watch scored on tapRev 6's curve on its
  own, a miss 0, the curve part their average, `extra.depth.each`; Ascend keeps its stamp), Pipeline `pipesRev 4`
  (`dealPipesPlaced`; unfinished credit counts tiles turned into their solved orientation anywhere, out of those wrong
  at the deal, less a tile turned out of place, so random turning averages 0). The standard-bands kit now sends
  Pipeline's tap log (`asPhoneSends`). Checks for the older stamps pin `pinPreNov7(true)`. speed-pipes-nov7-check
  (~5 s; legacy `scripts/fixtures/speed-pipes-nov7-legacy.json.gz`, `scripts/speed-pipes-nov7-record.ts`); report
  `bun scripts/speed-pipes-nov7-bands.ts [--old]`.
- **Partial-credit fixes** (7 Nov 2026, `docs/partial-credit-nov-2026.md`, from `docs/audit-nov-2026/scoring.md` issues 1, 3
  and 4; `src/lib/duel/partialCredit.ts`): Blackout, Hanoi and Polypotions `depthRev 3`, Gridlock `unblockRev 3`, Turntable
  `ringsRev 4` score an unfinished round 130 × the solver-distance share (the stored minimum closed by the best board,
  net of waste; `puzzleProgress.ts` / `solverProgress.server.ts`; no early extras), which never dips along the optimal
  line; Exact `depthRev 4` 130 × the share of a solution built (`exactBuildShare`: numbers still needed, less a step for
  each step that brought it no closer) or the closeness curve, whichever is more; Gradient `tilesRev 7` a swap limit,
  1.5 × par rounded up (`swapLimit`, `gradientSwapLimit` in `jumbled.ts`, the "Left" pill; swaps past it never count),
  unfinished 130 × the swap-minimum share less half a swap per wasted one, so random swapping scores 0 (was 185).
  Finishes unchanged. `dealPartialCredit` runs last in `generatePuzzle`; checks written for the standard's stamps pin it
  off with `pinPrePartialCredit(true)`. Help, intro and the reveal's note ("45 % of the way") describe the new stamps.
  partial-credit-check (~20 s; `scripts/fixtures/partial-credit-legacy.json.gz` recorded on main by
  `scripts/partial-credit-record.ts`); bands `bun scripts/partial-credit-bands.ts [types…] [--seeds=30]`.
- **The Word overhaul, stage 1** (phase 2 step 4, 15 Nov 2026; `docs/design/game-reviews/word.md`, gallery
  `docs/design/pages-review/word/GALLERY.md`). *Look* (display only): every Word piece is a Blender render
  (`scripts/word-art/word_art.py`, bpy from PyPI, run from a venv outside the repo; deterministic) in
  `public/word-art/` (`manifest.json`), laid under live letters through attributes: `data-wa` = tile / tile-sm / disc /
  well / key / pip with `data-wa-tone` (gold, teal, grey, red, dim, sapphire), `data-wa-btn` = gold / navy (nine-sliced),
  in `src/polish-word/word-look.css` (four attributes deep: it outranks the older tile rules) and one file a game in
  `src/polish-word/`. No glows. **Re-run word_art.py after changing a piece's material and keep its sizes under 20 KB.**
  Reveals whose markup a legacy check compares keep it: Strikeout's reveal is styled by its existing attributes, and
  Roundabout's crossword takes the art only live and on wheelRev 5 (`Crossword art`). The keyboards (`LetterKeypad`)
  are 52 px keys with a pop-up letter preview and a key cue (`strikeout.key` / `codeword.key`, `word.key.mp3` behind
  NEW_GAME_SOUNDS) and sit at the bottom. The round-end list is `WordDropList` (words drop in, the longest gold).
  *Game changes* (`src/lib/duel/wordOverhaul.ts`, layer `dealWordOverhaul` in `wordOverhaul.server.ts`, last in
  DEAL_LAYERS; `pinPreWordOverhaul(true)` deals the stamps before): Nucleus `wordsmithRev 5` (counted words and the
  missed list everyday only; obscure words score as bonus words, the verdict's `bonus`), Slider `wordSlideRev 6` (par =
  the proven fewest slides; Reset asks first), Lookout `wordSearchRev 6` (the round goes on after the sixth word, Done;
  speed measured at the sixth word), Roundabout `wheelRev 5` (`letterWheelBankRev5.server.ts`,
  `bun scripts/letter-wheel-bank.ts --rev5 [--check]`: common-answer slot words, at most two of three letters),
  Cryptogrid `codewordRev 6` (only letters shown wrong cost the clean crack; the selection jumps on). Display: Interlock
  live red runs and drag back to the tray, Forage's miss pill, Roundabout's miss vs repeat, Swapword's intro swap.
  ElevenLabs list: `docs/sound-cues/word-elevenlabs.md`. Checks: word-overhaul-check; screens `scripts/screens/word.ts`.
  Reveals (Joe's reveal brief): on the new stamps only (`overhaulReveal(puzzle)`, `REVEAL_FROM` in wordOverhaul.ts; older
  stamps draw their reveal exactly as before) each game's reveal is built from `src/components/puzzles/WordReveal.tsx`
  (the score's numbers as tiles, the board large, Solution / Yours through the shared switch, words as chips; styles
  `src/polish-word/word-reveal.css`).
  *Stage 2, the effects* (15 Nov 2026, on #422's kit): every moment through `wordFx` (`src/components/puzzles/wordFx.ts`:
  the kit's effect on the piece's own element plus the game's cue), 81 cues named in `word-elevenlabs.md`, each with a
  placeholder in `scripts/sound-review-nov-2026/make.py` behind NEW_GAME_SOUNDS and a NEW_GAME_SOUND_REPLACES entry (the
  kit or game sound it stands in for); the round end in each reveal (`RevealChips drop`: words drop in with
  `shared.wordDrop` ticks, the longest `shared.wordLongest`; `RevealNumbers countAfterMs` counts the numbers up after).
  Clips in the gallery; `bun scripts/shots/capture.ts … --video=<dir>` records a run. Stage 3 (levels) follows.
  *Intro demos* (15 Nov 2026, the merge captain's plan): every older Word demo is stopped (`WORD_OVERHAUL_PRESENTATION`
  in wordInput.ts, and `wordDemoStampOk` in `src/lib/duel/wordDemoStamps.ts`: a demo plays only on the game's own stamp as
  rooms deal it, read from the dealt signature; Strikeout's rev-4-only rule is gone); the runs to record are
  `scripts/fixtures/word-demos.json` (`bun scripts/word-demos-record.ts`: the near-perfect kit on today's intro example),
  proved by word-demos-check (each run scores exactly the server's grade). Nothing saves a demo; the manual "Save intro
  demos" workflow does after the final merge. Effect moments' own cues go through `effectCue` (wordFx.ts), the finish
  cues through `wordCue`. The workflow runs `scripts/word-demos-save.ts` (DEMOS_URL, INTRO_DEMO_KEY, DEMOS_GAMES,
  DEMOS_DRY / `--dry`; flags win; exit 0 / 1 / 2): headless Chromium plays each fixture run on the real stage in
  practice's dev mode (one step player a game, `scripts/word-demos-players.ts`), refuses unless the served deal's public
  half and the sent answer are the fixture's, then presses Save as intro demo.
  *Stage 3, levels* (15–16 Nov 2026, on #432's framework): each Word game's entry is its own file
  (`src/lib/levels/word/<game>.ts`: settings and one plain `ABOUT` line a level, read by `levelAbout` for the round
  intro, the "?" help's Levels block and the game page) and its level deal `src/lib/duel/levels/<game>.server.ts`
  (`dealWordLevel` in wordLevels.server.ts, hooked in generateUnstamped, never reached at Normal); the table of every
  game's levels is in `docs/design/game-reviews/word.md` "Stage 3". A level's clock is the puzzle's own `timeLimitMs`;
  boards that grow do so in rows (Lookout 10 × 11 / 10 × 12, Roundabout up to 9 × 12). Proofs: Strikeout, Lookout,
  Cryptogrid and Swapword prove one answer (Strikeout's and Cryptogrid's Expert by a person-like solver,
  `strikeoutSolver.server.ts`, `codewordHuman.server.ts`); Nucleus, Forage, Interlock, Slider and Roundabout are open
  by design. Banks: Roundabout `letterWheelBank{Easy,Hard,Expert}.server.ts` (`scripts/letter-wheel-bank.ts`), Lookout
  `wordSearchLevelBank.server.ts` (`scripts/word-search-level-bank.ts`), Cryptogrid's Expert list
  `codewordExpert.data.ts` (`bun scripts/codeword-expert-bank.ts [--check]`), each rebuilt byte for byte with `--check`.
  One check a game, `scripts/<game>-levels-check.ts` (helpers `word-levels-lib.ts` / `word-levels-shared.ts`): clocks,
  Normal byte for byte, the same deal for all, the rules, the proof or open reason, tuning bands and the step up.
  Cryptogrid: Easy 8 starting letters / 120 s, Hard 5 / 75 s, Expert 4 / 70 s on the 666 bank boards the person-like
  solver cracks from four letters alone. Slider: Hard 7 slides / 60 s, Expert 8 / 50 s, its step measured by a person-like
  solver that searches for the slides itself (`scripts/slider-human.ts`, runs in `scripts/fixtures/slider-human-levels.json`
  by `bun scripts/slider-human-record.ts`; the kit reads the stored line, so it scores ~200 everywhere). Shots `bun scripts/shots/word-levels-shots.ts --url=<origin> [games…]`. Cryptogrid `codewordRev 7`
  (`CODEWORD_REV_NAMES`): a full grid that isn't cracked is answered with the words on it that aren't real words
  (`CwView.nonWords`), which flash red on the live board.
- **Logic overhaul 2** (15–16 Nov 2026, phase 2 step 4; gallery `docs/design/pages-review/logic-2/GALLERY.md`): Tents
  and Trees, Shikaku, Lamplighter, Trail, Loopline, Regions, Island Link. *Look*: Blender-rendered pieces
  (`scripts/logic-art/render2.py`, cut by `bun scripts/logic-art.ts [--check]` to `public/logic-art/`,
  `src/puzzles/logicArt.data.ts`), styles `src/polish-logic/logic-2.css`. *Game changes* (`logicOverhaul2.ts`, pin
  `preLogic2`): Trail `depthRev 3` (2.5 a undo), Regions `fillominoRev 2` (a stroke one mistake). *Reveals*
  `src/puzzles/logic2Reveal.tsx`. *Effects* on #422's kit, sound slots in `docs/sound-cues/logic-elevenlabs-2.md`
  (library stand-ins). *Intro demos*: `scripts/fixtures/logic2-demos.json` (`bun scripts/logic2-demos-record.ts`, which
  plays each intro example on the practice screen for the server's grade and measures every touch in the intro's own
  demo player), logic2-demos-check, `scripts/logic2-demos-save.ts` for the Save intro demos workflow; older demos stop
  (`LOGIC2_PRESENTATION`, and Trail / Regions before their stamps). *Levels* (stage 3; `src/lib/duel/logicOverhaul2Levels.ts`, re-exported by `logicLevels.ts`,
  spread into GAME_LEVELS): every level keeps Normal's width and grows downwards; each Easy / Hard / Expert board must
  be finished by a person-style solver (`logicHuman.server.ts`: deduction plus one-step trials, never guessing) inside
  the level's band of trials (`logicLevelDeal.server.ts`); Trail Hard / Expert and Regions Expert come from banks
  (`logicLevelBank.server.ts`, `bun scripts/logic-level-bank.ts [--part=k/n | --merge=n | --check]`). The kits'
  thinking time per move scales by level (`LEVEL_THINK`, `LEVEL_THINK_GAME` in `scripts/puzzle-fairness/kit.ts`).
  Checks: logic-overhaul-2-check, logic2-demos-check, logic-levels-check (quarters on shards a, c, f and g, `--part=k/4`, by game; `CHECKS_FULL=1`: every bank entry).
- **The Speed levels** (the Speed overhaul, stage 3, 15–16 Nov 2026; `docs/design/speed-art/README.md` "Levels"): Flash,
  Ascend, Don't Break the Chain, Bonk, Tenfall and Pull! offer Easy, Hard and Expert, each level's settings in ONE place,
  `src/lib/levels/speedLevels.ts` (listed in `GAME_LEVELS`; dealt by `src/lib/duel/speedLevels.server.ts`), each deal
  stamping what its grader reads (`flashMs`; `moveMs` / `timeLimitMs` / `descending`; `chainLevel`; `bonkLevel`; `tenLevel`
  with its stages; `pullLevel`), so a retune never changes a stored round and Normal is byte for byte today's. Level lines,
  goals and how-to lines follow the level (`speedLevelLine`, `speedLevelInstructions`, `speedLevelGoal` through
  `useGoalText`). Tuning `bun scripts/speed-levels-tune.ts` (the elite player under Joe's human limits, and the 140 ms elite);
  speed-levels-check (~13 s). Intro demos: `scripts/fixtures/speed-demos.json` (Normal), speed-demos-check,
  `scripts/speed-demos-save.ts` for the Save intro demos workflow.
- **The Attention redesign** (14 Dec 2026, Joe's signed-off gallery #719, `docs/mockups/attention-galleries/`; draft
  #732): Matchmaker `pairRev 5` (a 3 s face-up preview on the round clock, `pairPreviewMs`), Labyrinth `mazeRev 7`
  (bigger mazes, seeded rhythm gates, `mazeGates.ts`; hedges on gravel, Undo beside the arrows), Double Take `spotRev 5`
  (painted lit scenes, full-width panels, 44 px tap areas), Bomb Defusal's icon clue cards (`bombClues.ts`) over the
  drawn case (`bombCase.tsx`, every wire a 44 px tap band; a 3D view from the Blender model `scripts/three-art/bomb.py`,
  off by default; the frame's header timer steps aside while the case's display shows the clock, `useOwnClock` in
  `src/lib/gameFrame/frameTimer.ts`). One layer, `attentionRedesign` (last in DEAL_LAYERS); checks for the older stamps
  pin `preAttentionRedesign`. Eagle Eye and Tally retired (`RETIRED_TYPES`; Attention keeps 4 live games until Common
  Ground and Three Cups land, `MIN_ACTIVE_EXCEPT` in category-pool-check). Mockup sheets: `bun
  scripts/shots/attention-mockup-shots.ts --mock=<dir>`, `bun scripts/shots/attention-redesign-shots.ts --midplay`, `python3
  -I scripts/shots/attention-mockup-sheet.py` (`screenshots/redesign-dec-2026/attention/`).
- **The puzzle frame** (14 Dec 2026, the game redesign's foundation, Joe's six signed-off galleries in
  `docs/mockups/*-galleries/`; presentation only, no stamps; DESIGN.md section 9): GameLayout wraps every puzzle's live
  round on a phone or tablet in `PuzzleFrameHost` (`src/components/frame/PuzzleFrame.tsx`, rules
  `src/lib/frame/puzzleFrame.ts`, look `src/polish-layout/puzzle-frame.css`), in place of the phone status panel: one
  big figure slot at the play space's top (`useFrameFigure`; the default carries the goal progress and the status
  pills, hidden where they were so no figure shows twice), the board group centred between it and the controls before
  every paint (`planCentre`, `translate` only: no board smaller; the tray follows on `duelz-board-moved`; the slot's room
  is kept wherever the board leaves it, even before a figure arrives; once placed, a new placement is applied only when a
  second frame reads it too, and PhoneShell's geometry hold waits for it), the category's gradient to the foot, and the
  finish on the board
  (`useBoardFinish`; `src/lib/frame/boardFinish.ts` `playBoardFinish`: the win from useSignatureVerdict on a finished
  puzzle, the loss from `playTimeoutFinish` before the tally; a room passes `sequence: false`, so its tally plays at
  once over the loss, the room's reveal being server-timed). **The six category sessions build on these hooks; don't
  add a second slot or finish path.** phone-gap-check now proves the centred board (Joe's rule replaces the board at the
  bottom); puzzle-frame-check (headless Chromium, ~4 min) proves centring, the slot's one place and size, no figure
  twice, the colour to the foot and the finishes with reduced motion (both read through `scripts/puzzle-frame-lib.ts`).
  `bun scripts/shots/live-board-sizes.ts` compares every live board's size with another tree's on the check harness,
  where frame-probe's real-server deal can't run (no sign-in in a cloud container). Review frames
  `bun scripts/shots/puzzle-frame-shots.ts`, sheets `scripts/shots/puzzle-frame-sheet.py`
  (`screenshots/redesign-dec-2026/puzzle-frame/`).
- **Round Trip (Logic, new, `roundtrip`)** (18 Dec 2026; the signed round-3 mockup in #752,
  `docs/mockups/new-games-dec-2026/games/roundtrip.md`): draw one loop from Start through every town and home, as short
  as you can, scored against the exact shortest loop. Born at `roundTripRev` 1 on the puzzle scoring standard's shape
  (`standardFinish` / `standardUnfinished`, its own grade like Common Ground's, not a `STANDARD_STAMPS` entry): a closed
  loop is 150 + Length 25 (only the best loop takes all 25; any longer loop at most 24, falling to 0 at 10 % over) +
  Speed 25 (full by 30 s, 0 at the buzzer); an open loop is up to 120 (legs drawn / towns), below the 130 cap. Rules,
  deal, log and score in `src/lib/duel/roundTrip.ts` (shared), grade in `roundTrip.server.ts`, stage, reveal and intro
  in `src/puzzles/roundTrip.tsx`. The map is dealt once on the server from the room seed salted by type and level (towns
  in whole 0.1 km units on a 120 × 160 km sheet, each level's spacing; Expert's river in whole units every 2 km, every
  town 9 km clear of it, at least four towns a bank, the toll 20 km a crossing, the ferry by the mockup's rule: the
  shortest opposite-bank, one-crossing leg not in the toll-only best loop), and Held–Karp (the gallery's
  `src/roundtrip-solve.mjs` solver) stores the exact best loop (`solution`, server-only) and `bestKm`. River crossings
  are counted exactly on integers (no sampling). The phone sends the pen's log (`rt1:` town@ms, u@ms, x@ms); the server
  replays it, drops events after the receipt + 1.5 s, and adds up the legs itself. Levels: Easy 8 towns 60 s, Normal 11
  75 s, Hard 14 90 s, Expert 14 + river and ferry 90 s. The play hint "a crossing is never in the best loop" shows on
  flat maps only (with tolls a crossed leg can be best). The frame's big figure gained optional columns
  (`FrameFigure.cols`, additive) for "Best / Towns" and "Best / Over". Checks: roundtrip-check (deals, ferry rule, exact
  crossings, Held–Karp against brute force and every start town, the log, the score) and roundtrip-200-check (every
  room deal at every level reaches 200 through `gradeAnswer` from the phone's half alone; one short, a longer loop and a
  late close stay below). Sheets `bun scripts/shots/roundtrip-sheets.ts --mock=<#752 checkout>`
  (`screenshots/new-games-build-dec-2026/roundtrip/`).

## Hundred Metres, the second half (18 Dec 2026)

Hundred Metres (`sprint`) registered in Speed on the puzzle scoring standard at `sprintRev` 1 (no new stamp: never dealt
before). Easy / Normal / Hard / Expert from `SPRINT_LEVELS`; sprint-check proves every room deal at every level reaches
200 through generatePuzzle and gradeAnswer. The signed gallery's stadium, finishes and reveal; details in
`docs/hundred-metres-dec-2026.md`.
- **Comebacks build 2: Ball Tracker returns as a Logic puzzle** (18 Dec 2026, Joe's signed-off gallery in draft #754,
  `docs/mockups/retired-return-dec-2026/balltrack/`; build sheets `docs/mockups/comebacks-build-2/balltrack/`): `btRev` 11
  (`src/lib/duel/ballTrackLogic.ts`, the scoring standard's `balltrack` entry). The four signed-off boards (one a
  level), a seeded solving start kept on the server and a shown start exactly par changes away (par from an exhaustive
  solver over every switch setting); the player taps paddles and presses Go, the server replays every Go (`btl` answer:
  the taps and Gos in order) and grades the solving Go. Score: finish 150 + par 25 + first Go 10 + speed 15 (full within
  30 s of the 60 s clock); unfinished: the share of the marbles brought home over the dealt start, at most 120.
  `balltrack-logic-check` proves every deal on every level solvable at exact par and a flawless play 200, and unsolved
  play at most 130. The arcade marble run (`btRev` 7–10) is untouched: `generateBallTrack` still deals it and the
  `balltrackPreLogic` deal pin asks generatePuzzle for it (the checks written for it pin it); stored arcade rounds
  replay and score as before (`comebacks2-legacy-check`, recorded on main). 3D board on `src/lib/three`
  (`games/balltrack3d.ts`), 2D SVG as the fallback; out of `RETIRED_TYPES`, the arcade Strategy group and the retired
  motifs; migration `20261218090000_comebacks_build_2.sql` updates the server's retired-games mirror (29, 225 stars).
- **Comebacks build 2: Turntable returns as a gear train** (18 Dec 2026, Joe's signed-off gallery in draft #754,
  `docs/mockups/retired-return-dec-2026/rings/`; build sheets and every difference in `docs/mockups/comebacks-build-2/rings/`):
  `ringsRev` 5 (`src/lib/duel/ringsGear.ts`). A walnut plate of 3 to 6 meshed brass rings (big rings 8 positions,
  pinions 4); a turn moves the picked ring one step and its neighbours one of their own steps the other way; every jewel
  on its mark finishes. Par is the exact fewest turns by breadth-first search over every position; the server deals a
  start exactly par away (`ringsGear.server.ts`, the `ringsGears` deal layer) and replays the `l/r` turns of the answer.
  Score: finish 150 + par 30 + speed 20 (full within 25 s of 60 s); unfinished at most 120 + 10 for early jewels (130).
  Levels Easy (shortest-path hint), Normal, Hard, Expert (a locked ring). `turntable-gears-check` proves every deal on
  every level solvable at exact par and a flawless play 200, unfinished at most 130. The design-page fixes: walnut
  marquetry fans in the bare corners, still rings under a lighter veil (0.22). 3D plate on `src/lib/three`
  (`games/rings3d.ts`), 2D SVG as the fallback. Older rounds (`ringsRev` ≤ 4, the concentric rings) replay and grade as
  before (`comebacks2-legacy-check`; the `ringsPreGears` deal pin keeps the checks written for them on the old deal).
  Out of `RETIRED_TYPES`; the migration's mirror is now 28 retired, 228 stars.
- **True Colours (Speed, new, `truecolours`)** (18 Dec 2026; the signed round-3 mockup in #752,
  `docs/mockups/new-games-dec-2026/games/truecolours.md`): a card flips; grab the object on it in its true colour or, if
  none is, the one object that shares neither shape nor colour with the card. Twenty cards a round, 60 s at every level.
  Born at `trueColoursRev` 1 on the puzzle scoring standard's shape (`standardFinish` / `standardUnfinished`, its own
  grade like Round Trip's, not a `STANDARD_STAMPS` entry): all 20 right with fewer than three wrong is 150 + Reaction 30
  (1.5 a card, full by the level's quick time 0.9 / 0.7 / 0.8 / 0.7 s, none at the card's end) + Streak 20 (each right
  card scores its multiplier, ×2 from the third in a row, ×3 from the sixth; the round's sum, at most 53, scaled to 20)
  − 5 a wrong grab or lost card (off the streak first, never below 150); unfinished is 5 a right card + half the
  multiplier sum − 5 a strike, at most 130. The multiplier multiplies accuracy only: reaction points never move the
  streak. One slip costs 5 to 8. Rules, deal, log, replay and score in `src/lib/duel/trueColours.ts` (shared), grade in
  `trueColours.server.ts`, stage, reveal and intro in `src/puzzles/trueColours.tsx` (the objects' paint lives there). The
  deal is the mockup's DEAL block on the room seed salted by type and level: ten true-colour and ten odd-one-out cards,
  each kept only with exactly one right grab and a different answer from the card before, then every card counted again
  (the deal throws otherwise); `answers` stay server-only until the reveal. The phone sends taps (`tc1:` object@ms); the
  server replays the round's timeline from them alone: card 0's face lands at 1.5 s, each card stays up for its window
  (3.0 / 2.4 / 2.0 / 1.6 s), a right grab flips the next card 250 ms later, a wrong grab is a strike and locks taps for
  0.6 s (the card stays up), a card that runs out is a strike and the next flips, the third strike ends the round; taps
  before a face, in the lock or under 0.2 s are thrown out, and taps after the receipt + 1.5 s are cut. Checks:
  truecolours-check (the rule against the design page's counts over every card, every deal's one-answer and kind rules,
  the log, the replay's timeline, the streak, the page's worked 190 and 52, one slip costing 5 to 8, accuracy-only
  streak) and truecolours-200-check (every room deal at every level reaches 200 through `gradeAnswer` from the phone's
  half alone; a slip, a lost card, three wrong, a round cut short and a late grab stay below). Sheets
  `bun scripts/shots/truecolours-sheets.ts --mock=<#752 checkout>` (`screenshots/new-games-build-dec-2026/truecolours/`).

## From the Rules section: old rule 6 (Finish rule), replaced in CLAUDE.md on 17 Dec 2026

6. **Finish rule.** `puzzleScoreRev 3` puzzles (20 Oct 2026) score a correct finish 120 + up to 30 for speed, 150 with the game's
   fast share of the clock left and no mistakes (`puzzleScoreRev3.ts`). `puzzleScoreRev 2` puzzles (the score bands, 19 Oct 2026) measure a finish on the
   whole clock, with no par plateau: the share of the clock left (half that and half the efficiency share
   on games that measure efficiency), and 150 is only for a perfect run (better than every near-perfect
   kit run; `puzzleScoreRev2.ts`). Older rounds keep the 50 % par rule: full speed bonus when finishing with
   at least half the time left, then an even fall to 0 at the buzzer (`speedPar.ts`, puzzles stamped
   `speedPar: 1`; unstamped rounds keep the old linear curve).

## Crowns and Common Ground join the app (17 Dec 2026)

- Crowns (`queens`, Logic) and Common Ground (`commonground`, Attention) registered (registry, catalogue, levels, names,
  motif, identity, moment, mood, tiles and posters, game guide, practice stamps, silent sound slots
  `docs/sound-cues/crowns-common-ground.md`). Stages built to the signed galleries: Crowns to its own (14 Dec 2026,
  `docs/mockups/crowns-gallery/`), Common Ground to round 2 of the Attention gallery (#719).
- Stamps dealt: `queensRev` 1 (grid standard, `STANDARD_STAMPS`), `commonGroundRev` 1 (its own count grade). Neither
  was dealt before this, so no older round exists.
- Crowns' Expert clock is 120 s (the review said 150 s; difficulty-check holds every level to 120 s).
- new-games-200-check: every level of both reaches 200 through `gradeAnswer` on every room deal it makes (40 seeds a
  level, 200 with `CHECKS_FULL=1`).
## Codebreaker, a new Logic puzzle (18 Dec 2026, `codebreakerRev` 1)

Built to the signed round-3 mockup (#752). A hidden code of glass pegs; each try is marked with beads (right place),
rings (wrong place) and dashes. Four levels (3/4/5/6 pegs; 4/6/7/8 colours; par 4/5/7/8, proved by the oracle over every
code), on the puzzle scoring standard: 150 + speed 30 + tries 20; unfinished up to 120 by the best row's marks + 10 for
how early. The code is server-only; the phone sends its tries (`cb1:` log) and the server marks them. 3D board on
`src/lib/three` with a 2D fallback. Rules, levels, the par proof and the mockup differences: `docs/codebreaker-dec-2026.md`;
check `scripts/codebreaker-check.ts`. The name is also a Cryptogrid challenge's title (`codeword.speed`), left as it is.

## Blueprint, a new Pattern puzzle (18 Dec 2026, `blueprintRev` 1)

Built to the signed round-3 mockup (#752). Build a stack of cubes whose front, side and top shadows match the goal's
(Expert shows the front and the side only). Four levels (3×3 up to 2 high, live shadows; 4×4 up to 3 and 4, shadows on
Check, one lamp; 5×5 up to 5, two views), on the puzzle scoring standard: 150 + speed 30 + cubes 20 (full at par, the
exact fewest cubes); a missed Check from Normal up costs 5, never below 150; unfinished up to 120 by the share of the
shadows' squares + 10 for how early. Graded on the shadows, never on one stack. 3D build on `src/lib/three` with a 2D
fallback. Rules, levels, the par proof and the mockup differences: `docs/blueprint-dec-2026.md`; check
`scripts/blueprint-check.ts`.

## Untangle, a new Pattern puzzle (18 Dec 2026, `untangleRev` 1)

Built to the signed round-3 mockup (#752). Beads on threads: drag the beads until no two threads cross. One drag is
one move; Undo and Reset are free; the round ends at the drop that clears the last crossing (no Check). Four levels
(6, 9, 12 and 16 beads; 3, 5, 7 and 10 beads moved out of a crossing-free layout; 0, 1, 2 and 3 steel beads pinned;
60 to 120 s), on the puzzle scoring standard: 150 + speed 30 + moves 20 (full at par, 0 at twice par); unfinished up
to 120 by the best share of the starting crossings cleared + 10 for how early. Par is exact: the fewest free beads
touching every crossing (a lower bound), met by drags the deal finds. 2D canvas (the mockup is 2D). Rules, levels, the
par proof and the mockup differences: `docs/untangle-dec-2026.md`; check `scripts/untangle-check.ts`.

## The Attention gameplay build (22 Dec 2026)

The agreed rules of `docs/gameplay/games/` for the seven Attention games, gameplay only (the look comes later). One file a
game in `src/lib/duel/attentionPlay/` holds its rules and every number for tuning; the numbers a round is graded on are
stored in the puzzle (`play`). The deal is `attentionPlay/deal.server.ts`, the last step of `generatePuzzle`, one stamp up
at every level; checks for the stamps before pin `preAttentionPlay`. Legacy proof: attention-play-check
(`scripts/fixtures/attention-play-legacy.json.gz`, 84 deals and 3189 grades recorded on main 73e2e2bc2; never
re-recorded). The same check proves each game's rules and 200 through the server on every deal it tries.

- **Double Take `spotRev` 6**: no hidden difference and no mirrored panel; the first scene moves on by itself after its
  last difference and the second ends the run; 150 + speed 30 + accuracy 20 less 5 a wrong tap. Full speed by 25 / 40 /
  60 / 80 s. Unfinished: 10 a difference, up to 0.8 for finding it early, less 4 a wrong tap (over Normal's twelve; the
  other levels share the same 120 and 9.6 over their own count). Scenes stay data (`PAINT_SCENES`): a new one needs no
  new stamp.
- **Matchmaker `pairRev` 6**: no gold pair and no points for a streak; 8 / 15 / 21 / 28 pairs, all shown for 4 / 6 / 8 /
  10 s, then 90 s of play (the look is on the round clock and never in the speed); 150 + speed 30 (full by 35 / 50 / 65 /
  80 s of play) + memory 20 less 2 a memory mistake (both faces seen in play, two different ones turned). Four more card
  pictures on Expert (heart, moon, drop, cross). Unfinished: 130 × the pairs' share.
- **Labyrinth `mazeRev` 8**: one gate and an obvious bypass on Easy, three alternating gates on Normal, three spread
  gates and two keys on Hard, four and four keys in different quarters on Expert (a second key order within 12 % of the
  best); bypasses 4 to 8 steps longer. The ball walks 8 cells a second on every control (`play.stepMs`), and the server
  holds a trail to it. On Normal, Hard and Expert a detour finishes at least 0.4 s before the shortest corridor can. Par
  is frozen by exact search (`mazeFastest`): the fewest steps among the fastest ways out, 0.25 s kept clear of a gate's
  closing. 150 + speed 30 + steps 20. Unfinished: 130 × the least legal walk covered, keys included. A shut gate shows
  the seconds to its next opening, and the exit the keys taken.
- **Bomb Defusal `bombVersion` 4**: some cuts change the panel (move the switch; on Expert, turn another wire a new
  colour) and some actions need it a certain way, all on cards before play. Easy 5 wires, 4 steps, one change right beside
  the step that needs it, 90 s; Normal 7 and 6, one change, 75 s; Hard two changes to the switch with a step that fits
  only between them, 72 s; Expert one switch move and one wire turned, each step checked as it is made, 64 s. The answer
  is a log of attempts (`w3,bA!w1`): a failed one names the first clue it broke, puts the panel back and holds the case
  3 s (the server refuses more failures than fit the clock). Dealt live, one order proved by enumeration, every clue
  needed. 150 + speed 30 + 20 less 5 a failed attempt. Unfinished: 130 × (best right start − failed attempts) ÷ steps.
  The older stamps' live check and instant loss are untouched.
- **Common Ground `commonGroundRev` 2**: the goal (24 / 22 / 20 / 18 pairs, on 6 / 8 / 9 / 10 pictures a card) ends the
  run, 60 s. Pictures are thrown anywhere on the card, sized over a stored range (never under 15 % of the card), turned
  and sometimes mirrored; neighbours' centres stay 0.4 of the card's radius apart and a tap circle ends halfway to the
  next picture. Expert orders the same deck so four or more pictures with nearly the same outline face each other
  (`commonGroundLookalikes.data.ts`, measured in a browser by `scripts/common-ground-lookalikes.ts`, which also proves no
  two are told apart by colour alone). 150 + speed 30 (full by 34 / 36 / 38 / 40 s) + 20 less 4 a wrong tap. Unfinished:
  130 × (pairs − wrong taps) ÷ goal. The found picture stays outlined 0.3 s, the lock counts down, and the reveal shows
  the slowest pair. Tapping every picture in turn reaches Easy's goal on about 3 deals in 10 (2 in 100 above it).
- **Three Cups `cupsRev` 2**: the levels keep every figure. All twelve shuffles are played whatever is missed (rev 1 ended
  on the miss past the allowed ones). A fake (`moves` value 2) follows a real swap's own motion for its first 35 %, goes
  42 % of the way and returns. No cup moves over 0.75 of a slot in a 30 fps frame, so the fastest rounds deal nearer
  swaps. 150 + speed 30 on deciding time alone (full at 0.8 s a pick on average, 0 at the whole 5 s window) + 20 less 8 a
  wrong or late pick. Unfinished: 130 × (right − wrong) ÷ 12. A pick on a cup that only joins after a timed-out round now
  counts for its own round (rev 1 threw it away; its stored rounds still grade that way). The reveal offers the last,
  hardest miss at a third of the speed.
  **`play.closeRev` 1** (24 Dec 2026, inside the stored `play`, so practice bests keep their place): misses are counted up to
  when the phone sent the answer (its trusted time left, plus the 1.5 s every claim is allowed), in a room and in Practice
  alike. Before, a room counted up to its receipt and Practice without one to the round's end, so the same unfinished log
  showed 11 misses in one and 12 in the other. No score moves. attention-play-check proves a millisecond each side of the last close.
- **Landing Lights `landingRev` 2**: the field, planes, levels and parts stay. Expert's deal is kept only if its clean run
  has two separate peaks of seven or more planes, each held 2 s; planes come in at least 120 px from the one before. A
  contact is resolved before a landing on the same tick, a run with no landing scores 0 and a touched run at most 199. The
  round stores its peak, its time at seven or more and every near miss. Details: `docs/arcade-standard/landing.md`. The
  numbers are in `src/lib/arcade/landing.ts`; this one is an arcade sim, so nothing of it sits in `attentionPlay/`.

## Number games: the agreed gameplay (22 Dec 2026)

Built from `docs/gameplay/games/<type id>.md`. Gameplay only; the look is a later job. A live deal of each game comes
whole from its dealer in `src/lib/duel/numberGameplay.server.ts` on the new stamp. Any era pinned gives the older deal;
`preNumberDec22` pins exactly the deal before this change. Each game's Trial numbers are in one file. Proof:
`scripts/number-gameplay-check.ts` (every older stamp's recorded deals and grades unchanged, and 200 reached through the
server on every deal of the new ones).

- **Ballpark, `ballparkRev` 2** (`ballparkLines.ts`). The same three lines and the same dashes for every player at a
  level, no snapping. A finish is 150 + 30 speed × average accuracy (full by 60 s, Expert 45 s) + 20 consistency (the share
  of numbers inside the full-credit band); no bullseye bonus. Unfinished is 8 a number placed × its accuracy, plus up to
  10 early. The full-credit bands are the ones from `ballparkRev` 1.
- **Exact, `exactParRev` 2** (`exactParRounds.ts`, `exactRounds.server.ts`). The same play with better deals: every target
  has several different last steps, the person-like solver reaches it, and Normal's target and the later ones have a
  shortest sum that multiplies by a number made on the way. The 20 fewest-steps points compare the round's steps in total
  with its pars in total (they were averaged a target). The results show one shortest sum beside the player's steps.
- **Kakuro, `kakuroRev` 4** (`kakuroSupply.ts`, `kakuroSupply.server.ts`). One to three digits have an exact supply: every
  copy is used, no more go in, an unavailable digit never does. One answer with the supply, two or more without it, and
  the person-like solver (which now weighs the supply) finishes every grid. A finish is 150 + 30 speed + 20 less 5 for
  each rule-breaking digit entered. A mistake is a repeat in a run or the digit that first puts a run out of reach; a
  later legal digit in a run already broken is not another one. Speed challenges read the round's own speed maximum
  (`speedMax`), so an old best is never taken for a completed goal.
- **Checkout, `checkoutRev` 5** (`checkoutWedges.ts`, `checkoutWedges.server.ts`, `src/puzzles/checkoutWedges.tsx`). One
  board, every target in order, and the finishing wedge closes. The answer is the round's log ("wedge:ring", `u`, `R`),
  replayed by the server. Each deal has a way through in every target's own fewest darts (so the sum is the round's
  fewest) and its level's traps, each proved by trying every legal continuation. Decided while building: Undo takes the
  dart back whole (it no longer counts, what it closed reopens); a bust reopens what its darts closed, but they count;
  out of darts without a bust, the player undoes or resets; a reset keeps darts and busts, and a round cut short pays for
  the most targets out at once. The results name the finish that made a later target impossible only when that is proved.
  The "Big fish" challenge now asks for a finish on the inner bull, as big finishes no longer pay.
- **Counterweight, `balanceRev` 6** (`balanceShared.ts`, `balanceShared.server.ts`, `src/puzzles/balanceShared.tsx`).
  Every scale of a group in view over one shared tray. The answer is the round's log ("weight:scale:notch", or "weight"
  for back to the tray), replayed by the server, which counts the hangs. Each deal has exactly one sharing of the weights
  that levels every scale, other sets that level a scale on their own, and its level's number of dead ends (sharings that
  level all but the last scale). A group secures itself the moment all its scales are level with every weight it needs hung;
  there is no Confirm step (Joe, 22 Dec 2026). Decided while building: Expert's last weight can't be hung, so the
  weight left on the tray is the choice; the clocks are 90 s on Easy and Normal and 120 s on Hard and Expert.
- **Integer Pyramid, `depthRev` 4** (`pyramidPairs.ts`, `pyramidPairs.server.ts`, `src/puzzles/pyramidPairs.tsx`).
  Two pairs in order, both pyramids of a pair always in view, one enlarged. A link is one empty brick in both, filled by
  one stone out of its marked tray, spent and cleared once. Every pair has one joint answer reached without a guess;
  from Normal at least one pyramid alone has more than one, and on Hard and Expert each pyramid settles a link the other
  needs. The answer is the round's log (`stone:slot`, `stone`, `u`, `c`); a Check needs every brick filled and numbers
  other than the last failed Check's. Broken sums are marked only after a failed Check, until a stone in them moves.
  Finish 150 + 30 (by 75 s, Hard and Expert 90) + 20 less 5 a failed Check; unfinished 130 x right stones / all stones.
  Skip went (the pairs are linked, so there is no jumping between boards).

## The Word gameplay build (22 Dec 2026, `src/lib/duel/wordPlay/`)

The agreed changes of `docs/gameplay/games/<type>.md` for the Word games, gameplay only. Each game moves up one stamp with
its own rules, deal and grade (`wordPlay/<game>.ts` holds its rules, help text and Trial numbers; `<game>.server.ts` its
deal and grade), on the shared split in `wordPlay/score.ts`: 150 for the finish, 30 for speed, 20 for the game's skill,
unfinished 130 × the verified share. `stamps.ts` lists the stamps; the deal pin `preWordPlay` deals the ones before.
`word-play-legacy-check` proves every older round (recorded on main 73e2e2bc before the build) deals pinned and grades as
it did.

- **Slider `wordSlideRev 8`**: no Undo; padlocks for the round (Easy no limit, Normal 2, Hard and Expert 1), Reset costs
  one move and keeps moves and spent padlocks, last-row swaps with every other row a word (locked or not), Expert's two
  pairs of linked columns. Boards from `sliderBank.server.ts` (`scripts/slider-play-bank.ts`), each with its exact par
  proved under these rules (`scripts/slider-play-solver.ts`). Check: `slider-play-check`.
- **Roundabout `wheelRev 7`**: no bonus jar; a slot tapped shows its pattern and how many unsolved words it crosses;
  slots fully exposed by their crossings count; other real words and repeats are free, a trace that is not a word costs 2
  accuracy points; Hard boards hold four words with one ending, Expert two sets of anagrams. Check: `roundabout-play-check`.
- **Lookout `wordSearchRev 8`**: no bonus word; the leftover letters spell a short message of the theme, which the player
  spaces after the search (gap taps free, a wrong Check costs 5 of 20, Done banks the search); speed counts to the last
  listed word. Every unused letter is part of the message, so the grids are as big as the words and message need (7×7, 7×8,
  8×9, 9×9). Boards from `lookoutBank.server.ts` (`scripts/lookout-play-bank.ts`), messages in `lookoutLines.server.ts`.
  Check: `lookout-play-check`.
- **Strikeout `strikeoutRev 10`**: all five words on the board, played in any order; one shared consonant a round, tried on
  every open word (the words light up before it is confirmed; a miss in all costs one strike); vowel guesses counted per
  word; no early-solve bonus. 20 less 2 a strike. Hard has words that open alike, Expert words with close look-alikes
  (`strikeoutBank.server.ts`, 400 sets a level, `scripts/strikeout-play-bank.ts`). strikeout-play-check.
- **Swapword `swapwordRev 9`**: boards scrambled in loops of three and four tiles, with crossings among the wrong ones;
  gold tiles move too, equal letters are refused free, the words a swap touches light up before release; swaps left shown
  apart from par; the reveal steps through one shortest repair. 20 for par, evenly to 0 at the limit; unfinished, tiles put
  home less those moved out. `swapwordBank.server.ts` (300 boards a level, par proved with equal letters interchangeable,
  one arrangement, worked out from the marks; `scripts/swapword-play-bank.ts`). swapword-play-check.
- **Interlock `tileGridRev 6`**: required crossings, a hollow cross that fills once a real word runs each way through it
  (Easy 1, Normal 2, Hard 1 with its letter named, Expert 3 linked, checked on Done); no long-word points and nothing lost
  for lifting a tile. 20 less 5 a Done that fails (the answer carries each failed grid, judged again on the server);
  unfinished, the best connected group of real words, 80 % tiles and 20 % crossings. Words up to the board's side count.
  `interlockBank.server.ts` (400 boards a level, `scripts/interlock-play-bank.ts`). interlock-play-check.
- **Forage `wordHuntRev 7`**: a target on every board (word value: printed letter values, ×1.5 at six letters, ×2 from
  seven, ×2 through gold). Reaching it is the finish and banks the time; play goes on for coverage, 20 points in full at 27
  of 36 tiles on Easy and Normal, 25 on Hard, 24 on Expert. Misses cost nothing; repeats pay nothing. 6 by 6 at every
  level; Hard and Expert count five letters or more. `forageBank.server.ts` (`scripts/forage-play-bank.ts`).
  forage-play-check.
- **Nucleus `wordsmithRev 8`**: a target (Easy 34, Normal 17, Hard 19, Expert 21) that ends the run; base word values, the
  charges and the free every-tile word as on rev 7, no every-tile bonus. 20 for the fewest outer uses paid against par (the
  best everyday route found without the every-tile word, plus a fifth), refills never taking any off. The box shows a word's
  worth and uses before Enter; Bank shows when nothing on the ring can still be made. `nucleusBank.server.ts`
  (`scripts/nucleus-play-bank.ts`). nucleus-play-check.
- **Word Thief `thiefRev 2`**: the feed, word values, goals and extra points as on rev 1. A refused word costs no points
  (no free tries, no debt): it locks Enter for 0.6 s, which the replay holds too; a word made once never counts again.
  What a word would add shows before Enter, the next letter's time over the pool, and the banked words that can still
  grow are outlined. 30 for the goal by 50 s (Easy) or 55 s, 20 for the extra points; the run ends when those are full.
  Feeds are banked (`thiefBank.server.ts`, `scripts/thief-play-bank.ts`), each with ordinary players graded 200.
  thief-play-check.

## Pattern games' agreed gameplay (22 Dec 2026)

The rules agreed in `docs/gameplay/` for the Pattern games, one stamp up each. One switch pins the stamps before
(`pinPrePatternDec22`, `src/lib/duel/patternDec22.ts`); `scripts/fixtures/pattern-dec22-legacy.json.gz` holds main
73e2e2bc2's deals and grades of all twelve games, and each game's own check proves them unchanged.

- **Untangle, `untangleRev` 2.** A drop is refused, and costs nothing, when a thread would pass within
  `UNTANGLE_THREAD_GAP` of a bead it isn't tied to, or when the bead barely moves (`UNTANGLE_MIN_DRAG`). Par stays the
  proved fewest, now with every par drag legal in order. Unfinished: 130 x the share of the starting crossings gone from
  the final layout. Expert scrambles 5 to 7 beads, not 10. Normal, Hard and Expert deal from a proved bank
  (`scripts/untangle-bank.ts`; each board in eight turns). Tap a bead then its spot also moves it.
  Check: `scripts/untangle-legal-check.ts`.
- **Trio, `trioRev` 2.** A wrong claim locks the table for `TRIO_LOCK_SHORT_MS` (1 s, was 3 s), names a feature that
  failed and costs no points; the whole 20 is for trios beyond the goal; unfinished is 130 x trios found ÷ goal. Taken
  cards go to the back of the deck, so a trio is always there to find and none comes back whole. Hard and Expert deal the
  best of `TRIO_DECK_TRIES` shuffles (more near matches; fewer trios at once). The run ends when 200 is certain. The
  result names the feature wrong claims failed on most. Check: `scripts/trio-short-check.ts`.
- **Blueprint, `blueprintRev` 2.** A missed Check costs only time. Unfinished: 130 x the last checked build's share,
  each view's squares filled less wrong extras over its goal's, averaged over the views; no Check scores 0. Hard's front
  and side skylines each have `BLUEPRINT_HARD_PEAKS` peaks. Check: `scripts/blueprint-checked-check.ts`.
- **Turntable, `ringsRev` 6.** The same gear trains and deals; speed is now 30 and turns 20 (`GEAR_STD_TURNS`), and an
  unfinished round earns 130 x the turns no longer needed ÷ par, from the positions left standing. The two practice
  challenges ask for the new parts. Check: `scripts/turntable-turns-check.ts`.
- **Gridlock, `unblockRev` 6.** Normal and above: every marked car stands at its own gate at the same time (two marked
  cars whose lanes cross; Hard adds a three-space lorry to the shortest line; Expert three marked cars and a blocker in
  two of their lanes). A car home early stays movable. Easy keeps the gold car alone. Numbers: `UNBLOCK_JOINT_LEVELS`;
  boards: `scripts/unblock-joint-bank.ts` (exact par, and gold car first always costs extra). Undo and Reset are free.
  Unfinished: 130 x slides no longer needed ÷ par, from the final lot. Check: `scripts/gridlock-joint-check.ts`.
- **Skid, `slideRev` 6.** Normal and above: every board holds a key decision, a slide over thin ice that looks shorter but
  spends the ice the way out needs later (`SLIDE_SAVE_LEVELS`, `scripts/iceslide-save-bank.ts`). A fall puts the ball on the
  start with the ice mended; a launched slide counts at the buzzer; pars are shorter; slides fall to 0 at twice par.
  Unfinished: 130 x slides no longer needed ÷ par from the ball and the ice. Portal pairs carry shapes; the exit's
  one-slide-away glow is gone; the reveal replays the key choice. Easy keeps its boards. Check: `scripts/skid-save-check.ts`.
- **Chroma Lines, `flowRev` 5.** Speed 30, clean lines 20 less 4 for each finished connection broken, once each time, whatever
  broke it (a cut, a redraw, Undo or Reset: the buttons show the price); trimming a loose line is free. A finished line is
  cut only after the finger holds on it for 250 ms, the line marked meanwhile. Normal and above deal from boards where a
  short line of one colour strands another at the only way into its arrow or bridge lane (`FLOW_LANE_LEVELS`,
  `scripts/flow-lanes-bank.ts`; Expert chains two). Unfinished: half closed pairs, half the squares on them, each bridge
  lane apart. Unused bridge lanes and each arrow's way in are drawn. Check: `scripts/chroma-lanes-check.ts`.
- **Lightbender, `laserRev` 5.** The glass splitter: the beam goes straight on and sends a copy to its own left or right, from
  every side it is met; tap to swap sides. A bomb on either branch spoils the shot. Every level deals from proved banks
  (`LASER_GLASS_LEVELS`, `scripts/laser-glass-bank.ts`) whose par is the exact fewest mirrors
  (`laserGlassSolve.server.ts`): Easy has no glass; Normal needs it on one side; Hard's straight branch meets a bomb unless
  steered or shielded; Expert's beam must go back through the glass. Speed 30, mirrors 20 at par to 0 at twice par (the
  glass uncounted), no first-shot award. Unfinished: the best single safe shot fired. The last shot stays drawn; Undo is
  gone (changes were always free). Check: `scripts/lightbender-glass-check.ts`.
- **Tessellate, `blockRev` 5** (`docs/gameplay/games/blockparty.md`): pieces carry studs and sockets that turn and flip with
  them; the answer adds each piece's pose. Boards are the proved boards that can be tiled two or more ways by shape, with
  joins cut so one arrangement is left (`scripts/blockparty-joins-bank.ts` → `blockJoinBank.server.ts`): Easy one pair,
  Normal two, Hard a chain of three, Expert four pairs of two kinds. Speed 30; clean fit 20 less 5 for each drop that makes
  a clash, read by the server from the round's drafts. Unfinished: 100 x squares + 30 x joins, clashing pieces out.
  Clashes show before the piece is let go; Undo is gone (lifting is free). Check: `scripts/tessellate-joins-check.ts`.
- **Pipeline, `pipesRev` 6** (`docs/gameplay/games/pipes.md`, its version to test): the water waits until the source, now the
  valve and dealt right, is tapped; it takes in one layer of joined pipes at a time (Easy 2 s, else 1 s), wet pipes lock, and
  an open end spills, shuts the valve and drains (Easy 1 s, else 3 s). The answer is a timed log that phone and server both
  run (`pipesValve.ts`), the server no further than the time that has passed. A pipe's right half turns it on, its left half
  back. Boards: `scripts/pipeline-valve-bank.ts` → `pipesValveBank.server.ts`, each with one layout and a full-speed time
  (24 / 52 / 72 / 98 s) that opening early at `PIPES_PACE` meets and opening last misses. Speed 30, turns 20; unfinished by
  sealed pipes on the source beyond the deal's. No level hides its open ends. Check: `scripts/pipeline-valve-check.ts`.
- **Topsy-Turvy, gravityRev 10**: switch cups. A colour's cup can turn a striped wall once (clockwise or anticlockwise, through the squares it sweeps; a ball in the way makes it wait) or turn the whole tray once, with an automatic roll to the new bottom; a chain is one tilt. Easy keeps fixed blocks, Normal has a wall switch, Hard two tray switches, Expert one of the first and two of the second. No tilt limits or stars; 150 + speed 30 + tilts 20 over the round's exact par; Undo and Reset give tilts back. Boards: `scripts/topsy-switch-bank.ts` (exact par, every switch needed for it) into `topsySwitchBank.server.ts`; rules in `topsy.ts` (`topsyMove`); check `topsy-switch-check`.
- **Heave, pushRev 5**: pressure plates and shutters. The gold crate on the gold plate (Expert also any crate on a steel plate) makes its shutter floor; off it, a wall. A push that would shut one on something is refused. The gold crate has no mark of its own and no bonus; 150 + speed 30 (45 s) + moves 20 (pushes left, Undos and pushes banked by Resets, over exact par). Boards: `scripts/push-plate-bank.ts` with the exact solver `scripts/push-plate-solve.ts` into `pushPlateBank.server.ts` (Hard: no solution opens the shutter only once); rules in `push.ts` (`PushGates`); check `push-plate-check`.

## The agreed Logic gameplay, first nine games (22 Dec 2026, `docs/gameplay/games/`)

Gameplay only (the look follows separately). The new deals are one layer, `src/lib/duel/logicDec22/` (`logicDec22` in
`DEAL_LAYERS`, pin `preLogicDec22`): each game has its trial numbers in `<game>Rules.ts`, its boards and their proof in
`<game>.server.ts`, and its proved bank beside it (`bun scripts/logic-dec22-bank.ts <game> [--check]`). All score
150 + speed 30 + clean 20, unfinished at most 130 (Shikaku keeps its unfinished credit). Rounds on older stamps deal,
replay and score as before.

- **Tents and Trees** `tentsRev` 1: a gate (two on Hard) that every tent must have a way to; hidden counts; hedges on Expert.
- **Lamplighter** `lampRev` 1: brackets hold a corner lamp that lights two sides, turned by tapping; one bracket stays
  empty on Hard.
- **Trail** `trailRev` 1: regions the path must cross into and out of an exact number of times, counted above the board; one
  count hidden on Expert. 300 proved Normal boards, 100 on each other level.
- **Island Link** `bridgesRev` 2: reefs with an exact number of planks across them; a plank past the total is refused.
- **Shikaku** `shikakuRev` 1: boards graded by depth of deduction. The page leaves the wrong-rectangle cost, removals, the
  speed lines and the unfinished credit open, so today's stay, as trial constants.
- **Mosaic** `mosaicRev` 1: 64 drawn pictures, named on the reveal only.
- **Box Six** `sudokuRev` 3: cages in more shapes with set openings per level; Expert marks clashes on the full grid only.
- **Safe Cracker** `safeRev` 1: sealed clue slips opened with keys; Try opens once the clues leave one code. A slip's value
  stays on the server until it is opened, so Practice needs a connection for this game.
- **Minefield** `minesRev` 8 Easy, 9 Normal, 10 Hard, 11 Expert: 20 for no mines hit (5 off each) and 30 for speed, on the
  same fields; docs/arcade-standard/minesweeper.md.

Practice challenges read the 30 + 20 split on their stored 40 + 10 scale, so old bests keep their meaning. Check:
`scripts/logic-dec22-check.ts` (older rounds, every bank board, 200 through the server replay, secrets, challenges).

## Flash retired, and challenges for the December games (24 Dec 2026)

- **Flash** (`reaction`) is out of all new play: it is in `RETIRED_TYPES`, with migration
  `20261224150000_flash_retired.sql` for the database's list and star total (324, 108 live games). Stored rounds, stars, bests
  and completed challenges are kept and still replay and grade. No stamp changed.
- **Practice challenges**: 68 new ones for the 23 December games, so every live game has two to four. Ball Tracker, Three Cups,
  Top Bins and Turntable are back in the pool (`CHALLENGE_POOL_HELD` is empty). `scripts/challenge-kits.ts` plays all 27 games
  for `practice-challenges-record.ts --add`, which adds runs and never touches a stored one. Every live Classic goal of the new
  games is met by one of those runs. Renamed, ids kept: Codebreaker's "By the book" is Elementary, Roofbound's "Gold rush" is
  Solid gold and Turntable's "Quick hands" is Smooth operation.
- **Follow and replays**: Touchdown, Downhill, Slipstream, Gold Rush, Charge & Bank, Circuit Duel, The Divide and Landing Lights
  have a replay source, a drawer, their own moments and a stored run each. Landing Lights joined the live-score list.

## Forage's Speed counts from its target (Joe, 25 Dec 2026, `wordHuntRev 8`)

A round that reaches its target earns Speed from the moment it was reached, whatever happens after. The grade on
`wordHuntRev 7` already read that moment from the round's timed drafts (`standard/timeline.ts`), but the phone sent none for
Forage, so a round that played on to the buzzer for coverage scored Speed 0 and its reveal said the target came at the last
second. From `wordHuntRev 8` the phone sends them (`forageTimesTarget`, `FeedbackStage`). The boards, targets, rules, split
(150 + 30 + 20) and grader are 7's; rounds on 7 keep the score they were given.

Check: `scripts/forage-clock-check.tsx` (700 grades recorded on 7 before the change, `scripts/forage-rev7-record.ts`; the
same boards; the phone's own wrapper; every banked board at 200, ended early and at the buzzer).

## Practice with no clock (Joe, 25 Dec 2026)

47 puzzles can be played from their own page with no clock and no score: the silver "No clock" beside the timed Play. The
server deals it with a mark in the sealed half and a day on the clock, answers only solved or not, the time and the answer,
and records nothing but one `no_clock_played` event. **No stamp changed**: the boards, rules and graders are the timed
game's, and `src/lib/duel/longRound.ts` only gives a no-clock round's move lists more room (20 times) and longer times, on
the server for a marked deal and on the phone while that screen is up. Rooms and arcade games have none of it.
The look, the rules, what is proved and what is left out: `docs/build-dec-2026/no-clock/README.md`.

Checks: `no-clock-grade-check` (every one of the 47, solved slowly, long, unfinished and altered, and timed rounds exactly
as before), `no-clock-server-check` (nothing in the database moves), `no-clock-ui-check` (the running app).

## Slider retired; Hanoi, Ringer and True Colours practice only (26 Dec 2026)

- **Slider** (`wordslide`) is out of all new play: it is in `RETIRED_TYPES`, with migration `20261226115900_slider_retired.sql`
  for the database's list and star total (321, 107 playable games). Stored rounds, stars, bests and completed challenges are
  kept and still replay and grade. No stamp changed.
- **Hanoi, Ringer and True Colours** are the first practice only games (`PRACTICE_ONLY_TYPES`): in Practice as before, never
  dealt. The shelves and the proof are in `docs/roster-moves-dec26.md`.

## Game changes, Puzzles A (26 Dec 2026, the batch after gameplay-batch-dec22)

Five games that played well for ten seconds and then went flat or ran long, after the roster review
(branch `codex/roster-review-dec26`, `docs/design/roster-review-dec26/README.md`, "Change · 25"). Each is on its game's next stamp; the numbers are Trial. Rules per
game: the "Next batch" section of its page in `docs/gameplay/games/`.

- **Ascend** `ascendRev 3` (`ascendRows.ts`): lit rows of unclaimed numbers slide one place along their arrows, announced a whole
  slide ahead; gold numbers stand still. 45 s on Normal (was 60), 40 on Easy (was 60).
- **Three Cups** `cupsRev 3` (`attentionPlay/cupsHeats.ts`): eight nine-second heats on a fixed beat, finish on seven, two pairs at
  once later on. 74 s (was up to 120).
- **Ballpark** `ballparkRev 3` (`ballparkNames.ts`): place a number, then name a marked one, in turn; a right name stays as a
  landmark. 70 s (was 90; Expert 65, was 75).
- **Integer Pyramid** `depthRev 5` (`pyramidPairs.ts`): one linked pair, a shared stone shown in both pyramids while it is held.
  70 s (was 120).
- **Lookout** `wordSearchRev 9` (`wordPlay/lookoutClues.ts`): each found word lights letters and sets a space of the message, which can
  be read early for a word uncovered. 90 s (was 120).

One pin deals the older stamps: `prePuzzlesA` (`puzzlesA.ts`, `dealEra.ts`). Check: `scripts/puzzles-a-check.ts` (320 older deals and
1,184 grades recorded on the base before the change, `scripts/puzzles-a/record.ts`; each new deal's rules; every deal at 200 through
the server's grade).

## Puzzles B: six games whose rules held a good idea back (26 Dec 2026, `src/lib/duel/puzzlesB.ts`)

Joe, an adviser and an outside critic reviewed every game. Six Pattern and Logic puzzles were called "Change": the idea is
good, the rules or the length held it back. Each moved one number up on its own stamp; `pinPrePuzzlesB(true)` deals the stamps
before. `scripts/puzzles-b-legacy-check.ts` proves the old ones: 96 deals and 1,072 grades recorded before the first change
(`scripts/fixtures/puzzles-b-legacy.json.gz`, never re-recorded). Every number is a trial until Joe has played them.

- **Blueprint** `blueprintRev` 3 (`puzzlesB/blueprint.ts`). A match stood only if you pressed Check, and the shadows' fullest
  stack was already about par (Normal 9.0 cubes against 8.5), so "use few cubes" was never a decision. Now a match is kept the
  moment it stands and nothing can take it away; speed stops at the first match; the 20 is for the fewest cubes in any match,
  all at par and none for the fullest stack. The shadows are dealt so the fullest stack stands well above par (Normal about 19
  against 14) and few orders of thinning it reach par. Check becomes Done, the shadows turn gold and stay live, a flick down
  takes a cube off, and a match on par ends the round. Clocks 75 / 90 / 105 / 110 s (before 90 / 120 / 120 / 120).
  Check: `blueprint-kept-check`.
- **Turntable** `ringsRev` 7 (`ringsGear.ts` `GEAR_TRAINS_ALL`). You had to picture a turn's effect on up to four rings, and a
  level always had the same train. Holding a turn arrow now shows where every jewel it moves would land, gold on its mark;
  letting go turns, sliding off takes nothing. Easy has three trains and the other levels four, at the same par. 60 s and the
  scoring are unchanged. Check: `turntable-trains-check` (every start of all 15 trains at 200).
- **Pipeline** `pipesRev` 7 (`puzzlesB/pipes.server.ts`). Turning is instant and the water could wait, so the board was solved
  dry and only then run. Joe's decision: the water opens by itself at 35 s at every level (`autoOpenMs`); opening it sooner by
  hand still works and is the only way to full speed. It comes back by itself 2 s after a spill has drained, and a spill counts
  as 4 turns, so a spill buys no dry time. The valve glows and trembles for the last 5 s. 680 new boards (5 × 5, 6 × 6, 7 × 7,
  7 × 9), clocks 75 / 75 / 90 / 110 s (before 120), full speed by 26 / 42 / 56 / 74 s. Check: `pipeline-auto-check`.
- **Heave** `pushRev` 6 (`walkRoute` in `push.ts`). Walking was a swipe a square and undoing a long walk cost a move a step. A tap
  walks the shortest open route (its steps go in the same log), a swipe pushes, and Undo takes back the last push with the
  walking after it. The same proved boards; clocks 75 / 90 / 100 / 110 s (before 120). Check: `push-walk-check`.
- **Codebreaker** `codebreakerRev` 3 (`puzzlesB/codebreaker.ts`). A second marked free row, chosen for an even split from what the
  player can see, never from the code; clocks 60 / 75 / 90 / 110 s (before 90 / 120 / 120 / 120), tries 5 / 6 / 7 / 8, targets
  3 / 3 / 4 / 5; every code left can be cracked within the target from the marks alone. Check: `codebreaker-probes-check`.
- **Trail** `trailRev` 2 (`puzzlesB/trail.ts`). 5 × 5 on Easy and Normal, 6 × 6 on Hard and Expert; clocks 60 / 75 / 90 / 110 s
  (before 120); a new bank of 60 / 100 / 60 / 40 proved boards in eight turns each, with places in the first half where only the
  crossing counts choose the way; the clean path loses 4 for each turn back, however far, instead of 2 a square.
  Check: `trail-excursion-check`.

## Who Blows First (27 Dec 2026)

**Who Blows First `blowRev` 1** (`blowfirst`, Number, new; pitch and mockup on PRs 986 and 1003). A rack of live bombs, one beat a
second. Each number drops to 0, climbs to 100 or halves, and its bomb blows when it gets there. Tap the one that will blow next.
The bomb with the smallest number is often not it: 9 losing 1 a beat outlives 60 losing 20.

**Who Blows First `blowRev` 2** (30 Dec 2026): a cut up to 100 ms after the beat still counts; beat rails, bigger plates, calls that can't be missed
and a blast that says why. Rev 1 rounds grade as they did (blowfirst-polish-check).

- **Calls**: seven to nine times a run two bombs are ringed and the player names the one that blows first, four or five beats ahead.
  The first tap on either is the call and is locked; it closes when the earlier has two beats left. The pairs are mixed so that no
  habit names them all: always the left, the right, the nearer number, the further or the quicker one is wrong at least once or
  twice a run. The bomb to go first is as often on the left as on the right.
- **Score**: a finish (the rack cleared with a lamp still lit) is 150 + Nerve 50: 30 for late cuts (3 on the
  last beat, 2 and 1 on the two before) and 20 for calls named right, less 5 points for each lamp out. There is no speed part: waiting is the
  skill. Unfinished runs stop at 130. The five lamps go out one at a time, for a bomb that blows, a call named wrong or missed, **and a wrong cut**: with
  wrong cuts free, tapping every socket in turn cleared the rack for 150 at every level (now 55 at best).
- **Why the calls**: Codex's review of the sketch (PR 1015) scored 200 every time by cutting only what was about to reach its end,
  never working out an order. That was true of this build too. It now scores 20 / 12 / 10 / 13 and never finishes; the same trick
  with a coin tossed at each call stays under a good player.
- **Levels** (`blowFirstLevels.ts`): the beat is one second at every level. Easy has 4 sockets, 26 bombs, only falling numbers
  and a bomb on its last beat burns red; Normal 5 sockets, 32 bombs and climbing ones; Hard 6 sockets, 38 bombs, halving ones and
  steps that overshoot; Expert 40 bombs and no plates, so the step has to be read off the number as it moves.
- **The deal** is built from the room seed so that its patient run (every bomb cut on its last beat, one thumb) is clean and is
  200; at least a quarter or so of the cuts are traps where the nearest number is not the next to go.
- **Test players** (median of 24 deals, Easy / Normal / Hard / Expert): random 0 / 0 / 0 / 0, nearest number 0 / 0 / 0 / 0,
  beginner 168 / 57 / 48 / 16, good 190 / 186 / 179 / 175, great 200 / 200 / 200 / 200.
- Check: `blowfirst-check` (300 deals a level at 200 through the server, the players, mashing, the finish rule, the log).
- Its look is an olive ammunition crate in hazard yellow, glass bombs in its sockets and caged lamps over them (Joe, 27 Dec 2026:
  a setting of its own), away from Bomb Defusal's one wired case.
- **Practice only** for now (`PRACTICE_ONLY_TYPES`): no room, Ranked match, Daily or tournament deals it.
- **The level pace** (2 Jan 2027, `paceRev` 1, `docs/design/difficulty/puzzle-levels-jan-2027.md`): every live puzzle measured at every level
  with a beginner, a good player and a master (40 deals each, `scripts/difficulty/measure.ts`, `marks.ts`), then each level given its own clock
  and full-speed second (`levelPace.data.ts`, stamped last in the deal by `dealLevelPace`) or, for the fixed-length games, its own settings
  (`LEVEL_PACE_SETTINGS`). Games whose levels did not step deal new boards on the same stamp (tables named `…_PACE_LEVELS`, banks named
  `…PaceBank`, all read through `levelPaceLive()`). Wrong marks on 252 levels: 272 before, 73 after. Pin: `preLevelPace`, which deals exactly the
  games before. The help, level lines and practice speed goals read the same table (`levelPaceText.ts`, `practiceChallenges.data.ts`).
  Checks: `level-pace-check` (stamp, clock, 200 on every deal, the speed line as graded, the texts), `level-pace-legacy-check`
  (recorded older rounds), `level-fit-check` (every level at 375 × 667 and 390 × 844).
- **The level pace, second lap** (2 Jan 2027, `paceRev` 2 on the games it moved, `fragileRev` 4, `landingRev` 4). Expert clocks brought in where a
  master used under half of them; Easy clocks and boards eased for a beginner (Loopline's short loops, Snap 36 cards, Island Link 6 or 7 islands,
  Hanoi's 13 to 16 moves, Trio's five trios, Bomb Defusal's three steps, Box Six's two extra digits); Bonk's targets stay up longer on Normal and
  Hard; Pull! Easy is 14 slow clays of which two can get away, costing only their quick points (`spare` in the stored level; a level without it scores as it always has); Swapword Hard starts with two swaps made. Wrong
  marks: 73 to 17. `LEVEL_PACE_2` and the tables named `…_PACE2_…` hold what moved, read through `levelPace2Live()`. Pin: `preLevelPace2`, which
  deals the first lap exactly (`level-pace-legacy-check`, `fixtures/level-pace-1.json.gz`).
- **Four repairs from the ranked review** (2 Jan 2027, `docs/ranked-review-jan2/` on its own branch). Minefield `minesRev` 12–15: a mine locks the
  board for 3 s and takes 15 points with no floor (`minefield-blast-check`). Colour Flood `floodRev` 5: par is a planner's, 35 for par and 15
  for speed, so always taking the biggest patch no longer pays (`flood-plan-check`). Mosaic, Gridlock and Crowns deal from far wider banks
  (`wide-boards-check` counts the different boards in a thousand deals). The fairness kits' Pipeline and Safe Cracker players know today's rules.
