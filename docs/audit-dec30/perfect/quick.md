# The same start test on 24 games

## Baseline before shared changes

Production build [e7f235eeb](https://github.com/Joefed98/brain-blitz-duel/commit/e7f235eeb82db6af24ebf6cba592df626ce9f799). This includes the Bonk work already in the working tree when the scope changed. The screen itself changed no puzzle. The 24 playable Word, Number and Speed games are the intersection of the catalogue, registry and display-name map. The three Practice-only games count. The compact results are in [quick-before.csv](quick-before.csv).

All times in ms. Each pair reads **390 × 844 touch / 1440 × 900 mouse** unless the heading says mean / p95. Play ends on the first frame with the stage open to input. The last two columns run from the pointer timestamp to event delivery and to the next animation callback. † stays for play review.

| Game | Play touch / desktop | Longest start frame | Frame at 390 mean / p95 | Desktop mean / p95 | Input p95 | Next frame p95 |
|---|---:|---:|---:|---:|---:|---:|
| Interlock | 6,621 / 6,372 | 1,337.3 / 1,196.1 | 25 / 50.4 | 21.8 / 32.1 | 46.4 / 17.2 | 56 / 19.2 |
| Lookout | 5,361 / 6,186 | 591.7 / 848.8 | 28.3 / 78.7 | 20.5 / 50.9 | 20 / 8.7 | 85.3 / 113.6 |
| True Colours † | 5,401 / 5,633 | 832.4 / 843.3 | 22.7 / 79.8 | 24.8 / 65.9 | 48.3 / 15.2 | 68.8 / 340.4 |
| Don’t Break the Chain † | 4,128 / 6,689 | 427 / 752.5 | 30.4 / 98.7 | 25.2 / 50.4 | 126.1 / 23.7 | 165.5 / 100 |
| Counterweight | 5,171 / 5,578 | 800.6 / 800.5 | 20.8 / 30.6 | 22.4 / 51.6 | 121.5 / 55.5 | 127.7 / 63.4 |
| Nucleus | 6,061 / 4,598 | 893.5 / 340.8 | 21 / 29.3 | 19.7 / 41.1 | 410.4 / 29.3 | 417.2 / 39.9 |
| Kakuro | 4,789 / 5,552 | 654.5 / 818.2 | 21.3 / 34.8 | 20.7 / 51.4 | 147.2 / 25.3 | 152.4 / 76.8 |
| Strikeout | 6,126 / 4,100 | 555.3 / 224.7 | 21.5 / 33.6 | 17.9 / 29.4 | 38.1 / 6.1 | 469.7 / 22.1 |
| Checkout | 5,390 / 4,786 | 427.9 / 541.1 | 23.7 / 54 | 20.4 / 46.8 | 45.7 / 8.1 | 93.1 / 50.3 |
| Pull! | 4,948 / 5,184 | 580.9 / 691.5 | 18.3 / 33.4 | 21.6 / 45.6 | 69.1 / 5.6 | 93 / 24.3 |
| Ballpark | 4,536 / 5,255 | 526.9 / 520 | 21.5 / 38.6 | 20.4 / 30.8 | 180 / 70.5 | 211.2 / 99.3 |
| Swapword | 4,323 / 5,452 | 446.7 / 408 | 20.8 / 32.1 | 26.1 / 86 | 45.7 / 108.5 | 98.5 / 197.5 |
| Forage | 4,546 / 4,998 | 349.5 / 519.2 | 26.1 / 91.9 | 19.4 / 39.2 | 24 / 9.2 | 34.3 / 32.1 |
| Who Blows First | 4,978 / 4,414 | 629.9 / 448.1 | 20.6 / 34.7 | 24.7 / 107.6 | 135.8 / 9.9 | 151.7 / 60.9 |
| Snap | 4,265 / 5,087 | 443.1 / 462.5 | 17.2 / 21.4 | 38.5 / 141.5 | 21.5 / 25 | 34.3 / 77.6 |
| Hundred Metres † | 4,819 / 4,382 | 516.1 / 453.5 | 21.7 / 40 | 24.5 / 66.9 | 402.2 / 15 | 423.5 / 137.7 |
| Integer Pyramid | 5,102 / 3,875 | 646.5 / 324.9 | 19.4 / 26.2 | 21.6 / 51.2 | 21 / 9.4 | 32.7 / 36.9 |
| Roundabout | 4,141 / 4,733 | 444.2 / 284.9 | 20.8 / 43.5 | 19.1 / 31.7 | 167.6 / 4.1 | 198.8 / 15.6 |
| Tenfall | 4,227 / 4,594 | 469.9 / 383.9 | 20.6 / 30.6 | 37.2 / 126.6 | 46.7 / 62.8 | 61.1 / 79 |
| Bonk | 4,406 / 4,401 | 352.5 / 285.9 | 23.2 / 27 | 21.8 / 33.2 | 657.5 / 8.5 | 695.3 / 238 |
| Ascend | 4,479 / 3,931 | 405.5 / 243.4 | 25 / 46.1 | 18 / 22.7 | 160.4 / 3.7 | 171.7 / 24.5 |
| Fragile | 4,711 / 3,674 | 761.7 / 101.1 | 17.9 / 24.9 | 20.2 / 40.5 | 48.5 / 2.6 | 53.4 / 28.4 |
| Word Thief | 3,856 / 4,330 | 331.1 / 400.7 | 18.2 / 22.5 | 22.6 / 63.4 | 47.9 / 72.2 | 62.3 / 89.6 |
| Exact | 4,082 / 3,951 | 424.7 / 245.6 | 17 / 26.7 | 18 / 26.9 | 39 / 4.7 | 53.7 / 23 |

Across 48 starts the median Play time was **4,759.2 ms**, with 744.4 ms on a loading picture, 3,669.2 ms on the countdown and 164.7 ms holding it over the opening stage. These are separate medians. The longest sampled blank was 0 ms. 288 of 288 contacts reached a game stage.

The browser requested the shared answer bundle before the stage opened on **48/48** starts. There were 378 JavaScript and 194.5 MP3 requests at the median, with 10.9 MB transferred across all resource types. The median browser main-thread cost was 2,973 CPU ms from Play to the open stage.

## Reading the order

Games are ordered by mean Play wait over the two sizes, longest first. Equal waits use the longer starting frame. The comparison includes all three games kept for play review. They are outside individual tuning. Repeat the screen after the common work to identify the ten slowest remaining games. Keep that order fixed during the individual work.

## What this measures

One clean Chromium context per game and size on the local production server. No service workers, one backing pixel per CSS pixel, Normal Practice, 450 ms on the game page after fonts load. The server supplies a fresh deal. The same code observes frames on both sizes. A browser at a touch viewport is an emulation. No physical phone testing.

Play is the game's page click until the first animation callback showing a stage with no start hold. This includes loading and the common three-second countdown. It excludes waiting to recognise a target or see a particular signal. The longest opening frame includes the first gap after the click. Blank means an observed frame without recognised content or text. A frozen picture can still have content.

For the next 2.4 seconds the driver attempts six contacts, spread over the arena or the stage if the game has no separate arena. Input reports the 95th percentile of event delivery delay, the largest of six here. The last column includes the wait to the next frame. That is a scheduling measurement. A delivered event does not establish that a target was legal, a word was accepted, or pixels reached a display.

This quick screen identifies slow starts. Small differences on a shared machine can be noise. Targeted checks use paired builds and repeatable deals. A later, longer trace is needed to rule out moving a stall further into play.

## Reproduce

Run `bun scripts/room-playthrough/stage.ts --build --app=5378 --gate=54378 --state=/tmp/quick-stage.json` on the indicated checkout with a disposable local database. Use the audit driver from this branch against it. The order was shuffled once with seed 41030 and then held fixed.

```sh
bun scripts/audit/perfect/performance.ts target chain whack truecolours sprint wordthief wordsearch tendrop tilegrid wordhunt snap balance strikeout swapword numhunt numline letterwheel clayshoot kakuro numpyramid fragile blowfirst checkout wordsmith --ports=5378 --runs=1 --widths=390,1440 --work --all-stages --out=/tmp/quick-before --ms=2400 --taps=6
```
