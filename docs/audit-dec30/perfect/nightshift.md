# 29 · Night Shift

## Findings before edits

[Joe](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md), the [heist concept](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/nightshift.md) and [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md) agree on tapping a tile to walk there. His specific instruction is to leave it alone. My [brief](../../design/game-briefs-dec30/nightshift.md) suggested adding a waypoint and stopping on a safe cell. Both would change how a player plans a route. No card, so leave both out. Keep the dotted path, the cyan rim and the distinction between warm lit tiles and the hatched warning. I compared the [two small views](https://github.com/Joefed98/brain-blitz-duel/tree/1848f257/docs/design/mockups-dec-2026/claude/action/nightshift/review-fix) and [three finish strips and boxes](https://github.com/Joefed98/brain-blitz-duel/tree/a706edcb/docs/design/mockups-dec-2026/finishes/action/nightshift/final-look).

- Local Practice at 390 × 844 took 5,407 ms from Play to the first live tick. The longest unchanged wait was 408 ms. Two DOM targets and two words, 43.16 ms between frames on average with p95 of 183.4. Four taps produced four tile destinations. The 375 × 667 sample averaged 52.72 ms. These are busy Chromium samples, with other checks in progress.
- On Normal’s first 16 deals, `nightshift-bands --rev=2` showed good / great medians of 180 / 200. The two kits cleared 94% / 100% and averaged 1.8 / 0.4 detections. Rushing straight at the gold had a median of 1. There is a real choice in waiting for the beam to pass. Nothing here calls for a scoring or difficulty change.
- The proved route on Normal 1348097395 escaped in 752 ticks for 200. Stopping with the second bar scored 55 on time. Being seen on the last floor then running out of time scored 100. One tap straight at the gold scored 1. All four server replays agreed, and their answer pictures already matched the held picture after direct load, a seek and while another ending was active.
- In the escape, drawing each tick made 4,811 linear gradients and began 44,024 paths. Each cone constructs the same gradient twice. The light mask is stable for eight ticks at a time, yet the renderer calls the sight rules on every draw, even for the area below the stage. The dotted line also repeats the route search while moving within a tile. I’ll reuse only the rule results with identical inputs, skip drawing light wholly outside the picture and compare the result while turning, taking gold, redirecting and seeking. The lens, walk, camera, doors and visible beam edges still need to move each frame.

## After · heist 2

Reuse a cone’s gradient for both passes. Remember the sight map for this floor, patrol beat, mode and difficulty, and the dotted path only while start, target and pickups still agree. The path can change at the instant a bar is taken. I tried trimming unseen drawing too. It changed a few edge pixels by one colour step in eight samples, so I took it out.

The final comparison drew 2,085 positions per size, including mid-walk turns, collecting gold and scrubbing backwards. **1,107/1,107** sampled frames at 375 × 599, 390 × 776 and 445 × 832 matched exactly, with zero changed states. Per size, guard lookups fell from 32,866 to 13,093, sight checks from 9,348 to 1,321 and route searches from 38 to 5. The 752-tick escape made 2,542 gradients instead of 4,811, same 44,024 paths and 83 surfaces. Mean drawing time in that run fell from 5.10 to 2.84 ms, p95 17 → 12.6. All 33 sampled play and finish pictures matched, including a fresh answer and one drawn after seeking or beside a different result.

### Practice with taps, clicks and desktop keys
Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 6266 → 4946 | 5924 → 4433 | 772 → 248 | 2 → 2 | 2/1 → 2/1 | 1.13 → 1.13 | 52.72 → 22.02 | 183.4 → 33.4 |
| 390 × 844 | 5407 → 5027 | 4996 → 4899 | 408 → 325 | 2 → 2 | 2/1 → 2/1 | 0.86 → 0.86 | 43.16 → 17.85 | 183.4 → 33.3 |
| 1440 × 900 | 13047 → 5959 | 10721 → 4593 | 3186 → 391 | 2 → 2 | 42/1 → 42/1 | 4.63 → 4.63 | 258.2 → 38.43 | 1016.5 → 133.3 |


I saw four target events at each size. No clips or script errors. The 16-deal Normal results stayed at 180 and 200, a 20-point gap. No changes to paths in the game, guards, timing, lights, scoring, intro, guide or tile. Recorded cues cover steps, pickup, unlock, detection, changing floors, clear and buzzer. Dedicated signature, finish, win, loss and box slots remain empty.

### Checks

- PASS `nightshift-heist-check` (82, including intentional desync), `nightshift-check` (120), `action-controls-check`, `action-demos-check`, `action-hero-check`, `action-redesign-check`, `action-gameplay-legacy-check`, `arcade-self-replay-check 40` (8 keys), `staged-demos-check`, `arcade-standard-check`, `arcade-fx-check` parts 73 and 74 of 130, scoped TypeScript.
- PASS `reveal-score-check` (2,202 stored rows), `design-lint-check`, `arcade-device-bottom-check`, `bottom-clearance-check`, `arcade-play-check nightshift` at 23.3 ms.
- FAIL `arcade-play-check nightshift --desktop` at 56.4 ms, limit 18.3. These are local Chromium measurements on a shared runner.
