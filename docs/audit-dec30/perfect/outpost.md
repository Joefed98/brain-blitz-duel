# 06 · Outpost

## Before changing it

Joe wants upgrades and says the waves come too quickly. I fetched [his direction](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md) again before starting. No agreed card. The [agreed game](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/outpost.md) explicitly keeps tapping a lit tower to cast, holding it from wave two for a permanent path, choosing four overlaps and earning up to 120 + 40 + 40. Its header records revision 1. The Crossing with six paths is now live on revision 2. The other three maps are a later stage of the proposal. The [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md) call for a clear socket choice and for the player to see tracking, travel and impact.

My [brief](../../design/game-briefs-dec30/outpost.md) would change that rhythm with planning windows, a separate special, slower waves and elite calls. That conflicts with the present continuous defence and its scored overlaps. I’ll leave all those decisions for the card. I would start with the existing six paths. Even when the bubble is open, the price is in the accessible name alone. A greyed choice looks unavailable for no reason.

- I stepped the first 12 Normal candidate seeds from the crossing trials with the two adaptive players. Immediate specials scored 195.42 on average with ten perfect runs. Timed specials scored 197.83 with eleven. A 2.42 point advantage on these maps. They are trial deals and the separate proof check covers the dealt lists.
- The [signed tower view](https://github.com/Joefed98/brain-blitz-duel/tree/bdc07050/docs/design/mockups-dec-2026/strategy/review-fix/outpost) keeps the hearts on the crystal, permanent paths over the held tower and all three purchase prices at the foot. The [finish and box](https://github.com/Joefed98/brain-blitz-duel/tree/ad3de3ef/docs/design/mockups-dec-2026/finishes/strategy/outpost) keep the same crossing, lit routes or a burnt road. I compared the renderers at the end of the Normal demo deal 1169913287. On the 200 win at tick 6,071 the answer puts the crystal back and erases the gold roads. In the idle loss at tick 1,870 the defeated army is suddenly marching again. Neither matched the final scene at 375 or 390. Keep the held art. The small replay should still fill the same small field without growing a HUD on the final tick.
- At 390 × 844 the first local Practice sample took 5,779 ms to mount, 400 ms unchanged, mean 48.07 ms between frames and p95 150 ms. Four DOM words and five numbers, including the start cue. Two DOM targets, the menu and canvas. On Normal the canvas contains seven separate sockets. The head row draws the counts at 13 px on 390 and 12.59 on 375, dropping to 10 on a 320 px field. Verify the two-digit counts against the pictures and the right edge as well.
- I mounted the tray at six widths with three upgrade pairs and two coin balances. No overflow in 432 element measurements. The 64 × 52 choices fit the names but hide the price. Loading the fourteen art files repainted the three tower icons 45 times, because all three listen to every file. The river also rebuilds its banks per frame, the finish smooths the same roads again for every draw and a fifth field size evicts all four cached grounds at once. Reuse the geometry and repaint only the matching icon.

I’ll check the visible price against the signed bubble, the six names and the gap left around the selection. No change to what a press does, when the next group sets off, the waves, points or sim.

## What changed on revision 2

[Practice at three sizes](sheets/outpost.webp) · [Upgrading a tower](sheets/outpost-upgrade.webp) · [Defended and breached](sheets/outpost-reveal.webp)

The two choices now share a visible coin and price. Arc or Lance costs 80, Glacier or Shatter 90, Cluster or Skyburst 100. The bubble reserves space at both edges. The price has no hit area and neither choice shrinks. The detail sheet shows the same 100-coin pair before and after. No overflow across 468 element measurements. The two 64 × 52 choices appear at the same places with and without enough money. In Practice I built the first tower, sent the second wave, held the tower and chose Lance on all three layouts before and after. That included mouse with 1, Space and 2 on desktop and emulated touch on both narrow layouts. The server-facing path index was 1 each time.

- Forecast counts keep at least 12 px. A two-digit count borrows space from the forecast icon only. At 320, 375 and 390 px wide the sampled fonts were 12, 12.59 and 13 px.
- Loading the fourteen art files now causes six icon paints including mounting, down from 45. Only the matching tower listens. The icon pixels were identical. The river keeps one set of banks, the eight road entries keep their smoothed points and a fifth field size evicts only the oldest of four grounds.
- Winning keeps the lit crossing. Losing keeps the burnt road. In the finish sheet the upper row is before. For the same two endings at 375 and 390, fresh answer and held canvases went from 0/4 to 4/4 matches. The two compact answer sizes also matched both endings without an extra HUD. Checksums stayed 3666130321 and 1073046437 with no state mutation. On a separate test that cleared and reused the live comparison canvas, the 390 loss varied by at most two channel values out of 255 across 1,442 pixels. Repeating with fresh canvases matched exactly.
- All 24 trials repeated with identical ticks, placements, scores and checksums. Mean immediate / timed specials 195.42 / 197.83 → 195.42 / 197.83. Mean paired gap +2.42 → +2.42. All six upgrades, the timing of the hold, wave pace and prices are unchanged. The guide, demo and tile still apply.

### The same sequence in Practice
Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 5971 → 7396 | 5322 → 6922 | 567 → 1060 | 3 → 3 | 3/5 → 3/5 | 2.13 → 2.13 | 21.49 → 34.99 | 50 → 50 |
| 390 × 844 | 5653 → 4961 | 4757 → 4658 | 430 → 352 | 3 → 3 | 3/5 → 3/5 | 1.72 → 1.61 | 33 → 20.92 | 83.3 → 33.4 |
| 1440 × 900 | 6987 → 6493 | 6196 → 5585 | 394 → 355 | 3 → 3 | 46/11 → 46/11 | 6.84 → 6.67 | 48.29 → 42.82 | 116.7 → 116.7 |


The three enabled targets at the sampled instant are the menu, the field and Send early. The field contains seven sockets. The held choice opens two more targets. The 375 sample was slower and the 390 sample faster with other checks in progress. The table measures the same steps on separately dealt runs. No phone measurement.

Build, upgrade, bolt, mortar, ready, pop, chain, freeze, barrage, heart and fall have sound triggers. Both a wave and an early send use a horn. The upgrade does not distinguish the paths by ear. Fall uses a fallback. Signature, finish, win, loss and box still lack dedicated files.

### Checks

- PASS `outpost-check` (older revision, 48 seeds per level, every path), `three-outpost-check`, `strategy-visual-check`, `strategy-bounds-check`, `strategy-intro-replay-check`, `strategy-demos-check`, `strategy-historical-demos-check`, `reveal-score-check` (2,202 rows), scoped type check and the direct checks above.
- PASS `arcade-device-bottom-check outpost`, `bottom-clearance-check outpost` and `arcade-play-check outpost` (1,027 ticks, 18.4 ms mean).
- FAIL `arcade-play-check outpost --desktop` on frame time (34.7 ms, limit 18.3). Keep it open for the second pass.
- PASS `outpost-crossing-check` with the full set (2,248 checks, 480 of 480 witnesses replayed to exactly 200), `arcade-self-replay-check` (40 runs on each of four entries), `staged-demos-check outpost`, `arcade-standard-check outpost` (702), `design-lint-check` and `arcade-fx-check` (parts 129 and 130 of 130).
