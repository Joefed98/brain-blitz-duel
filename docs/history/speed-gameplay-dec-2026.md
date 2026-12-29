# History: the Speed games' agreed gameplay changes (22 Dec 2026)

The rules are the pages in `docs/gameplay/games/`; this is the record of what was built and each stamp. Gameplay only: the
look is a later build. Every older stamp deals, replays and scores as before (`speedPreAgreed` in `DEAL_PINS`, pinned with
`pinSpeedPreAgreed` from `src/lib/duel/speedGameplay.ts`). Trial values are named constants in the file given for each game.

- **Snap `snapRev 2`** (`src/lib/duel/snapLevels.ts`, `standard/snapRules.ts`): four levels (Easy two rules over 40 cards,
  Hard bunched matches and more look-alikes of the rule just left, Expert six blocks of ten that come back to each rule);
  after a change an old-rule look-alike comes within four cards; one scored tap a card, and drumming can no longer hide
  wrong taps behind the bounce rule; full speed at 450 ms on average, held to the share of matches caught; mistakes by rule
  in the reveal; also listed in Cards & Board. snap-agreed-check (every level, 200 on every deal, snapRev 1 against
  `scripts/fixtures/snap-rev1-legacy.json`).
- **True Colours `trueColoursRev 2`** (`TC_AGREED_*` in `src/lib/duel/trueColours.ts`): no streaks and no third-error end; a
  wrong grab or a card that runs out loses that card, marks what it wanted for the 0.6 s lock and turns to the next; 18 of
  20 right finish at 150, up to 1.5 a card for speed, 20 for accuracy less 4 a lost card; unfinished is right less wrong
  against 18; wrong grabs and slow cards recorded apart; pattern cues on the colours; also listed in Cards & Board.
  truecolours-agreed-check (200 on every deal, trueColoursRev 1 against `scripts/fixtures/truecolours-rev1-legacy.json`).
- **Hundred Metres `sprintRev 2`** (`sprintAgreed`, `sprintSlips` in `src/lib/duel/sprint.ts`; numbers in
  `standard/sprintRules.ts` and `sprintLevels.ts`, unchanged): a knocked hurdle starts a fresh beat, so one impact is never
  also a stumble; the ten clean-run points are lost to stumbles and mistimed dips, not mistimed jumps; short of the line
  counts the distance run; a beat cue after a stumble, and the time the dip saved or lost on the photo finish.
  sprint-agreed-check (200 at a steady 170 ms a step, sprintRev 1 against `scripts/fixtures/sprint-rev1-legacy.json`).
- **Ascend `ascendRev 2`** (`ASCEND_AGREED` in `src/lib/duel/standard/attention.ts`, `ASCEND_SHUFFLE_GUARD_MS` in
  `tapLog.ts`): no flow streak; 150 + speed 30 + accuracy 20, 5 off for each wrong tap and nothing else for it; the board
  takes no taps for 0.35 s after a shuffle; unfinished is 130 by the share reached; Expert's intro says Highest to Lowest
  with an example that falls (the rising Normal demo is not shown there). Boards and clocks unchanged. ascend-agreed-check
  (200 on every deal, ascendRev 1 against `scripts/fixtures/ascend-rev1-legacy.json`).
- **Don't Break the Chain `chainDepthRev 5`** (`chainRecovers` and `CHAIN_SNAP_MS` in `src/lib/duel/chain.ts`, points in
  `CHAIN_AGREED`, `standard/attention.ts`): a wrong charm or an expired window restarts the board on screen from its first
  charm; finished boards stay made and the clock runs on. 150 + speed 30 + accuracy 20, 5 off a break (Easy's forgiven tap
  is gone); the snapped chain takes no taps for 0.6 s and the first tap after it is untimed, so one failure is one break;
  unfinished is 130 by the links standing at the end. The preview draws the countdown round the next charm; the reveal
  counts the best chain, wrong charms and windows that ran out. Boards, windows and clocks unchanged. chain-agreed-check
  (200 on every deal, chainDepthRev 4 against `scripts/fixtures/chain-rev4-legacy.json`).
- **Tenfall `tenRev 9`** (`stepStream`, `TD_STREAM_POINTS` in `src/lib/arcade/tenDrop.ts`; `TENFALL_AGREED` in
  `src/lib/levels/speedLevels.ts`; the deal `src/lib/duel/tenDropDeal.server.ts` and its route `tenDropRoute.ts`): one
  run of tiles for the whole 90 s, the same for everyone whatever they have hit; a target banks at once and the next
  starts from 0. No gold tiles and no reset cost; 150 + speed 30 + efficiency 20 (the par to twice the par; an overshoot
  and a Clear count, a refused tile is free); unfinished 130 by the share of targets. A press previews the landing, the
  release applies it, a drag away leaves it; the next three tiles and the next target show under the board, with Clear
  (`TD_INPUT_CLEAR`). ÷3 is Expert's alone; Expert's ×2 falls on
  about a quarter of the tiles, so a strong player within the human limits can finish its eight targets. The deal keeps a seed only when a player who sees the board and the next three
  tiles (1.5 s to read a target, 0.6 s a tap) finishes 5 s inside full speed; that route's tiles are the par, stored with
  the stages. tendrop-agreed-check (200 on every deal, tenRev 8 against `scripts/fixtures/tendrop-rev8-legacy.json`).
- **Bonk `whackRev 8`** (`WHACK_AGREED`, `buildAgreedSchedule`, `stepAgreed`, `whackAgreedScore` in
  `src/lib/arcade/whack.ts`; the deal `src/lib/duel/whackDeal.server.ts`): no diamonds, combo points or Overcharge. The
  next hat colour is counted down for 2 s; from Normal up a gopher can stay up across the switch and is judged by the
  banner at the tap (each pop stores the ticks it can be hit on, 0.6 s at the least). Tapped early, it costs 3 and stays
  up; a second tap within 0.2 s is the same tap. 180 for hits (97 % of the targets, 98 % on Hard and Expert, is all of
  them) + 20 for quickness from the moment a target can be hit (full to 0.4 s, none from 0.6 s, 70 % of every target's
  fills it, a missed one adds none), less 3, 3 and 5. The red hat is a pointed cone. A seed is dealt only when a player
  at 0.33 s to react and 0.2 s between taps scores 200. whack-agreed-check (whackRev 0 to 7 against
  `scripts/fixtures/whack-rev7-legacy.json`).
- **Pull! `clayRev 14`** (`CLAY_AGREED`, `CLAY_AGREED_NORMAL`, `clayAgreedGame`, `clayAgreedScore` in
  `src/lib/arcade/clayShoot.ts`; `PULL_AGREED_LEVELS`; the deal `src/lib/duel/clayDeal.server.ts`): no gold clays, streak,
  pair bonus or Overcharge. Singles, pairs and triples are mixed through the minute, with the next group's size and sides
  shown beside the shells. Each clay's reaction window is fixed when the schedule is built (a single full to 0.5 s, both
  clays of a pair to 0.63 s from the later launch, a triple's third to 0.5 s, nothing 0.4 s after that) and nothing the
  player does moves it. 150 for the share of clays hit + 30 for the mean reaction credit over every clay + 20 for accuracy
  (4 off a wasted shot or a pull on an empty gun, 8 off a bird, never below 0). A seed is dealt only when a player at
  0.33 s to react and 0.2 s between shots scores 200 whichever clay of each pair is shot first. Some singles are followed
  too soon to reload, so reloading after every single costs the best players points. clayshoot-agreed-check (clayRev 0 to
  13 against `scripts/fixtures/clayshoot-rev13-legacy.json`).
- **Pull! `clayRev 15`** (24 Dec 2026, looks build; `CLAY_REV_BODY`, `CLAY_BODY`, `clayIsAgreed` in `src/lib/arcade/clayShoot.ts`):
  clayRev 14 with bigger bodies, so the drawn clays and gulls can be nearer the signed pictures' and still be exactly what a
  shot is judged against. A clay's radius goes from 30 to 32 px and a gull's half width and height from 15 x 9 to 39 x 23. What
  is measured from a clay's edge keeps its distance: launched 14 px off the side (12), gone 22 px past it (20), a Hard pair kept
  144 px apart in height (140). Counts, speeds, times, parts and levels are clayRev 14's. The gull's size moves a player's
  average by 2 points at the most; each pixel on a clay's radius is worth about 2 to a weaker one, which is why the clays stop
  at 32 (33 gave up to 9 points, 36 up to 19). The stored state carries `body` on this stamp only. clayshoot-body-check
  (clayRev 14 against `scripts/fixtures/clayshoot-rev14-legacy.json`, 200 on every deal in both orders, the drawn edge within
  2 px of the judged one). Deal pin `clayPreBody` deals clayRev 14.
