# Round Trip · sixth in the fixed ten

## Findings before the change

- In the [39-game sweep](performance.md), Play took 4,168 ms at 390 × 844 and 4,262 ms at 1440 × 900. The shared changes brought those down to 3,433 and 3,570 ms. Desktop still had a 490 ms start gap and 29.7 ms between live frames. In the separate `countdown-frames-check`, the 375 × 667 map took 2,288 ms to replace the still image. It appeared just 83 ms before GO.
- I instrumented the land canvas in Chromium. Every launch painted 378 × 681 first, then replaced it with the measured landscape. The first pass alone made 1,397 drawing calls for fills, strokes, image operations, clips and shading. The four final canvases were 363 × 503, 378 × 680, 612 × 744 and 738 × 917. At 390 wide, even a one-pixel difference cost the full first painting.
- A move of the pen renders the route again. The town drawings already use memoisation, but the signs, crossings and distance labels can be recalculated as the pointer moves between towns. The same thing happens on an idle clock update. Only the rubber band, target and price need to react while the route stays put.
- The instructions say to draw. A tap without moving does not join a town. This is deliberate. The real-time test must drag the pen through towns to measure a change to the route. In a separate Normal desktop test I dragged through the best loop, undid the close, closed it again and finished. The server and Practice both gave 200.
- Undo and Clear sometimes missed the next tap after a fast drag. I logged each enabled button's pointer and touch events. On the shared build, 20/20 taps reached the button, but only 15 changed the route. All 10 following a four-step drag worked. Five of the 10 following a one-step drag received both down and up without a click, two at 390 and three at 375. This happened on the real browser clock as well as in the controlled-clock test. These are emulated touches.
- On a closed Normal route, all 22 map labels came in below 13 px at both small sizes. The signs are 12 px and the badge text also scales with the houses. The signs and numbers need to stay legible over a dense loop.

## Plan

Wait for the first layout measurement before drawing the live landscape. Keep it in the same paint as the stage. Reuse the parts of the map a pen move cannot change. Check touch delivery on the existing dock, including a cancelled drag and the warning before a closed route changes. Measure label sizes and collisions across levels. Keep every town, toll, hit radius, gesture, button, hotkey and replay rule. Use the same renderer in the demo and reveal.

### Touch diagnosis

The first CSS trial with `touch-action: none` reached 20/20. On a build with that style in place, four of another 40 taps on enabled buttons still did nothing. I will drop that rule. Instead I will use the touch release for a stationary tap on an enabled button, cancel its compatibility click and send that same button one click immediately. A drag, a cancelled press, simultaneous touches or a release off the button must not trigger this shortcut. Leave the native mouse, keyboard and accessible click paths alone.

## Repair

The layout effect now measures the empty frame before its first paint. Only then does the stage draw the fields and towns. The route and price signs update when the route changes. The target ring also updates when the pen approaches a different town. The free end of the line and the live quote still follow every pointer move.

A stationary single touch on a dock button now cancels the browser's later compatibility click and sends one click on release. The original handlers still decide what Undo, Clear and Finish do. Movement, cancellation and a release outside the button all disarm the shortcut. This is local to Round Trip. No action, hit radius, replay format, stamp, deal or scoring change.

Prices and town numbers now use 13 px text. Two-digit numbers get a wider circle. The dusk animation uses the same sizes and positions. The toll and the legend also use 13 px. The example and tile use the same map as play.

### Checks of the repair

- **Pass** · 60 taps after drawing, 30 per emulated touch size. These included 30 one-step drags. All started with an enabled control and one leg on the map. Each sent exactly one click and left zero legs. The ten delays and drag combinations used before were repeated three times per size.
- **Pass** · Chromium played all four levels with both emulated touch and a desktop mouse and keyboard. Each run picked up a town ten pixels off-centre at the drawing scale, undid a leg, cleared a partial route, made the full loop, warned on the first Undo, reopened it on the second, closed it again and used Finish. Practice and server grading each returned 200 in all eight runs.
- **Pass** · Over 770 frames, the original and new map markup matched using the same updated sign and badge art, excluding label sizes. All 329 projected town positions matched. This included open and closed loops, the active pen, the best route and detours.
- **Pass** · Full `roundtrip-check` (6,647), `roundtrip-agreed-check` (2,987), `roundtrip-200-check` (6,012, including 300 room deals per level graded at 200) and `logic-agreed-b-legacy-check` (16 old Round Trip deals and 256 grades matched).
- **Fail, then pass** · Targeted TypeScript found two errors passing optional fields to the new drawing components. I supplied their existing defaults of false and null explicitly. All three source files then passed.
- **Pass** · Additional button checks covered a disabled Undo and Finish, cancellation, two simultaneous touches on the controls, release off the button, mouse clicks, keyboard activation and a direct accessible click. There were no extra legs or actions.
- **Pass on the first sample** · In 16 closed loops, four difficulties at 375 × 667, 390 × 844, 1280 × 720 and 1440 × 900, the number of map labels under 13 px fell from 380/380 to 0/380. No text boxes collided, ran outside the map or exceeded the width of a sign. I also inspected the Expert 375 screenshot.

### A second look at crowded labels

A wider geometry probe used 24 server seeds per difficulty. It drew the solution and a second loop in town ID order at those four sizes. On the 363 × 503 map, 18 pairs of signs on optimal routes overlapped. Forty-two signs could cover a town digit, including 11 new risks from the larger type. These are conservative bounding boxes, not a pixel count. At desktop size, two crossing legs could still put prices over each other. The two original checks above used a smaller set of layouts.

Keep the new type sizes. Keep every town and its touch radius fixed. First try the price at the midpoint of the leg, then slide it along that leg, then use a short leader on a crowded leg. Reserve space for later town numbers too, so a new stop cannot shift the price of an earlier leg. Calculate this once per route change and give the finish the very same layout.

The first spacing pass still had two crowded Hard maps against the left edge. Reserving circles for the badges instead of squares made better use of that space. If direct placement fails, the nearest clear space gets a short line to the middle of the leg. The second pass cleared the prices but could still cover the free ferry. In 125 Expert solutions at 375 wide, for example, 22 prices overlapped the ferry and two town numbers were at risk under the toll. The final pass reserves those two markers first, moving them clear of the badges when needed.

- **Pass** · 125 seeds per difficulty including the original 24, 500 deals drawn at four board sizes in two orders (solution and town ID order). I checked 47,000 price placements. None overlapped another price, a numbered badge, the toll or the ferry. None ran outside the map. Every earlier price stayed put as the route grew. 760 prices needed a post, the longest 54 px. These are geometry checks on those deals.
- **Pass** · 770 markup comparisons on seven board sizes from example through desktop. Every route, projected town and displayed leg price matched the previous version with sign positions and label type sizes excluded. There were 329 comparisons of town positions. The cards and the drawing logic use the same route data as before.

### Launch and movement during development

- In the instrumented browser the number of live landscape paints went from two to one at 375, 390, 1440 and 1920 wide. That removed 1,397 measured operations per opening. All four final canvas dimensions above matched. There was no change to the three-second start or any scoring clock.
- The first version with larger labels and working touch releases was mixed. Its quick 390 result was 3,471 / 204 / 17.1 / 48 ms and desktop was 3,636 / 317 / 34.5 / 181 ms (Play, longest start frame, mean live frame, input). The desktop input result in particular was poor. In two pairs with a real seven-town drag, the mean frame improved from 20.5 to 19.2 ms at 390 and from 19.0 to 17.8 ms on desktop. The first press took longer, 51.3 to 103.0 ms and 34.0 to 48.5 ms. All eight runs recorded seven legs. Those results precede the final price and marker layout.

### End of the round

Four first attempts at the result box timed out looking for Continue. The controlled clock stopped after 6.7 seconds with the score still counting through 192. I waited for the live button and the final score. Normal and Expert then passed with emulated touch and with desktop controls. All four screens ended at 200, Continue led to the two routes and the last legend label cleared the edge by 7.8 px. The first two labels cleared the next line by 18.7 and 19.2 px. I inspected the 375-wide warning, box and comparison. Only the test driver changed for this check. The button, box timings and shared comparison frame are unchanged.

### Final source and rule checks

- **Pass** · Targeted TypeScript, `design-lint-check`, `desktop-buttons-check`, `game-controls-check`, `puzzle-surface-check`, `logic-demos-check` and `logic-polish-check`. The surface check reported the existing router warnings and covers markup. The browser geometry checks below cover actual layout.
- **Pass** · The final placement code passed the eight solves, the replay and legacy checks named above and the cancellation tests again. No changed guide or demo steps. The example, tile and in-game map all render through `RoundTripMap`. The [brief](../../design/game-briefs-dec30/roundtrip.md) and [game page](../../gameplay/games/roundtrip.md) describe the signs.
- **Pass** · The 16 closed-route text checks on the final layout again counted 380 labels at 13 px or larger, with zero overlaps or clipped text on the measured loops. Stage and arena rectangles matched on all 16 level/viewport combinations. The earlier multilevel capture lacked four sets of visual bounds, so I checked the full Normal measurements separately. All eight canvas and SVG rectangles, the button targets and the four trays matched at 375, 390, 1280 and 1440.
- **Pass** · Re-exported the tile, poster and palette. `tile-scenes-check` (1,860), `game-page-poster-check` and `reveal-palette-check` (1,168) passed. `desktop-layout-check --part=108/119` passed at 1440 × 900. `countdown-frames-check --only=roundtrip` passed all 18 checks at the two sizes, observed 168 frames, saw a board in both counts and no longer reported the still coming off during a stall.
- **Pass** · `countdown-preview-check --only=roundtrip` (15). Another 60/60 button trials on the final build each sent one click and cleared the only leg. Thirty followed a one-step drag. The median interval from the first delivered button event to the click was 1 ms, range 0–6 ms. This excludes queueing before dispatch and the time to show the next frame.

### One more input pass

The layout above still caused extra work on every press. Its quick test was 4,394 / 853 / 19.5 / 86 ms at 390 and 4,048 / 553 / 41.0 / 111 ms on desktop. The shared build also varied substantially during the paired runs. One desktop opening took 6,938 ms there, with a live mean of 82.7 ms. I investigated the extra work separately.

In the instrumented 1440 × 900 run with the new pen and the first larger labels, the key hint observer ran six times during the three stationary presses and took 78 ms in total. Adding and removing the needle, star and price triggers the same observer as adding a new button. Keep the drawing in the SVG and hide its inactive parts. Limit each pen update to the map so the dock and wood surround do not update just because a finger moved. Compare the observer, measured bounds, visible markup, event log and timing again.

On that intermediate build the two pairs of seven-town drags returned every leg. Against shared launch work alone, desktop frames were 18.8 → 19.4 ms and the first press was 59.4 → 22.6 ms. At 390 they were 24.5 → 18.0 ms and 440.2 → 55.2 ms. One of the two earlier 390 presses took 826 ms. That large difference does not establish the typical gain.

I kept the resting and moving pen mounted for the open loop and moved the pointer position into the live map. The stage still handles every sample, town join, undo, clear and submission. This changes where the drawing updates. It leaves the pen offset, reach, price and order of events intact.

- **Pass** · A second instrumented three-press run showed 12 insertions/removals of SVG groups → 0 on both sizes. On desktop the key-label observer ran 6 → 0 times and calls to read bounds fell from 63 to 36. At 390 there were 65 → 59 reads. The centring observer still reacted to the changing price. Live fields were still painted once at each size. These counters came from a separate instrumented run, outside the timings.
- **Pass** · Repeated the named source, replay and rule checks after isolating the pen. All 770 visible route drawings and all prices matched, excluding intentional layout changes and ignoring hidden pen nodes. The eight controls runs still returned 200. The Expert result still counted to 200 and led to both routes with the same 7.8 px right margin on the legend. The two button safety runs passed, and all four sets of board, button and stage dimensions matched. The intro and tile show closed loops and have no live pen.
- **Pass** · The final pen build passed `desktop-layout-check` on Round Trip again, `countdown-frames-check` (18/18 checks, 242 frames at the two sizes) and `countdown-preview-check` (15/15).
- **Pass with one late click** · Repeated 40 fast and ordinary release trials after the pen change. Every press led to exactly one click and zero legs. Median event-to-click time was 1 ms. One took 272 ms in a 390 run that also contained browser tasks of 786 and 858 ms. The other 39 took at most 14 ms. This is browser evidence, not a device latency guarantee.
## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 4168 → 3433 → 3687 | 513 → 308 → 335 | 29.7 → 20.5 → 17.5 | 66 → 54 → 32 |
| 1440 × 900 | 4262 → 3570 → 4021 | 353 → 490 → 782 | 27.9 → 29.7 → 20.6 | 46 → 46 → 12 |

## Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3735→3362 | 373→185 | 21.4→18.6 | 95→40 | 7525→4205 | 2795→1890 |
| 1440 × 900 | 4474→4005 | 743→541 | 46.0→58.8 | 49→38 | 9570→7940 | 4620→4860 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 22.8→20.4 | 33.4→25.1 | 86.9→45.8 | 3341→2990 | 1808→1697 | 760→620 |
| 1440 × 900 | 22.5→18.7 | 50.0→33.3 | 64.5→20.0 | 3756→2744 | 1991→1378 | 772→595 |

The timed gesture was one continuous drag from home through seven other towns. All eight runs recorded seven changes to the leg count and ended on seven legs. The stage did not go blank. The quick presses are single touches or clicks, so they move the pen without drawing a leg.

The short runs were uneven. The first desktop Play went 241 ms faster than the original but the longest gap grew from 353 to 782 ms. That gap came immediately after Play, well before the live map appeared. In the two desktop pairs with the shared build, startup improved, but mean frame time during the quick presses deteriorated. One new run averaged 85.9 ms and one previous run 63.5 ms. Both sizes were faster than the shared build during the drawing task. That included desktop main-thread work, down from 3,756 to 2,744 ms.

### Additional comparisons with the original sweep

I ran 4 alternating pairs per size against the first 39-game build. Each cell is the median in milliseconds. CPU counts Chromium process time across cores, so it can exceed wall time.

| Viewport | Play | Start max | Frame | Input | CPU to first move | CPU in play |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3897→3446 | 351→212 | 18.2→19.8 | 60→30 | 7555→6375 | 1925→2670 |
| 1440 × 900 | 3883→3606 | 313→389 | 20.2→23.4 | 40→12 | 7115→6625 | 2695→2860 |

The extra pairs show a smaller desktop startup penalty than the quick run. The median worst gap was 76 ms longer, though median Play was 277 ms faster. At 390, Play was 451 ms faster and the worst gap was 139 ms shorter. Presses were quicker at both sizes, but the live frame means were worse than the original build by 1.6 and 3.2 ms in these short samples. The slowest frame at 390 was 401 ms. It delayed the second press in that run until 1,196 ms into play. The 30 ms input figure only measures from dispatch.

For actual moves I also compared 4 pairs at each size with the original build. Medians in milliseconds.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 4087→3716 | 18.4→17.9 | 25.1→25.0 | 91.0→51.4 | 2714→2377 | 1532→1289 | 591→515 |
| 1440 × 900 | 4464→3494 | 21.2→21.3 | 33.4→33.4 | 34.9→27.3 | 3421→2989 | 1746→1529 | 680→641 |

All 16 drags drew all seven legs. No run went blank or lost the initial press. On desktop the average frame while drawing was within 0.1 ms of the original with the same P95. I would call it level in this comparison. Both sizes did less main-thread work and showed the first response sooner. The changes remove a repeated landscape paint and repair a missed Undo or Clear without changing the town sequence or any score calculation. The timings do not establish a faster frame on every run.
