# Joulz measurements · 30 December

Source [b6cdac5858](https://github.com/Joefed98/brain-blitz-duel/tree/b6cdac5858). Local production client and Node server, dark theme, Chromium 156.0.8078.79, Playwright. The proxy returned HTTP 403 on CONNECT to joulz.uk twice. All timings come from the local environment. Live, public network and physical device timings are unmeasured.

## How to read the numbers

* **B** means browser observation. 390 × 844 CSS px, portrait touch emulation, no notches. Desktop was 1440 × 900 with mouse input. One pass per named trace, with multiple pages sharing four CPU equivalents. Tab creation, script stalls, reconnects and late draws are included. Time is in seconds unless marked ms. First detections are samples, not frame boundaries. Extra decimals identify log entries.
* **DB** means the first poll that saw a new phase in the local PostgreSQL 17 database. **C** means a constant, formula or rule read in the source at the commit above. **P** means a PNG pixel measurement. The tables use B unless marked otherwise.
* The stage was built with `scripts/room-playthrough/stage.ts --build` (Node preset, 196 migrations, local Auth, REST and Realtime substitutes). Room drives used a temporary copy of `scripts/room-playthrough/run.ts`, its sampler and extra read-only probes. The two browsers per room ran at 390 × 844, followed player at 2× and second at 1×. In the four-seat room two server-function clients filled the other seats, one without submissions. Each room also had the runner's TV subscriber. No scheduled leave, reload, late join or rematch. The driver attempted Ready after 2.5 s and Continue after 5.5 s, played by taps, game drivers, submissions and timeouts. The clock was never jumped in these rooms.
* The new-device run used an empty context, the front door, Ascend, one guided move, Go, eight numbers found, Continue, the assigned name and Home. Later locations were scripted direct loads on that same device. Returning runs reopened Home in the same context after Practice. The new-player and navigation probes exposed `navigator.webdriver=false` to exercise the first-open branch in `src/lib/firstOpen.ts`. Direct Practice and Daily tests used the repository's local terms flag. A separate Skip path reached the terms page. Room automation kept the normal test-browser motion settings.
* For each room, zero is the runner start before joining. Other traces start immediately before instrumentation and navigation. Samples targeted 100 ms in rooms, 125 ms in the new-device run, 80 ms in Daily, 60 ms on tab tours and 75 ms on Ascend Practice runs and 35 ms on the separate Exact countdown. Browser scheduling could take longer. Rooms emitted changes and a detail sample after 900 ms on a screen, other runs also emitted heartbeats after 1 s. Elapsed intervals include time until the next observation. Failed launch attempts before the retained runs are excluded.

## 1 · Intervals over three seconds

The scan used unchanged whitespace-normalised `body.innerText` and zero enabled buttons, inputs or links hit at their centres. New clock numerals reset the interval. A menu, reaction or breakdown counts as action. A wait with Ready or Continue available is excluded. This measures **candidate gaps**. Text behind an overlay can still be present, a centre hit does not prove a handler will respond, and canvas text, gestures and physical Back are outside the test. An interval ending on the next change can contain an unsampled stall. Room logs suppress unchanged frames, so the repeat column is a lower bound on corroboration. The last column gives the span between actual matching samples, with zero for a single detection. No duration before the first sample or after the last is inferred.

B. New = ten-minute path. Tab tours chose Skip. Phone and desktop Practice started Ascend and reopened Home. In those two loaded passes no successful Ascend taps registered. I repeated each with scripted DOM clicks on the numbered buttons, then selected Play again from Home in the same context (220 ms sampling). Desktop replay reached 24/24, returned to Home at 27.06 s and reopened Practice at 33.912 s, then reached 4/24. Phone replay reached 24/24, returned to Home at 24.778 s and reopened Practice at 30.116 s, then reached 4/24. Exact is a separate countdown pass. Daily is the complete Puzzle pass. Quick = separate Exact quick start. The first incomplete Daily trial and the clock-jumped density batch are excluded. The text column identifies the sampled DOM, which can be under the launch graphic.

| Run | From | Until | Seconds | Text at start (first 75 characters) | Last repeat minus start |
|---|---|---|---|---|---|
| New | 5.882 | 13.114 | 7.23 | JOULZ Y Rooms Play with friends Create room Join room Today Daily Puzzle 6 | 5.68 |
| New | 15.922 | 23.206 | 7.28 | JOULZ Sign in Puzzle or arcade? 1 2 3 4 Puzzle Ascend Tap the numbers in or | 0 |
| New | 118.701 | 122.303 | 3.6 | JOULZ Y Rooms Play with friends Create room Join room Today Daily Puzzle 6 | 2.73 |
| New | 123.19 | 133.087 | 9.9 | Empty text | 6.23 |
| New | 138.72 | 147.083 | 8.36 | Empty text | 6.75 |
| New | 147.083 | 151.087 | 4.0 | Making a puzzle | 3.69 |
| New | 311.207 | 318.33 | 7.12 | Empty text | 5.81 |
| New | 318.33 | 329.304 | 10.97 | Loading the daily | 8.82 |
| New | 346.761 | 350.326 | 3.56 | Empty text | 1.87 |
| New | 350.326 | 355.296 | 4.97 | Making a puzzle | 3.76 |
| New | 355.296 | 359.487 | 4.19 | Making a puzzle Making a puzzle | 0 |
| New | 370.979 | 374.662 | 3.68 | Ascend Found 0/24 5s 57 39 79 88 36 15 52 29 59 12 75 43 65 35 74 14 86 66 | 0 |
| New | 426.662 | 430.435 | 3.77 | Rooms Up to 16 players Display name ? Room code – – – – Join a room Startin | 2.74 |
| New | 503.182 | 519.334 | 16.15 | Empty text | 13.51 |
| New | 578.855 | 582.066 | 3.21 | Games 0 / 357 stars Puzzles · 63 Arcade · 56 Game of the week Match­maker A | 0 |
| New | 582.066 | 586.414 | 4.35 | ? Logic, 120 seconds Box Six Fill the grid with 1 to 6 so every cage adds t | 1.2 |
| New | 587.426 | 592.516 | 5.09 | JOULZ Y Rooms Play with friends Create room Join room Today Daily Puzzle 6 | 4.45 |
| Phone tabs | 5.157 | 22.445 | 17.29 | JOULZ Y Rooms Play with friends Create room Join room Today Daily Puzzle 6 | 14.57 |
| Desktop tabs | 14.96 | 37.341 | 22.38 | JOULZ Y Rooms Play with friends Create room Join room Today Daily Puzzle 6 | 20.74 |
| Desktop tabs | 39.816 | 48.365 | 8.55 | Y JOULZ Sign in Puzzle or arcade? 1 2 3 4 Puzzle Ascend Tap the numbers in | 1.49 |
| Desktop tabs | 149.035 | 160.041 | 11.01 | Empty text | 9.06 |
| Phone Practice | 4.169 | 18.491 | 14.32 | Empty text | 12.12 |
| Phone Practice | 18.491 | 22.514 | 4.02 | Making a puzzle | 3.69 |
| Phone Practice | 28.873 | 34.323 | 5.45 | Ascend Speed, Practice Normal No best yet 12 34 57 68 81 95 Tap all 24 numb | 0.96 |
| Phone Practice | 200.484 | 206.7 | 6.22 | JOULZ Y Rooms Play with friends Create room Join room Today Daily Puzzle 6 | 5.03 |
| Desktop Practice | 3.702 | 13.531 | 9.83 | Empty text | 6.74 |
| Desktop Practice | 152.942 | 162.762 | 9.82 | JOULZ Y Rooms Play with friends Create room Join room Today Daily Puzzle 6 | 8.3 |
| Exact | 1.61 | 8.529 | 6.92 | Empty text | 3.99 |
| Exact | 8.529 | 12.863 | 4.33 | Making a puzzle | 3.97 |
| Quick | 11.907 | 19.208 | 7.3 | Empty text | 5.26 |
| Quick | 19.208 | 22.64 | 3.43 | Making a puzzle | 2.43 |
| 2 seats | 14.57 | 19.6 | 5.03 | Rooms Up to 16 players Display name ? Room code – – – – Join a room Startin | 1.0 |
| 2 seats | 36.49 | 41.86 | 5.37 | Loading room | 0.99 |
| 2 seats | 100.7 | 104.29 | 3.59 | Round 1 Getting your game ready | 1.03 |
| 2 seats | 226.87 | 230.5 | 3.63 | Connection trouble Reconnecting | 1.09 |
| 2 seats | 587.83 | 635.07 | 47.24 | Connection trouble Reconnecting | 0.92 |
| 2 seats | 905.53 | 910.05 | 4.52 | Round 6 Getting your game ready | 2.02 |
| 2 seats | 1035.86 | 1041.13 | 5.27 | A Ali Guest Save your progress to make a card A Ali Guest Save your progres | 2.43 |
| 4 seats | 12.58 | 23.11 | 10.53 | Empty text | 7.2 |
| 4 seats | 23.11 | 28.98 | 5.87 | Loading room | 0.96 |
| 4 seats | 107.95 | 113.11 | 5.16 | Lobby H M T N Room code 4H92 4 of 16 players Share Copy link Room settings | 0 |
| 4 seats | 113.11 | 117.25 | 4.14 | Empty text | 1.93 |
| 4 seats | 577.25 | 583.39 | 6.14 | 4 4 Round 4 of 6 Speed | 0 |
| 4 seats | 586.31 | 594.68 | 8.37 | Connection trouble Reconnecting | 0 |
| 4 seats | 995.18 | 999.63 | 4.45 | Final round / 6 of 6 Host Hana wins! Host Hana wins! Host Hana wins! ? T Th | 0 |
| Daily | 6.54 | 29.493 | 22.95 | Empty text | 22.05 |
| Daily | 38.914 | 44.231 | 5.32 | Loading Daily Puzzle | 1.33 |
| Desktop replay | 36.078 | 39.399 | 3.32 | Y Ascend Speed, Practice Normal Best 200 Y Making a puzzle | 2.8 |

### Reading the room clocks

Each cell is **first detection (seconds to next boundary)**. DB tables use consecutive polls, nominal interval 120 ms, from `pollRoom`. They include transit and delayed advancement. Browser tables use the followed phone's first matching DOM marker through the first different screen in `scripts/room-playthrough/sampler.ts`. They can include overlays and stale frames. Intro ends at the first countdown animation. Round 6 has the seal and winner columns in place of ordinary results and standings. A dash means no observation or no such view.

For a reveal I split at the first appearance of a rival name (Host Hana or Never Ned) in the room panel. A phase with no lane sample stays unsplit. Two seats have no race lanes. C, `AnswerReveal.tsx`, `ArcadeReveal.tsx` and `raceLanes.ts` gate lanes at three players and suppress the ordinary room comparison in the final. The two-seat series used placing points, the four-seat series total score. Ali and Mia were the respective followed players. Data from separate rooms cannot isolate the effect of seat count.

C, current stamped flow in `src/lib/duel/{momentTimings,roomFlow,roomPhase.server,types,startPresentation}.ts`. A first Prepare is 6 s. Titles for rounds 1–6 are 3 / 1.2 / 1.2 / 1.2 / 1.2 / 4 s. Intro is up to 30 s of ready time plus 3 s of count. The handover adds 1.1 / 0.6 / 0.6 / 0.6 / 0.6 / 1.1 s to the game's reveal. The ordinary result threshold is 8 s and standings 10 s, plus any lead-change scene. Ready and Continue can shorten waits. Final scores are sealed for 3.5 s, followed by 6.3 s of winner reveal. These rules set eligibility for a transition. They do not measure when the browser drew it.

### 2 players

| R | Game | Title | Intro + count | Puzzle | Reveal phase | Result phase | Overall or winner |
|---|---|---|---|---|---|---|---|
| 1 | Snap | 98.94 (2.7) | 101.64 (25.36) | 127 (60.69) | 187.69 (12.16) | 199.85 (9.33) | 209.18 (11.07) |
| 2 | Loopline | 220.25 (6.81) | 227.06 (29.77) | 256.83 (89.5) | 346.33 (14.42) | 360.75 (21.22) | 381.97 (11.27) |
| 3 | Checkout | 393.24 (2.65) | 395.89 (31.28) | 427.17 (94.31) | 521.48 (16.47) | 537.95 (25.15) | 563.1 (18.19) |
| 4 | Matchmaker | 581.29 (49.84) | 631.13 (8.02) | 639.15 (96.82) | 735.97 (23.11) | 759.08 (10.25) | 769.33 (11.82) |
| 5 | Untangle | 781.15 (6.23) | 787.38 (11.91) | 799.29 (75.55) | 874.84 (9.66) | 884.5 (7.47) | 891.97 (7.11) |
| 6 | Roundabout | 899.08 (6.91) | 905.99 (12.08) | 918.07 (101.51) | 1019.58 (14.39) | 1033.97 (7.84) | 1041.81 (8.26) |

| R | Intro before digits | Personal reveal | Lanes | Round or seal | Overall or winner |
|---|---|---|---|---|---|
| 1 | 104.29 (16.8) | 195.33 (5.14) | — | 200.47 (9.29) | 209.76 (16.88) |
| 2 | 230.5 (21.1) | 352.98 (8.6) | — | 361.58 (22.12) | 383.7 (16.07) |
| 3 | 403.1 (16.46) | 534.45 (4.94) | — | 539.39 (24.76) | 564.15 (23.68) |
| 4 | — | 740.3 (20.84) | — | 761.14 (8.9) | 770.04 (16.76) |
| 5 | 789.58 (4.66) | 880.84 (4.23) | — | 885.07 (7.11) | 892.18 (9.21) |
| 6 | 910.05 (4.75) | 1024.43 (10.61) | — | 1035.04 (6.09) | 1041.26 (9.41) |

### 4 players

| R | Game | Title | Intro + count | Puzzle | Reveal phase | Result phase | Overall or winner |
|---|---|---|---|---|---|---|---|
| 1 | Coral Pop | 105.64 (2.82) | 108.46 (25.8) | 134.26 (100.3) | 234.56 (13.72) | 248.28 (10.15) | 258.43 (11.44) |
| 2 | Spacewalk | 269.87 (2.85) | 272.72 (10.23) | 282.95 (86.41) | 369.36 (13.01) | 382.37 (11.05) | 393.42 (10.12) |
| 3 | Apex | 403.54 (3.07) | 406.61 (18.67) | 425.28 (106.66) | 531.94 (11.28) | 543.22 (10.02) | 553.24 (23.43) |
| 4 | Bonk | 576.67 (3.71) | 580.38 (21.54) | 601.92 (68.98) | 670.9 (11.51) | 682.41 (7.85) | 690.26 (6.99) |
| 5 | Mahjong Solitaire | 697.25 (3.11) | 700.36 (15.7) | 716.06 (84.08) | 800.14 (11.31) | 811.45 (8.62) | 820.07 (8.7) |
| 6 | The Storm | 828.77 (5.03) | 833.8 (32.55) | 866.35 (101.15) | 967.5 (14.0) | 981.5 (4.5) | 986 (9.86) |

| R | Intro before digits | Personal reveal | Lanes | Round or seal | Overall or winner |
|---|---|---|---|---|---|
| 1 | 119.41 (11.27) | 238.05 (4.42) | 242.47 (10.27) | 252.74 (6.87) | 259.61 (13.4) |
| 2 | 275.53 (3.23) | 373.05 (2.91) | 375.96 (9.25) | 385.21 (9.03) | 394.24 (15.52) |
| 3 | 417.11 (4.94) | 534.42 (4.4) | 538.82 (4.63) | 543.45 (11.1) | 554.55 (22.7) |
| 4 | 594.68 (6.95) | 684.06 (1.05) | — | 685.11 (7.27) | 692.38 (9.95) |
| 5 | 704.42 (6.12) | 805.73 (6.35) B2, unsplit | — | 812.08 (8.53) B2 | 820.61 (13.36) B2 |
| 6 | 834.95 (27.20) B2 | 969.17 (14.95) | — | — | 985.75 (13.88) |

B2 denotes the second browser in the same room, using the original sampler and its clock. The first browser reported Mahjong Solitaire at 808.90, then again at 897.51 and 897.94 with rival names, then final play at 898.24. I could not time those lanes. The last 0.30 s before the switch is only the sampled tail. The 4-seat Bonk reveal had no separate lane detection. The two-seat Matchmaker intro was already on Connecting when sampled. No numeric countdown was isolated there or on Bonk. Bonk’s intro interval ends at Get ready. On The Storm the second phone saw 3 at 862.15, 2 at 863.05, 1 at 864.23 and Connecting at 865.86 (0.90, 1.18, 1.63 s to those changes).

B, the two-seat final card scene used the guest-card text, then a blank sample before “Who won?”. The four-seat seal could not be isolated in the browser. Winner times run from “Who won?” to Final results (1050.67 and 999.63). B, the host's lobby changed to the first title at 94.68 in the two-seat run. Neither run yielded a separate full Prepare interval on the followed phone. DB starting to title was 85.06–98.94 (13.88 s) and 98.33–105.64 (7.31 s). Both runs logged reconnects and timeouts. For example, the two-seat 49.84 s title-phase reading included Reconnecting on the phone. The Roundabout automation also logged a driver request timeout. Both games reached finished, at 1050.07 and 995.86 respectively.

### Practice and Daily

B, separate Exact direct link with intro. Making a puzzle at 8.529, Back and Try again at 12.863, Ready first in text at 15.750, automation requested the click at 18.11, board with 11 hit buttons at 20.814. The 2.70 s includes click dispatch. No digits on this Ready path. C, `src/routes/practice.tsx` calls `beginRound()` directly on Ready. `?quick=1` requests the count instead. `components/practice/introClock.ts` holds the loading picture for 150–2500 ms with a 3000 ms fallback and caps count progress at 250 ms per visible tick. This is separate from the timed Ascend tutorial's Go.

B, Daily Puzzle as a guest. The table records first appearance of intro with Ready, countdown animation (including “Get ready”), play with Game menu after that animation, and answer with “of 200”. The time to answer includes gameplay, any finish box and automated Continue. The solution was locked until midnight. No Daily Arcade run.

| Daily Puzzle | Intro | Count | Play | Answer |
|---|---|---|---|---|
| Pipeline | 44.231 | 57.981 | 67.962 | 149.004 |
| Word Thief | 158.583 | 162.135 | 167.301 | 262.236 |
| Double Take | 269.731 | 271.627 | 277.326 | 342.509 |
| Lamplighter | 352.928 | 359.181 | 368.777 | 462.393 |
| Tenfall | 474.519 | 480.188 | 486.554 | 584.866 |
| Exact | 591.739 | 593.838 | 601.244 | 676.479 |

### Countdown by digit

B. First sample of a new digit to the next, including any time the 1 remained with Connecting. The Connecting column is a subset. The end is the first sample without the countdown. I matched the final standalone numeral in the countdown text. C, `RoundIntro.tsx` and `types.ts` set 3000 ms total with one integer per second. In the welcome lesson Go led directly to play. Dashes indicate no timed sample.

| Run | Game | 3 starts | 3 s | 2 s | 1 s | Connecting within 1 | First non-digit |
|---|---|---|---|---|---|---|---|
| Quick | Exact | 24.735 | 1.27 | 1.12 | 1.97 | — | 29.09 |
| 2 seats | Snap | 121.09 | 0.64 | 0.25 | 7.06 | 4.96 | 129.04 |
| 2 seats | Loopline | 251.6 | 0.55 | 1.14 | 6.28 | 4.48 | 259.57 |
| 2 seats | Checkout | 419.56 | 0.99 | 2.43 | 7.31 | 6.52 | 430.29 |
| 2 seats | Untangle | 794.24 | 1.22 | 0.67 | 4.98 | 2.87 | 801.11 |
| 2 seats | Roundabout | 914.8 | 0.78 | 1.2 | 3.18 | — | 919.96 |
| 4 seats | Coral Pop | 130.68 | 0.89 | 1.28 | 4.08 | 2.4 | 136.93 |
| 4 seats | Spacewalk | 278.76 | 1.11 | 0.85 | 3.15 | 1.09 | 283.87 |
| 4 seats | Apex | 422.05 | 0.78 | 0.99 | 3.46 | — | 427.28 |
| 4 seats | Mahjong Solitaire | 710.54 | 1.8 | 0.31 | 6.31 | 3.69 | 718.96 |
| Daily | Pipeline | 57.981 | 1.14 | 1.19 | 7.65 | 5.1 | 67.962 |
| Daily | Double Take | 271.627 | 1.18 | 1.07 | 3.45 | — | 277.326 |
| Daily | Exact | 593.838 | 0.75 | 0.74 | 5.92 | 3.99 | 601.244 |
| Desktop replay | Ascend | 39.399 | 1.02 | 7.37 | 4.48 | — | 52.269 |
| Phone replay | Ascend | 32.242 | 1.02 | 1.32 | 0.93 | — | 35.516 |

Daily rounds 2, 4 and 5 showed “Get ready” or “Connecting” instead of three separately sampled numerals in the complete trace. In the earlier incomplete Daily run I saw Word Thief at 153.249 (1.06 / 1.30 / 4.50 s), Lamplighter at 361.070 (0.52 / 0.85 / 13.61 s) and Tenfall at 490.128 (1.40 / 0.72 / 6.88 s). These are three separate digit intervals in 3 / 2 / 1 order. The first Daily script stopped in round 5. The complete run reached the six-score card at 684.884 s.

## 2 · Motion log

B = animation names and declared duration from `document.getAnimations()` and `effect.getTiming().duration` while the screen was sampled. C = programmed times from the files below. These are milliseconds per iteration, not time between painted frames. A cut means replacement without a separate exit in the cited path. “?” means that edge or tap behaviour was not measured. Hit tests did not inject competing taps during a move. Screen residence times are in §1. Repeated occurrences of the same surface are grouped.

| Surface or change | Entry / active motion in ms | Exit in ms | Taps during motion |
|---|---|---|---|
| Launch over Home or a deep link | C charge 680, minimum 900 from navigation, Home readiness allowance 2500 | C opacity 200 | B underlying controls absent from hit test for part of launch |
| Welcome choice and What next | B/C welcome fade 200, page appears in place | ? | B buttons reachable after launch, first moving frame ? |
| Getting your game, Making a puzzle | B spinner 800 per turn, C slow-load controls after 4000 on Making | replaced at deal | B action count varies with load state |
| Ascend lesson, tip and Go overlay | C only coin 0 exposed, 450 after the move to ready state | C removed on Go | C other coins inert, then Go |
| First result name sheet | B/C shade 200 and lift 260 | ? | C game inert, name and Keep on sheet |
| Home and return | B fade 220, banner arrival 320, sheen 1100 | depends on destination | C no route input lock |
| Home → Games → Compete → You → Home | B/C horizontal page travel 220 per switch on phone, C rail fallback fade 140 | outgoing picture travels in same interval | C outgoing copy inert, pointer down ends travel |
| Shop, Rooms, Daily landing, Settings, terms opened by direct load or fixture | C no prior page travels on a new document. C in-app Rooms and Daily push 240, Settings rises 280 | C in-app Back 200, direct unload cut | C incoming page available, outgoing copy inert. Terms actions observed, transition ? |
| Loading room, loading Daily, invitation, lobby | B spinner 800 and skeleton shimmer 1400 where present, separate form entrance ? | replacement, independent exit ? | B loading had no controls, invitation and lobby did |
| Start and Prepare | C first start at least 1600 from claim, including at least 300 after deal. Prepare lineup 6000 | C included in scene | C timed phase, no Ready here |
| Round title | C numeral scales 230–760 in first 3000, intermediate titles 1200 total, final scene 4000 | C first fades 2450–2950, final 3480–3950 | C timed, no advance control |
| Getting game ready, Connecting, Reconnecting | B bouncing dots 1200 per loop where present | ? | B some full screens had zero hits, inline Connecting shared the count |
| Practice, room and Daily intro → countdown | B round entrance 200, number animation 1000 per digit, bolt crackle 900 | C GO bolt scales and fades 380, edge rises 90–110 and fades 170 | C countdown holds game input, GO layer ignores taps. B menu persisted in some counts |
| Play → finish, performance box, locked standings | B round entrance 200, box rise 620 where sampled, stamp 220 | ? | B board locks, Continue and reactions only where reported |
| Round over → reveal | C closing ring 60–360 and reopening 660–1080 on long handover, swaps at 400 or 238 short | C 1100 total rounds 1 and 6, 600 otherwise | C timed reveal handover, tap forwarding ? |
| Personal answer, Daily solution lock | B fade 160, settle 340 where sampled | ? | B sound and score controls can be present |
| Your run → Room | C 3000 after score landing, 40 px slide and fade 360, runners 3500, ring 360, leader spark 300 | C incoming panel replaces run | C manual toggle interrupts auto-switch, no lock in slide |
| Round table and overall standings | B rise 160 or phase entrance 200 where sampled. C lead change adds 2000 first time, 900 later | ? | B Continue and room controls present in sampled tables |
| Final scores sealed | C cards 0–350, plates drop over 170, first lands at 520, spacing 260 for two or 90 for four | C fade 2950–3400 of 3500 | C no Continue or host Next |
| Daily score card | B settle 300 | not left in this run | B 9 hits at first sample |
| Winner and finish | C reveal 6300 total, B scene rise 360, fade 320, sweep 700, rays and glow 1600, medal drop 380, podium sweep 800 | ? | B Tap to skip label on two-seat winner, skip timing ? |

C sources under `src/` — `components/nav/LaunchSplash.tsx`, `components/welcome/{WelcomeTry,WelcomeName}.tsx`, `components/practice/MakingPuzzle.tsx`, `design/motion/{routeMoves,moves,pageMotion,useDialogMotion}.ts`, `components/moments/{countdown.css,screenHold.ts,stage/scenes/}`, `components/results/{useAutoRoomView.ts,RaceLanes.tsx}`, `lib/duel/{raceLanes,momentTimings,roomFlow,types}.ts`. Generic dialog motion there is a panel rise with a fading scrim (280 in, 200 out), interactive on arrival with an inert exit copy. The first observed winner and podium animations also use `lib/duel/startPresentation.ts` for the phase threshold. No duration is assigned from this default to an unidentified popup.

## 3 · Consistency inventory

B, top of each phone viewport, one state per row. “Lobby” is Mia with the host before the last two joins. Round and Overall are her first four-player tables. Reveal and Arcade reveal are Exact and Breaker in Practice. Room reveal is Coral Pop. Finish is the four-player podium. The corresponding four-player browser samples were at 49.25 (lobby), 239.52 (reveal), 253.72 (round) and 260.54 (overall). Shop is the front fixture from `scripts/screens/shop-s10.ts` via `scripts/safe-area-server.ts` and `openThemeScreen`. Guest navigation had 4 tabs, with the fifth gated by `SHOP_TAB_ENABLED = false` in `src/config/shopConfig.ts`. No tester account was used.

The inventory compares computed styles. A shape is the literal border radius plus presence of a clip path on the hit element. The style signature adds background-image presence, fill class, top border width and shadow presence. “Gradient” groups all background images. Clear means transparent background with no image. Colour, dimensions, state changes, descendants and pseudo-elements are outside the signature. A card candidate is a painted HTML box with a radius or clip, at least 90 × 54 CSS px visible and a fill, image or top border. This includes nested panels and large controls. These are distinct signatures in the sampled frames. React component counts were outside this measurement.

Radii include zero and all visible HTML boxes. Percentages and large pill values are preserved as returned by Chromium, before clipping to the box. Type sizes and weights are from computed styles on parents of text nodes with visible ranges. Fitted sizes are included. The examples locate each signature, one per frame.

14 radius declarations, 29 font sizes and 9 weights. 13 control styles, 5 control shapes and 14 card styles.
| Frame | Sizes in CSS px | Weights | Corner radii |
|---|---|---|---|
| Home | 12.768, 13, 14, 15, 17, 18, 20, 21, 23, 28 | 600, 700, 800, 900 | 0px, 12px, 16px, 28%, 50%, 8px |
| Games | 11.0656, 13, 14, 15, 17, 21, 24 | 600, 700, 800, 900 | 0px, 12px, 8px |
| Compete | 13, 15, 17, 20, 21, 24 | 600, 700, 800, 900 | 0px, 12px, 16px, 8px |
| Shop | 13, 15, 17, 18, 20, 21, 24, 27 | 600, 700, 800, 900 | 0px, 11px, 12px, 16px, 8px, 999px |
| You | 13, 15, 17.9, 21.48, 24, 33.4133 | 600, 700, 800, 900 | 0px, 12px, 16px, 999px |
| Lobby | 13, 15, 17.48, 20, 22.08, 24, 40.32 | 500, 550, 600, 700, 800, 850 | 0px, 12px, 16px, 3.35544e+07px, 50%, 999px |
| Round | 12, 13, 15, 15.64, 20 | 400, 500, 600, 650, 700, 800 | 0px, 12px, 16px, 50%, 999px |
| Overall | 10, 12, 13, 15, 15.64, 17, 20, 24, 26 | 500, 700, 800 | 0px, 12px, 16px, 28%, 50%, 999px |
| Reveal | 13, 14, 15, 17, 20, 40, 42 | 600, 700, 800, 900 | 0px, 12px, 14px, 20px, 8px, 999px |
| Arcade reveal | 12, 13, 14, 15, 17, 20, 42 | 400, 600, 700, 800, 900 | 0px, 12px, 16px, 4px, 7px, 8px, 999px |
| Finish | 12, 13, 14, 15, 15.64, 17.11, 20, 20.06, 22.08, 23.92, 24 | 550, 700, 800 | 0px, 12px, 50%, 8px, 8px 8px 4px 4px, 999px |
| Room reveal | 13, 15, 17, 20, 22, 42 | 400, 600, 700, 800, 900 | 0px, 12px, 16px, 8px, 999px |

| Control signature | Frames with one example per frame |
|---|---|
| 0px / clear / 0px | Home (All games) · Games (All 63 puzzles) · Compete (Play today’s Daily) · Shop (Add Holo Foil to your wishlist) · You (Settings) · Lobby (H Host Hana Host, guest) · Round (Continue (3s)) · Overall (Continue (8s)) · Reveal (Play again) · Arcade reveal (0 of 200: 0 of 77 bricks, 0 of 107 hits, No input: 0 points. Open the breakdown) · Finish (1st, Host Hana: 224 points. Show round scores) · Room reveal (0 of 200: 0 of 67 bubbles, No input: 0 points. Open the breakdown) |
| 0px / clear / 0px / shadow | Round (M Mia) |
| 12px / clear / 0px | Home (Box Six, Logic) · Games (Compete) · Compete (Compete) · Shop (Compete) · You (Compete) · Lobby (Room options) · Round (Room options) |
| 12px / clear / 1px | Round (Messages) |
| 12px / flat / 1px | Lobby (Messages) · Overall (Messages) · Reveal (See breakdown) · Arcade reveal (See breakdown) · Finish (Messages) · Room reveal (See breakdown) |
| 12px / gradient / 0px | Compete (Practise a game) · You (Customise card) · Lobby (Copy link) · Reveal (Back) · Arcade reveal (Back) · Finish (Share) |
| 12px / gradient / 0px / shadow | Home (Create room) · Games (Attention · 7) |
| 16px / flat / 0px / shadow | You (Save your progress) |
| 16px / gradient / 0px / shadow | Home (Open: Box Six) |
| 8px / clear / 0px | Home (Your profile) · Games (Arcade · 56) · Compete (Arcade) · Shop (Pass) · Room reveal (Room) |
| 8px / flat / 0px / shadow | Room reveal (Your run) |
| 8px / gradient / 0px / shadow | Games (Puzzles · 63) · Compete (Daily 100) · Shop (Shop) |
| 999px / clear / 0px | Shop (3,240 coins. Get coins) |

| Card signature | Frames with one example per frame |
|---|---|
| 12px / flat / 0px | Overall (rs-row) |
| 12px / flat / 0px / shadow | Home (jz-tile) · Games (jz-tile) · Overall (rs-row) |
| 12px / flat / 1px | Lobby (rs-cell) |
| 14px / gradient / 0px / shadow | Reveal (nex-plate) |
| 16px / flat / 0px | Round (rs-list) · Overall (rs-list) |
| 16px / flat / 0px / shadow | You (jz-row) · Lobby (room-chat-bar) |
| 16px / gradient / 0px / shadow | Home (hp-daily) · Compete (cp-calm) · Shop (shop-tile) |
| 20px / gradient / 1px / shadow | Reveal (reveal-tray) |
| 28% / flat / 0px / shadow | Home (game-icon) |
| 8px / flat / 0px | Finish (rs-list) |
| 8px / flat / 0px / shadow | Arcade reveal (retro-summary) · Room reveal (srs) |
| 8px / gradient / 1px / shadow | Reveal (nex-glass) |
| 8px 8px 4px 4px / flat / 3px | Finish (jzcard) |
| cut 0px / gradient / 0px / shadow | Home (hp-banner) · Games (gm-hero) · Compete (cp-standing) · Shop (shop-set) |

C. The shared Button API has four variants (gold, secondary, quiet, icon) and eight height values (36, 44, 46, 48, 50, 52, 58, 60 px). Gold has two angled cut values, 14 and 8 px, on pseudo-elements. For example, Home Play’s computed hit box is clear and square in this table while its painted face is cut. The source radius tokens are 8, 12, 16 and sheet 20 px. Sources are `src/design/components/Button.tsx`, `components.css` and `tokens.css`.

## 4 · Simultaneous hit targets

B, one frame at the top, without scrolling. I counted enabled button, link, form, summary, button/tab/switch role elements and HTML elements with React click, pointer-down or touch-start handlers. Clipped to viewport and overflow ancestors, minimum visible width and height over 1 px, ancestor opacity at least 0.05, no hidden or inert ancestor. The clipped centre had to hit the element or a descendant via `elementFromPoint`. A partially visible control can count. Child handlers and parent targets can both count. These are point hits, not a test of every handler. A board drawn as a single surface can expose a single target or none. Internal canvas zones, SVG-only targets and keyboard commands are uncounted. A current tab and two controls that open the same sheet count individually. Labels are shortened to identify the targets.

| Frame | N | Targets, in DOM order |
|---|---|---|
| Welcome | 6 | Sign in • Ascend • Blockzone • Join a room • Skip • beta terms |
| Home | 14 | Your profile • Play • Create room • Join room • Play: Daily Puzzle • Play: Daily Arcade • Open: Box Six • All games • Hover, Retro • Box Six, Logic • Home • Games • Compete • You |
| Games | 21 | Search games • Puzzles · 63 • Arcade · 56 • Matchmaker, game of the week • Play Matchmaker • All 63 puzzles • Word · 8 • Number · 7 • Speed · 9 • Attention · 7 • Pattern · 13 • Logic · 19 • Two-minute warm-up • Think it through • Numbers on your mind • Shapes and spaces • Wordplay • Home • Games • Compete • You |
| Compete | 11 | Play today’s Daily • Practise a game • See the Daily top 100 • Rating • Puzzles • Arcade • Daily 100 • Home • Games • Compete • You |
| Shop | 15 | 3,240 coins. Get coins • Shop • Pass • Plus • Try the City Lights set on, 6 items, 5,500 coins • Browse all • Obsidian, Elite frame, 1,600 coins • Add Obsidian to your wishlist • Holo Foil, Elite card back, 1,600 coins • Add Holo Foil to your wishlist • Home • Games • Compete • Shop • You |
| You | 7 | Settings • Customise card • Save your progress • Home • Games • Compete • You |
| Lobby | 6 | Room options • Share • Copy link • H Host Hana • Mia (you): change your colour and icon for this room • Messages |
| Round | 7 | Room options • H Host Hana • M Mia • T Theo • N Never Ned • Messages • Continue (3s) |
| Overall | 3 | Room options • Messages • Continue (8s) |
| Reveal | 6 | Turn sound off • Score strip • See breakdown • Back • Challenge a friend • Play again |
| Arcade reveal | 6 | Turn sound off • Score strip • See breakdown • Back • Challenge a friend • Play again |
| Finish | 7 | Room options • 1st, Host Hana: 224 points. Show round scores • 2nd, Theo: 26 points. Show round scores • 3rd, Mia (you): 19 points. Show round scores • 4th, Never Ned, left: 0 points. Show round scores • Messages • Share |
| Room reveal | 5 | Turn sound off • Score strip • See breakdown • Your run • Room |
| Return Home | 15 | Your profile • Play again • Create room • Join room • Play: Daily Puzzle • Play: Daily Arcade • Open: Box Six • All games • Gridlock, Pattern • Hover, Retro • Box Six, Logic • Home • Games • Compete • You |
| Host alone | 8 | Leave • Room options • Share invite • Copy link • Lock • Room settings • Ali (you): change your colour and icon for this room • Messages |
| Invite | 3 | Your name • Join room • Home |
| Room intro | 3 | Game menu • Messages • Ready |
| Locked | 6 | Game menu • Messages • React 👍 • React 😂 • React 😮 • React 🔥 |
| Name | 2 | field • Keep this name |
| What next | 3 | Friends • Daily • Go to Home |
| Rooms | 4 | Back • Change your name • Join a room • Create a room |
| Settings | 14 | Back • Sign in or create an account Keep your progress on • Dark • Light • Match my device • Bar • Ring • Chip • Increase contrast • Sound effects • Music • Announcer voice • Commentator • Sound effects volume |

| Frame | N | Targets, in DOM order |
|---|---|---|
| Desktop Home | 24 | Your profile • Play • Home • Games • Compete • You • Daily • Leaderboards • Friends • Challenges • Badges • Search games • Settings • Joulz home • Play • Create room • Join room • Play: Daily Puzzle • Play: Daily Arcade • Open: Box Six • All games • Hover, Retro • Box Six, Logic • Save your progress |
| Desktop Games | 35 | Your profile • Play • Home • Games • Compete • You • Daily • Leaderboards • Friends • Challenges • Badges • Search games • Settings • Joulz home • Search games • Puzzles · 63 • Arcade · 56 • Matchmaker, game of the week • Play Matchmaker • All 63 puzzles • Word · 8 • Number · 7 • Speed · 9 • Attention · 7 • Pattern · 13 • Logic · 19 • Two-minute warm-up • Think it through • Numbers on your mind • Shapes and spaces • Wordplay • Save your progress • None scheduled yet Public games show here and in C • Daily Puzzle 6 rounds Play • Daily Arcade 3 rounds Play |
| Desktop Compete | 23 | Your profile • Play • Home • Games • Compete • You • Daily • Leaderboards • Friends • Challenges • Badges • Search games • Settings • Joulz home • Play today’s Daily • Practise a game • See the Daily top 100 • Rating • Puzzles • Arcade • Daily 100 • Daily Puzzle 6 rounds Play • Daily Arcade 3 rounds Play |
| Desktop You | 17 | Your profile • Play • Home • Games • Compete • You • Daily • Leaderboards • Friends • Challenges • Badges • Search games • Settings • Joulz home • Settings • Save your progress • Customise card |

| Game | N including menu | In addition to Game menu |
|---|---|---|
| Nucleus | 15 | Progress, 10 letter tiles, Shuffle, Clear, Enter |
| Exact | 11 | 6 number tiles, +, −, ×, ÷ |
| Ascend | 25 | 24 numbered circles |
| Double Take | 4 | 2 pictures, Next picture |
| Pipeline | 37 | 36 pipe cells including the red valve |
| Box Six | 45 | 36 cells, 6 digit keys, Pencil, Clear |
| Breaker | 2 | Breaker surface |
| Swish | 2 | Swish surface |
| Free Cell | 2 | Free Cell board |
| Swerve | 3 | Steering surface, Lance |
| The Reactor | 2 | Reactor surface |
| Gemstone | 2 | Gemstone |

B, Daily Puzzle. Using the same simpler centre check as the gap trace, at 32.378 s I counted 6 buttons (Back, Daily Puzzle, Daily Arcade, Change name, Play, Daily top 100). At 677.832 s there were 3 on the last answer (sound, score strip, breakdown). At 684.884 s there were 9 on the score card (Back, six games, Share, Today’s board).

## 5 · Reading load

B, one new-player trace, cumulative. Zero was before navigation, so load time is in the clock. These are **exposures** on one timed path. The unit is one newly visible DOM text fragment. For each detailed sample I compared its multiset of trimmed, whitespace-normalised fragments to the previous one and counted positive differences. A returning label counts again after disappearing. A persistent label counts once. I skipped splash-animation samples without action hits. The viewport filter is the one in §6. Detail samples were taken on logged changes after 400 ms or the next heartbeat. There can be text behind another layer, missing short flashes, and split words or sentences at element boundaries.

| Elapsed | Detail samples | Alphabetic words | Numeric groups | Punctuated spans | Words in spans | Mean words per span | Longest fragment in words |
|---|---|---|---|---|---|---|---|
| 1 min | 42 | 68 | 20 | 4 | 12 | 3.00 | 13 |
| 5 min | 219 | 441 | 91 | 25 | 140 | 5.60 | 20 |
| 10 min | 400 | 814 | 203 | 40 | 250 | 6.25 | 23 |

For the sentence mean I used runs ending in a period, question mark or exclamation mark in a single fragment, with at least two alphabetic words. Labels without terminal punctuation are in the word counts only. The 23-word Settings fragment was “On a computer or a sideways tablet. Phone games show a ring round the game’s icon, with the last ten seconds in red.”

The choice showed six targets including Skip. The lesson restricted taps to one coin and then exposed Go. No read-completion or scroll gate was encountered before the first move (0 enforced words). The instruction at that move was “Tap the lowest number” (4 alphabetic words). The number a person actually had to read to understand it is unmeasured.

Observed landmarks in seconds, from the same trace. Choice hit targets 23.206, lesson coin 32.882, Go available 38.104, timed play 41.601, Continue 88.368, name 95.310, What next 102.600, Home 111.900, Games 133.087, Exact intro 154.3, Compete 222.8, guest Shop request 251.3 followed by Home 254.2, You 283.3, Daily load 318.3, Ascend intro 359.5, Rooms 426.7, Settings 463.1, Games 522.3 and Home again by 593.2. The last Games visit was a retired Flash link. No Flash round is counted in the play sample.

## 6 · Text density

B, 20 Practice pairs, Normal level as dealt. Categories from `src/lib/duel/catalogue.data.ts` and the six display groups in `arcadeGroups.ts`. One early play sample per game and one initial answer page from the same attempt. No moves in this batch. The browser clock advanced 210 s after the play capture, then in 5 s steps if still waiting, pressing Continue where present. These runs supply no timing data.

For each nonblank DOM text node I took every client rectangle of a Range over that node, clipped as in §4 but without the hit or inert test. I rounded edges to CSS pixels and marked the rectangle on a 390 × 844 mask. Area is the union divided by 329,160, expressed as a percentage. Rectangles include spaces and gaps within a run and can overlap other elements. This measures text layout footprint, not ink. It includes DOM HUD, labels, hints, numbers, symbols and board letters. It excludes art baked into images, canvas/WebGL lettering and CSS-generated content. It can include covered elements. A whole-screen percentage including all art text was not measured.

Alphabetic words are runs of Latin letters including internal apostrophes and hyphens, numbers are digit runs with internal decimal or thousands separators. Thus “0 / 24” is two numbers. Symbols contribute area even without words or numbers.

| Group | Game · ID | Play words | Numbers | Area | Reveal words | Numbers | Area |
|---|---|---|---|---|---|---|---|
| Word | Nucleus · wordsmith | 14 | 1 | 4.26% | 59 | 18 | 13.96% |
| Word | Forage · wordhunt | 37 | 38 | 11.59% | 67 | 54 | 15.89% |
| Number | Exact · target | 7 | 8 | 18.61% | 34 | 19 | 9.31% |
| Number | Counterweight · balance | 4 | 32 | 4.69% | 23 | 40 | 8.01% |
| Speed | Ascend · numhunt | 2 | 25 | 10.82% | 21 | 33 | 8.38% |
| Speed | Snap · snap | 2 | 0 | 2.16% | 63 | 41 | 11.81% |
| Attention | Double Take · spotdiff | 4 | 2 | 1.41% | 59 | 8 | 10.88% |
| Attention | Matchmaker · pairmatch | 1 | 1 | 0.88% | 25 | 10 | 6.40% |
| Pattern | Pipeline · pipes | 3 | 2 | 1.01% | 24 | 5 | 5.68% |
| Pattern | Skid · iceslide | 3 | 2 | 0.78% | 26 | 5 | 5.89% |
| Logic | Box Six · sudoku | 5 | 32 | 3.76% | 23 | 60 | 11.04% |
| Logic | Polypotions · tubes | 5 | 2 | 1.64% | 23 | 35 | 7.66% |
| Retro | Breaker · breaker | 1 | 1 | 0.69% | 22 | 9 | 5.19% |
| Retro | Hover · hover | 1 | 1 | 0.56% | 20 | 6 | 4.71% |
| Retro | Blockzone · blockfall | 1 | 1 | 0.87% | 19 | 5 | 4.74% |
| Sports | Swish · bintoss | 1 | 1 | 0.57% | 15 | 4 | 3.60% |
| Cards & Board | Free Cell · freecell | 2 | 1 | 0.74% | 22 | 10 | 5.50% |
| Action | Swerve · swerve | 1 | 1 | 0.66% | 14 | 3 | 3.73% |
| Strategy | Gemstone · matchup | 1 | 1 | 0.86% | 25 | 12 | 5.95% |
| Joulz | The Reactor · reactor | 2 | 1 | 0.97% | 20 | 6 | 4.98% |

## 7 · Colour and brightness

P, control face against its surroundings. I used a local brightness step of **less than 1.50∶1** as a reporting cut. For each enabled hit box at least 25 × 23 px, left edge at least 4 px in, with a computed fill or image, I took two 3 × 3 samples at mid-height, 5 px inside and 3 px outside the left edge. The table shows the median-luminance pixel from each patch, first matching control per class string (first three classes) per tested PNG. Coordinates in CSS px from top left. Samples include gradients, shadows and any art at the points. They compare the face to its neighbour, not the lettering or a separate keyline.

sRGB channels divided by 255, linearised with c/12.92 through 0.04045 and ((c + 0.055)/1.055)^2.4 otherwise. L = 0.2126 R + 0.7152 G + 0.0722 B. Ratio = (lighter L + 0.05) / (darker L + 0.05), rounded to two places after filtering. Scope is the indexed phone tabs, Exact and Breaker reveals, and 20 play PNGs. The scan does not cover every pixel of a target, moving canvas objects or controls without their own painted box.

| Page | Control | Inside / outside centres | Inside | Outside | Contrast |
|---|---|---|---|---|---|
| Home | Create room | 33, 364 / 25, 364 | #192848 | #1B424E | 1.35∶1 |
| Home | Play: Daily Puzzle | 21, 520 / 13, 520 | #1B274B | #121723 | 1.23∶1 |
| Games | Word · 8 | 21, 437 / 13, 437 | #1D2A50 | #121825 | 1.27∶1 |
| Compete | Practise a game | 41, 266 / 33, 266 | #1C2A52 | #0C1326 | 1.32∶1 |
| You | Customise card | 21, 238 / 13, 238 | #1C2A52 | #171D2A | 1.21∶1 |
| You | Save your progress | 21, 331 / 13, 331 | #101A33 | #151B28 | 1.00∶1 |
| Reveal | See breakdown | 267, 98 / 259, 98 | #0D201A | #1A412D | 1.48∶1 |
| Reveal | Back | 21, 806 / 13, 806 | #1C2A52 | #050909 | 1.43∶1 |
| Reveal | Challenge a friend | 98, 806 / 90, 806 | #1C2A52 | #060A09 | 1.42∶1 |
| Arcade reveal | Back | 21, 806 / 13, 806 | #1C2A52 | #0C0508 | 1.44∶1 |
| Arcade reveal | Challenge a friend | 98, 806 / 90, 806 | #1C2A52 | #0E0608 | 1.43∶1 |
| Box Six | Row 1 column 2, empty, cage 7 | 75, 141 / 67, 141 | #FFFFFC | #FFFFFC | 1.00∶1 |

P, separate game-art sample from [Double Take](gspotdiff.png). The changed lantern in the lower picture at (109, 590) measured `#694B5A` against `#15488A` at (120, 590), **1.18∶1**. In the upper picture the lit lantern at (109, 236) was `#D2BE9F` against `#756D6A` at (120, 236), **2.80∶1**. Same patch rule, coordinates chosen by eye. The Box Six outside sample is the adjacent cell, so the ratio is between cell fills.

### Frame index

P. Browser PNGs at one image pixel per CSS pixel. Each screenshot immediately followed its DOM sample. Animated content can advance between the two.

[Home](MHome.png) · [Games](MGames.png) · [Compete](MCompete.png) · [Shop](MShop.png) · [You](MYou.png) · [Reveal](vtarget.png) · [Arcade reveal](vbreaker.png) · [Desktop Home](DHome.png) · [Return Home](phoneReturn.png)

| Game | In play | Answer |
|---|---|---|
| Nucleus | [Play](gwordsmith.png) | [Reveal](vwordsmith.png) |
| Forage | [Play](gwordhunt.png) | [Reveal](vwordhunt.png) |
| Exact | [Play](gtarget.png) | [Reveal](vtarget.png) |
| Counterweight | [Play](gbalance.png) | [Reveal](vbalance.png) |
| Ascend | [Play](gnumhunt.png) | [Reveal](vnumhunt.png) |
| Snap | [Play](gsnap.png) | [Reveal](vsnap.png) |
| Double Take | [Play](gspotdiff.png) | [Reveal](vspotdiff.png) |
| Matchmaker | [Play](gpairmatch.png) | [Reveal](vpairmatch.png) |
| Pipeline | [Play](gpipes.png) | [Reveal](vpipes.png) |
| Skid | [Play](giceslide.png) | [Reveal](viceslide.png) |
| Box Six | [Play](gsudoku.png) | [Reveal](vsudoku.png) |
| Polypotions | [Play](gtubes.png) | [Reveal](vtubes.png) |
| Breaker | [Play](gbreaker.png) | [Reveal](vbreaker.png) |
| Hover | [Play](ghover.png) | [Reveal](vhover.png) |
| Blockzone | [Play](gblockfall.png) | [Reveal](vblockfall.png) |
| Swish | [Play](gbintoss.png) | [Reveal](vbintoss.png) |
| Free Cell | [Play](gfreecell.png) | [Reveal](vfreecell.png) |
| Swerve | [Play](gswerve.png) | [Reveal](vswerve.png) |
| Gemstone | [Play](gmatchup.png) | [Reveal](vmatchup.png) |
| The Reactor | [Play](greactor.png) | [Reveal](vreactor.png) |
