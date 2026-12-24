# Joulz flow and loading · 24 December

## Top ten

| Rank | Severity | Player impact |
|---|---|---|
| 1 | must fix before strangers play | A cancelled practice request can take away a different game's retry screen. |
| 2 | must fix before strangers play | A live room says GO seconds before the player can act. |
| 3 | should fix | Quick starts briefly show instructions and can skip countdown numbers. |
| 4 | should fix | A slow deal leaves “Making a puzzle” with no in-screen way out. |
| 5 | should fix | Practice can sit at zero for seconds before showing the result. |
| 6 | should fix | A Daily service error can tell players the feature is coming soon. |
| 7 | should fix | A returning practice player sees “First go” again. |
| 8 | should fix | Home can drop the launch cover before its Play action is ready. |
| 9 | should fix | Returning to Games is still slow once its code is loaded. |
| 10 | should fix | Offline messaging promises Practice when the selected game cannot start. |

Tested `9524cbd680d734769382d88bdbfb619714c6e802` locally. Paths start at repository root. Numbers are single observations under development conditions. Use them for sequencing and regression tests. Vite serves many individual modules, multiple runs shared four CPU cores with other checks and tracing itself adds work. Production and phone latency could differ substantially.

## Ranked findings

### 1 · Must fix before strangers play · Games → Practice, Back and retry
A cancelled Roofbound deal can replace Hover's useful retry message with a loading screen that has no active request to resolve it.

- **Reproduce** In a clean catalogue hold the first practiceGenerate response, open Roofbound and press Play. After the fallback interval press browser Back, open Hover, fail its deal and release the first request. This used local Playwright network controls.
- **Evidence** Animation-frame trace in ms from document start — 50,899 Making a puzzle → 64,949 Games → 69,482 Hover → 71,382 Making a puzzle → 71,548 Couldn’t get a Hover game / Try again → 74,732 Making a puzzle again. No further tap. A second run also lost Retry, at 86,543 ms after the error at 78,510, and still showed the loader 30 seconds after the previous poll. `src/routes/practice.tsx:478–486,550–576,604–629,973–980` resets the same cancellation flag on each new load. The failed deal clears type. The older success sets puzzle and intro without restoring type. The missing-type guard renders the loader.
- **Fix** Give each load an increasing ID and retire it on Back. Check the ID after every await including the chunk wait, on both success and failure. Commit type, puzzle and phase together.

### 2 · Must fix before strangers play · Room countdown → Gold Rush
GO disappears and the intro header sits alone before the controls arrive.

- **Reproduce** Create a three-round Retro room with a host at 375×667 and guest at 390×844. Let the first intro expire naturally. Record both clients through the first arena frame.
- **Evidence** Guest clock 108,811 GO → 109,677 header → 113,527 arena. Host 68,126 GO → 68,892 header → 72,742 arena. Both gaps after GO vanished were 3,850 ms. `src/components/duel/RoundIntro.tsx:221–240` schedules GO locally. `src/routes/duel.$code.tsx:780–840,1626–1645` asks the server to advance at the deadline, waits for room state and leaves the intro mounted. The follower allows 2.5 s before stepping in. The local REST stand-in does not reproduce hosted realtime latency.
- **Fix** Send an authoritative future start time before the countdown and prepare the arena offscreen. If synchronization is late, show a connecting state and reserve GO for the first actionable frame. Preserve one shared deadline. The trace does not prove that all four seconds came off the play clock.

### 3 · Should fix · Quick practice and Play again
The player gets a fleeting set of instructions, sometimes followed by only the last countdown digit.

- **Reproduce** Tap Home Play or a game's Play, then repeat from the reveal. Slow the CPU 4× and throttle the connection. Compare full-intro Ready separately.
- **Evidence** At 375×667 Roofbound's first run had instructions at 10,756 ms and 3 at 11,023. Replay had instructions at 75,620 and 3 at 75,904. Run three went straight from instructions at 142,668 to 2 at 143,767. Slow Hover showed instructions and Ready at 245,224, then 1 at 247,124, GO at 248,391 and arena at 248,891. The live arena marker was absent before the countdown. In the 390×844 screencast, frame 549 still showed the loader, 550 showed an empty transition and 551 showed 3. The intro DOM did not necessarily paint on every run. The 375×667 painted frame 572 in finding 12 confirms the game image is the intro demo. No live interactive arena was seen before 3.
- **Trace and fix** `src/routes/practice.tsx:195–205,428,575–576,988–1002` pauses the ticker while loading, then backdates the start by 30 s without refreshing now. `src/components/duel/RoundIntro.tsx:134–137,410–415,448–452` initially chooses the goal/demo using that old clock. Sample the clock once at entry for both state values. Keep a quick-start flag through first paint, prepare heavy assets before starting the three seconds and test the first painted frame under load.

### 4 · Should fix · Practice deal
A player without a saved puzzle can wait well past the nominal timeout with only three moving dots.

- **Reproduce** Use a clean profile on slow networking and launch Hover, or hold a live deal for over ten seconds without disconnecting.
- **Evidence** Slow 375×667 run stayed on Making a puzzle from 170,177 to 245,224 ms. A separate held request still showed it 13.56 s after interception. `src/routes/practice.tsx:121,509–546,573–576,973–980` races the deal against ten seconds, tries the pack, then awaits the original promise without another deadline. Screen and game imports are additional waits. The trace cannot apportion all 75 s to one resource.
- **Fix** Keep accepting late deals while offering Cancel and Retry at the fallback threshold. Bound both code and data waits. Discard stale replies as in finding 1.

### 5 · Should fix · Practice finish
The score screen can take so long to arrive that a player may leave believing the round has failed.

- **Reproduce** Let Roofbound finish while the server is busy. Compare the first zero on the clock with the first reveal action.
- **Evidence** Round four showed zero at 276,279 ms and the reveal at 292,578, a 16,299 ms gap. Round two took 2,816 ms. `src/routes/practice.tsx:643–649,690–714,742–753,809–816` locks grading, bounds the start-token wait but awaits the grade before the reveal or queue fallback. Finish effects also contribute. These are end-to-end gaps, not measured RPC durations.
- **Fix** Acknowledge saving promptly, persist the pending answer before sending, and reconcile by deal ID. Show a retry state on a deadline without guessing the score.

### 6 · Should fix · Daily and Home
A transient server failure can tell a returning player that the Daily has never launched.

- **Reproduce** In a local fixture make the daily status read throw on the server, keeping the HTTP call itself successful. Compare with an interrupted HTTP request.
- **Evidence** Code trace only. `src/lib/duel/daily.functions.ts:30–47` converts exceptions to available false. `src/lib/duel/asyncApi.ts:25–28` passes that through. `src/routes/daily.tsx:216–227,390–405,425–436` shows Try again for a rejected call but “coming soon” for the returned object. Home uses availability at `src/routes/index.tsx:219`.
- **Fix** Represent disabled, temporarily unavailable and failed separately. Keep the Daily entry and allow refresh for the last two.

### 7 · Should fix · Practice reveal
Players see “First go” on repeated runs before their existing best appears.

- **Reproduce** Play Roofbound twice at Normal and record the header through the first second of each reveal.
- **Evidence** Run four showed First go at 292,578 ms and Best 0 at 293,662. Run six switched at 427,840 and 429,206. `src/components/duel/AnswerReveal.tsx:1126–1133,1199–1207` starts best at null, reads it on a zero-delay timer and interprets null as first play. The game already had a best on the intro.
- **Fix** Pass the previous best and a separate first-play flag from the completed run. Reserve a neutral state for unresolved data.

### 8 · Should fix · Home launch
The splash can uncover a Home screen with no playable headline action yet.

- **Reproduce** Enable the repository's splash override in a fresh browser, open Home and sample the launch cover, hit target and Play button each animation frame.
- **Evidence** At 375×667 the launch cover stopped taking taps at 13,073 ms and Play appeared at 14,223. On reload those marks were 5,530 and 5,580. `src/components/nav/LaunchSplash.tsx:40–59` releases by elapsed time. `src/components/home/PlayerBanner.tsx:138–179,305–324` resolves device history and multiple data sources separately, showing a placeholder meanwhile.
- **Fix** Resolve a safe guest action from local state early, with stable content until the outstanding account/room decision arrives. Measure the usable action separately from first paint.

### 9 · Should fix · Games tab
Games can take seconds to reopen after the first load.

- **Reproduce** Visit all tabs then alternate You, Games and Home at 4× CPU.
- **Evidence** On slow 375×667, You → Games took 13,837 ms with three new resource entries and Home → Games took 10,706 ms with three. Home → You took 573 ms. At normal 375×667 a final Home → Games took 522 ms with zero new entries. `src/components/games/GamesCatalogue.tsx:159–170,234–257,331–352` mounts the shelves and tiles together. The warm measurements implicate client work or scheduling. They do not isolate a single component.
- **Fix** Profile the catalogue commit on a release build, then defer below-screen shelves while preserving scroll position and search. Keep a first-visible-tiles performance check.

### 10 · Should fix · Offline Practice
A new player is told Practice works offline, taps Play, sees a loader and lands back where they started.

- **Reproduce** With no packs, go offline on the Roofbound page and press Play. Reconnect after five seconds.
- **Evidence** At 90,593 ms the banner said Practice still works while the game said None saved. At 90,910 it showed Making a puzzle and at 91,010 the same page returned. Reconnection removed the banner. `src/components/offline/OfflineBanner.tsx:12` is unconditional. `src/routes/practice.tsx:497,539–566,824–839,858` knows pack availability and still enters loading.
- **Fix** Use the pack inventory to offer a saved game, explain when there are none and avoid entering a loader for a known unavailable deal.

### 11 · Should fix · Practice reveal and browser Back
Back can change the URL to the catalogue but leave the completed game on screen.

- **Reproduce and evidence** Enter Roofbound from a tile, finish, then use browser Back on the reveal. The URL changed from /practice?page=flip to /practice. The same reveal was still present 4.96 seconds after the pre-Back sample. The reveal's own Back button worked separately. `src/routes/practice.tsx:619–629,1014–1055` cancels loading, intro and puzzle on page removal but leaves reveal active.
- **Fix** Return completed and offline stages to list on page removal without discarding a pending saved run. Verify one Back per visible step for a tile and a direct link.

### 12 · Should fix · Empty frames around quick start
The loader disappears before the countdown has anything to show, and GO can momentarily cover an empty arena.

- **Reproduce and evidence** Capture the transition with CDP Page.startScreencast at every available frame. At 375×667 frame 571 had only the backdrop, 572 showed **the demo, instructions and a 30-second Ready ring**, 573 showed 1. The latter two capture timestamps differed by 167 ms. At 390×844 frames 550–551 were 100 ms apart. Frame 599 showed GO without the board and 604 had the board 100 ms later. Captures can skip paints.
- **Trace and fix** `src/routes/practice.tsx:973–1002` replaces the loader with a new intro. `src/components/duel/RoundIntro.tsx:224–240` triggers GO separately from the arena's scheduled first draw (`src/components/puzzles/ArcadeCanvasStage.tsx:545–585`). Keep a visible prior state until the next surface is ready and test the compositor sequence. The exact contribution of the transition effect was not isolated.

### 13 · Minor · Practice replay retention
Repeated rounds left more DOM nodes and event listeners in Chromium after garbage collection.

- **Reproduce and evidence** Repeat the ten-round procedure below. Nodes grew on every run and the listener count increased by one each round after run two. `src/routes/practice.tsx:430,481–485,1049` creates the new run and clears the prior bucket. The arena cleanup begins at `src/components/puzzles/ArcadeCanvasStage.tsx:585–589`. These are lifecycle boundaries, not a proven retaining owner.
- **Fix** Compare heap retaining paths after rounds two and ten with and without the development runtime. Check detached canvases and listener owners before changing cleanup. No proven unbounded leak.

### 14 · Minor · Room audio dispatch
The host can receive two dropout cue requests around one transition to results.

- **Reproduce and evidence** Have the guest navigate away during the first Gold Rush reveal and monitor duelz-sound on the host. At 215,486 ms room.dropout fired, at 215,492 shared.roundResults fired and at 215,500 room.dropout fired again. `src/components/duel/DropoutBanner.tsx:38–41` emits on mount. `src/lib/fx/moments/group2.ts:22` declares a 4,000 ms gap, so this does not prove two audible sounds.
- **Fix** Associate the dispatch with the change in player presence, not each banner mount. Check actual output separately with sound enabled.

### 15 · Minor · Room check diagnostics
The room check can mask a stalled Start behind a JSON parser error.

- **Reproduce and evidence** Run bun scripts/room-e2e-check.ts against the cold local harness. On the isolated run the host and guest joined, but the room did not enter play within 60 seconds. `scripts/room-e2e-check.ts:184–190` records the failure and immediately parses an empty result. The run ended with Unexpected EOF. Two separate browser flows on the warmed server started successfully. The reason this cold Start did not finish was not isolated.
- **Fix** Preserve the existing deadline and assertion. Record the UI, request and server error or outstanding work when it expires, and stop dependent assertions if the deal is absent.

## Timing method and Home

Pre-installed Chromium via Playwright, touch enabled, CSS pixels 375×667 and 390×844. Local Vite dev as in scripts/arcade-play-check.ts:310 and the PostgreSQL 17 harness with local REST and guest auth as in scripts/room-e2e-check.ts:56–64. Slow means CDP 4× CPU plus 100 ms latency, 750,000 B/s down and 200,000 B/s up. First visit used an empty browser context. Return means the same context navigating to Home again. No physical tap-to-OS-launch measurement. All times below are milliseconds.

| Width and condition | First contentful paint | First Home ready | Return paint | Return ready |
|---|---:|---:|---:|---:|
| 375 normal | 3752 | 11066 | 4188 | 7647 |
| 375 slow | 9432 | 48168 | 4716 | 19471 |
| 390 normal | 3472 | 8891 | 2160 | 6441 |
| 390 slow | 5624 | 53325 | 6332 | 22488 |

Ready is the first sampled Home frame with the guest Play prompt and React attached to Games. The default automation splash disappears at startup. Finding 8 separately measures the real splash behavior with window.__DUELZ_ALLOW_SPLASH__ enabled. First-load observed resource transfer was about 24.7–24.8 MB versus 0.55–0.67 MB on return. The 375 normal document went from fonts loading at 3,633 to loaded at 3,733, loading again at 10,950 and loaded at 11,016. No specific visible font, icon or picture replacement proven. Pre-hydration text may be behind the splash.

## Every directed bottom-tab switch

Tab click dispatch to destination URL, current tab marker and two animation frames. Each cell gives **ms / resource entries started** in the interval. A current tab can precede the last data load. Slow runs used a fresh context after initial attempts at both sizes exceeded 15 seconds entering Games. Source — src/design/components/TabBar.tsx:80–93 and the destination routes. H = Home, G = Games, C = Compete, Y = You.

| Switch | 375 | 390 | 375 slow | 390 slow |
|---|---:|---:|---:|---:|
| H → G  | 1634 / 286 | 4122 / 285 | 38515 / 278 | 33387 / 286 |
| G → C  | 11766 / 92 | 463 / 35 | 6043 / 44 | 7860 / 34 |
| C → Y  | 3529 / 26 | 796 / 24 | 2610 / 24 | 3454 / 24 |
| Y → H  | 106 / 3 | 627 / 10 | 575 / 8 | 2553 / 3 |
| H → C  | 96 / 3 | 476 / 13 | 2669 / 3 | 6328 / 0 |
| C → G  | 922 / 3 | 1711 / 3 | 12431 / 8 | 43673 / 8 |
| G → Y  | 226 / 1 | 393 / 1 | 1009 / 2 | 2725 / 5 |
| Y → C  | 213 / 3 | 315 / 3 | 1982 / 1 | 3090 / 5 |
| C → H  | 271 / 3 | 346 / 4 | 557 / 3 | 1983 / 1 |
| H → Y  | 107 / 1 | 240 / 1 | 573 / 1 | 1043 / 1 |
| Y → G  | 835 / 3 | 2992 / 3 | 13837 / 3 | 15114 / 3 |
| G → H  | 156 / 0 | 221 / 5 | 1008 / 5 | 679 / 5 |
| H → G repeat | 522 / 0 | 2180 / 3 | 10706 / 3 | 7491 / 3 |

First Games visits start 278–286 resources and mount the catalogue. Compete loads its route and ranked/event status. You loads profile and account controls. Home resolves cached player, Daily and featured state. Warm routes with few requests still pay for rendering and scheduling. Counts include background requests and do not establish that a route blocked on each response.

## Ten-round retention

Roofbound Normal, 375×667, one document, no gameplay input, Play again from each reveal. Collected garbage through CDP about 1.2 seconds after the reveal action became available. The timer probe counts setInterval handles minus clearInterval calls, not all timeouts. Nodes and listeners are Chromium Performance counters. The final column is the interval from first Making a puzzle frame to arena, including countdown.

| Run | JS heap MiB | Nodes | JS listeners | Intervals | Running DOM animations | Deal to arena ms |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 78.25 | 556 | 539 | 5 | 0 | 8483 |
| 2 | 78.96 | 595 | 536 | 5 | 0 | 3250 |
| 3 | 79.38 | 646 | 537 | 5 | 0 | 5650 |
| 4 | 79.32 | 682 | 538 | 5 | 0 | 3583 |
| 5 | 79.39 | 730 | 539 | 5 | 0 | 3667 |
| 6 | 79.65 | 763 | 540 | 5 | 0 | 4333 |
| 7 | 79.63 | 811 | 541 | 5 | 0 | 3683 |
| 8 | 79.82 | 850 | 542 | 5 | 0 | 3333 |
| 9 | 79.91 | 892 | 543 | 5 | 0 | 4350 |
| 10 | 80.00 | 937 | 544 | 5 | 0 | 3217 |

The heap rose 1.75 MiB from first to last. One document stayed open throughout. Home idle had four intervals, 609 nodes and one running DOM animation falling to zero after 2.2 seconds. A parked arena is designed to wake once a second after two seconds (`src/lib/battery.ts:116–143`). The visibility gate is separate. No physical battery, GPU memory, background power or OS lock measurement.

## Slowest ten observed tab and game entries

One observation per path and test condition, excluding direct document loads, human reading time, waits deliberately injected for failure tests and replay duplicates. Times cover the stated milestones, which differ by path. Room Start to intro includes its intended presentation. Causes below identify work on the path. Request counts alone cannot distinguish CPU, network and a delayed animation frame.

| Rank | Path and endpoint | Seconds | Wait observed or inferred |
|---|---|---:|---|
| 1 | 375 slow Hover Play → arena | 82.10 | 75.05 s between first loader and intro frames, then countdown, stage and observation delay |
| 2 | 390 slow Hover Play → arena | 71.61 | Parallel deal, game import and round screens, then countdown and arena mount |
| 3 | 390 slow Compete → Games | 43.67 | Eight resource starts after prior visit, catalogue mount and main-thread delay |
| 4 | 375 slow Home → Games | 38.52 | First Games code and assets, 278 requests, shelf render |
| 5 | 390 slow Home → Games | 33.39 | First Games code and assets, 286 requests, shelf render |
| 6 | 390 Roofbound page Play → arena | 30.86 | Loader, game code and deal, then 3 s intro under capture |
| 7 | 375 Home Play → Gridlock arena | 27.17 | Route and deal, 20.78 s from loader to intro, countdown and board mount |
| 8 | 375 Daily Arcade Play → Puck Rush intro | 25.56 | Session and start request, run import, clock calibration and attempt read |
| 9 | 375 host Start → 390 guest intro, second room | 16.23 | Server deal, room update, room and round titles, intro content |
| 10 | 390 slow You → Games | 15.11 | Three resource starts, shelf remount and scheduling |

Additional timings and frame records

- **Games tile and direct entry** Slow Hover tile → page 1,480 / 388 ms at 375 / 390. Normal 390 Roofbound tile dispatch preparation at 45,306 → first page text 46,028. The 375 direct /practice?game=flip full intro first appeared at 40,229 ms and Ready led directly to arena at 45,612 including automation wait. On another direct quick link, Hover first showed its loader at 12,077 → intro at 18,244 → arena at 21,444. The slow 390 Hover sample skipped straight from 3 to 1.
- **Daily** `src/routes/daily.tsx:66–77,278–305,350–361` and `src/components/async/AsyncRun.tsx:172–210,507–510`. Daily Arcade Play at 79,637 → skeleton with no inner text at 86,819 → Puck Rush intro at 105,201. Back led Home. An empty text sample cannot distinguish a skeleton from an empty screen without a painted frame.
- **Room setup** Using the repository’s guest flow with terms already agreed and the same local Retro three-round fixture as room-e2e-check. A first attempt without prior agreement stopped at Beta terms, as expected. Host Create to room URL took 5.09 s, with Making your room still on screen when the URL changed. Guest link showed invitation at 37,347 → Joining 38,114 → lobby 44,647 → versus 69,246 → title 72,779 → Gold Rush intro 76,312 → 3 at 105,827 → 2 at 106,777 → 1 at 108,127. These were two isolated browser contexts on one computer.
- **Room finish** Second room, host document clock. Timer zero 191,314 → Locked 198,897 → reveal 203,230 with six seconds left → round results with dropout 215,296 → standings 227,546. No intervening wrong game in the sampled text. The late answer window and server advance affect these times (`src/lib/duel/roomClose.ts:23–55`, `src/routes/duel.$code.tsx:801–840,1661,1750,1844`). Database observation found one stored zero for each slot for this round. Both runs were hands-off. No conclusion about preservation of a nonzero answer.
- **Back** Guest browser Back returned to Rooms from lobby, intro and live play. Forward reloaded the link and rejoined. Back at server reveal still found the guest showing play. At server result and standings the repeatedly returning guest was still seeing the launch screen. Those taps returned to Rooms too. This does not verify Back from fully painted results or standings. The host eventually saw the guest marked away. In practice, Back during deal, countdown and play returned to Games from a tile. In-app Back on reveal returned to the game page. Browser Back on the reveal is finding 11. A direct quick link with no catalogue history went Home after the last replay.
- **Interruptions** Guest disconnected for 5 and then 60 seconds through Playwright context offline mode during Gold Rush. Both clients still showed the same game 3.5 seconds after each reconnect. Guest left before the finish. With both browser contexts then closed, the local room still showed puzzle 6 min 45 s after its phase start. The harness had no production maintenance job. No automatic completion or durable answer confirmed for that abandoned run.
- **Return and tabs** Froze and reactivated the Gridlock page for five seconds and Roofbound for 5.5 seconds via Page.setWebLifecycleState. Gridlock returned to the same zero-move board. Roofbound reached the reveal with one observed grade response. A second tab in the Gridlock guest profile showed Last played, Gridlock. No signed-in concurrent attempt was tested. Daily has a storage lease and takeover screen at `src/components/async/RunLeaseGate.tsx:12–45`. No account takeover or multi-device conclusion.
- **Sound** Recorded cue events and inspected the round music owner (`src/routes/practice.tsx:774–799`, `src/lib/duel/useRoundMusic.ts:30–39`, `src/lib/sound.ts:2189–2210`). Roofbound sent crashSaved at 16,081 and respawn at 16,082 ms. These are distinct effects (`src/lib/fx/gameSounds.ts:528`). No duplicate identical cue established there. See finding 14 for the room case. No listening test or proof of audible timing, interruptions, restart, silence or music continuity.

## Evidence and test limits

The accompanying Cloud evidence ZIP contains original frame captures and millisecond traces. No images, scripts or test fixtures are committed. Frame numbers refer to the two capture folders described in the ZIP's README. The reports contain the key sequences directly. The screencast captures are sampled compositor output. The other traces record changing text and stage markers on animation frames. DOM presence does not prove a visible paint. No raw innerText gap is counted as a blank screen by itself.

**Local checks** — migrations-check passed (104), economy-check passed (179), pass-check passed (225), ratings-check passed (272), rated-server-check passed (213), public-ids-check passed (132). practice-receipt-check failed two source assertions. room-practice-grade-check failed six Three Cups comparisons and one source assertion. daily-check failed one of 75 checks on Three Cups empty input in time, consistent with the parity concern in the server report. Its SQL portion ran as text only because this check did not discover the installed PostgreSQL binaries. The other database harness runs used the local binary directory. room-e2e-check initially timed out at the external 300 s limit during concurrent work. Its isolated rerun failed with 3 passed and 2 failed (finding 15). Later puzzle-release and finish assertions did not run.

**Coverage limits** — No real phone, iOS, Android, true OS lock or suspension, release build, service-worker upgrade, production Supabase, signed-in account, paid flow or speaker output. The guest contexts cannot verify account switching or saved results across real devices. No exhaustive coverage of game-specific boards, loading and error states, invites, challenge links, ranked or tournament entry, every room format, final podium, offline packs or every Back transition. No continuous video of every route. Chromium 156.0.8078.79 ran the actual app. Two early navigation probes targeted the tile wrapper and timed out. Game measurements above use the button or a working Playwright click. The first attempt to open a second tab failed and was repeated with a shared context. No repository check or threshold was modified.
