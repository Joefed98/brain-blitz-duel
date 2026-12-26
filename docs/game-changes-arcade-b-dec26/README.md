# Game changes, Arcade B (26 December 2026)

Five arcade games that were good but ran long, or buried their best decision. Each has one change on a new stamp. Rounds already
dealt keep their old stamp and score exactly as before; the deal pin `arcadePreB` deals all five old stamps again.

This is for the batch **after** the current one. Joe plays all five on his phone before anything merges.

| Game | Stamp | Round before | Round after | The 200 |
| --- | --- | --- | --- | --- |
| [Curl Champ](curling.md) | `curlRev` 8 | 120 s of your own, up to about 140 s in all | 70 s of your own, about 80 s in all | Stones 120 + Final house 80 |
| [Downhill](downhill.md) | `downhillRev` 4 | 120 s clock, average bot 103 s | 75 s clock, average bot 63 s | Course 100 + Clean gates 60 + Time 40 |
| [Home Run](homerun.md) | `homerunRev` 10 | 40 to 117 s, ended by three outs | always 80 s: three innings of 25 s | Runs 110 + Hits and walks 45 + Outs left 45 |
| [Rainbow Bridge](inkbridge.md) | `inkRev` 20 | 120 s, ten levels | 75 s, six levels | Coins potted 120 + Ink efficiency 48 + Completion speed 32 |
| [Mahjong Solitaire](mahjong.md) | `mahjongRev` 7 | 120 s (Expert 110 s), 56 to 88 tiles | 75 s, 48 tiles | Pairs 144 + Speed 56 |

Every existing check line that changed, old and new, is in [check-lines.md](check-lines.md).

## For Joe to decide

1. **Home Run: a ball outside the box that is hit fair now pops up for an out.** This goes past the critic's row. Without it,
   swinging at everything was the best way to play (bots on Normal: 175 for swinging at everything, 136 for leaving balls alone).
   With it, 111 and 142.
2. **Mahjong: is 75 s enough?** The "great" bot clears 95 / 80 / 55 / 52 % of stacks from Easy to Expert, and the "good" bot almost
   never does. If a clear feels out of reach, try 85 to 90 s first.
3. **Rainbow Bridge: is 75 s enough above Easy?** The average bot pots 5.0 / 3.6 / 3.0 / 2.8 of the six coins from Easy to Expert. If
   the last level feels out of reach, try 85 s first. One pixel in a line can also decide a pot: simulated fingers redrawing a
   proved line pot it about 9 times in 12 on Normal (about 7 in 12 on `inkRev` 19).

A clock changed after rooms have dealt a stamp needs a new stamp, so these are best settled before the merge.

## Where this differs from the critic's row

- **Curl Champ:** the start slide stays (the row asked for fixed starts), because Joe asked to keep the game as it is.
- **Downhill:** a missed gate loses its points and still adds 2 s, because rooms place finishers by the adjusted time.
- **Rainbow Bridge:** three of the six questions are different, a moving pot is a step up on the harder levels instead of a
  question of its own, and every proved line must also pot when a finger draws it unevenly.
- **Mahjong:** both bridges' gold-capped pairs lie outside both bridges, so either can go first and choosing is the decision.

## After the deploy

The five intro demos are recorded here as files. Joe saves them on the live site by the steps in
`docs/build-dec-2026/intro-guide/SAVE.md`.

## Checks (all run locally on the merged branch)

**Pass (118):** arcade-b-check, arcade-b-legacy-check, arcade-batch5-check, arcade-device-bottom-check, arcade-fx-check, arcade-help-bands-check, arcade-play-check, arcade-review-fixes-check, arcade-room-identity-check, arcade-self-replay-check, arcade-standard-check, arcade-tuning-c-check, bottom-clearance-check, brain-profile-check, card-table-foot-check, cards-board-check, cards-board-overhaul-check, cards-board-stamps-check, cards-check, cards-demos-check, cards-levels-check, category-pool-check, ci-shards-check, clock-display-check, comebacks2-legacy-check, curling-check, curling-levels-check, curling-overhaul-check, curling-v5-check, d6-cards-levels-check, d6-normal-stamps-check, d6-sports-levels-check, d6-strategy-levels-check, design-lint-check, desktop-buttons-check, downhill-check, downhill-looks-check, event-ticker-check, game-catalogue-check, game-guide-check, haptics-check, home-run-top-bins-demos-check, homerun-check, homerun-innings-check, homerun-v7-check, homerun-v8-check, homerun-v9-check, hud-bands-check, ink-anchor-check, ink-flex-check, ink-levels-check, ink-live-bottom-check, ink-live-check, ink-v11-check, ink-v13-check, ink-v14-check, ink-x200-check, intro-score-text-check, joulz-finale-check, level-clocks-check, mahjong-bridges-check, mahjong-two-check, moments-group4-check, moments-intro-check, no-clock-grade-check, no-clock-server-check, no-overcharge-check, no-side-effect-imports-check, no-wrap-check, offline-art-check, overcharge-o4-check, practice-bests-check, practice-challenge-fit-check, practice-challenge-numbers, practice-goals-check, practice-stamps --check, practice-switch-check, presentation-geometry-check, replay-check, reveal-score-check, room-moment-timings-check, room-practice-parity-check, round-end-check, round-max-check, score-bug-check, score-chips-fit-check, score-row-check, scoring-targets-check, server-task-check, six-game-scoring-check, skins-check, skyline-overhaul-check, small-text-check, sound-manifest-check, sports-2-controls-legacy-check, sports-controls-check, sports-controls-legacy-check, sports-demos-check, sports-gameplay-check, sports-gameplay-legacy-check, sports-overhaul-fx-check, sports-six-legacy-check, staged-demos-check, strategy-bounds-check, strategy-demos-check, strategy-historical-demos-check, strategy-intro-replay-check, strategy-redesign-check, strategy-visual-check, tap-mapping-check, theme-check, three-curling-captain-check, three-curling-check, three-downhill-check, three-sports-check, three-tilt-check, vertigo-tilt-check, voice-cues-check. `tsc` also passes.

`arcade-b-check` ran at full depth, over every deal at every level. The new checks (`arcade-b-check`, `arcade-b-legacy-check`, `mahjong-two-check`, `ink-anchor-check`) each passed 10 runs in a row. `no-wrap-check` and `theme-check` ran on these games' screens only, and `arcade-play-check`, `arcade-device-bottom-check`, `bottom-clearance-check`, `score-chips-fit-check` and `moments-intro-check` on these five games only.

**Fail, and the same on the batch branch without this change (8):**

| Check | What fails |
| --- | --- |
| deal-identity-check | one whole-room comparison |
| room-settings-check | the comparison with how older rooms were dealt |
| practice-challenges-check | one line each for Sudoku and Target |
| score-row-other-check | the three games with more than four score parts |
| strategy-overhaul-check | one line about Coral Pop's help |
| cards-levels-order-check | TriPeaks: Expert is not clearly harder than Hard |
| cards-offline-stamps-check | a card game's stamp is 8 where the check expects 7 |
| arcade-lowend-check | nothing judged: its Tilt page never loaded on this machine, here or on the batch |

**Timeout:** none.

**Not run:** the whole of `theme-check` and `no-wrap-check`, `safe-area-screens-check`, `welcome-check` and the event ticker's room and frame checks. The full suite is Joe's, on his laptop. Nothing was tried on a phone.
