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
| Stampede | ≤33.4 | 210.1/300 (28) FAIL | 90.9/200 (64) FAIL | 142.3/233 (39) FAIL | 142.3/267 (41) FAIL | 92.2/150 (64) FAIL | 100.9/183 (56) FAIL |
| Orbit | ≤29.65 | 48.6/78 (119) FAIL | 94.7/198 (61) FAIL | 47.7/92 (123) FAIL | 45/97 (135) FAIL | 51.3/94 (115) FAIL | 53.6/125 (112) FAIL |
| Apex | ≤33.4 | 75/154 (74) FAIL | 50.5/132 (109) FAIL | 36.1/54 (153) FAIL | 59.4/100 (94) FAIL | 70/176 (79) FAIL | 50.6/95 (111) FAIL |
| Vertigo | ≤33.4 | 89.4/185 (67) FAIL | 73.1/139 (82) FAIL | 62.1/162 (96) FAIL | 77.8/119 (77) FAIL | 58.8/109 (102) FAIL | 39.8/70 (151) FAIL |
| Tilt | ≤29.05 | 19.2/27 (312) PASS | 20.9/47 (285) PASS | 19.7/31 (304) PASS | 17.3/20 (346) PASS | 20.5/45 (293) PASS | 17.5/21 (342) PASS |
| Top Bins | ≤33.4 | 194.4/333 (30) FAIL | 68.8/150 (86) FAIL | 39.2/67 (150) FAIL | 620/1050 (10) FAIL | 48.1/117 (124) FAIL | 124.3/200 (48) FAIL |
| The Storm | ≤33.4 | 22.9/40 (262) PASS | 22.3/43 (269) PASS | 23.1/57 (258) PASS | 20/31 (300) PASS | 26.7/75 (232) PASS | 19.5/32 (308) PASS |

### What changed

The first fix reduced the inline dial's copy of tokens to the ones the dial references, still taken from the design sheet. The head before the Daily body fell from 119,951 to 99,941 bytes. The opaque opening suppresses layout behind it until the app sheet applies. The next pass gave speculative route modules, fonts and styles low fetch priority so they compete less with the document. All six Shop opens passed. The worst Daily opens still missed at both widths. At 375 Ranked reached 1,720 with only 57 to first byte. At 390 the 1,648 Home sample already spent 694 waiting for its first byte. These samples do not prove a single cause. The next startup change worth testing is a separately streamed first frame with fewer route dependencies in the head. Watch input readiness alongside paint.

The first renderer changes reduce decorative drawing after sustained misses on the same canvas. Stampede skips distant litter, haze, rocks and flags. Orbit, Apex, Vertigo and The Storm use their lighter drawing passes earlier. Software 3D can fall back during play. The next pass selects the flat view before downloading and compiling heavy scenes for CPU-only WebGL on Orbit, Apex, Vertigo and Top Bins. Hardware WebGL and explicit full-quality requests keep the normal path. The 375 Top Bins result improved over baseline but regressed against the first fix. Renderer-only work adapted from codex/frame-rate-jan2 includes 0bdda4e4b7, a5fc850c9b, 790ae998bf and 8bf66e9f6b. Simulation and score code are unchanged.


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
