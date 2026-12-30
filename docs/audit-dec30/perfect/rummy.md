# 04 · Rummy Rush

## Before changing it

Joe called this one “a little rubbish.” The [direction page](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md) has no agreed card yet. My [brief](../../design/game-briefs-dec30/rummy.md) puts three open cards on the table in place of a blind draw. That conflicts with the [agreed game](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/rummy.md) in which the same hidden stock and one open pile are available to each rival. Keep those, automatic grouping, seven cards and the turn par. The stamp at the top of that older record describes revision 1. The dealt game here is revision 2.

In a 24-seed run per level starting at 10000 (`rummy-bands.ts --rev=2 --seeds=24`), Normal good and great bots both made 200 at the median, taking 38.1 and 28.8 seconds. The lower quartiles were 190 and 195. The hidden draw can reward the wrong discard and a quicker read earns nothing once under par. Keep this for the card. No scoring, level, input or rules change here.

The [green table](https://github.com/Joefed98/brain-blitz-duel/tree/5ded1134/docs/design/mockups-dec-2026/cards-board/round-8/rummy) fills the space at both widths. The gold edge groups the right cards without a label. The [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md) ask for the slide, flip and landing. The [signed finish](https://github.com/Joefed98/brain-blitz-duel/tree/848dd895/docs/design/mockups-dec-2026/finishes/cards-board/rummy) turns the loose cards over on a loss. In the painter the turn is disabled without a live view, so a seek to the end can leave the very same cards face up. Keep the last frame in a replay. In the separate answer detail players still need to inspect which cards they held.

A 390 × 844 Practice start took 6,064 ms to mount, with a 917 ms unchanged wait. Two DOM targets including the menu, two words and a number covered 1.03%. Mean frame interval 18.54 ms, p95 16.8. The hand needs little space beyond its three rows. The answer is a different story.

- At 300 px the turn strip gives each of 24 turns 10.58 px. Below 12 px it silently stops drawing the discards. The source dot at 13 px from the bottom touches an 11 px number. A set name shrinks to 10 px. For two three-card groups and one loose card the leftover caption reserves more space than is left at the right edge.
- Keep the faces, separate the source and number and give a long history room to scroll within its own width. Fit labels above the groups and the leftover count under the hand. Test narrow widths, long hands and late assets.
- The chunk requests 194,184 bytes of old felt and card images for a table painted in code. The answer draws up to three times and guesses that art will be ready after 400 ms. Load those files for old pictures only and repaint when the assets are ready.
- S and D choose the draw on a keyboard. There is no key for choosing the discard. A full keyboard scheme needs the controls card. Check touch and mouse against the visible card edges here.

The first off-screen rendering test used actual answer strings. On Easy seed 0 the clock caught a drawn eighth card after turn 22. The settled replay did not match the live finish, and the picture placed “1 PTS LEFT” up to x = 308.24 at a width of 300. On Normal seed 37, 25 turns, the last digit went to 301.97. Neither strip drew a single card. In the win on Normal seed 0, 11 turns, the saved frame matched and every discard drew. Keep both those good behaviours. At 390 × 844 the 5.35 s Practice clip showed three valid turns from six touches with no rejected draw or discard.

## What changed on revision 2

[Answer details](sheets/rummy-answer.webp) · [Saved loss and live loss](sheets/rummy-loss.webp) · [Practice at the three sizes](sheets/rummy.webp)

On a loss I now keep the turned backs in the saved scene. Read the loss sheet left to right as the earlier replay, revised replay and live hold on Easy seed 0. The loose ace stays down and the two runs stay lit. An eighth card drawn but never discarded still does not count. I compared the settled frames using fresh Chromium canvases on the two wins and two losses. Exact matches rose from two to four, and drawing changed no state. The answer detail still shows the ace dimmed so a player can see which card cost the hand.

The first picture has two 300 px answers with the old versions above the revised ones. The new strip moves sideways under a fixed-width window, with only the visible turns painted. A full card now stands above each gold bar and its source dot sits clear of the number. The history is keyboard scrollable with a text alternative for each turn. Each end fits whole cards. The face and points total have separate places, so the last word stays legible. Group and turn type went from 11 px or smaller to 13 px. The signed table and its controls stay the same.

| Replayed hand | Before | After |
|---|---|---|
| Easy 0, 300 px | 0/22 discards, last caption extends 8.24 px past edge | 22/22, no caption overflow |
| Normal 37, 300 px | 0/25 discards, final digit 1.97 px past edge | 25/25, no label overflow |
| Normal 0, 340 px | 11/11 discards but dots touch numbers | 11/11, distinct rows |
| Easy 0, 264 px | Caption extends 43.24 px past edge | 22/22, no label overflow |
| Normal 37, 624 px | 25/25 discards, 11 px numbers | 25/25, 13 px numbers |
| Revision 1, Normal 0, 300 px | Two legacy images requested at chunk load | 7/7 turns, both earlier images repaint on arrival |

Those comparisons mounted the run picture in isolation against the compiled app styles. The signed component now requests neither of the earlier images. There were two requests before. The file sizes sum to 194,184 bytes before transfer headers and browser caching. Other games can load them separately. I delayed the two requests 850 ms to check the revision 1 redraw, and saw no extra delayed redraw of the signed hand. I left the tile, guide and demo on the same table.

## Controls, sound and timing

There are two valid draws at the opening of these Normal hands. The stock opens eight possible discards. Taking from the pile leaves seven, since the top card cannot go straight back. Those are play choices inside the one canvas. The two DOM targets include the game menu. I drew, discarded and repeated using the pile and stock in local Chromium. On desktop I used S, D and the mouse. The script deliberately waited between actions for the landing, so the time of its first discard would overstate the wait for control.

Shuffle, draw, discard, meld, invalid, out and buzzer have library cues. The meld borrows Summit’s peak and going out borrows Free Cell’s win. The signature, finish, win, loss and box have no dedicated file. A quick fan and the soft run of cards turning face down would fit the two held finishes.
Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 6422 → 6549 | 6230 → 6270 | 504 → 955 | 2 → 2 | 2/1 → 2/1 | 1.36 → 1.57 | 27.55 → 42.62 | 33.4 → 133.3 |
| 390 × 844 | 5132 → 10448 | 4747 → 10148 | 524 → 4054 | 2 → 2 | 2/1 → 2/1 | 1.03 → 1.03 | 52.36 → 24.43 | 200 → 50 |
| 1440 × 900 | 6583 → 5365 | 5973 → 5032 | 468 → 883 | 2 → 2 | 55/6 → 55/6 | 6.24 → 7.13 | 29 → 81.91 | 66.7 → 249.9 |

All three runs before and all three after accepted the six game inputs and completed three turns with zero rejections. The p95s vary with local software rendering and competing checks. In particular the short layout and desktop were slower, while the 390 start spent four seconds on the shared “Making a puzzle” view. This change removes unused requests from the Rummy component. It does not solve the common Practice wait. I will follow that through the app. No physical device measurements.

| Level | Good / great medians before | After | Gap before → after | Out rates after, good / great |
|---|---:|---:|---:|---:|
| Easy | 200 / 200 | 200 / 200 | 0 → 0 | 100% / 100% |
| Normal | 200 / 200 | 200 / 200 | 0 → 0 | 100% / 100% |
| Hard | 185 / 190 | 185 / 190 | 5 → 5 | 88% / 96% |
| Expert | 200 / 200 | 200 / 200 | 0 → 0 | 63% / 83% |

The second 24-seed run reproduced the whole first report, including the lower quartiles and the time figures. The Expert median on that small sample hides more failures than Hard. The larger ordering check separately compares 200 deals per level and skill.

## Checks

- PASS `rummy-check` (6,670 assertions), `rummy-par-check` (3,585, including the revision 1 digest and every one of the 800 revision 2 deals replayed to 200), `card-table-foot-check`, `arcade-self-replay-check 40` (320 runs, both revisions at all four levels), `staged-demos-check rummy` (52 assertions), `arcade-standard-check rummy` (140 + 60, 12 perfect runs).
- PASS `arcade-fx-check` (77/130, 78/130), `design-lint-check`, scoped TypeScript (three changed files), production build, paired saved-frame and picture checks above.
- PASS `arcade-device-bottom-check rummy`, `bottom-clearance-check rummy`, `arcade-play-check rummy` (995 ticks at 32.1 ms). **FAIL** first `arcade-play-check rummy --desktop` (36.9 ms, 18.3 ms limit).

## Follow-up before committing

The desktop failure prompted a check of idle frames. During a stationary draw decision the sim advances the clock. The two rows, piles, par and highlights stay put. The draw call currently repaints the whole felt and deck on every tick. I’ll keep the last pixels only once a live frame has actually drawn past the last possible slide, refusal and group highlight. The HUD, sim, feedback and draft log must continue on every tick. A held card, change of scale, move, reject, new look, end or lost canvas must invalidate the old picture.

### Last build

I kept the settled pixels on the connected play canvas after a fully drawn frame beyond the 460 ms glow. A hand change, press, rejection, next round, table resize, device scale, font load, skin or HUD change forces a new paint. The pending and final frames still draw. There is no second copy of the felt.

I ran the same sequence over 360 ticks before and after, with draws from both places, a discard, a refusal, a change to the desktop HUD and back and a resize. All 58 sampled pictures matched exactly, as did all 360 HUD readings. Both checkpoints were 1413947468 with one completed turn. No draw mutated the input state. Paints fell from 360 to 235, image calls from 4,427 to 2,972. The idle drawing callback averaged 2.59 → 0.032 ms in this isolated sample. These figures exclude the compositor.
Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 6422 → 5364 | 6230 → 4585 | 504 → 516 | 2 → 2 | 2/1 → 2/1 | 1.36 → 1.36 | 27.55 → 21.71 | 33.4 → 33.3 |
| 390 × 844 | 5132 → 13398 | 4747 → 13074 | 524 → 4059 | 2 → 2 | 2/1 → 2/1 | 1.03 → 1.03 | 52.36 → 21.62 | 200 → 33.4 |
| 1440 × 900 | 6583 → 5501 | 5973 → 4976 | 468 → 820 | 2 → 2 | 55/6 → 55/6 | 6.24 → 6.28 | 29 → 52.87 | 66.7 → 133.2 |

The 390 screen spent 4,059 ms on the first “Making a puzzle” message, before the table mounted. The three final samples drew and discarded three times each without a refusal. The timed gap between good and great on Normal is still 9.3 seconds for the same median score. The replay digest, timing and par are unchanged.

- PASS again on the last build with `rummy-check`, `rummy-par-check`, `card-table-foot-check`, `staged-demos-check rummy`, `arcade-standard-check rummy`, `arcade-fx-check` (77/130 and 78/130), `design-lint-check`, scoped TypeScript and the production build. PASS `reveal-score-check` (2,202 stored rows) and unchanged 443 fixtures.
- PASS `arcade-device-bottom-check`, `bottom-clearance-check`, `arcade-play-check rummy` (1,079 ticks, 22.9 ms). **FAIL** `arcade-play-check rummy --desktop` (1,118 ticks, 35.5 ms against 18.3). The callback saving is real, but desktop still misses the frame budget. Check the shared stage and the framed desktop screen on the next lap.

No check lines, stamps or fixtures changed. The open river, keyboard discard selection and par changes all wait for a card.
