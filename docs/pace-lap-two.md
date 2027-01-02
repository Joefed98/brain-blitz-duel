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
