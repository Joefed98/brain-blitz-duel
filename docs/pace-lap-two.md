# Pace, second lap

Follow-up to the [first table](pace-measurements.md) and [standard](pace-standard.md). All browser observations use the same local production Node setup, throttled Chromium, touch emulation, 2× CPU slowdown and 80 ms at 10/2 Mbps unless noted. No phone or live server. Baseline for this lap is be59f6e9b3. Comparisons are individual runs on a shared four-core host. Values in ms, 390×844 first and 375×667 second.

## Home

| Metric | 390 before → after | 375 before → after |
|---|---|---|
| First content, goal ≤1000 | 1760 → 1652 F | 1604 → 1260 F |
| Home banner and launch dismissed | 8254 → 7601 | 7852 → 6592 |

The dial sheet now starts before the route head. The client build selects active art once and packs the sound manifest without the recording catalogue. The client catalogue chunk fell from 355,255 to about 212,000 bytes before compression. The art now splits across the shared avatar and selected cosmetics modules. The generated values match every original entry. Standalone Node now negotiates gzip, which Cloudflare handles independently. The 390 trace recorded 4,561,842 → 1,278,907 bytes across completed resource entries, excluding the document and opaque responses. Do not extrapolate that transfer saving to a compressed edge. One additional 390 baseline run timed out at 90 s. A third-party challenge script reported a tunnel error in this environment.

The browser still requested about 200 resources. Later imports and hydration remain substantial. Both cold paints failed. On local tester accounts the Shop marker took 1792 → 961 and 3745 → 2717, the Pass marker 259 → 280 and 364 → 1094. Those markers do not guarantee that rewards have arrived.

## Enter and audio

A direct link can unlock audio on the first move. The 375 baseline showed Enter queuing behind sound requests still outstanding nearly six seconds after they started. On HTTP/1.1 during live play, sound prefetch now takes at most four of the browser’s usual six connections. The game’s own cues go first on unlock. A lazy slot index avoids scanning every recording for each group on each readiness test. The set of required files and Ready gate are unchanged. Nucleus guards duplicate input immediately and uses inert while checking to avoid rebuilding the orbit.

| Five-tile attempt | 390 before → after | 375 before → after |
|---|---|---|
| Pending feedback ≤100 | 127 → 402, 357 F | 245 → 193 F |
| Request start to response end | 113 → 104, 114 | 918 → 103 |
| Visible verdict | 432 → 753, 1111 | 1751 → 540 |

The startup-only build in between gave 142/376 and 127/664 for acknowledgement/verdict. A second 375 attempt timed out before the board was playable. All completed samples were server rejections. The fetch queue is only part of the problem. The browser waited as much as 369 ms before issuing the request. Verify in a device trace with a real audio path.

## Long lists and labels

The 60-level pass can mount hundreds of fitted labels. FitText formerly wrote a size and forced a layout read for each pixel of each label. It now reads a round of widths together before applying the next set of sizes, preserving the floor, tightening and wrapping. ResizeObserver watches the box instead of also forcing a width read on every unchanged clock tick.

| Warm destination ≤1000 | 390 startup build → batched labels and audio | 375 startup build → batched labels and audio |
|---|---|---|
| Shop | 961 → 2796 F | 2717 → 3447 F |
| Pass | 280 → 596 P | 1094 → 512 P |

This run does not establish a Shop improvement. The route marker can precede a populated list. The wait includes the transition out of the preceding screen.

## Startup imports

The compressed build still needed 159 JavaScript files in its static entry graph. The build now groups the entry’s mandatory dependencies, follows whole existing shared groups to avoid splitting them, and keeps the React runtime separate. Dynamic screens and game imports stay independently loadable. An earlier local experiment produced a circular initialization error and was discarded before push.

| Home | 390 compressed → grouped | 375 compressed → grouped |
|---|---|---|
| Completed JavaScript resources through marker | 176 → 21 | 176 → 20 |
| Completed resource bytes | 1,278,907 → 1,135,754 | 1,283,372 → 1,135,813 |
| First content ≤1000 | 1652 → 1860 F | 1260 → 2604 F |
| Banner and launch dismissed | 7601 → 5747 | 6592 → 6302 |

The grouped trace ran alongside checks. Time to first response rose from 837 to 1091 and 124 to 1470 ms. The large common chunk is a cache invalidation trade-off. This reduces requests and still leaves work before interactivity.

## Practice play frame

The Practice route used to rebuild the whole play shell at the timer cadence. The static frame now receives only changes to its own props. The timer, live board and finish still receive the current tick and callbacks through context. No deadline or time sample was changed.

At 390 the seven-game probe before → after the frame and startup grouping changes gave these mean gaps in ms. Nucleus 171.9 → 176.6, Box Six 20.9 → 19.8, Ascend 18.1 → 17.3, Tilt insufficient → 22.8, Ink Bridge 38.9 → 19.4, Swing 31.6 → 21.1, Orbit 55.5 → 34.6. The first game still stalls. These short no-input runs cannot isolate the two changes.

## Lobby and shared phases

Previously a stale full read could lose the room ticket yet overwrite the players and scores. One React snapshot now holds the phase, seats, results and released puzzles. Full reads publish together, with separate ordering for newer pushed seats and results. This is a client snapshot assembled from existing access-controlled reads, not a new database transaction. The initial clock measurement overlaps the reads. The reveal request stays alive if a score arrives mid-request, with a re-read if the server withheld the answer. The lanes button points back to the answer while lanes are up.

Under suppressed join broadcasts, Start appeared at 7884 → 8285 and 11522 → 7265. Both joins recovered. There is no consistent timing gain. The three-seat production run used the same local bot host and two throttled seats as the first lap. Both saw the finish, with no errors in the playthrough log. Numbers are observed dwell in round order.

| Visible phase / goal | 390 before → after | 375 before → after |
|---|---|---|
| Answer 8000 | 2140/3810/7140 → 7380 F / 5300 F / 9820 P | 6780/6220/11090 → 7670 F / 4630 F / 7880 F |
| Lanes 6000 | 6710/5000 → 7880 P / 7260 P | 7660/9970 → 7630 P / 7040 P |
| Round board 5000 | 5720/6830 → 6150 P / 6040 P | 6950/4860 → 5940 P / 6190 P |
| Overall 8000 | 10840/11000 → 6020 F / 7750 F | 7800/7940 → 7150 F / 7710 F |

Late handoff, server delivery and the first rendered frame can still eat into shared windows. The answer can be revisited while lanes are up. No extra time is inserted into an existing match. Keep the late readings as failures even if sampling or an allowed early advance explains some of the difference.

## Practice reveal

A profile during a Nucleus attempt included Flip code. AnswerReveal was importing the whole arcade renderer registry to ask whether a game belongs to it. It now uses the lightweight type set covered by game-code-split-check. The Practice reveal static graph fell from 482 → 204 output files, 6,836,556 → 1,327,303 uncompressed bytes excluding the two shared startup groups from the byte count. These are dependencies, not measured network traffic.

The first Nucleus probe at 390 went from 176.6 to 27.8 ms mean frame gap in the first two seconds. In two fresh runs per size pending took 124/235 and 144/142 ms, all over 100. Verdict took 535/569 and 451/281 ms. Shop took 1700/1842 F and Pass 802/537 P. These runs include the earlier changes, different deals and host variability.

## Route repeat

React emitted the opening link after the managed route links despite its position in JSX. Giving it the same stylesheet precedence moves it from seventh to first in the actual HTML. The previous grouped build measured 1352 / 3851 and 1716 / 4204 for Home paint / ready. The table uses the first lap as baseline throughout. Cold rows test FCP ≤1000, followed by the launch-dismissed DOM marker. Warm rows test the DOM marker ≤1000. Neither proves usability.

| Destination | 390 before → repeat | 375 before → repeat |
|---|---|---|
| Cold /daily | 1364 F / 6695 → 1784 F / 13245 | 1208 F / 7016 → 1344 F / 3648 |
| Cold /practice?game=numhunt | 1024 F / 10230 → 1536 F / 7597 | 1080 F / 11952 → 872 P / 5205 |
| Cold / | 1696 F / 8974 → 1440 F / 3934 | 1380 F / 7375 → 848 P / 3234 |
| Warm /account | 544 P → 953 P | 659 P → 457 P |
| Warm /practice | 1543 F → 460 P | 557 P → 1102 F |
| Warm /daily | 728 P → 526 P | 644 P → 445 P |
| Warm /rated | 2522 F → 1437 F | 1501 F → 1487 F |
| Warm /rooms | 968 P → 268 P | 408 P → 268 P |
| Warm /profile | 713 P → 487 P | 423 P → 628 P |
| Warm /leaderboards | 409 P → 314 P | 429 P → 557 P |
| Warm /tournaments | 331 P → 273 P | 235 P → 330 P |
| Warm /settings | 537 P → 601 P | 1069 F → 478 P |
| Warm /practice?game=numhunt | 1464 F → 1125 F | 1253 F → 1414 F |
| Shop | 2014 F → 1065 F | 2151 F → 2339 F |
| Pass | 1391 F → 339 P | 1106 F → 1056 F |

The 390 Daily cold entry was the first navigation after starting the new local server. The preceding grouped build measured 1152 / 2974 and 1420 / 4071. The variance and the regressions above matter. These samples include the reveal import changes and a different server process.

## Separate the shared answer from clips

The room now starts its answer and podium load independently of the replay screens. The replay analysis still warms for live rooms after the screens arrive. Async runs only request the answer group. The answer and podium group shrank from 545 files / 7,333,878 bytes to 179 / 1,023,808. Replays still have a large separate graph (490 / 6,752,551, overlapping). Practice went from 204 / 1,327,303 to 189 / 1,071,990 by warming the final table separately for the five games that need it. Counts use the previous graph method.

Two more Nucleus rejections at each size took 162/225 and 128/164 to show pending (F), then reached verdict at 297/389 and 249/534 from Enter. The three-seat room completed three rounds with no logged errors. Different games and deals limit attribution. Compare the middle run above with this one.

| Phase | 390 repeat | 375 repeat |
|---|---|---|
| 3, each 1000 | 1210/950/900 F | 390/1030/1010 F |
| 2, each 1000 | 710/940/1020 F | 1100/1030/990 F |
| 1 to next screen, 1000 | 2030/2620/1920 F | 1800/2300/1540 F |
| Answer 8000 | 7170 F / 6090 F / 8110 P | 7550 F / 5290 F / 10030 P |
| Lanes 6000 | 7510 P / 7110 P | 7520 P / 7320 P |
| Round board 5000 | 6270 P / 6020 P | 6160 P / 6130 P |
| Overall 8000 | 6960 F / 7140 F | 7200 F / 6570 F |

The countdown samples include observation and handoff delays. The screens can now arrive earlier, but the shared clock still starts before a late client has everything it needs. A guaranteed full read for every player would require a new protocol for future rooms, with bounded readiness and a shared future start. No stamp or server clock changed.

## Warm repeat and input trace

A further cold tour gave FCP / ready at 390 and 375 of 1496 / 4332 and 808 / 3316 on Daily, 2148 / 6639 and 1196 / 5232 on direct Practice, 1492 / 3971 and 1432 / 5081 on Home. Warm Games took 460 / 562, Daily 508 / 488, Ranked 1315 / 1844, direct Practice 1172 / 1460, Shop 850 / 1243 and Pass 262 / 550. The long first Daily run did not recur. Ranked and direct Practice missed on both sizes again.

In a further Nucleus trace the scripted Enter click returned in 9 / 7 and a DOM observer saw disabled at 17 / 19. The first animation frame showing pending was 142 / 119, a fail on both. Verdict came at 277 / 375. The gap is between the DOM change and the frame, including synchronous style and layout work. An empty message after Enter does not identify a rejection reason.

## Full game repeat

Run `PACE_PORT=4401 bun scripts/pace-tour.ts 390 frames` against a disposable local production stage, then repeat for 375. This sweep used the build with the lightweight reveal predicate (16303b0826), before the further room, card and individual game refinements. Same two-second no-input Practice interval after the first 250 ms, direct quick starts through Settings. The repeat returned to Settings without advancing the wall clock. The first table includes longer retries for sparse samples. Deals vary, the original had competing work, and the repeat ran one viewport at a time. Treat this as a comparison of observed runs, not a controlled attribution to the patches. The external challenge script failed to load on both sweeps.

| Measurement | 390 first lap → repeat | 375 first lap → repeat |
|---|---|---|
| Median quick start to play, including count | 7695 → 4887 | 7599 → 4965 |
| Median of mean gaps | 45.2 → 20.7 | 44.9 → 20.4 |
| Passed | 39 → 96 | 38 → 98 |
| Failed | 80 → 23 | 81 → 21 |

Each cell is mean/p95 gap in ms with pass or fail against the unchanged mean limit. All 238 repeat cells have samples. Top Bins and The Storm went from pass to fail at 375. A passing mean can still hide a bad hitch.

| Game | Mean cap | 390 before → repeat | 375 before → repeat |
|---|---|---|---|
| Nucleus | 33.40 | 249.5/393 F → 34.2/166 F | 201.7/279 F → 29.2/125 P |
| Interlock | 33.40 | 42.7/180 F → 19.6/44 P | 190.1/563 F → 21/63 P |
| Counterweight | 33.40 | 296.4/535 F → 17.2/23 P | 562.6/1514 F → 19.6/22 P |
| Exact | 33.40 | 24.1/76 P → 17.6/24 P | 228.8/1402 F → 17.1/23 P |
| Ascend | 33.40 | 25.9/78 P → 17/23 P | 25.6/77 P → 19.4/40 P |
| Double Take | 33.40 | 23/45 P → 16.6/20 P | 22.9/44 P → 17.5/25 P |
| Forage | 33.40 | 41/96 F → 17.2/20 P | 27.9/87 P → 24.2/59 P |
| Gridlock | 33.40 | 119.9/503 F → 23/89 P | 86.2/327 F → 23.4/63 P |
| Tessellate | 33.40 | 54.2/320 F → 21.7/55 P | 81/849 F → 21.5/49 P |
| Pipeline | 33.40 | 102.5/291 F → 18.6/26 P | 48.5/178 F → 17.1/25 P |
| Box Six | 33.40 | 80/248 F → 19/28 P | 38.4/105 F → 18/32 P |
| Chroma Lines | 33.40 | 105.1/759 F → 37.5/146 F | 36.2/172 F → 28.4/106 P |
| Skid | 33.40 | 41.2/290 F → 18/27 P | 37/129 F → 19.2/28 P |
| Heave | 33.40 | 45.2/110 F → 17.6/28 P | 49/148 F → 17.6/20 P |
| Lightbender | 33.40 | 51.4/305 F → 23.1/29 P | 107.9/558 F → 18.5/21 P |
| Hanoi | 33.40 | 37.5/113 F → 21.5/54 P | 27.3/106 P → 18.3/42 P |
| Labyrinth | 33.40 | 29.2/94 P → 19.4/35 P | 34.5/121 F → 17.3/20 P |
| Polypotions | 33.40 | 31/181 P → 18.9/33 P | 24/56 P → 18.2/41 P |
| Safe Cracker | 33.40 | 33.7/161 F → 20.2/54 P | 28.5/119 P → 17.8/33 P |
| Bomb Defusal | 33.40 | 128.4/864 F → 22.1/53 P | 39.2/207 F → 19.7/42 P |
| Topsy-Turvy | 33.40 | 34.7/105 F → 18.4/35 P | 40.1/121 F → 20.1/46 P |
| Don’t Break the Chain | 33.40 | 38.2/192 F → 17.2/20 P | 33.2/74 P → 18.4/22 P |
| Mosaic | 33.40 | 42.4/208 F → 21.4/45 P | 118.8/630 F → 24.1/79 P |
| Matchmaker | 33.40 | 377.2/897 F → 34.3/155 F | 370.2/1067 F → 27.2/91 P |
| Colour Flood | 33.40 | 65/269 F → 21.4/69 P | 187.5/1018 F → 20.6/59 P |
| Turntable | 33.40 | 47.1/115 F → 16.7/22 P | 32.5/147 P → 18/19 P |
| Hover | 29.35 | 237.5/712 F → 31.7/46 F | 95.9/464 F → 28.7/41 P |
| Swerve | 33.40 | 333.2/395 F → 64.8/154 F | 45/101 F → 48.6/126 F |
| High Rise | 29.80 | 79.2/255 F → 26.5/46 P | 67.1/259 F → 23.3/34 P |
| Swish | 29.05 | 67.8/124 F → 43.2/83 F | 45.5/124 F → 30.9/65 F |
| Flightpath | 29.05 | 78.5/177 F → 21.5/35 P | 58/183 F → 19.2/31 P |
| Gemstone | 29.05 | 46.8/252 F → 25.7/68 P | 36.4/116 F → 18.6/33 P |
| Breaker | 29.05 | 101.5/282 F → 30.3/44 F | 54.3/122 F → 21.8/36 P |
| Pinball | 29.20 | 110.3/660 F → 24.3/37 P | 55.1/127 F → 26.6/57 P |
| Minefield | 33.40 | 82.6/313 F → 26.9/47 P | 136.4/502 F → 20.4/21 P |
| Mahjong Solitaire | 33.40 | 39.6/104 F → 22.6/35 P | 44.9/94 F → 17.1/25 P |
| Home Run | 33.40 | 182.3/593 F → 34.3/105 F | 493.7/942 F → 30.4/129 P |
| Top Bins | 33.40 | 167.1/349 F → 35.4/84 F | 29.5/48 P → 102.9/1166 F |
| Apex | 33.40 | 251.3/307 F → 82.1/99 F | 74.3/121 F → 52.5/103 F |
| Free Cell | 33.40 | 93.9/191 F → 19.8/33 P | 69.4/139 F → 24.5/42 P |
| Summit | 33.40 | 51.8/162 F → 31.5/46 P | 67/136 F → 34/100 F |
| Five Hands | 33.40 | 38.7/98 F → 32.4/51 P | 68.9/292 F → 24.2/31 P |
| Crazy Golf | 33.40 | 46.1/138 F → 38.3/84 F | 60.8/185 F → 35.2/73 F |
| Cue Ball | 33.40 | 59.7/172 F → 22.5/42 P | 22/58 P → 18.9/34 P |
| Curl Champ | 33.40 | 61.2/105 F → 25.5/48 P | 35.1/128 F → 22.1/49 P |
| Blockzone | 29.05 | 28.5/59 P → 17.9/28 P | 39.9/98 F → 20/34 P |
| Ringer | 29.05 | 40.8/78 F → 30.7/67 F | 58.4/125 F → 22.4/38 P |
| Puck Rush | 33.40 | 41.5/114 F → 25/94 P | 38.8/101 F → 16.9/25 P |
| Vertigo | 33.40 | 154.2/301 F → 99.1/208 F | 158.1/320 F → 116.2/653 F |
| Touchdown | 33.40 | 30.3/66 P → 18.1/29 P | 35.9/85 F → 19.2/29 P |
| Past Lives | 33.40 | 30/59 P → 23.3/69 P | 30/66 P → 18.2/24 P |
| Return to Sender | 33.40 | 333/762 F → 21.7/47 P | 35.5/158 F → 22.7/58 P |
| Swallow the Sun | 33.40 | 158/671 F → 35.8/43 F | 70.5/218 F → 26.4/46 P |
| Flail | 33.40 | 201.7/288 F → 63.2/84 F | 271.2/1631 F → 37.6/45 F |
| The Reactor | 33.40 | 102.1/410 F → 28.8/55 P | 72.8/159 F → 18.1/27 P |
| Outpost | 33.40 | 199.9/485 F → 26.1/106 P | 69.5/197 F → 20.8/45 P |
| Bring It Down | 33.40 | 198/357 F → 19.8/32 P | 413.3/611 F → 21.1/44 P |
| Rally | 29.05 | 53/176 F → 17.4/26 P | 60/275 F → 17.8/28 P |
| Coral Pop | 29.05 | 38.2/145 F → 17.1/22 P | 27.9/77 P → 16.8/21 P |
| Tempo | 29.05 | 45.8/128 F → 18.7/28 P | 74.9/230 F → 20.1/47 P |
| Meteor | 29.65 | 48.6/144 F → 17.8/34 P | 47.8/183 F → 17.7/30 P |
| Spacewalk | 29.05 | 72.4/212 F → 33.3/74 F | 47.5/140 F → 18.2/29 P |
| Moon Climb | 29.05 | 52.8/99 F → 27.2/59 P | 89.8/205 F → 20.3/31 P |
| Bonk | 29.05 | 67.3/143 F → 17.9/32 P | 24.8/51 P → 16.9/20 P |
| Tents and Trees | 33.40 | 26.1/41 P → 17.8/25 P | 21.5/54 P → 21.5/27 P |
| Shikaku | 33.40 | 30.3/167 P → 18/27 P | 41.8/279 F → 21.5/54 P |
| Lamplighter | 33.40 | 40.6/167 F → 18.2/26 P | 18.1/32 P → 18.9/26 P |
| Wavefront | 29.05 | 150.4/348 F → 22.3/38 P | 59.8/209 F → 35.2/72 F |
| Iron Wall | 29.05 | 82.4/319 F → 18.1/31 P | 29.8/51 F → 18.3/29 P |
| Roofbound | 29.50 | 163.2/420 F → 64.4/189 F | 157/368 F → 46.6/97 F |
| Rainbow Bridge | 29.05 | 77.8/233 F → 21.2/49 P | 57.1/191 F → 24.2/37 P |
| Fission | 29.05 | 31.7/86 F → 22.1/44 P | 41.3/101 F → 25.9/70 P |
| Orbit | 29.65 | 68.5/129 F → 45.5/126 F | 72.1/268 F → 32.8/55 F |
| Grappler | 30.70 | 103/594 F → 16.9/24 P | 36.4/85 F → 20.8/26 P |
| Tilt | 29.05 | 25.8/68 P → 18.2/25 P | 74.9/231 F → 17.2/27 P |
| Ball Tracker | 29.05 | 26/96 P → 17.4/21 P | 28.8/116 P → 18.9/26 P |
| Lookout | 33.40 | 30.2/117 P → 17.8/25 P | 27.6/102 P → 19.2/24 P |
| Roundabout | 33.40 | 23.2/47 P → 18.3/27 P | 31.7/78 P → 20.6/24 P |
| Strikeout | 33.40 | 22.5/51 P → 19/41 P | 23/39 P → 20.4/46 P |
| Swapword | 33.40 | 23.9/83 P → 17.7/20 P | 25.9/98 P → 21.8/70 P |
| Word Thief | 33.40 | 32.3/102 P → 16.9/22 P | 40.9/130 F → 18.3/25 P |
| Tenfall | 29.05 | 38.4/121 F → 17.9/31 P | 53.9/163 F → 26.5/73 P |
| Pull! | 29.05 | 221.6/972 F → 22.8/87 P | 47/169 F → 19.7/45 P |
| Downhill | 33.40 | 103.2/229 F → 61.4/155 F | 157/709 F → 80.9/120 F |
| Slipstream | 33.40 | 116.9/305 F → 90/252 F | 214.1/520 F → 173.4/227 F |
| Gold Rush | 33.40 | 51.2/184 F → 26.7/48 P | 67.5/361 F → 40.4/104 F |
| Stampede | 33.40 | 198.1/375 F → 163.3/402 F | 508.1/632 F → 121.3/556 F |
| Integer Pyramid | 33.40 | 26.3/68 P → 19.2/34 P | 174.5/1033 F → 17/23 P |
| Trail | 33.40 | 18.8/33 P → 18.4/30 P | 31.5/128 P → 20.7/31 P |
| Checkout | 33.40 | 26.9/84 P → 18.4/29 P | 28.7/75 P → 19.7/51 P |
| Ballpark | 33.40 | 22.6/65 P → 16.9/22 P | 19.5/36 P → 19.5/35 P |
| Loopline | 33.40 | 25.8/121 P → 20.4/22 P | 70.4/340 F → 19.1/25 P |
| Regions | 33.40 | 32.9/76 P → 18.7/22 P | 30.2/100 P → 21.9/28 P |
| Island Link | 33.40 | 20.2/65 P → 17.6/22 P | 26.8/114 P → 16.9/20 P |
| Kakuro | 33.40 | 31.2/139 P → 18.7/37 P | 21/45 P → 19.3/30 P |
| Crowns | 33.40 | 22.4/36 P → 18.4/28 P | 27/51 P → 19.1/40 P |
| Common Ground | 33.40 | 28.7/109 P → 20.6/69 P | 58.9/254 F → 32.6/178 P |
| Three Cups | 33.40 | 29.9/59 P → 21.4/49 P | 38.5/134 F → 19/37 P |
| Snap | 33.40 | 23.7/83 P → 20.1/36 P | 25/112 P → 19/31 P |
| Who Blows First | 33.40 | 23.6/85 P → 18.2/30 P | 65.5/280 F → 17.4/24 P |
| Trio | 33.40 | 22.8/48 P → 17.8/25 P | 24.7/65 P → 19.2/23 P |
| Rummy Rush | 33.40 | 20.4/51 P → 19.5/42 P | 25.6/60 P → 18/34 P |
| Night Shift | 33.40 | 54/166 F → 24.6/43 P | 37.5/96 F → 34/59 F |
| Hundred Metres | 33.40 | 38.1/79 F → 22.7/51 P | 28.4/73 P → 22.8/49 P |
| The Storm | 33.40 | 43.7/108 F → 18.3/33 P | 27.9/56 P → 35.5/104 F |
| Charge & Bank | 33.40 | 26.1/56 P → 23.3/42 P | 45.5/110 F → 37.2/110 F |
| Circuit Duel | 33.40 | 48.6/88 F → 31.7/48 P | 49.7/152 F → 32.1/47 P |
| Round Trip | 33.40 | 19.9/31 P → 17.2/24 P | 20.7/35 P → 19.3/33 P |
| True Colours | 33.40 | 27.3/90 P → 19.1/26 P | 36.6/162 F → 20.3/51 P |
| Landing Lights | 33.40 | 35.7/115 F → 19.1/31 P | 17.9/28 P → 17.2/23 P |
| Fragile | 33.40 | 33.4/59 P → 20.7/36 P | 25.1/54 P → 20.6/38 P |
| Codebreaker | 33.40 | 190.1/457 F → 187.6/516 F | 104.7/240 F → 91.3/193 F |
| Blueprint | 33.40 | 22.8/77 P → 19.2/29 P | 24/53 P → 18.2/36 P |
| Untangle | 33.40 | 29.3/91 P → 19.1/32 P | 21.7/69 P → 17/36 P |
| The Divide | 33.40 | 59.1/235 F → 21.3/43 P | 22/40 P → 18.1/28 P |
| One Match | 33.40 | 57.3/520 F → 21.6/29 P | 40.1/84 F → 25.3/43 P |
| Tight Fit | 33.40 | 58.9/216 F → 35.3/90 F | 125.7/1025 F → 44.8/140 F |
| One Bolt | 33.40 | 42.7/153 F → 23.4/43 P | 56.7/199 F → 27.1/48 P |
| Hit Me | 33.40 | 25.1/70 P → 20.1/41 P | 76.9/255 F → 39.5/126 F |

## Heavy game follow-ups

The same five-game order on both builds began with Codebreaker and Stampede, then Orbit, Apex and Vertigo. All entries below are mean/p95 in ms. The means use the same budgets as the full table. The CPU profiles used a separate five-second 390 sample, starting Stampede first.

Stampede was creating new font sizes for the projected gate labels every frame. A fixed font with a local transform keeps the changing projected size. Sampled CPU time in fillText fell from 765 to 25 ms in the profiles. The profiled mean fell from 248 to 151.4. Canvas work still dominates. The 2 s comparisons were 146.1/189 → 88.6/127 F and 176.4/253 → 76.2/157 F. This helps but still needs a cheaper renderer on slow hardware. Font hinting can vary at the new scale.

Codebreaker recreated SVG gradients for every tray peg on clock updates. Keep the definitions and tray pegs mounted. PuzzleFrame also disconnected and re-observed every size target after each child mutation, scheduling another initial measurement. It now subscribes only to changed elements. The profile saw 47 → 7 style recalculations taking 2122 → 93 ms, with a mean gap of 112 → 18.8. The two-second samples were 222.1/355 → 31/149 P and 145.7/284 → 83.6/232 F. The first game still has substantial stalls.

The other three controls had no renderer changes. Orbit 48.1/218 → 110.2/336 F and 150.1/426 → 124.2/264 F. Apex 73.9/98 → 184.1/274 F and 55.3/89 → 85.3/174 F. Vertigo 68.7/88 → 193.4/288 F and 72.6/179 → 86.1/103 F. The Apex and Vertigo profiles attributed 1328 and 548 ms to copying intermediate canvases. These timings vary widely with software rendering. A direct render path would have to preserve the join between the playable surface and the surrounding scene.

An experiment skipping the centring read on mutations inside the fixed-size Nucleus input was discarded. Pending was 172/157 and 223/121, verdict 494/445 and 593/391. DOM disabled happened at 27 and 17 on the instrumented attempts. The last targeted build included that experiment. The ordinary mutation measurement remains enabled in the branch. Keep the 100 ms misses open.

## Card picture repeat

The first Free Cell table arrived 810 and 449 ms after the rest of its reveal on two 390 runs. Start its optional module at intro mount, including quick starts, without waiting on it. In two more 390 tours the table canvas was present on the first reveal sample for all four active titles (Free Cell, Mahjong Solitaire, Summit and Five Hands). Pyramid is retired from new play and returned to Games. No stored round was used. This probe advanced the local wall clock to a Practice timeout after the frame sample as in the first table, then checked for the table canvas for up to five seconds. A DOM observation does not verify the pixels. Free Cell time to play was 9046 / 9033 before and 18838 / 8453 after, including a slow first run immediately after bringing up the new server. Its second after sample still missed the mean frame budget at 42.5.

## Final source verification

Rebuilt cbf4ecca80 from source after removing the experimental Nucleus exception. These are additional samples at the original slowdown. A comparison uses the same five-game order and process per width as the heavy-game probes, not a replacement for the full sweep. The Nucleus attempts used their own fresh browsers. Both were server rejections.

| Measurement | 390 before → final | 375 before → final |
|---|---|---|
| Nucleus pending ≤100, first lap baseline | 150 → 93 P | 129 → 136 F |
| Nucleus verdict from Enter | 4818 → 424 | 441 → 338 |
| Codebreaker mean/p95 ≤33.4 mean | 222.1/355 → 22.9/51 P | 145.7/284 → 25.7/78 P |
| Stampede ≤33.4 | 146.1/189 → 71.8/83 F | 176.4/253 → 74.3/110 F |
| Orbit ≤29.65 | 48.1/218 → 66.5/258 F | 150.1/426 → 259.2/369 F |
| Apex ≤33.4 | 73.9/98 → 78.4/214 F | 55.3/89 → 86.6/299 F |
| Vertigo ≤33.4 | 68.7/88 → 77.1/111 F | 72.6/179 → 87/117 F |

The independent arcade-lowend-check ran on the full-sweep production build (16303b0826) and failed all seven cases again. It includes longer play and a different CPU setting. The three normal-speed Tilt probes triggered reduced effects even though their median work was 10.2, 10.7 and 9.9. These are separate from the two-second Practice observations.

| 4× mean ≤33.33 and at least 60 frames | First lap → repeat | Repeat p95 | Frames |
|---|---|---|---|
| Tilt | 87.2 → 81.6 F | 216.6 | 115 |
| Ink Bridge | 47.3 → 57.3 F | 183.3 | 143 |
| Swing | 48.9 → 74.5 F | 199.9 | 122 |
| Orbit | 101.1 → 197.9 F | 433.4 | 48 |

## Checks this lap

Local production build and TypeScript no-emit pass. Git whitespace and unchanged bun.lock pass against the branch point. ESLint on changed app and build files fails with 1853 Prettier errors and 32 warnings across the files, including existing formatting and hook warnings. Whole-file reformatting would churn unrelated code. No fixture, threshold, assertion or check timing line changed.

The following are the quick runner results across this lap plus the standalone low-end check. A timeout is a failure to verify. The TV failures during competing work included missing the end call and accepting a late view. The reveal and presence checks passed again after preserving the checked conditions in source.

The isolated live-show-tv-check repeat also failed, 4 of 18 assertions. Treat the TV handoff as unresolved. After the production runs the batch advanced. To avoid a plugin-list conflict I moved startupTables into the merged Vite options. Node production config resolution found exactly one pre-plugin, startup-tables-check passed again, and git merge-tree reported no conflicts with 99099a2d2a. The full production samples and typecheck precede that configuration-only move. The batch has since retired Ringer from new play. These measurements retain the tested branch's original 119 games.


61 checks, 55 passing on their last run.
- **FAIL (2)** arcade-lowend-check, live-show-tv-check.
- **FAIL → PASS (2)** reveal-window-check, room-presence-check.
- **PASS (53)** app-update-check, box-sounds-check, brand-sounds-check, build-marker-check, cards-board-overhaul-check, clock-round-check, closed-board-check, codebreaker-agreed-check, codebreaker-check, codebreaker-probes-check, cosmetic-redraws-check, finished-pings-check, first-impressions-check, frame-timer-check, game-catalogue-check, game-code-split-check, game-guide-check, header-line-check, identity-motion-check, instant-replay-check, page-motion-check, pass-check, practice-bests-check, practice-challenges-check, practice-goals-check, practice-progress-check, practice-receipt-check, puzzle-input-tuning-check, race-lanes-check, reduced-motion-end-check, replay-flow-check, results-meter-check, rival-line-check, room-handover-check, room-moment-timings-check, room-pace-check, room-read-order-check, room-viewport-check, score-bug-check, shared-box-check, shop-check, sound-controls-check, sound-manifest-check, sound-moments-check, sound-on-demand-check, stampede-check, stampede-polish-check, startup-tables-check, tv-check, voice-lines-check, word-overhaul-check, word-polish-check, wordsmith-levels-check.
- **TIMEOUT (4)** follow-check, no-wrap-check, puzzle-frame-check, transitions-check.

A separate follow-check rerun was interrupted during the workspace restart. Its last complete run timed out.
