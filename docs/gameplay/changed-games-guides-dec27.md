# The 22 changed games: does what a player is shown still match? (27 December 2026)

The 22 games re-stamped on 26 December 2026 (pull requests 989, 990, 991 and 992), each checked against the rules on its new stamp.
Stale items marked "fixed" are fixed on `claude/changed-games-guides-dec27`. No rule, stamp or stored round changed.

## The table

| Game (id, stamp) | How to play and guide | Intro demo | Practice challenge | Tile | Moment name | Sound cues |
|---|---|---|---|---|---|---|
| Ascend (`numhunt`, ascendRev 3) | stale, fixed | correct | correct | stale, fixed | correct | correct |
| Three Cups (`cups`, cupsRev 3) | stale, fixed | correct | correct | correct | correct | correct |
| Ballpark (`numline`, ballparkRev 3) | stale, fixed | correct | correct | correct | correct | correct |
| Integer Pyramid (`numpyramid`, depthRev 5) | stale, fixed | correct | correct | correct | correct | correct |
| Lookout (`wordsearch`, wordSearchRev 9) | stale, fixed | correct | correct | stale, fixed | correct | correct |
| Blueprint (`blueprint`, blueprintRev 3) | stale (keys), fixed | correct | correct | correct | correct | correct |
| Heave (`push`, pushRev 6) | correct | correct | correct | correct | correct | correct |
| Pipeline (`pipes`, pipesRev 7) | correct | correct | correct | correct | correct | correct |
| Turntable (`rings`, ringsRev 7) | stale (keys), fixed | correct | correct | correct | correct | correct |
| Codebreaker (`codebreaker`, codebreakerRev 3) | correct | correct | correct, now easy (1) | stale, fixed | correct | correct |
| Trail (`trail`, trailRev 2) | stale, fixed | correct | **stale, for Joe (2)** | correct | correct | correct |
| Roofbound (`flip`, flipRev 17) | stale, fixed | correct | correct | correct | correct | stale, fixed |
| Swerve (`swerve`, swerveRev 5) | stale, fixed | correct | correct | stale, fixed | correct | correct |
| The Reactor (`reactor`, reactorRev 3) | correct | correct | correct | stale, fixed | correct | correct |
| The Storm (`storm`, stormRev 3) | stale, fixed | correct | correct | correct | correct | correct |
| Breaker (`breaker`, brkRev 17) | stale, fixed | correct | stale, fixed | correct | correct | correct |
| Spacewalk (`cross`, crossRev 19) | correct | correct | stale, fixed | correct | stale, fixed | stale, fixed; three missing (3) |
| Curl Champ (`curling`, curlRev 8) | correct | correct | correct | correct | correct | correct |
| Downhill (`downhill`, downhillRev 4) | stale, fixed | correct | correct | correct | correct, loosely (4) | correct |
| Home Run (`homerun`, homerunRev 10) | stale, fixed | correct | **stale, for Joe (5)** | correct | correct | correct |
| Rainbow Bridge (`inkbridge`, inkRev 20) | stale, fixed | correct; its still picture stale, fixed | correct | correct | correct | correct |
| Mahjong Solitaire (`mahjong`, mahjongRev 7) | stale, fixed | correct | **stale, for Joe (6)** | stale, fixed | correct | one missing (3) |

1. "Elementary" (five tries or fewer): Normal now has six tries, so nearly every crack earns it. Three or fewer would mean something again.
2. "Trailblazer" says "within 60 s" but needs the full speed points, which Normal now pays only up to 40 s: a 50 s finish is refused.
   The fix changes a line of `practice-goals-check`, so it waits for Joe's yes (below).
3. No cue exists for a bay opening, taking a cargo or docking at an open bay (Spacewalk), or for a bridge lifting (Mahjong). Reported,
   not added: the sound files are being wired in on `claude/sound-wiring-dec27`.
4. "Perfect push" on a 200 now earned by every gate clean and par time. True of a good run, but not what the 200 is for.
5. "Good eye" (leave five balls outside the zone alone) is met by not swinging at all. It needs a second condition.
6. "Tile rush" asks for a Hard clear within 75 s, which is now the whole clock. Hard challenges are not live yet.

## How each item was checked

- **How to play and guide:** each line of today's help, the levels line, the intro lines, the score line and the desktop key row was read
  against the dealt stamp's own code and constants, at all four levels. Claims that vary by deal were counted over real deals (Roofbound's
  clear walls over 200 courses; Trail's squares, Lookout's spaces and Integer Pyramid's spare stones from the level tables).
- **Intro demo:** each game's recording in `scripts/fixtures/staged-demos/` was compared with today's stamp and its captions read
  against the rule; `staged-demos-check` replays all 22 through the server.
- **Practice challenge:** each goal's words were read against its condition and the new clock and scoring; Spacewalk's was run on 48 graded
  rounds before and after the fix (before: 24 passed without docking at four open bays and one that did was refused; after: none of either).
- **Tile:** each tile was looked at beside the game's current board.
- **Moment name:** read against what earns 200 on the new stamp.
- **Sound cues:** the watcher code was read for all 22; for the 11 arcade games the newest stored run was replayed through its watcher
  and every cue it fired was listed. Nobody has listened to them on a phone.

## What changed

| Game | Before | After |
|---|---|---|
| Ascend | All the numbers in a lit row slide one place… | In a lit row, every number not yet gold slides one place… |
| Ascend, Hard / Expert | three rows sliding / four rows sliding | three or four rows sliding / four or five rows sliding |
| Ascend, Easy | explains an arrow Easy does not draw | line left out |
| Three Cups | Each heat is faster, with more swaps, and more cups join. | The heats build: more swaps, more cups and, from Normal up, faster swaps. |
| Three Cups, reveal | same shuffles for everyone; rounds right | same heats for everyone; heats right |
| Ballpark | fractions, percentages, powers and roots | fractions, percentages and, from Normal up, powers and roots |
| Ballpark, counts and keys | 13 placed; numbers left to place; no key for the names | 13 marked; marks left to make; 1–4 pick a name |
| Integer Pyramid | Go back and forth; the tray dot; Not every stone in a tray is used | From Normal up, go back and forth; Expert has one tray, so no dot; From Normal up, some stones are spare |
| Lookout | lights letters no word uses, and sets a space in the message | lights letters no word uses. Some set a space in the message too. |
| Blueprint | Enter: check; "2 · 2 missed" on the reveal | Enter: check or done; "2" (a check costs nothing now) |
| Turntable | ← → turn; "1 pinion" | ← → hold to look, let go to turn; "1 small" |
| Trail | Expert's size not given; "19 / 26 tiles correct" on every grid | Expert 6 × 6; the grid's own total (18, 19, 27 or 28) |
| Roofbound | Easy leaves two walls clear at every gate | …at about a third of the gates; higher levels nearly always leave one |
| Roofbound, results | 40 clean gates read as "30 clean gates"; a crash captioned SAVED! with a success sweep | the true count; CRASH, and the crash sound alone ("Hard passages" on the box stays: Joe signed it) |
| Swerve | hold the red button to fire | Tap the blue button for the Lance. |
| The Storm | Lasting pays half, the gold the other half; "On a computer" twice | Lasting pays up to 90, gold up to 90, and taking no hits 20 more; once |
| Breaker | a charged ball's double; without losing a ball | charged ones more than double; without losing a life |
| Spacewalk | "Express delivery" judged by crossRev 18's rule; moment "No-stop crossing"; a new-hazard alert where nothing new arrives | the open bays docked at; "Every bay on time"; no alert on a cargo run |
| Downhill | the target time | the course's par time |
| Home Run | Chase one and it pops up for an out. | Chase one, and if you hit it fair it pops up for an out. |
| Rainbow Bridge | you can't draw through a bird; two anchors to bridge on the first level; a medal with ten studs; the still showed "Level 1 / 10" | birds stop the coin, not your ink; the first bridge marked for you; six studs; a frame of today's board |
| Mahjong Solitaire | The other leaves you short of pairs; stored summary "24 of 36 pairs, Shuffles 0" | …fewer pairs to choose from; the deal's own pairs and "Bridges lifted" (new rounds only) |

New tile and poster photographs: Ascend, Codebreaker, Lookout, Mahjong Solitaire, Swerve and The Reactor.

## Intro demos

**None needs recording again.** All 22 were recorded on the new stamps in the four pull requests, and nothing here changes a demo's round or
digest. They are not live until Joe saves them, after the merge and deploy, from `brain-blitz-duel`:

1. `git checkout main && git pull --ff-only`
2. `bash scripts/save-demos-local.sh ~/joulz-demos.env staged` (a dry run; it ends "All scripts passed (dry run)")
3. `bash scripts/save-demos-local.sh ~/joulz-demos.env --save staged` (type SAVE; it ends "All scripts passed (save)")

## Waiting for Joe: Trailblazer

`src/lib/duel/practiceChallenges.data.ts`

- Old: `ch("trail", "Trailblazer", "Finish the path within 60 s.", "C", "speed", false, speed(40, 60)),`
- New: `ch("trail", "Trailblazer", "Finish the path within 40 s.", "C", "speed", false, speed(40, 40)),`

`scripts/practice-goals-check.ts`, the existing check line that must change with it

- Old: `trail: { speed: NUMBER_STANDARD.trail.speed, fullByS: NUMBER_STANDARD.trail.fullByS, bonus: NUMBER_STANDARD.trail.bonus },`
- New: `trail: { speed: NUMBER_STANDARD.trail.speed, fullByS: TRAIL_TURNS_LEVELS.normal.fullByS, bonus: NUMBER_STANDARD.trail.bonus },`

## Checks

Run on this branch with the batch merged in (f5cc514be).

- **Pass** (85, plus the type check): arcade-fx-check, arcade-phone-notes-check, ascend-agreed-check, ascend-discs-check, blueprint-check, blueprint-checked-check, blueprint-kept-check, box-figures-check, brand-copy-check, breaker-standard-check, breaker16-check, cards-check, cards-board-check, cards-levels-check, category-pool-check, codebreaker-probes-check, cross18-check, cross19-check, cups-check, curling-check, depth-ascend-check, depth-wordsearch-check, design-lint-check, desktop-buttons-check, desktop-geometry-check, downhill-check, feel-callout-levels-check, flip-cave-check, flip-levels-check, flip-pairs-check, flip-rev11-check, game-catalogue-check, game-controls-check, game-guide-check, game-identity-check, game-page-poster-check, help-scroll-check, homerun-innings-check, ink-anchor-check, ink-flex-check, intro-category-line-check, intro-demo-check, intro-score-text-check, level-clocks-check, lookout-play-check, mahjong-bridges-check, mahjong-two-check, no-side-effect-imports-check, number-ballpark-bulls-check, number-pyramid-check, number-pyramid-partial-check, offline-art-check, partial-credit-check, pipeline-auto-check, practice-challenge-fit-check, practice-goals-check, push-walk-check, puzzles-a-check, reactor3-check, retro-summary-check, reveal-palette-check, reveal-score-check, round-end-check, round-max-check, shared-box-check, small-text-check, sound-manifest-check, sound-moments-check, sound-nov-2026-check, sound-retheme-check, sound-review-fixes-check, speed-levels-check, staged-demos-check, storm-three-check, strategy-intro-replay-check, swerve-auto-check, tile-frame-check, tile-scenes-check, trail-check, trail-excursion-check, turntable-gears-check, turntable-trains-check, turntable-turns-check, wordsearch-check, wordsearch-levels-check. arcade-fx-check ran in its six parts. cards-levels-check failed first, on a generated file I had edited by hand; its source was changed and it passed again.
- **Fail, the same on the untouched batch** (4):
  - practice-challenges-check: Sudoku's and Exact's speed goals (2 of 2,744).
  - cards-levels-order-check: Summit's Expert is not clearly below Hard.
  - deal-identity-check: 16 rooms differ from `main`.
  - moments-intro-check: one of The Reactor's intro chips drops its word at 375×667 when squeezed.
- `game-guide.ts`, `tile-scenes.ts` (tiles and posters) and `reveal-palette.ts` were run; `practice-stamps.ts --check` says the stamps are current.
- The full suite was not run. Nothing was tried on a phone.
