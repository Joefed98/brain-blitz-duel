# Joulz pace, fourth lap

[Standard](pace-standard.md) · [Original](pace-measurements.md) · [Second lap](pace-lap-two.md) · [Third lap](pace-lap-three.md)

The units below are milliseconds. Local production builds ran on Linux Chromium 156.0.8078.79, headless, GPU disabled, touch emulation at 390×844 and 375×667 with DPR 1, 2× CPU slowdown, 80 ms network latency, 1,250,000 B/s down and 250,000 B/s up. Local Node, disposable Postgres, test accounts and a local realtime service. No live service or phone. Service workers were blocked except in the offline test.

## Practice after a dropped connection

**PASS** on the unchanged offline-practice-check.ts part 3/3 with trace in the offline-scores production build. Three reported failures became zero (13 assertions passed, 575 seconds). The route was fetching the game before the retry UI existed. Removing that speculative import leaves the mounted game loader in charge of both tries. A missing chunk can now lead to Try again inside Practice. This part did not run a complete game catalogue.

## First content and play

The baseline already has the early Practice fix. The last build includes the batch through afbf00edeb, including the new puzzle levels. These are observations across revisions, not controlled estimates of each individual change. A cold row reports three first contentful paints with the HTTP cache cleared, then the median time to dismissal of the opening. A pass requires all three first paints within 1,000. Dismissal and input readiness are separate from first content. /rated is Ranked.

Game rows give mean / p95 frame interval (number of intervals). Pass uses the existing mean limit, including the stricter limits for Orbit and Tilt. 16.7 remains the goal. Six seconds of animation frames starting 250 ms into play. The five active games use Practice in the same order at both widths. Stampede and Top Bins were retired from Practice. Their samples use the last archived runs in scripts/fixtures/replay-runs.json in a local room, one browser at a time, after launch and the board appeared. The old deals were installed only on the disposable stage. No synthetic frame clock or faster simulation.

| Screen or game | Limit | 390 before | 390 first fix | 390 final | 375 before | 375 first fix | 375 final |
|---|---|---|---|---|---|---|---|
| Cold /daily | ≤1000 | 860/780/768 PASS · 4881 | 860/804/1088 FAIL · 4814 | 1264/808/668 FAIL · 4119 | 1168/1184/1144 FAIL · 4431 | 1276/1064/1008 FAIL · 5031 | 796/820/1284 FAIL · 4174 |
| Cold /shop | ≤1000 | 764/592/660 PASS · 3282 | 908/720/808 PASS · 3250 | 572/456/624 PASS · 2946 | 656/616/556 PASS · 3182 | 592/520/544 PASS · 3109 | 592/604/584 PASS · 2931 |
| Cold /rated | ≤1000 | 1092/780/608 FAIL · 2807 | 1432/828/1476 FAIL · 3828 | 816/600/668 PASS · 3021 | 1532/652/1256 FAIL · 3489 | 672/1068/2572 FAIL · 3188 | 1720/628/872 FAIL · 2879 |
| Cold / | ≤1000 | 716/640/672 PASS · 3782 | 884/888/872 PASS · 5136 | 1648/520/508 FAIL · 3901 | 580/764/604 PASS · 4160 | 604/592/860 PASS · 4518 | 756/524/656 PASS · 3789 |
| Stampede | ≤33.4 | 210.1/300 (28) FAIL | 90.9/200 (64) FAIL | 72.2/167 (81) FAIL | 142.3/267 (41) FAIL | 92.2/150 (64) FAIL | 117.3/183 (51) FAIL |
| Orbit | ≤29.65 | 48.6/78 (119) FAIL | 94.7/198 (61) FAIL | 47.7/92 (123) FAIL | 45/97 (135) FAIL | 51.3/94 (115) FAIL | 53.6/125 (112) FAIL |
| Apex | ≤33.4 | 75/154 (74) FAIL | 50.5/132 (109) FAIL | 36.1/54 (153) FAIL | 59.4/100 (94) FAIL | 70/176 (79) FAIL | 50.6/95 (111) FAIL |
| Vertigo | ≤33.4 | 89.4/185 (67) FAIL | 73.1/139 (82) FAIL | 62.1/162 (96) FAIL | 77.8/119 (77) FAIL | 58.8/109 (102) FAIL | 39.8/70 (151) FAIL |
| Tilt | ≤29.05 | 19.2/27 (312) PASS | 20.9/47 (285) PASS | 19.7/31 (304) PASS | 17.3/20 (346) PASS | 20.5/45 (293) PASS | 17.5/21 (342) PASS |
| Top Bins | ≤33.4 | 194.4/333 (30) FAIL | 68.8/150 (86) FAIL | 29.3/50 (205) PASS | 620/1050 (10) FAIL | 48.1/117 (124) FAIL | 48.5/133 (121) FAIL |
| The Storm | ≤33.4 | 22.9/40 (262) PASS | 22.3/43 (269) PASS | 23.1/57 (258) PASS | 20/31 (300) PASS | 26.7/75 (232) PASS | 19.5/32 (308) PASS |

### What changed

The first fix reduced the inline dial's copy of tokens to the ones the dial references, still taken from the design sheet. The head before the Daily body fell from 119,951 to 99,941 bytes. The opaque opening suppresses layout behind it until the app sheet applies. The next pass gave speculative route modules, fonts and styles low fetch priority so they compete less with the document. All six Shop opens in this set passed. The worst Daily opens still missed at both widths. At 375 Ranked reached 1,720 with only 57 to first byte. At 390 the 1,648 Home sample already spent 694 waiting for its first byte. These samples do not prove a single cause. The next startup change worth testing is a separately streamed first frame with fewer route dependencies in the head. Watch input readiness alongside paint.

The first renderer changes reduce decorative drawing after sustained misses on the same canvas. Stampede skips distant litter, haze, rocks and flags. Orbit, Apex, Vertigo and The Storm use their lighter drawing passes earlier. Software 3D can fall back during play. The next pass selects the flat view before downloading and compiling heavy scenes for CPU-only WebGL on Orbit, Apex, Vertigo and Top Bins. Hardware WebGL and explicit full-quality requests keep the normal path. A further pass lowers the backing resolution of sustained slow Stampede and Top Bins canvases and uses cheaper interpolation on Top Bins. Renderer-only work adapted from codex/frame-rate-jan2 includes 0bdda4e4b7, a5fc850c9b, 790ae998bf and 8bf66e9f6b. Simulation and score code are unchanged.


### Further rendering trial

Same frame sampler and budgets. The trial applied a smaller buffer more widely, changed Orbit lighting and moved the Apex slow-frame test. Only the two archived games retain the resolution change. The 390 improvement for Stampede came with a 375 regression against the previous build. The other five keep their previous code, whose samples are above. No single six-second run isolates the effects of competing CPU load.

| Game | Previous 390 | Trial 390 | Previous 375 | Trial 375 |
|---|---|---|---|---|
| Stampede | 142.3/233 (39) FAIL | 72.2/167 (81) FAIL | 100.9/183 (56) FAIL | 117.3/183 (51) FAIL |
| Orbit | 47.7/92 (123) FAIL | 77.6/193 (77) FAIL | 53.6/125 (112) FAIL | 48.2/114 (120) FAIL |
| Apex | 36.1/54 (153) FAIL | 34.7/68 (162) FAIL | 50.6/95 (111) FAIL | 54.3/112 (99) FAIL |
| Vertigo | 62.1/162 (96) FAIL | 44.6/72 (133) FAIL | 39.8/70 (151) FAIL | 58/95 (103) FAIL |
| Tilt | 19.7/31 (304) PASS | 20.5/32 (293) PASS | 17.5/21 (342) PASS | 18.8/26 (321) PASS |
| Top Bins | 39.2/67 (150) FAIL | 29.3/50 (205) PASS | 124.3/200 (48) FAIL | 48.5/133 (121) FAIL |
| The Storm | 23.1/57 (258) PASS | 29.4/84 (205) PASS | 19.5/32 (308) PASS | 19.2/27 (312) PASS |

### Final cold repeat

Three additional opens per route and width on the production build with Ranked recovery, after the other checks finished. Same marker and 1,000 ms maximum across all three. Values after the dot are median dismissal times. The earlier runs remain in the main table. Shop passed six more times. Daily missed five times and Ranked missed all three at 390. The 2,076 Daily sample waited 977 for its first byte, but the 1,136 Daily and 1,332 Ranked samples waited only 46 and 48. The Daily document still had 90,114 characters of inline CSS before the body, including TV and replay rules. Isolate those styles and profile parsing and hydration before claiming the remaining delay is network time.

| Screen | 390 | 375 |
|---|---|---|
| /daily | 2076/1116/1136 FAIL · 4148 | 1396/1012/724 FAIL · 4211 |
| /shop | 548/532/540 PASS · 3026 | 492/504/472 PASS · 2807 |
| /rated | 1424/1096/1332 FAIL · 3375 | 908/864/772 PASS · 2775 |
| / | 1048/556/596 FAIL · 3629 | 540/556/556 PASS · 3692 |

## What the new clock delivered

Thirty independent deals, ten of each size. All 30 overall boards passed. Twenty-four answers passed, five were short and one never registered a readable frame. All six missed answer observations reached the two-second limit without a receipt from the observed browser. Timings from the server are insufficient to call these passes.

| Seats | Answer minimum | Answer passes | Overall minimum | Overall passes |
|---|---|---|---|---|
| 2 | 6,685 FAIL | 8/10 | 8,761 PASS | 10/10 |
| 4 | 1,734 FAIL | 8/10 | 8,677 PASS | 10/10 |
| 8 | No observed frame in one deal, shortest observed 7,032 FAIL | 8/10 | 8,833 PASS | 10/10 |

The server received all seats' acknowledgements in 12/30 answer windows and 30/30 overall windows. In the other 18 answer windows the shared deadline was the cap. Twelve of those answers still passed. Reading time was measured until the switch, so the displayed times include any time readable before the common start and any delay delivering the next phase. The cap bounds the scheduling delay only.


## Reading in new rooms

The old fixed arrival allowance gave shortest automatic answer times of 6,850 / 7,150 and overall times of 11,370 / 10,790 in the third-lap tour. In the shorter board observations a player had used Continue. No player used Continue in the fourth-lap runs.

New casual starts carry pace:2 alongside the compatibility markers. The page is prepared under the finish and box once released. The client checks the visible page, the end of the hand or lead change, document visibility and the absence of a waiting placeholder, then acknowledges on a frame. The server checks the participant, round, phase and start stamp. Concurrent updates compare the prior receipt set before writing. There is one receipt token in the room's existing settings array, replaced for the next page and cleared on a new deal. There are no schema or historical data changes.

Everyone uses the same server start. The last active seat's acknowledgement fixes the delay, including a 200 ms delivery allowance within the two-second cap. If any receipt is absent the common start defaults to the cap. A phone that is still stalled at that point can miss content. No local extension can move the lanes or keep the other players waiting. With push down, a visible client checks the public room row across the boundary instead of waiting for the eight-second full reconnect poll. Previous schedules and the existing Continue rules stand.

### Paired diagnostic before the lighting change

Two throttled browser contexts on the same four-core machine. Remaining seats were scripted through the real local server functions. The first five completed deals also overlapped TypeScript checking. Two additional deals timed out waiting for launch in the lobby (8 seats deal 2 and 4 seats deal 4, FAIL). I stopped this diagnostic to investigate the late answer. The unstarted remainder is excluded. Both pages were sampled independently on animation frames. All reading columns require at least 8,000. A cap is a missing or late receipt or a full 2,000 ms delay.


### 2 seats

| Deal | Game | Answer 390 | Answer 375 | Overall 390 | Overall 375 | Answer wait | Overall wait |
|---|---|---|---|---|---|---|---|
| 1 | numpyramid | 8077 PASS | 7287 FAIL | 9322 PASS | 9217 PASS | 2000 cap | 853 |
| 2 | numline | 7902 FAIL | 8247 PASS | 9171 PASS | 9577 PASS | 2000 cap | 1493 |
| 3 | target | 8528 PASS | 9336 PASS | 9721 PASS | 9342 PASS | 2000 cap | 861 |
| 4 | kakuro | 9041 PASS | 7820 FAIL | 8869 PASS | 8984 PASS | 2000 cap | 710 |
| 5 | balance | 8578 PASS | 8727 PASS | 8893 PASS | 9156 PASS | 2000 cap | 1216 |
| Minimum | 5 | 7902 FAIL | 7287 FAIL | 8869 PASS | 8984 PASS | | |

### 4 seats

| Deal | Game | Answer 390 | Answer 375 | Overall 390 | Overall 375 | Answer wait | Overall wait |
|---|---|---|---|---|---|---|---|
| 1 | checkout | 8638 PASS | 8081 PASS | 9900 PASS | 9993 PASS | 2000 cap | 1930 |
| 2 | numpyramid | 6878 FAIL | 7253 FAIL | 9099 PASS | 9083 PASS | 2000 cap | 807 |
| 3 | numpyramid | 8746 PASS | 9491 PASS | 9737 PASS | 9461 PASS | 2000 cap | 1129 |
| Minimum | 3 | 6878 FAIL | 7253 FAIL | 9099 PASS | 9083 PASS | | |

### 8 seats

| Deal | Game | Answer 390 | Answer 375 | Overall 390 | Overall 375 | Answer wait | Overall wait |
|---|---|---|---|---|---|---|---|
| 1 | balance | 7011 FAIL | 6506 FAIL | 10121 PASS | 9940 PASS | 2000 cap | 1317 |
| 3 | balance | 7676 FAIL | 6553 FAIL | 9322 PASS | 9324 PASS | 2000 cap | 1200 |
| 4 | target | 10345 PASS | 9444 PASS | 9795 PASS | 9633 PASS | 2000 cap | 1703 |
| Minimum | 3 | 7011 FAIL | 6506 FAIL | 9322 PASS | 9324 PASS | | |

## Final room measurements

The local renderer identifies itself as software WebGL. Compiling the full-screen light shaders on that path competes with drawing the page during the blackout. This build uses the existing flat backdrop there, retaining the foreground, clock and moving mask. One throttled client per deal, alternating widths. The other seats use the same server functions for submissions and send their readiness at the planned boundary. This measures one browser per room. It cannot establish what every phone saw or isolate the lighting change from the reduction in host load.

Run with ONE_SCREEN=1 and scripts/room-playthrough/reading-tour.ts on the disposable production stage. Each fresh room starts in the lobby. The fixture moves directly to play in the first round of a four-round Numbers deal. After the game is mounted it submits through the server, then samples actual frames until the next title. No clock jumps. A visible, populated answer is counted only after the hand and box clear, excluding loading, held and lane frames. Overall requires the standings card and no title or moment. Dwell ends on the first frame that no longer meets the condition. Frame sampling has one frame of uncertainty at each boundary. Wait columns are server delays from the nominal start, not network latency.

| Seats | Deal | Width | Game | Answer ≥8000 | Overall ≥8000 | Answer wait | Overall wait |
|---|---|---|---|---|---|---|---|
| 2 | 1 | 390 | checkout | 9480 PASS | 9627 PASS | 1653 | 1118 |
| 2 | 2 | 375 | kakuro | 6685 FAIL | 10091 PASS | 2000 cap | 772 |
| 2 | 3 | 390 | numline | 8688 PASS | 8761 PASS | 1022 | 423 |
| 2 | 4 | 375 | numline | 8890 PASS | 9108 PASS | 1661 | 779 |
| 2 | 5 | 390 | balance | 8918 PASS | 8777 PASS | 2000 cap | 496 |
| 2 | 6 | 375 | checkout | 6969 FAIL | 9178 PASS | 2000 cap | 623 |
| 2 | 7 | 390 | checkout | 8567 PASS | 9168 PASS | 2000 cap | 616 |
| 2 | 8 | 375 | numpyramid | 8867 PASS | 8761 PASS | 2000 cap | 531 |
| 2 | 9 | 390 | target | 9010 PASS | 8871 PASS | 1516 | 505 |
| 2 | 10 | 375 | numline | 9138 PASS | 8829 PASS | 2000 | 494 |
| 2 | Minimum | Both | 10 deals | 6685 FAIL | 8761 PASS | | |
| 4 | 1 | 390 | target | 8621 PASS | 9092 PASS | 2000 | 1027 |
| 4 | 2 | 375 | target | 7186 FAIL | 9472 PASS | 2000 cap | 575 |
| 4 | 3 | 390 | numpyramid | 1734 FAIL | 9153 PASS | 2000 cap | 1090 |
| 4 | 4 | 375 | kakuro | 8835 PASS | 8701 PASS | 1109 | 552 |
| 4 | 5 | 390 | kakuro | 9691 PASS | 8985 PASS | 2000 cap | 593 |
| 4 | 6 | 375 | checkout | 8732 PASS | 9075 PASS | 2000 cap | 875 |
| 4 | 7 | 390 | numline | 8331 PASS | 8937 PASS | 2000 cap | 577 |
| 4 | 8 | 375 | numpyramid | 8783 PASS | 9097 PASS | 2000 cap | 1058 |
| 4 | 9 | 390 | kakuro | 9420 PASS | 8677 PASS | 1780 | 579 |
| 4 | 10 | 375 | numpyramid | 9004 PASS | 8821 PASS | 1328 | 507 |
| 4 | Minimum | Both | 10 deals | 1734 FAIL | 8677 PASS | | |
| 8 | 1 | 390 | target | 8634 PASS | 8891 PASS | 1066 | 1457 |
| 8 | 2 | 375 | checkout | missing FAIL | 9108 PASS | 2000 cap | 711 |
| 8 | 3 | 390 | target | 7032 FAIL | 8925 PASS | 2000 cap | 1451 |
| 8 | 4 | 375 | balance | 8658 PASS | 8982 PASS | 2000 cap | 1076 |
| 8 | 5 | 390 | checkout | 9443 PASS | 9031 PASS | 2000 cap | 930 |
| 8 | 6 | 375 | numline | 8867 PASS | 8833 PASS | 1396 | 717 |
| 8 | 7 | 390 | target | 9343 PASS | 8874 PASS | 2000 cap | 748 |
| 8 | 8 | 375 | numline | 8715 PASS | 9060 PASS | 2000 | 831 |
| 8 | 9 | 390 | balance | 8237 PASS | 8910 PASS | 2000 cap | 742 |
| 8 | 10 | 375 | balance | 8455 PASS | 9006 PASS | 2000 cap | 740 |
| 8 | Minimum | Both | 10 deals | missing FAIL | 8833 PASS | | |

### Control using the mounted game

IN_PAGE=1 starts the observer in the lobby, before the phase can change, and uses the mounted stage's onSubmit via pageSampler for the measured seat. The first 30 used direct server submissions, so this is reported separately. Times to first readable frame run from the actual server phase start, including the 5,400 ms puzzle finish and 1,100 ms handoff on the answer side. The answer must be up by 8,500 ms even if the full wait is used.

| Seats | Width | Game | Answer appeared | Answer ≥8000 | Overall appeared | Overall ≥8000 | Answer wait | Overall wait |
|---|---|---|---|---|---|---|---|---|
| 2 | 390 | kakuro | 7048 | 8985 PASS | 221 | 8848 PASS | 1358 | 606 |
| 4 | 390 | balance | 9839 | 7096 FAIL | 176 | 8705 PASS | 2000 cap | 536 |
| 8 | 390 | balance | 7964 | 8925 PASS | 451 | 9012 PASS | 2000 cap | 840 |
| 2 | 375 | target | 8527 | 8172 PASS | 204 | 8948 PASS | 2000 cap | 548 |
| 4 | 375 | target | 7227 | 9678 PASS | 182 | 8745 PASS | 1859 | 522 |
| 8 | 375 | kakuro | 7386 | 9144 PASS | 279 | 9044 PASS | 1752 | 611 |

Five of six answers and all six boards passed this control. In the four-seat 390 Balance deal the answer became readable 9,839 ms after the reveal phase started. The common clock had already started 1,339 ms earlier. This reproduces a short read even with the observer installed before play. The control cannot tell whether the missing frame in the first 30 was a blank page or a missed observation. That remains a failure.

## Ranked and other journeys

A two-player Ranked tour exposed a race. The Accept request could take the match from the queue and return it as the regular poll saw an empty queue. The screen kept only the boolean answer from Accept. Previously one search stopped and the other match cancelled. On an empty poll with an outstanding offer the client now asks the server for that exact match, which checks membership. The driver presses Accept for each test account. Both reached placement results in the repeat, 184,410 / 182,147 ms from opening Ranked, including three rounds. No timer or scoring change. This is one successful pair.

Both Daily journeys reached results in 170,623 / 171,655 ms. At 390 / 375 the separate Nucleus test showed pending feedback after 153 / 182 ms (FAIL against 100) and a verdict after 493 / 502 ms. Opening the account took 378 / 632 ms and showing email took 978 / 510 (PASS against 1,000). Inbox at 2,019 / 1,882 and welcome at 1,184 / 1,203 missed (FAIL). Test inbox only. Joining two rooms reached start in 6,443 / 2,858 (FAIL against 1,000). This lap sampled seven games, without repeating the complete roster.

## Fourth-lap checks

**PASS** account-screens-check.ts, fault-hunt-check.tsx, first-impressions-check.tsx, freekick-v8-check.ts, game-code-split-check.ts, moments-group1-check.ts, orbit-race-check.ts, race-lanes-check.tsx, racing-render-check.ts, racing-v6-check.ts, ranked-accept-check.ts, rated-play-check.ts, rated-screens-check.tsx, rated-sign-of-life-check.ts, reliability-ranked-check.ts, reveal-views-check.tsx, reveal-window-check.ts, room-handover-check.ts, room-moment-timings-check.ts, room-pace-check.ts, room-read-order-check.ts, room-viewport-check.tsx, round-end-check.tsx, seat-key-check.tsx, security-trials-check.ts, stampede-check.ts, stampede-polish-check.ts, startup-tables-check.ts, storm-check.ts, stranger-fixes-check.ts, three-orbit-check.ts, three-racing-check.ts, three-sports-check.ts, three-tilt-check.ts, three-vertigo-check.ts, tilt-lean-check.ts, vertigo-check.ts

**FAIL** arcade-lowend-check.ts, first-play-goal-check.ts, live-show-tv-check.ts, reveal-beat-check.ts

**PASS** production build, TypeScript, git diff --check, bun.lock comparison and offline-practice-check.ts part 3. **FAIL** scoped ESLint, including existing formatting issues. Build and TypeScript preceded the last receipt activity call. The linked report preserves earlier runs.

The unchanged arcade-lowend-check first timed out before rendering Tilt on the development server. The production repeat at 4× CPU, 390×844, failed its 30 fps limit. Tilt 170.5 ms, Inkbridge 79.6, Swing 148.5 and Orbit 152.1. Tilt, Swing and Orbit also had fewer than 60 frames. Tilt switched on reduced effects in the three normal-speed controls. Other processes used 1.50 to 1.79 of four cores during those controls. This check uses a different CPU rate and sampling window from the tour.

First-play-goal passed 28 assertions then timed out on reload at 30 s. Live-show-tv failed four assertions on polling, expiry and a late update after a previous runner timeout. Reveal-beat timed out after 60 s waiting for the beat marker. Round-end had mixed results on whether the finish and box cues played once. Racing-render and security-trials passed after runner timeouts. The first rated-sign-of-life run flagged the new receipt. It now calls the same activity helper as Continue after committing the deadline. The helper leaves casual rooms alone. Build and TypeScript results precede this last handler-only change.

The final round-end repeat passed 111,473 assertions. Rated-play timed out under the runner and passed all 159 assertions when run directly. Rated-sign-of-life passed 42/42 after the activity fix. Legacy timing passed 106/106 and room-pace passed 64/64 again.

## Second-lap checks

Production build, TypeScript, git whitespace and lockfile comparison passed. ESLint failed on changed app/build files with 1853 formatting errors and 32 warnings across whole files. The full-sweep build missed all seven low-end cases including 4× Tilt 81.6, Ink Bridge 57.3, Swing 74.5 and Orbit 197.9 ms with only 48 Orbit frames. No timing-only check edits to list.

61 checks, 55 passing on their last run.
- **FAIL (2)** arcade-lowend-check, live-show-tv-check.
- **FAIL → PASS (2)** reveal-window-check, room-presence-check.
- **PASS (53)** app-update-check, box-sounds-check, brand-sounds-check, build-marker-check, cards-board-overhaul-check, clock-round-check, closed-board-check, codebreaker-agreed-check, codebreaker-check, codebreaker-probes-check, cosmetic-redraws-check, finished-pings-check, first-impressions-check, frame-timer-check, game-catalogue-check, game-code-split-check, game-guide-check, header-line-check, identity-motion-check, instant-replay-check, page-motion-check, pass-check, practice-bests-check, practice-challenges-check, practice-goals-check, practice-progress-check, practice-receipt-check, puzzle-input-tuning-check, race-lanes-check, reduced-motion-end-check, replay-flow-check, results-meter-check, rival-line-check, room-handover-check, room-moment-timings-check, room-pace-check, room-read-order-check, room-viewport-check, score-bug-check, shared-box-check, shop-check, sound-controls-check, sound-manifest-check, sound-moments-check, sound-on-demand-check, stampede-check, stampede-polish-check, startup-tables-check, tv-check, voice-lines-check, word-overhaul-check, word-polish-check, wordsmith-levels-check.
- **TIMEOUT (4)** follow-check, no-wrap-check, puzzle-frame-check, transitions-check.

The isolated TV repeat still failed four assertions. The follow rerun was interrupted by the workspace restart. The batch advanced after branching. Git simulated a clean integration with 99099a2d2a after moving startupTables into Vite options. Production config resolution found the pre-plugin once and both table comparisons passed again. TypeScript and the production measurements precede that configuration-only move. The 119-game table covers the branch's catalogue, including the subsequently retired Ringer.

## First-lap checks

61 passed including reruns, 3 failed, 10 timed out. The Forage result markup and Curl Champ controls failures also reproduced on the untouched batch. No check timing lines changed.

- **FAIL (3)** arcade-lowend-check, number-word-review-fixes-check, room-practice-parity-check.
- **FAIL → PASS (5)** offline-start-check, practice-challenges-check, practice-progress-check, round-end-check, voice-lines-check.
- **PASS (50)** app-update-check, beat-hold-check, brand-assets-check, brand-copy-check, brand-sounds-check, clock-round-check, closed-board-check, cosmetics-screens-check, daily-colour-check, design-lint-check, desktop-buttons-check, finished-pings-check, first-impressions-check, game-catalogue-check, game-guide-check, hills-ui-check, home-music-check, instant-replay-check, journeys-fixes-check, link-preview-check, moderation-ui-check, moments-decisions-check, offline-art-check, page-motion-check, practice-bests-check, practice-goals-check, practice-receipt-check, progress-cache-check, puzzle-input-tuning-check, reduced-motion-end-check, reveal-palette-check, reveal-window-check, room-handover-check, room-pace-check, room-presence-check, room-read-order-check, room-viewport-check, score-bug-check, shared-box-check, signature-beat-check, sound-controls-check, sound-retheme-check, stage-state-reload-check, transitions-check, tv-check, word-overhaul-check, word-polish-check, wordhunt-levels-check, wordsmith-levels-check, wordthief-check.
- **TIMEOUT (10)** celebrations-check, countdown-frames-check, countdown-preview-check, nav-check, no-wrap-check, play-tab-shift-check, practice-flow-check, safe-area-screens-check, share-check, theme-check.
- **TIMEOUT → PASS (6)** appearance-check, daily-check, live-show-tv-check, room-practice-grade-check, security-trials-check, sound-manifest-check.

Both production builds failed all seven low-end cases. At 4× slowdown the mean frame times were Tilt 74.2 → 87.2 ms, Inkbridge 50.3 → 47.3, Swing 63.5 → 48.9 and Orbit 107.6 → 101.1. All missed 30 fps even at reduced effects level 2. At normal speed both builds reduced Tilt effects in all three cases (unthrottled, simulated 30 Hz, one 500 ms stall).
