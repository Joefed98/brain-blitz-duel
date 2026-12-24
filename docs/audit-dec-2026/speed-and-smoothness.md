# Speed and smoothness audit (Dec 2026)

**Status: complete (report only).** Nothing under `src/`, `supabase/` or `.github/` was changed; no check, fixture or
existing script was touched; `bun.lock` is unchanged. Every figure was measured in headless Chromium on this
machine, with the CPU and network slowed through DevTools; **none of it was measured on a phone** (Joe does all phone
testing). "4×" and "6×" are CPU slowdowns standing in for a mid-range and an old phone. Figures are median / worst of
at least 5 runs unless a table says otherwise.

## The five worst things

1. **The Games tab is the slow heart of the app.** Its route is 1.7 MB of gzipped code, because the practice round's
   code (every arcade sim, through `bandParts.ts`) loads with the catalogue, and the catalogue redraws all 83 games
   in one task. On a 4× phone the switch onto Games freezes the old page for **2.5 s the first time and 0.8–1.0 s
   every time after**, a category chip takes **1.4 s** to respond, and on joulz.uk at 4× on Fast 3G the Games page
   (and every game's page, and a room link) is not usable for **20–22 s**. This is the lag testers felt.
2. **A stranger's first open is 3–4 times over the yardstick on a slow link.** joulz.uk's Home at 4× on Fast 3G
   paints at 5.8–7.4 s and is usable at **10–12 s** (yardstick 3 s); on a poor link at 6×, 32 s. Home's own code grew
   39 % since November (419 → 584 KB gzip), with 824 KB of global CSS and 399 KB of player-card art on the first
   screen.
3. **Arcade games stutter on slower phones, and six slipped since October.** At 4× (in software raster, so
   pessimistic) **24 of 32 games are under 30 fps in a round's first seconds** before reduced effects catches up;
   **Apex runs at 18 fps even at normal speed**; Roofbound, Grappler, Tilt, Gemstone, Orbit and High Rise lost 9–18 fps
   since October's low-end work (Roofbound now 27). Ten games switch to reduced effects at normal speed.
4. **Game starts freeze their own countdown, and the first seconds are silent.** Rainbow Bridge's and Grappler's
   courses are built inside the 3 s countdown (Rainbow Bridge's 3-2-1 stalls 2 s); Spacewalk runs a 2.75 s task as it
   starts. The first tap now decodes 129 sound files (21.6 MB, up from about 9 MB in November) and each game's start
   about 42 MB more; at 4× a game's own sounds are ready only 9–12 s after its page opens.
5. **The offline download lands on a new player's second game.** It starts within 0.1 s of the first finished
   round's Back, asks for **about 55 MB** (double November's 28 MB), re-downloads what the page already has
   (`cache: "reload"`), and slows the next game's start by 0.7 s at 4× even on a fast link; on Fast 3G it would share
   the connection for about 3.5 minutes.

Images: [first five minutes](screenshots/audit-dec-2026/speed-and-smoothness/first-five-minutes.webp) · [first open on joulz.uk](screenshots/audit-dec-2026/speed-and-smoothness/first-open-live.webp) ·
[page switches at 4×](screenshots/audit-dec-2026/speed-and-smoothness/page-switches-4x.webp) · [slowest starts at 4×](screenshots/audit-dec-2026/speed-and-smoothness/slowest-starts-4x.webp) ·
[arcade frame rates at 4×](screenshots/audit-dec-2026/speed-and-smoothness/arcade-fps-4x.webp) · [a failed deal blames offline play](screenshots/audit-dec-2026/speed-and-smoothness/deal-failed-says-offline.webp)

## The first five minutes

![A stranger's first five minutes](screenshots/audit-dec-2026/speed-and-smoothness/first-five-minutes.webp)

A fresh guest on the local production build, 390×844 at pixel ratio 3 (Home's slow-link line from joulz.uk).

| Step | Normal CPU | 4× CPU | 4× CPU, Fast 3G (joulz.uk) | Yardstick |
|---|---|---|---|---|
| Open the link: Home painted | 0.3 s | 0.5 s | 5.8–7.4 s | – |
| Home usable | 0.6 s | 1.4 s | **10–12 s** | 3 s at 4× on Fast 3G |
| Tap the hero's Play: first response ("Making a puzzle") | 0.15 s | 0.15 s | – | 100 ms |
| The 3-2-1 | 1.5 s | **3.7 s** | (Games code over 3G: ≈6 s more, estimated) | – |
| The board playable | 4.4 s | **6.7–8 s** | – | – |
| First sound ready after the first tap | 0.2 s | 1.2 s | 2.1 s | – |
| The game's own sounds ready | 1.8 s | **8.9 s** | 12.3 s | – |
| Buzzer to the reveal | 0.02 s | 0.1 s | – | – |
| Back to the list: the offline download starts | at once | at once | (shares the link for ≈3.5 min) | – |
| The next game: Play to playable | 4.4 s | 5.1 s (4.4 s without the download) | – | – |

## November's audit: what held and what slipped

| November item (`docs/audit-nov-2026/performance.md`) | Now | |
|---|---|---|
| 1. Every page downloads every game | Home 584 KB gzip (November after the fix 419 KB); Games 1.7 MB | **slipped** |
| 2. The offline worker downloads ≈30 MB with no check | Waits for the first finished round, respects 2G / Save-Data / metered; but 55 MB and it starts at the next game | partly held |
| 5. The first tap decodes ≈100 MB of sound | Fixed to ≈9 MB in November, now 21.6 MB and 129 files | **slipped** |
| 6. No request timeouts | Timeouts in place; but a stalled practice deal waits without limit (section 13) | partly held |
| 7. Server cold start | First deal on a new server 1.3–1.6 s, generators 9.0 MB (9.1); the grade path stayed light | held |
| 11. Practice grade waits on beta logging | Grade 32 ms warm, 61–70 ms cold | held |
| 14. Render-blocking Google Fonts | Still on every page | not done |
| 15. AsyncRun 10 Hz, idle timers | Every page idle at 0 fps and 0.5 timers a second | held |
| October's low-end arcade work | 7 games held, 6 slipped (section 5) | **slipped** |
| 3, 4, 8, 9, 12, 13 (rooms, realtime) | The rooms lane's ground | not measured here |

## How it was measured

- **Build.** A production build of main's head (754c5240), `NITRO_PRESET=node-server bunx vite build`, with
  `VITE_SUPABASE_URL=http://127.0.0.1:4494` and the server-fn harness's anon key baked in, so the phone's own
  Supabase calls stay on this machine.
- **Environment.** `scripts/audit-dec-2026/speed-env.ts`: the server-fn harness's local PostgreSQL (all 136
  migrations) and its PostgREST / GoTrue stand-in, the built server, and a proxy that gzips text as Cloudflare
  would and sends `/rest/v1` and `/auth/v1` to the stand-in. Nothing was created on joulz.uk.
- **Turnstile.** `challenges.cloudflare.com` is not reachable from this machine, so a stand-in answers a guest
  token after 700 ms (an assumption; the real invisible challenge was not measured).
- **Browser.** Headless Chromium (Playwright), 375×667 at pixel ratio 2, 390×844 at pixel ratio 3, and 1440×900.
  CPU slowed through CDP (4× ≈ a mid-range phone, 6× ≈ an old phone). Networks: DevTools' Fast 3G (≈1.44 Mbit/s,
  562 ms round trip) and a poor link (400 kbit/s, 1.5 s round trip; CDP cannot drop packets on HTTP, so no loss).
- **A limit of the local server.** It speaks HTTP/1.1 (six connections per host), and Cloudflare speaks HTTP/2. A
  page of 160–400 requests therefore queues on a slow local link in a way it would not live: on the local server,
  Home on Fast 3G at 4× first painted at 3.1 s but became usable only at 17.4 s, almost all of it queueing. Slow
  network figures in this report therefore come from **joulz.uk's public files over HTTP/2** (every call that could
  make data there refused: Supabase, server functions, the CSP report, the service worker, beacons), and CPU
  figures from the local build.
- **Scripts** (new, `scripts/audit-dec-2026/speed-*.ts`, none of them a check): `speed-env.ts`, `speed-lib.ts`,
  `speed-budget.ts` (route download sizes from the build's manifest), `speed-requests.ts`, `speed-first-open.ts`,
  `speed-make-room.ts` (a room on the local harness only), `speed-start.ts`, `speed-switch.ts`, `speed-taps.ts`,
  `speed-game-chunks.ts`, `speed-puzzle-input.ts`, `speed-first-five.ts`, `speed-server.ts`, `speed-words.ts`,
  `speed-sounds.ts`, `speed-first-sound.ts`, `speed-reveal.ts`, `speed-long.ts`, `speed-idle.ts`, `speed-offline.ts`,
  `speed-cold.ts`, `speed-failures.ts`, and `speed-charts.py` / `speed-strip.py` for the images.

## 1. First open, as a stranger

A fresh browser with nothing stored. "First paint" is first contentful paint; "usable" is when React has hydrated
the page (taps do nothing before it); "settled" is the last change to the page before a second of quiet (real
content replacing placeholders). Medians of five runs (three for the poor link), worst after the slash; ms from
navigation. Layout shift (CLS) was **0.000 on every page, every profile**: no jumps anywhere in section 1.

### Download per entry page (from the build, before any game is played)

`scripts/audit-dec-2026/speed-budget.ts` (the static imports each route needs before its first screen; gzip -9).
`scripts/perf-budget.ts` no longer runs (the build's manifest is now minified, and it fails with "route __root__
not in the manifest"), so CLAUDE.md's figure was last measurable on 8 Nov.

| Route | Files | Raw | Gzip | Requests in the browser | Bytes in the browser |
|---|---|---|---|---|---|
| November after speed fix 1 (Play tab) | 58 | 1,519 KB | 419 KB | | |
| **Home `/` today** | 135 | 2,314 KB | **584 KB** (+39 %) | 157–162 | 950–961 KB |
| **Games `/practice` today** (also a game's page) | 304 | 5,480 KB | **1,691 KB** | 317–410 | 2.1–2.7 MB |
| Daily `/daily` | 310 | 5,518 KB | 1,708 KB | 322–328 | 2.1 MB |
| Room link `/duel/<code>` | 329 | 5,761 KB | 1,789 KB | 340–345 | 2.2 MB |
| You `/profile` | 188 | 3,518 KB | 1,011 KB | | |
| Compete, Shop, Leaderboards, Challenges | 130–143 | ≈2,300 KB | ≈585 KB | | |
| Every client file in the build | 645 | 8,685 KB | 2,723 KB | | |

Bytes in the browser include CSS, the font, images and tiles: the global stylesheet alone is 824 KB raw / 135 KB
gzip (`styles-*.css`, render-blocking on every page; it was part of 473 KB of CSS in November) and the Games page
also fetches 83 tile images (419 KB) on its first open.

**What grew since November, and why**

- **The Games tab now downloads almost the whole practice round, every arcade sim among it.** The catalogue lives
  in the same route as practice play (`src/routes/practice.tsx`), so opening Games fetches the round's code before
  anyone taps a game: Tempo's sim (`beat`, 115 KB gzip), the arcade effects (`arcadeFxGames.renderer`, 122 KB), the
  help copy (`instructions`, 57 KB), Crazy Golf's sim and renderer (141 KB), Grappler, Pinball and more. The paths:
  `practice → signature.ts → bandParts.ts`, which imports every arcade sim for its band constants
  (`src/lib/fx/signature.ts:30`, `src/lib/arcade/bandParts.ts:8-31`); `practice → useCrashContext /
  GameParts → instructions`. November's speed fix 1 left these "still shared (follow-up)"; the follow-up was not
  done, and since the Games pages (14 Nov) the catalogue pays for it.
- **Home grew 165 KB gzip** (419 → 584): the player card and cosmetics art (`cosmetics-*.js`, 564 KB raw / 53 KB
  gzip, mostly `src/design/identity/playerCardArt.data.ts`, 399 KB of SVG text, for the avatar and the card),
  game motifs (`motifs.data`, 48 KB raw), the bottom sheet (`Sheet`, 63 KB raw), `PlayerCard`, `GameIcon`. The
  gzip figure flatters the art: it is still about 0.5 MB of JavaScript strings for the phone to parse.
- **Request count.** Home makes 140 JavaScript requests (November: 58 files in all). Over HTTP/2 that costs little
  on a fast link but each extra wave of chunks found only after the one before parsed is a round trip on 3G.
- **Still there from November:** the render-blocking Google Fonts stylesheet on every page for Retro's pixel font
  (`src/routes/__root.tsx:116-121`, finding 14). These runs blocked it; see the font row below.

### Timings, local build (CPU-bound profiles, fast link)

| Page | Profile | Bytes | First paint | Usable | Settled | Long tasks (sum) | Placeholder shown |
|---|---|---|---|---|---|---|---|
| Home | 390×844 @3, normal | 951 KB | 328 / 404 | 607 / 750 | 1,256 / 1,387 | 53 / 155 | skeleton 5 of 5 |
| Games | 390×844 @3, normal | 2,500 KB | 308 / 340 | 1,381 / 1,734 | 1,471 / 1,794 | 470 / 724 | none |
| Daily link | 390×844 @3, normal | 2,087 KB | 304 / 352 | 1,163 / 1,197 | 1,223 / 1,292 | 170 / 178 | skeleton |
| Room link | 390×844 @3, normal | 2,176 KB | 296 / 540 | 1,142 / 1,453 | 1,268 / 1,452 | 163 / 270 | skeleton |
| Home | 375×667 @2, **4×** | 921 KB | 512 / 984 | 1,389 / 2,062 | 1,951 / 2,621 | 576 / 800 | skeleton |
| Games | 375×667 @2, **4×** | 2,068 KB | 544 / 568 | **3,929 / 4,115** | 1,345 / 1,451 | **3,046 / 3,329** | none |
| A game's page | 375×667 @2, **4×** | 2,068 KB | 636 / 692 | **4,230 / 4,574** | 1,539 / 2,295 | 3,273 / 3,409 | none |
| Daily link | 375×667 @2, **4×** | 2,087 KB | 672 / 768 | 3,170 / 3,873 | 3,311 / 4,052 | 1,343 / 1,952 | skeleton |
| Room link | 375×667 @2, **4×** | 2,176 KB | 720 / 748 | 2,607 / 2,882 | 2,606 / 2,881 | 1,116 / 1,199 | skeleton |
| A game's page (Gridlock) | 390×844 @3, normal | 2,103 KB | 260 / 320 | 1,010 / 1,118 | 1,211 / 1,280 | 238 / 304 | skeleton |
| Home | 1440×900, normal | 923 KB | 324 / 348 | 556 / 616 | 1,213 / 1,275 | 53 / 105 | skeleton |
| Games | 1440×900, normal | 2,502 KB | 296 / 316 | 1,483 / 1,679 | 1,817 / 2,089 | 764 / 887 | none |
| A game's page | 1440×900, normal | 2,114 KB | 316 / 388 | 1,157 / 1,273 | 1,286 / 1,406 | 299 / 351 | skeleton |

(The 4× "game's page" row above opened `?page=gridlock`, which is not an id, so it drew the catalogue; Gridlock is
`unblock`. The rows for `unblock` are the 390@3 and 1440 ones and the live 3G row.)

On a 4× phone with a perfect connection, the Games page paints at about 0.5 s and then **ignores taps for another
3.4 s** while 3 s of main-thread work (parsing and running the practice round's code) finishes; its "settled" is
earlier than "usable" because the server-drawn page is already complete, it just doesn't respond.

### Timings, joulz.uk over HTTP/2 (slow links)

Static files only (all data-making calls refused, so content that needs the server stays on its placeholder:
"settled" here is not real content). This machine reaches joulz.uk through a proxy that adds ≈0.4 s to the first
response, so every live figure carries that on top of the throttling.

| Page | Profile | Bytes | First paint | Usable |
|---|---|---|---|---|
| Home | 390@3, normal, unthrottled | 961 KB | 3,360 / 3,740 (proxy) | 3,781 / 4,090 |
| Home | 390@3, 4×, Fast 3G | 961 KB | **5,840–7,408** | **10,075–11,660** |
| Games | 390@3, 4×, Fast 3G | 2,109 KB | 6,728–8,464 | **19,943–22,097** |
| A game's page | 390@3, 4×, Fast 3G | 2,291 KB | 7,656 / 9,580 | 18,529 / 20,802 |
| Daily link | 390@3, 4×, Fast 3G | 2,128 KB | 7,208 / 9,088 | (not reached in 30 s) |
| Room link | 390@3, 4×, Fast 3G | 2,218 KB | 10,544 / 11,268 | 20,296 / 20,774 |
| Home | 375@2, **6×, poor** | 943 KB | **19,824 / 21,176** | **32,156 / 32,882** |
| Games | 375@2, **6×, poor** | 2,108 KB | 23,256 / 23,456 | **62,632 / 62,952** |
| Home, Google Fonts allowed | 390@3, 4×, Fast 3G | 962 KB | 7,536 / 8,060 | 11,887 / 12,390 |

The 3G rows were run in two batches of the same page: Home's first paint was 5.8 s in one and 7.4 s in the other,
so treat ±1.5 s as noise. Allowing the Google Fonts stylesheet changed nothing measurable here (inside that noise;
Google's servers are close to this machine). On a phone it is a second origin to look up and connect to before the
first paint; not measured.

Against the yardstick (usable within 3 s on the 4× phone on Fast 3G) **every entry page fails, by 3–7× **. Home
is bandwidth-bound: 961 KB at ≈1.4 Mbit/s is about 5.5 s of transfer before anything else. The game pages and the
room and Daily links download over 2 MB and become usable at about 20 s.

### Second open

Local build, HTTP cache on (Playwright turns the HTTP cache off while request routing is set, so these runs set no
routes), with the offline worker as it ships and with it blocked. Five runs, medians / worst.

| Page | Profile | First open, usable | Second open, usable (worker on, as shipped) | Second open, usable (worker blocked) |
|---|---|---|---|---|
| Home | 390@3 normal | 619 | **585 / 617** (first paint 336) | 222 / 277 (first paint 112) |
| Games | 390@3 normal | 1,239 | **1,249 / 1,732** | 673 / 841 |
| Home | 375@2 4× | 1,789 | **1,420 / 1,626** | 918 / 983 |
| Games | 375@2 4× | 4,949 | **4,061 / 5,174** | 2,971 / 3,397 |

A returning player's open is **0.4–1.1 s slower with the offline worker in charge** than it would be from the
browser's own cache. From the second open the worker controls the page, and its fetch handler answers every
same-origin file itself (`src/lib/offline/sw.template.js:108-157`): the page through `navigation()` (a network fetch
with a 4 s timeout, then a kept copy) and each of the 150–400 files through `cacheFirst` (a Cache Storage lookup,
then the network, then a `cache.put` of a copy). The files are already `immutable` in the HTTP cache, which the
browser reads without waking any script. Even with the worker blocked, the Games page on a 4× phone needs about
3 s of main-thread work on every open, cached or not: the practice round's code still has to be parsed and run.

### Cache headers on joulz.uk

`/assets/*` are `public, max-age=31536000, immutable` (good). The page, the font (`/fonts/archivo-var-latin.woff2`,
88 KB, preloaded on every page), the tiles and the other public files are `public, max-age=0, must-revalidate`:
every open revalidates each of them (one round trip each, 304), so a returning player on 3G still waits on them.

## 2. First tap to playing

### The shortest path for a newcomer

A fresh browser on Home sees one hero card, "NEW HERE · Gridlock · A quick first game", with one gold **Play**. That
single tap goes to `/practice?game=unblock&quick=1`, shows "Making a puzzle", then the 3-2-1, then the board: **one
tap from Home to a playable game**. Local build, 390×844 @3, fast link; ms from the Play tap (Home's own open in
section 1).

| Phone | Home usable | Play → first visible response | Play → 3-2-1 | Play → playable | Runs |
|---|---|---|---|---|---|
| Normal | 596–743 | ≈150 ("Making a puzzle") | 1,222–2,067 (median 1,519) | 4,167–4,837 (median 4,435) | 5 |
| 4× | 1,396–1,671 | ≈150 | 3,000–5,000 (probe) / 3,715 | ≈6,700–8,000 | 4 clean |
| 6× | 2,413–2,977 | ≈200 | 5,720–6,285 | 8,731–9,404 | 2 clean |

(Seven of ten 4× and 6× runs of `speed-first-five.ts` stalled in the script itself, on a Ready button that showed
and went; a separate probe of three more 4× runs confirmed the app's own timings above.)

Of the 3.7 s between the tap and the 3-2-1 on a 4× phone, almost all is **loading and running the Games route's
1.7 MB of code**, which Home did not need until now (section 1). From a game's own page, where that code is
already loaded, the same tap takes 0.5–1.3 s (below). The 3-2-1 itself is a fixed 3 s.

### Every live game: Play on its page to playable

`speed-start.ts`: one fresh browser per game (a newcomer's first game of that kind), 390×844 @3, **4× CPU**, fast
link, the game's page open and settled, then Play. All **83** live games ran; none failed. The quick start never
shows Ready, so **no game's start waits on its sounds** (the 4 s `SOUND_WAIT_MS` hold only applies to the full
intro's Ready, `src/lib/useGameSoundsReady.ts`); the flip side is in section 7.

| | Median | Worst |
|---|---|---|
| Play → first visible response | 144 ms | 235 ms (Ascend) |
| Play → 3-2-1 | 762 ms | 3,291 ms (Spacewalk) |
| Play → playable | 3,880 ms | 6,127 ms (Spacewalk) |
| The deal (`practiceGenerateFn`, server) | 16 ms | 628 ms (Kakuro), 413 ms (Hanoi), 324 ms (Topsy-Turvy) |
| The game's own code on top of the Games route | 16 KB gzip | 43 KB (Orbit); already fetched by the game's page |
| Sound files fetched from Play | 195 | 262 |

**The ten slowest games to start** (4×). "3-2-1 stall" is how much longer than its 3 s the countdown took: the
digits freeze while the main thread is blocked.

| Game | Own code | First response | 3-2-1 at | Playable at | 3-2-1 stall | Longest task | Sound files |
|---|---|---|---|---|---|---|---|
| Spacewalk (`cross`) | 35 KB | 150 | **3,291** | **6,127** | none | **2,751** | 65 |
| Rainbow Bridge (`inkbridge`) | 38 KB | 201 | 851 | 5,818 | **+1,967** | 1,819 | 108 |
| Crazy Golf (`minigolf`) | 39 KB | 110 | 617 | 5,196 | **+1,579** | 1,584 | 193 |
| Pinball (`pinball`) | 34 KB | 150 | 1,252 | 5,018 | **+766** | 1,314 | 160 |
| Home Run (`homerun`) | 40 KB | 125 | 666 | 4,687 | **+1,021** | 666 | 238 |
| Cryptogrid (`codeword`) | 10 KB | 172 | 774 | 4,530 | **+756** | 940 | 193 |
| Grappler (`swing`) | 41 KB | 153 | **2,178** | 4,481 | none | 1,651 | 28 |
| Hanoi (`tower`) | 6 KB | 181 | 1,271 | 4,386 | none | 398 | 196 |
| Curl Champ (`curling`) | 40 KB | 143 | 583 | 4,383 | **+800** | 513 | 233 |
| Tilt (`tilt`) | 37 KB | 147 | 620 | 4,370 | **+750** | 777 | 217 |

Causes, from the code and the long tasks' timing:

- **Courses built on the main thread inside the 3-2-1.** RoundIntro builds Grappler's, Roofbound's, Moon Climb's
  and Rainbow Bridge's courses 120 ms after the intro opens (`src/components/duel/RoundIntro.tsx:58-61, 252-289`).
  That was designed for the full 33 s intro; since the quick start (14 Nov) the intro lasts 3 s, so a 1.6–1.8 s
  build lands in the countdown and freezes it (Rainbow Bridge +2.0 s) or delays it (Grappler's 3-2-1 at 2.2 s).
- **Spacewalk** has no prepare hook: a 2.75 s task when its stage starts (likely its course and traffic being
  built in the sim's init).
- **Crazy Golf, Pinball, Home Run, Curl Champ, Tilt, Cryptogrid**: 0.5–1.6 s tasks during the countdown, while ~200
  sound files decode and the stage mounts.

## 3. Page switches

`speed-switch.ts`: a fresh guest opens Home, waits, then walks 20 switches with real taps (tab bar, a tile, Back,
buttons; router navigation where a page has no link to tap), twice: **pass 1** is each page's first visit this
session, **pass 2** a return visit. Five runs a profile, medians / worst, ms from the tap. "First change" is the
first change to the page after the tap; until then the old page stays on screen, frozen. CLS stayed 0.

| Switch | 390@3 normal, p1 | 390@3 normal, p2 | 390@3 **4×**, p1 | 390@3 **4×**, p2 | 390@3 4× Fast 3G, p2 | 1440 normal, p2 | In between |
|---|---|---|---|---|---|---|---|
| **Home → Games (tab)** | **993** / 1,087 | 231 / 281 | **2,534 / 3,189** | **1,014 / 1,507** | 1,115 / 1,603 | 402 / 530 | old page frozen |
| **You → Games (tab)** | 217 / 259 | 221 / 271 | **954 / 1,659** | **876 / 939** | 1,090 / 1,411 | 374 / 424 | old page frozen |
| **game page → Games (Back)** | 178 / 259 | 150 / 175 | **908 / 1,647** | **795 / 1,516** | 744 / 1,446 | 351 / 411 | old page frozen |
| **Games → a game's page (tile)** | 200 / 253 | 126 / 137 | **1,054 / 1,688** | 491 / 531 | 352 / 468 | 132 / 149 | skeleton, then the page |
| Games → Compete (tab) | 184 / 201 | 114 / 128 | 763 / 1,053 | 432 / 567 | 328 / 421 | 125 / 140 | skeleton |
| Games → Home (tab) | 104 / 118 | 96 / 119 | 436 / 514 | 340 / 406 | 546 / 619 | 109 / 132 | old page frozen |
| Home → Challenges | 76 / 87 | 51 / 65 | 347 / 823 | 257 / 481 | 251 / 395 | 63 / 79 | old page frozen |
| You → Settings | 117 / 153 | 72 / 85 | 392 / 529 | 234 / 326 | 224 / 315 | 83 / 102 | old page frozen |
| Home → Daily | 183 / 213 | 113 / 149 | 470 / 634 | 230 / 292 | 156 / 722 | 103 / 125 | skeleton |
| Compete → Leaderboards | 88 / 110 | 63 / 73 | 266 / 320 | 188 / 254 | 66 / 91 (skeleton until a ≈600 ms call) | 68 / 77 | skeleton |
| Profile → Home (tab) | 54 / 60 | 55 / 60 | 170 / 306 | 179 / 196 | 197 / 242 | 59 / 61 | |
| Home → You (tab) | 56 / 79 | 56 / 63 | 129 / 195 | 149 / 153 | 155 / 174 | 63 / 73 | |
| Leaderboards → You | 53 / 58 | 14 / 15 | 170 / 216 | 68 / 77 | 76 / 107 | 18 / 20 | |
| Settings → Home, Daily → Home, Challenges → Friends | 29–46 | 10–27 | 125–171 | 43–132 | 34–133 | 12–28 | |

**The lag Joe's testers felt is the Games tab.** Every switch onto the Games catalogue (from a tab, or Back from a
game's page) freezes the old page for 0.8–1.0 s on a 4× phone, every time, and 2.5 s (worst 3.2 s) the first time.
Nothing on screen changes until the whole catalogue has been drawn. Switches *leaving* the Games page are slow too
on a 4× phone (to a game's page 491 ms, to Compete 432 ms, to Home 340 ms on a return visit): taking the catalogue
down is part of the cost. Everywhere else the app's switches are under 300 ms on a 4× phone on return visits, and
350–390 ms on a first visit to You → Settings and Home → Challenges.

Causes:

- **The Games catalogue draws everything in one go.** Each switch onto it runs one main-thread task of 1.1–1.4 s
  on the 4× phone (0.25–0.3 s at normal speed): every shelf, mood and tile (`src/components/games/GamesCatalogue.tsx`,
  83 games plus the hero, Close to a star, Not tried yet and eight moods, `GameTile` with its fitted name and stars
  on each). There is no first frame with the top of the page and the rest after.
- **The first visit also loads the practice round's code.** Home → Games makes the browser fetch 169 code chunks
  (counted with a request listener; `speed-switch.ts`'s own byte count misses them) and run them: Tempo's sim,
  every arcade sim through `bandParts.ts`, the help copy, the arcade effects. On a Fast 3G link that is the same
  1.1 MB that makes the Games page's first open slow (section 1): roughly 6 s of transfer, estimated from its size,
  on top of the 2.5 s. (The local server's HTTP/1.1 makes a measured 3G figure for this one step unreliable.)
- **Server calls on 3G.** Switches that ask the server (Compete, Leaderboards, the Daily, a game's page, Home) wait
  one round trip each, ≈580–600 ms on Fast 3G; each of these shows a skeleton meanwhile, so the switch itself is
  quick and the content arrives later. None of them waits for a code chunk after the first visit.

Guests are sent from Customise to You and from the Shop to Home (the Shop is off for them, `useShopOn`): both
redirects take under 200 ms on a 4× phone, but each first draws the page it was asked for (a skeleton) and then
the other.

## 4. Taps and input

`speed-taps.ts`: on a settled page, a real touch (CDP) on one control; the browser's Event Timing entry for that
tap gives the **time to the next paint** (input delay + handler + rendering) and the **input delay** (how long the
tap waited for the main thread); plus the first change to the page's content. 390×844 @3, **4×** phone, five fresh
guests each, medians / worst. Class-only changes (the press sink, a spinner's class) are not in "first content
change", so the next paint is the better measure of "the tap shows a response".

| Control | Tap → next paint | Input delay | Handler | First content change | Against 100 ms |
|---|---|---|---|---|---|
| **Games: a category chip ("All")** | **1,368 / 1,440** | 142 / 163 | **1,142 / 1,197** | 808 / 923 | fails ×14 |
| **Home: Daily Puzzle card** | **720 / 1,008** | 83 / 101 | **603 / 866** | 1,367 / 1,907 | fails ×7 |
| Games: search button | 480 / 536 | 134 / 177 | 272 / 334 | 440 / 469 | fails |
| Tab: You (from Games) | 376 / 512 | 101 / 122 | 61 / 73 | 944 / 1,166 | fails |
| Home: avatar (guest) | 280 / 352 | 87 / 93 | 143 / 188 | 872 / 1,047 | fails |
| You: Customise card (guest sheet) | 208 / 256 | 55 / 65 | 110 / 158 | 164 / 214 | fails |
| Home: Create (Play friends) | 184 / 256 | 85 / 135 | 66 / 78 | 520 / 540 | fails |
| Tab: Games (from Home) | 160 / **1,456** | 37 / 96 | 8 / **720** | **2,700 / 2,816** | fails (the page, section 3) |
| You: Settings | 152 / 232 | 68 / 96 | 48 / 94 | 481 / 557 | fails |
| Game page: Play | 128 / 200 | 55 / 97 | 41 / 57 | 92 / 148 | borderline |
| Home: Join (Play friends) | 128 / 152 | 67 / 79 | 40 / 50 | 342 / 624 | borderline |
| Settings: a switch | 96 / 112 | 68 / 76 | 23 / 25 | (attribute only) | passes |
| Games: a tile | 88 / 160 | 34 / 90 | 6 / 10 | not measured (the tile tapped sat below the fold) | passes |

At normal phone speed every figure is about a quarter of these; the yardstick is mainly broken on mid-range and
old phones. What stands out:

- **Every chip tap on Games redraws the whole catalogue** (1.1 s of handler on a 4× phone), the same draw as the
  tab switch in section 3. Filtering 83 games should touch a handful of rows.
- **Home's Daily cards do 0.6–0.9 s of work in the tap itself** before anything changes, then open the Daily page.
- **Input delay of 55–140 ms on every page at rest.** Section 10 found the pages quiet (no frames, 0.5 timers a
  second), so this is not the app's own background work; it is most likely the 4× throttle on the browser's own
  input path. Read it as a floor every tap pays on a slow phone, not as a finding.
- **No control waits for the server before responding.** Create shows its loading state at once (the room is
  made behind it, `HomeSections.tsx` `loading={busy}`), and the switches that ask the server show a skeleton.
  Two taps show the response only after the next page is drawn: the avatar (0.9 s to the profile) and the You
  tab from Games (0.9 s), because the old page stays until then.

## 5. Games in motion

### Arcade games

`scripts/arcade-perf.ts` (the existing profiler) against the production build: practice, seeded taps and swipes,
6 s of live play after a 0.4 s warm-up (what a player sees in the first seconds of a round), 390×844. Each cell is
**fps / 95th-percentile frame gap ms / longest frame ms**; (R1) or (R2) means reduced effects had switched on by the
end of the run. Headless Chromium rasterises canvases **in software on the throttled main thread**, so at 4× and
6× these are pessimistic next to a phone drawing on its GPU; read the slowed columns as a ranking, not as a phone's
frame rate. Canvases are capped at pixel ratio 2 (`canvasRatio`, `src/lib/battery.ts`), so ratio 3 draws the same
pixels as ratio 2. Ordered by 4× at ratio 2, worst first.

| Game | 1×, ratio 2 | 4×, ratio 2 | 6×, ratio 2 | 1×, ratio 3 | 4×, ratio 3 |
|---|---|---|---|---|---|
| Apex | 18 / 67 / 225 | 4 / 400 / 904 | 3 / 483 / 1299 | 38 / 50 / 189 (R1) | 4 / 300 / 855 |
| Grappler | 54 / 33 / 85 (R1) | 7 / 167 / 462 | 5 / 267 / 655 | 49 / 33 / 96 (R1) | 7 / 167 / 405 |
| Roofbound | 55 / 33 / 72 (R1) | 8 / 167 / 445 | 6 / 217 / 624 | 54 / 33 / 85 (R1) | 8 / 200 / 501 |
| Tilt | 50 / 33 / 111 (R1) | 8 / 167 / 489 | 5 / 267 / 671 | 52 / 33 / 106 (R1) | 9 / 167 / 524 |
| Orbit | 58 / 17 / 66 (R1) | 8 / 167 / 391 | 6 / 200 / 654 | 60 / 17 / 105 | 13 / 100 / 283 |
| Gemstone | 53 / 33 / 104 (R1) | 9 / 150 / 404 | 5 / 233 / 666 | 55 / 33 / 58 (R1) | 9 / 133 / 362 |
| Crazy Golf | 57 / 17 / 251 (R1) | 10 / 133 / 333 | 6 / 217 / 565 | 51 / 33 / 348 (R1) | 10 / 133 / 356 |
| Summit | 60 / 17 / 41 | 11 / 150 / 396 | 7 / 167 / 462 | 56 / 33 / 69 (R1) | 10 / 133 / 380 |
| Thirteen | 57 / 17 / 66 (R1) | 11 / 117 / 355 | 9 / 150 / 442 | 55 / 33 / 60 (R1) | 11 / 133 / 394 |
| Five Hands | 58 / 17 / 71 (R1) | 12 / 133 / 360 | 8 / 183 / 422 | 58 / 17 / 65 (R1) | 14 / 117 / 316 |
| Top Bins | 59 / 17 / 104 (R1) | 12 / 117 / 348 | 8 / 183 / 435 | 58 / 17 / 66 (R1) | 13 / 100 / 282 |
| Coral Pop | 60 / 17 / 67 | 12 / 117 / 297 | 7 / 233 / 500 | 60 / 17 / 38 | 11 / 133 / 427 |
| Pinball | 60 / 17 / 37 | 12 / 117 / 295 | 7 / 233 / 484 | 59 / 17 / 84 (R1) | 15 / 100 / 241 |
| Wavefront | 60 / 17 / 84 | 13 / 100 / 311 | 7 / 200 / 548 | 60 / 17 / 111 | 14 / 100 / 282 |
| Blockzone | 60 / 17 / 49 | 14 / 100 / 326 | 8 / 183 / 400 | 59 / 17 / 66 | 14 / 100 / 298 |
| Free Cell | 57 / 33 / 75 (R1) | 14 / 100 / 276 | 9 / 150 / 375 | 60 / 17 / 43 | 12 / 117 / 317 |
| Ball Tracker | 55 / 33 / 83 | 14 / 233 / 806 | 8 / 383 / 851 | 55 / 33 / 119 | 14 / 250 / 612 |
| Meteor | 60 / 17 / 64 | 15 / 100 / 331 | 9 / 150 / 366 | 60 / 17 / 82 | 17 / 83 / 227 |
| Moon Climb | 60 / 17 / 54 | 15 / 83 / 247 | 8 / 183 / 434 | 57 / 17 / 62 (R1) | 12 / 100 / 319 |
| High Rise | 60 / 17 / 46 | 17 / 67 / 203 | 10 / 133 / 353 | 60 / 17 / 64 | 17 / 83 / 210 |
| Breaker | 60 / 17 / 32 | 18 / 83 / 242 | 11 / 117 / 277 | 60 / 17 / 28 | 21 / 67 / 165 (R1) |
| Tempo | 60 / 17 / 31 | 19 / 83 / 228 | 10 / 150 / 402 | 60 / 17 / 28 | 35 / 67 / 204 (R1) |
| Cue Ball | 60 / 17 / 31 | 19 / 67 / 173 | 12 / 117 / 333 | 60 / 17 / 33 | 17 / 83 / 226 |
| Hover | 60 / 17 / 28 | 21 / 100 / 223 | 16 / 100 / 204 | 60 / 17 / 28 | 23 / 83 / 141 |
| Home Run | 60 / 17 / 62 | 31 / 67 / 256 (R2) | 15 / 100 / 248 | 60 / 17 / 30 | 32 / 50 / 224 (R2) |
| Fission | 60 / 17 / 43 | 33 / 67 / 160 (R2) | 12 / 133 / 286 | 60 / 17 / 29 | 44 / 50 / 130 (R2) |
| Rally | 60 / 17 / 31 | 35 / 50 / 207 (R2) | 10 / 133 / 324 | 60 / 17 / 28 | 39 / 50 / 162 (R2) |
| Spacewalk | 60 / 17 / 27 | 38 / 50 / 264 (R2) | 15 / 100 / 281 | 60 / 17 / 25 | 43 / 50 / 233 (R1) |
| Rainbow Bridge | 60 / 17 / 31 | 39 / 50 / 146 (R2) | 11 / 133 / 333 | 60 / 17 / 28 | 33 / 67 / 189 (R1) |
| Iron Wall | 60 / 17 / 25 | 39 / 50 / 207 (R2) | 22 / 83 / 207 (R2) | 60 / 17 / 26 | 37 / 50 / 197 (R2) |
| Mahjong Solitaire | 60 / 17 / 50 | 42 / 50 / 231 (R2) | 30 / 67 / 251 (R2) | 58 / 17 / 64 | 32 / 67 / 231 (R2) |
| Curl Champ | 60 / 17 / 27 | 46 / 34 / 216 (R2) | 20 / 83 / 217 (R1) | 60 / 17 / 34 | 44 / 33 / 217 (R2) |

Minefield, Tenfall, Bonk and Pull! were not reached (the profiler stops on Letterfall, a retired game whose Ready
never shows).

**What this shows**

- **At normal speed every game but Apex holds 50–60 fps.** **Apex draws 18 fps at ratio 2 (38 at ratio 3, a noisy
  pair) even at normal speed**, the only game under 30 there; its scenery and haze are drawn every frame on a
  780×1,456 canvas (`src/lib/arcade/racing.renderer.ts`; on a computer it is capped to 340×634 for this reason,
  `maxWorldWidth`, but not on a phone).
- **Reduced effects switches on at normal speed for ten games** (Grappler, Roofbound, Tilt, Orbit, Gemstone, Crazy
  Golf, Thirteen, Five Hands, Top Bins, Free Cell at ratio 2), against the rule that it never does
  (`src/lib/fx/lowEnd.ts`). In this headless browser a normal-speed frame of those games takes more than the
  governor's budget in software raster, so this may not happen on a phone's GPU; it is worth Joe watching for the
  sharper/softer switch on a mid-range Android.
- **At 4× and ratio 2, 24 of 32 games are under 30 fps**, and in its first 6 s of play the governor stepped down
  for only 8 of them. Given 4 s first (October's method, ratio 1) it steps down for nearly all and most reach
  45–58 fps, so a slow phone's **first seconds of every round** run at 8–20 fps before the governor catches up.

**Held or slipped since October** (`docs/arcade-lowend-oct-2026.md`, same method: ratio 1, 4 s warm-up, 4×):

| Game | October after | Now | |
|---|---|---|---|
| Roofbound | 45 | **27** | slipped, now under 30 |
| Grappler | 50 | **32** | slipped |
| Tilt | 50 | **33** | slipped |
| Gemstone | 46 | **35** | slipped |
| Orbit | 46 | **38** | slipped |
| High Rise | 52 | 43 | slipped |
| Wavefront | (not in October) | 32 | |
| Meteor | (not in October) | 47 | |
| Ball Tracker | 36 | 46 | better |
| Coral Pop, Hover, Rally, Breaker, Fission, Pinball, Rainbow Bridge | 41–58 | 46–57 | held |
| Tempo, Spacewalk | (not in October) | 56, 59 | |

The five that slipped most are the ones redrawn in the November overhauls (Grappler's jungle, Tilt's walnut and
rendered marbles, Gemstone's rendered gems, Orbit's Blender planets, Roofbound's basalt and lava), all drawn each
frame on the same main thread.

**Touch to frame.** Not measured directly. The sim applies a touch on its next tick and the next frame draws it, so
the delay is about one or two frame gaps: at 4× and ratio 2 the 95th-percentile gaps above (100–170 ms for the
worst dozen) mean a touch takes up to 0.2–0.4 s to show in their first seconds.

### Puzzles

`speed-puzzle-input.ts`: 16 puzzles on the 4× phone, 12 taps spread over the board each (moves and misses), Event
Timing tap → next paint and input delay, and the long tasks during play.

| Puzzle | Tap → paint, median / worst | Input delay, median / worst | Long tasks in 20 s (longest) |
|---|---|---|---|
| **Matchmaker** (`pairmatch`) | **112 / 160** | 35 / 149 | 9 (101) |
| **Lightbender** (`laser`) | **96 / 160** | 50 / 128 | 8 (102) |
| **Pipeline** (`pipes`) | **92 / 240** | 44 / 81 | 10 (125) |
| **Cryptogrid** (`codeword`) | **80 / 184** | 18 / 116 | 9 (106) |
| Loopline (`fences`) | 44 / 96 | 16 / 65 | 2 (55) |
| Interlock (`tilegrid`) | 28 / 96 | 26 / 90 | 7 (88) |
| Island Link (`bridges`) | 28 / 40 | 21 / 39 | 0 |
| Nonogram, Hanoi, Colour Flood, Eagle Eye | 24 / 48–136 | 14–18 / 33–46 | 2–8 (≤106) |
| Box Six, Gridlock, Flow, Forage, Kakuro | 16–20 / 40–152 | 14–17 / 29–84 | 0–6 (≤94) |

Most puzzles answer a tap within two frames on a 4× phone. The four over the yardstick run a 100 ms task every few
seconds while idle (animations or timers in their boards), which the next tap then waits behind.

## 6. Waiting on the server

Measured on the production build against the harness's local PostgreSQL (so database time is near zero and the
numbers are the server's own work plus the connection). "Replay" is `speed-server.ts`: every call a Games → practice
round → reveal session made, captured and replayed 10 times against a warm server. "In browser" is the same call
seen from the page at normal speed on a fast connection (median / worst). Word checks were also timed key-to-board on
each connection (`speed-words.ts`, desktop window so the keyboard types, 3–6 checks a row: small samples, noisy).

| Call | Replay ms (median / worst) | Database calls | In browser ms | Times called in one session |
|---|---|---|---|---|
| practiceGradeFn | 32 / 39 | 7 | 43 | once a round |
| practiceGenerateFn (the deal) | 26 / 58 | 1 | 70 / 129 | once a round |
| practiceStartFn | 7 / 9 | 1 | 104 / 145 | once a round |
| getMyPracticeProgressFn | 14 | 5 | 31 / 104 | **9** |
| appVersionFn | 3 | 0 | 97 / 224 | **11** |
| dailyStatusFn | 10 / 14 | 2 | 35 / 171 | **6** |
| earlyAccessFn | 3 | 0 | – | 5 |
| getIntroDemoFn (GET) | 8 / 9 | 1 (9 at most) | 69 / 162 | 4 |
| hillBoardFn | 14 / 19 | 2 | 63 / 69 | once a game page |
| aroundBoardFn | 14 / 15 | 3 (11 at most) | – | once a board |
| ratingBoardFn | 12 / 15 | 3 | – | once a board |
| dailyBoardFn | 9 / 11 | 1 | – | once |
| featuredTodayFn | 2 / 3 | 0 | – | once |
| practiceCheckWordFn | 7 / 11 | 1 (6 at most) | 18 / 27 | **once a word** |
| practiceCheckMovesFn | 8 / 9 | 1 (6 at most) | 25 | **once a move** |

| Word or move check, key to board | Fast | Fast 3G | Poor |
|---|---|---|---|
| Strikeout move check (5 keys) | 51 / 59 ms | 605 / 623 ms | **4,148 / 6,185 ms** |
| Nucleus word check (1–3 words) | 18 / 27 ms (replay in browser) | 633 / 639 ms | 1,870 ms |

What this says:

- **The server itself is quick.** No warm call takes more than 60 ms of server time; the grade (7 database calls) is
  the heaviest. On the live database each call adds London round trips, so the database-call column matters more than
  the milliseconds: the grade's 7 and the progress read's 5 are the ones to watch.
- **Word and move checks wait a whole round trip per key or word.** On Fast 3G every Strikeout letter and every
  Nucleus word takes about 0.6 s to show; on the poor link 3–6 s. Each check also takes a rate-limit RPC before it
  looks anything up (`practice.functions.ts:509-553`, `practiceLimit("check")`), so on the live database it is two
  database round trips, not one.
- One Nucleus run on the fast connection saw a single 14.8 s wait from Enter to a server response. It did not repeat:
  a cold server answers its first word check in 43–58 ms (section 12), so it was most likely another request the script
  caught (a background call) or the round still loading. Treat it as unexplained noise, not a finding.
- **Repeated reads.** One ordinary session called `appVersionFn` 11 times, `getMyPracticeProgressFn` 9 times and
  `dailyStatusFn` 6 times. Each is cheap here, but on Fast 3G each is about 0.6 s of a shared connection, and the
  progress read is 5 database calls each time.
- **practiceStartFn is on the round's critical path** (104 ms median in browser for 7 ms of server work): the phone
  asks for the start token as the clock starts; it overlaps the 3-2-1, so players do not see it today.

Phone-first, server-confirms candidates (the server still grades and stores; the phone only shows sooner):

| Game | Today | Could the phone answer first? |
|---|---|---|
| Forage (`wordhunt`), Interlock (`tilegrid`), Slider (`wordslide`), Nucleus (`wordsmith`) | each word waits for `practiceCheckWordFn` | **Yes.** They need only "is this a dictionary word"; Letterfall already ships an exact packed copy (`public/wordfall/`, 344 KB, 152 KB gzip). The server still re-checks on the grade. |
| Strikeout, Cryptogrid, Swapword | each key or move waits for `practiceCheckMovesFn` | **No.** The board view needs the private half (the answer); sending it would leak the solution. Keep the server; show the typed letter at once (it already does) and the verdict when it lands. |
| Everything else | graded once at the end | Already phone-first. |

## 7. Sound

Static figures from the built manifest and the files themselves (`speed-sounds.ts`: each slot's group from
`soundSlotGroup`, sizes on disk, decoded size from ffprobe's duration × channels × 44.1 kHz × 4 bytes, the Web Audio
buffer's size), then timings in the browser (`speed-first-sound.ts`, 390×844 at pixel ratio 3, 5 runs a row).

| What gets decoded | Files | On the wire | Decoded in memory | November |
|---|---|---|---|---|
| **The first tap anywhere (group `core`)** | **129** | **1.4 MB** | **21.6 MB** | 50 files, 605 KB, ≈9 MB |
| A room (`room`) | 37 | – | 16.2 MB | – |
| Voice lines (`voice`, rooms and moments) | 46 | – | 16.9 MB | – |
| Arcade shared (`arcade`) | 51 | – | 10.7 MB | – |
| Puzzle shared (`puzzle`) | 9 | – | 2.2 MB | – |
| **A game's start (its own slots, plus `voice` and the shared set), median of 83 games** | **195** | **3.6 MB** | **41.8 MB** | – |
| The heaviest game start (Grappler) | 262 | – | 59.7 MB | – |

| From the first tap (the Games tab) | Normal CPU, fast | 4× CPU, fast | 4× CPU, Fast 3G |
|---|---|---|---|
| First sound decoded and playable | 224 / 311 ms | 1,151 / 1,386 ms | 2,065 / 2,078 ms |
| Half the `core` group decoded | 1,787 / 1,911 ms | 4,382 / 5,106 ms | – |
| All 131 `core` files decoded | 2,082 / 2,227 ms | **4,903 / 5,588 ms** | **only 6 of 131 after 15 s** |
| Opening Tilt's page → its sounds decoded | 1,840 / 2,009 ms | **8,888 / 12,030 ms** | 12,343 / 14,579 ms |

(median / worst of 5 runs; the 3G row's figures are noisy, since only a handful of files arrived in the 15 s window)

- **What slipped:** November's fix cut the first tap's decode from ≈107 MB to ≈9 MB. It has crept back to 21.6 MB
  and 129 files, because new shared slots (moments, tiers, celebrations, page sounds) were filed under `core`. The
  first tap on the tab bar (`AppTabBar.tsx:85` calls `unlockAudio()`) starts them all, five decodes at a time
  (`DECODE_CONCURRENCY`, `sound.ts:131`), on the main thread's audio decoder while the Games page is being built:
  the same moment section 3 found the 2.5 s freeze.
- **A game start decodes about 42 MB** (median), because each game's intro asks for its own slots plus the whole
  `voice` group and the arcade or puzzle shared set (`loadGameSounds`, `sound.ts:390`). Two games are kept
  (`KEPT_GAMES`, `sound.ts:133`), so a phone holds two games' sounds plus every group: roughly 80–110 MB of decoded
  audio in a long session (section 9 measures it). On an older phone that is the memory that gets a tab reloaded.
- A sound asked for before its file is decoded is silent (by design, so nothing waits); the table above says how long
  after the first tap the app can actually make its sounds.
- Nothing waits for sound: no start, tap or reveal was held by a decode in any run (section 2's quick start has no
  Ready to wait on `gameSoundsReady`).
- **On a 4× phone the first five seconds after the first tap are partly silent**, and a game's own sounds take 9–12 s
  to decode after its page opens, so a quick Play (the 3-2-1 starts at once, section 2) plays its opening seconds
  without its own effects. On Fast 3G the core set is still arriving 15 s in: a stranger on a poor link hears
  almost nothing for the first minute.

## 8. Reveals and big moments

The practice answer reveal after a round played with no input (`speed-reveal.ts`, 390×844 at pixel ratio 3, fast
connection; Eagle Eye, a 30 s puzzle, and Pinball, an arcade run that drains on its own). "Round end → reveal" is from
the stage leaving to the reveal on screen; frames are counted over the reveal's first 4 s. Rows marked "beat on" let
the reveal's opening beat play (automation skips it unless the page sets `__DUELZ_ALLOW_REVEAL_BEAT__`).

| Reveal | CPU | Round end → reveal (median / worst) | Frames a second (lowest) | Worst frame | Long tasks in the first 4 s | Layout shift |
|---|---|---|---|---|---|---|
| Eagle Eye | normal | 24 / 35 ms | 60 (60) | 17 / 50 ms | 107 ms | 0 |
| Eagle Eye | 4× | 107 / 237 ms | 58 (57) | 83 / 150 ms | 348 / 433 ms | 0 |
| Pinball | normal | 10 / 35 ms | 60 (60) | 17 / 17 ms | 54 ms | 0 |
| Pinball | 4× | 98 / 159 ms | 57 (56) | 100 / 100 ms | 366 / 467 ms | 0 |
| Eagle Eye, beat on | normal | 34 / 48 ms | 60 (60) | 17 ms | 112 ms | 0 |
| Eagle Eye, beat on | 4× | 122 / 146 ms | 58 (58) | 84 / 100 ms | 340 / 408 ms | 0 |
| Pinball, beat on | normal | 23 / 31 ms | 60 (60) | 25 / 33 ms | 63 ms | 0 |
| Pinball, beat on | 4× | 77 / 125 ms | 57 (55) | 92 / 133 ms | 356 / 446 ms | 0 |

- **Reveals held.** The reveal is on screen within a quarter of a second of the buzzer even at 4×, runs near 60 fps
  through its count-up, and nothing jumps. The worst frame at 4× (83–150 ms) is the reveal's own mount: one hitch as it
  appears, then smooth.
- These runs score near 0 (no input), so the tier moments (150+), the Captain's run and dance, the hero at 200 and
  "New best" did not fire. Their costs were measured in October (`celebrations-perf.ts`) and were not re-measured here
  (it runs on the dev server's room harness, which is the rooms lane's ground): see "Not measured".
- The room's own moments (Prepare to Duel, round titles, standings, the winner reveal, the podium) belong to the rooms
  lane and were not measured.

## 9. A long session

`speed-long.ts`: one fresh guest, 390×844 @3, normal CPU, fast link, plays 30 practice rounds over 15 games in turn
(Orbit, Gridlock, Nucleus, Tempo, Flow, Meteor, Interlock, Pinball, Box Six, Grappler, Flash, Gemstone, Free Cell,
Curl Champ, Pipeline, then the same 15 again): each game's page, Play, eight taps, the round played out to its reveal,
the reveal's Back to the list; then every tab. After each round, garbage collected, it reads the JS heap, DOM
counters and the audio decoded so far (decodeAudioData wrapped: the decoded buffers' size, added up; this is
decoding *work*, not what is still held, since the app lets go of games older than the last two). One run: these are
single readings, not medians.

| After | Play → playable | JS heap | DOM nodes | Event listeners | Documents | Audio decoded so far |
|---|---|---|---|---|---|---|
| The list, before any round | – | 15.8 MB | 2,823 | 485 | 1 | 0 |
| Round 1 (Orbit) | 3,452 ms | 21.4 MB | 634 | 518 | 1 | 134.7 MB (245 files) |
| Round 5 | 3,434 ms | 24.1 MB | 665 | 530 | 1 | 220.6 MB |
| Round 10 | 3,595 ms | 28.0 MB | 675 | 534 | 1 | 331.1 MB |
| Round 15 (Pipeline) | 3,482 ms | 30.9 MB | **2,234** | 546 | **34** | 422.9 MB |
| Round 16 (Orbit again) | 3,452 ms | 31.2 MB | 2,234 | 546 | 34 | 455.4 MB (+15 files, +32 MB) |
| Round 20 | 3,408 ms | 31.7 MB | 2,240 | 546 | 34 | 539.3 MB |
| Round 30 | 3,497 ms | 32.5 MB | 2,201 | 546 | 34 | 741.7 MB (637 files) |
| After every tab | – | 33.1 MB | 2,184 | 444 | 34 | 761.2 MB |

- **No slowdown over 30 rounds.** Play → playable stayed at 3.2–3.6 s from the first round to the last; intervals
  (4), canvases (1) and listeners (≈546) did not grow with rounds. The heap grew 16 → 31 MB over the first 15 rounds
  and only 1.6 MB over the next 15: caches filling, then flat. No leak of rounds or games found.
- **33 detached documents appeared at round 15 and stayed** (1 → 34, with 1,500 DOM nodes). Nothing under `src/`
  creates documents (no `DOMParser` or `createHTMLDocument`), so the likely source is a library or images parsed as
  documents (SVG); it did not grow after. A pointer to look at, not a measured cost.
- **Every round re-decodes sounds.** Decoding work grew by about 21 MB a round, and a game played again decoded its
  own files again (round 16, Orbit: 15 files, 32 MB), because only the last two games' sounds are kept
  (`KEPT_GAMES`, `sound.ts:133`). On a phone that is CPU and battery at every intro; what is *held* stays bounded by
  design, but was not read directly (Chromium does not report decoded audio memory).
- The first round from a cold list loads the whole Games route's sounds (245 files, 135 MB decoded) because the first
  tap decodes `core`, the game its own and `voice`, and the list had already queued the shared set (section 7).

## 10. Idle and hidden

`speed-idle.ts`: 390×844 @3, normal CPU, each page opened fresh and settled, then 30 s left alone, then 30 s with the
page hidden (the app's own `visibilitychange` handling; headless Chromium does not throttle a hidden page, so this
shows what the app asks for, not what a phone would let run). Counted: animation frames, timer callbacks (a counting
wrapper installed before the app, each named by the code file that set it), network requests and DOM changes.

| Page | Visible: frames a second | Timer callbacks a second | Requests | DOM changes | Hidden: frames | Hidden: timers a second | Hidden: requests |
|---|---|---|---|---|---|---|---|
| Home `/` | 0 | 0.5 | 0 | 0 | 0 | 0.7 | 0 |
| Games `/practice` | 0 | 0.5 | 0 | 0 | 0 | 0.7 | 0 |
| A game's page (Orbit) | 0 | 0.5 | 0 | 0 | 0 | 0.7 | 0 |
| Compete | 0 | 0.5 | 0 | 0 | 0 | 0.6 | 0 |
| You | 0 | 0.5 | 0 | 0 | 0 | 0.6 | 0 |
| Leaderboards | 0 | 0.5 | 0 | 0 | 0 | 0.6 | 0 |
| Daily | 0 | 0.6 | 0 | 0 | 0 | 0.7 | 0 |
| Challenges | 0 | 0.5 | 0 | 0 | 0 | 0.6 | 0 |
| Settings | 0 | 0.5 | 0 | 0 | 0 | 0.6 | 0 |

- **Held from November and October's battery work:** every page goes fully quiet. No animation frames, no DOM
  changes, no requests in 30 s visible or hidden; the live ring, the logo and the tiles' motion all stop.
- **The one thing that keeps ticking is the offline worker's handover poll**: `getRegistration()` every 2 s on every
  page, visible or hidden, for the life of the tab (`src/lib/offline/serviceWorker.ts:51, 183`). It is cheap, but it
  is the only timer left, and it wakes the CPU 30 times a minute in the background. Pausing it while hidden is a
  one-line change. Nice to have.
- Hidden pages add about 0.1–0.2 callbacks a second from the request helper's timeouts (`net/request.ts`); none
  makes a request.

## 11. The offline download

`speed-offline.ts`: a fresh phone (390×844 @3, 4× CPU, the page on a fast link) finishes its first practice round
(Eagle Eye), taps the reveal's Back to the list, then at once opens Tilt's page and taps Play; 3 runs with the
download allowed (`__DUELZ_ALLOW_PACKS__`, as offline-check does) and 3 with it off (the automation default). Every
request the service worker made was counted. CDP cannot slow a service worker's own fetches, so the download ran at
local speed; the Fast 3G line below is worked out from its size, not measured.

| | Download on | Download off |
|---|---|---|
| When it starts | **at once: within 0.1 s of Back** on the first finished round's list | – |
| What the worker fetches in the next 60 s | **2,866 files, 43.9 MB** (in about 10 s here) | 87 files, 2.9 MB (the page's own requests passing through) |
| Tilt: Play → playable, 4× CPU, fast link | **5,096 / 5,145 ms** | 4,429 / 4,508 ms |
| Estimated on Fast 3G (≈200 KB/s) | ≈3.5 minutes of download, sharing the link with the next round's code and sounds | – |

Static, from the built worker's list (`CONFIG` in the built `sw.js`):

| | Today | November |
|---|---|---|
| App files kept (code, fonts, pages) | 1,791 files, 17.8 MB | – |
| Media kept up front (sounds 35.9 MB, tiles, art) | 1,175 files, 36.8 MB | – |
| **Total the first download asks for** | **about 54.6 MB** | 27.7 MB |
| Media fetched only when played (`lazyMedia`) | 882 files, 66 MB | – |

- **The download starts at the worst moment.** November moved it to "after the first finished practice round", which
  held; but it starts the instant the player is back on the list (`src/routes/practice.tsx:330-338`, 300 ms after the
  list shows), which is exactly when a new player taps their second game. On the fast link it already makes that
  start 0.7 s slower at 4× CPU (+15 %: the worker storing 44 MB competes with the page); on a slow link it competes
  for the connection for minutes. Rooms, the Daily and challenges hold it off (`packs.ts:150-170`), practice rounds do
  not: once started it runs through the second and third rounds.
- **It re-downloads what the page already has.** Every file is fetched with `cache: "reload"`
  (`src/lib/offline/sw.template.js:197`), bypassing the browser's HTTP cache, so the Games code and the ~200 sound
  files the first round just fetched come down a second time. Only files already in the worker's own caches are
  reused (`matchAnyApp`, `sw.template.js:288`).
- **It has doubled since November** (27.7 → 54.6 MB), mostly sounds: every new game's recordings are kept up front.
- The 2G / Save-Data / metered / Battery saver rules (`packGrowth.ts`) held; the browser checks here report as none of
  those, so they were not exercised.

## 12. The server's own start

A fresh copy of the built server (`node .output/server/index.mjs`, the same code as the Worker but on Node, not a Workers
isolate), on the harness's database, then its first answers (`speed-cold.ts`, 3 runs; `--word-first` 2 more runs).

| First call on a fresh server | Cold (3 runs) | Warm |
|---|---|---|
| Listening | 143–244 ms | – |
| First page drawn on the server (`/practice`) | 149–191 ms | 9–11 ms |
| **First practice deal** | **1,283–1,562 ms** | 23–36 ms |
| First grade (after a deal) | 61–70 ms | 25–33 ms |
| Word check, before any deal | 43–58 ms | 8–12 ms |
| Word / move check after a deal | 6–8 ms | 5–9 ms |
| Memory after these | about 405 MB | – |

- **The first deal on a new server waits about 1.4 s** while the server loads its generators (`generate.server`, 9.0 MB,
  plus the puzzle banks, 1.9 MB, and the dictionary, 0.9 MB; November's audit measured 9.1 MB, so this held). Every
  later deal is about 25 ms. On Cloudflare each new isolate pays this again; how often players meet a cold isolate was
  not measured (it needs the live logs).
- The answer path itself is light now: a word check on a fresh server is under 60 ms, the grade under 70 ms. November's
  fix (the grade in its own file, `gradeAnswer.server.ts`) held.
- The server's memory after one of each call is about 405 MB on Node. Workers allow 128 MB an isolate; the Worker build
  was not measured here (rebuilding it would replace the build every other section uses), so this is a pointer, not a
  finding: see "Not measured".

## 13. Poor connections and failures

How slow links feel is in sections 1, 3 and 6 (first opens of 10–63 s at 4×–6× on Fast 3G and the poor link; 0.6 s a
server call on Fast 3G, 3–6 s a word or move check on the poor link). This section is what happens when a call fails
or stalls (`speed-failures.ts`: 390×844 @3, 4× CPU, a practice round of Eagle Eye, 2 runs a case; the failures were
made in the browser, on the local build).

| Case | What the player sees | Until something usable |
|---|---|---|
| **The deal stalls 20 s** | "Making a puzzle" and nothing else, the whole time | **20.5 s**, then the round starts as normal |
| **The deal fails** (connection reset, device online) | Back on the game's page with "**No Eagle Eye games are saved for offline play yet.**" | Never: the page is usable, but the message blames offline play and offers no retry |
| The grade fails | The offline result card ("Score pending" with a clock), then "Confirmed" a few seconds later through the queue | Immediate; the queued run is graded on the next send |
| The grade stalls 20 s | The reveal at once (the phone's own board), the score fills in when the grade lands | 65–71 ms |
| The connection drops for 10 s mid-round | Nothing during play; the reveal at the buzzer | 110–263 ms |

- **What held:** a round is never lost to a bad link. A failed grade falls back to the offline queue
  (`practice.tsx:606`, `OfflineRunResult.tsx`) and is confirmed when the next send gets through; a drop during play
  is invisible; the reveal does not wait on the grade.
- **A stalled deal waits without limit and without a word.** The phone gives the live deal 10 s
  (`LIVE_DEAL_TIMEOUT_MS`, `practice.tsx:113`), then tries a saved pack, and with none (every new player, section 11)
  goes back to waiting on the same request (`practice.tsx:504`), still showing "Making a puzzle". On the poor link a
  stranger's first Play can sit there for as long as the request takes. Should fix: after the 10 s, say it is slow
  and offer Try again.
- **A failed deal blames offline play.** With no pack, any failed deal ends in "No {game} games are saved for offline
  play yet." (`practice.tsx:507-515`), even online, where the truth is "Couldn't reach the server". There is no Try
  again: the player has to tap Play again on the page, which they may not think to do. Should fix (wording and a
  retry). Proof: `screenshots/audit-dec-2026/speed-and-smoothness/deal-failed-says-offline.webp`.

## Findings

Each finding: what, where, how bad, proof, likely cause, expected gain, fix size (S a day or less, M a few days, L more).

**F1. The Games route carries the practice round's code.** Where: Games tab, every game's page, room and Daily links. How bad: **blocker**. Proof: Games 1,691 KB gzip vs Home 584 KB (section 1); usable 20–22 s at 4× on Fast 3G on joulz.uk; first switch 2.5 s at 4× (section 3). Likely cause: `src/lib/fx/signature.ts:30` → `src/lib/arcade/bandParts.ts:8-31` imports every arcade sim for band constants; `useCrashContext` / `GameParts` → instructions pull the help copy. Expected gain: ≈1.1 MB gzip off the Games route; Games usable on 3G from ≈21 s to roughly Home's ≈11 s; the first switch about 1 s faster at 4×. Fix size: M.

**F2. The Games catalogue redraws all 83 games in one task.** Where: Switching onto Games, chips, Back from a game's page. How bad: **blocker**. Proof: 1.1–1.4 s main-thread task at 4× per switch; chip tap → paint 1,368 ms (sections 3, 4). Likely cause: `src/components/games/GamesCatalogue.tsx` renders every shelf, mood and `GameTile` (fitted name, stars) synchronously; chips re-render the whole list. Expected gain: 0.8–1.0 s off every switch and chip tap at 4× (draw the visible shelves first, filter rows instead of rebuilding). Fix size: M.

**F3. Home's first screen is heavy.** Where: Every first open. How bad: **blocker**. Proof: Home 584 KB gzip (+39 % on November), 135 files; usable 10–12 s at 4× on Fast 3G live (section 1). Likely cause: `src/design/identity/playerCardArt.data.ts` (399 KB) on Home; global CSS 824 KB raw / 135 KB gzip (`src/styles.css` and its imports). Expected gain: ≈200 KB gzip off Home: 1–2 s on Fast 3G. Fix size: M.

**F4. Apex draws 18 fps at normal speed.** Where: Apex on every phone. How bad: **should fix**. Proof: 18 fps at ratio 2, 1× (section 5). Likely cause: `src/lib/arcade/racing.renderer.ts` paints scenery and haze every frame at 780×1,456; the computer's 340×634 cap (`maxWorldWidth`) does not apply on phones. Expected gain: to 50–60 fps at normal speed (cache the static backdrop, cap the canvas). Fix size: M.

**F5. Arcade rounds start at 8–20 fps on slow phones; six games slipped since October.** Where: The first seconds of every arcade round at 4×. How bad: **should fix**. Proof: 24 of 32 under 30 fps in the first 6 s at 4×; Roofbound 45→27, Grappler 50→32, Tilt 50→33, Gemstone 46→35, Orbit 46→38, High Rise 52→43 (section 5). Likely cause: `src/lib/fx/lowEnd.ts` steps down only after sustained slow frames; the November redraws (jungle, walnut, rendered gems, planets, basalt) are heavier per frame. Expected gain: smooth first seconds if a phone that was slow last round starts in reduced effects; the six back over 40 fps. Fix size: M.

**F6. Courses built inside the 3-2-1; Spacewalk's long start.** Where: Rainbow Bridge, Grappler, Roofbound, Moon Climb, Spacewalk. How bad: **should fix**. Proof: Rainbow Bridge's countdown +2.0 s, Grappler's at 2.2 s, Spacewalk a 2.75 s task (section 2). Likely cause: `src/components/duel/RoundIntro.tsx:58-61, 252-289` build 120 ms after the intro opens, which since the quick start is inside the 3 s countdown; Spacewalk has no prepare hook. Expected gain: 1.5–2.7 s off those starts at 4× (build on the game's page, or off the main thread). Fix size: S.

**F7. The first tap and each game start decode too much sound.** Where: Every first tap; every game start. How bad: **should fix**. Proof: core 129 files / 21.6 MB decoded (November ≈9 MB); a game start ≈42 MB; game sounds ready 8.9 s after its page at 4× (section 7). Likely cause: new shared slots filed under group `core` (`soundSlotGroup`, `src/lib/sound.ts:104`); `loadGameSounds` (`sound.ts:390`) adds the whole `voice` group. Expected gain: first sounds ready about 3× sooner; tens of MB less audio memory. Fix size: S.

**F8. The offline download starts at the new player's second game and re-downloads.** Where: After the first finished practice round. How bad: **should fix**. Proof: 2,866 files / 43.9 MB at once; the next start 4.4 → 5.1 s at 4× (section 11); 54.6 MB in all (November 27.7). Likely cause: `src/routes/practice.tsx:330-338` kicks `syncOffline()` 300 ms after the list; `src/lib/offline/sw.template.js:197` fetches with `cache: "reload"`. Expected gain: no slowdown of the second game; ≈5 MB less transfer; on 3G no minutes of shared link. Fix size: S.

**F9. A stalled deal waits without a word; a failed one blames offline play.** Where: Practice Play on a bad link, every new player. How bad: **should fix**. Proof: "Making a puzzle" for the whole 20 s stall; "No Eagle Eye games are saved for offline play yet." while online, no retry (section 13). Likely cause: `src/routes/practice.tsx:113, 504` (after the 10 s timeout it waits on the same request); `practice.tsx:507-515` (the message). Expected gain: a clear message and a Try again; fewer players giving up. Fix size: S.

**F10. Word checks wait a full round trip, plus a rate-limit call.** Where: Forage, Interlock, Slider, Nucleus (and Strikeout, Cryptogrid, Swapword moves). How bad: **should fix**. Proof: ≈0.6 s a word on Fast 3G, 1.9–6 s on the poor link (section 6). Likely cause: `src/lib/duel/practice.functions.ts:509-553`: `practiceLimit("check")` RPC, then the dictionary, per word. Expected gain: instant feedback for the four dictionary-only games with a packed dictionary on the phone (Letterfall's, 152 KB gzip), the server still grading. Fix size: M.

**F11. The offline worker slows second opens.** Where: Every return visit. How bad: **should fix**. Proof: Home usable 585 vs 222 ms, Games 1,249 vs 673 ms with the worker on vs blocked (section 1). Likely cause: `src/lib/offline/sw.template.js:108-157`: navigations and kept files go through the worker's cache-first path. Expected gain: ≈0.4–0.6 s off each return open at normal speed. Fix size: S.

**F12. Home's Daily cards do 0.6–0.9 s of work in the tap.** Where: Home → Daily at 4×. How bad: **should fix**. Proof: tap → paint 720 ms, handler 603 ms (section 4). Likely cause: likely `openFromHome` (`src/components/home/HomeSections.tsx:35-38`): `unlockAudio()` (the first tap's 129 decodes queued) and the Daily route rendered in the same task. Expected gain: the card responds within 100 ms. Fix size: S.

**F13. The first deal on a fresh server waits ≈1.4 s.** Where: The first player on each new Worker isolate. How bad: **nice**. Proof: 1,283–1,562 ms cold vs 23–36 ms warm (section 12). Likely cause: loading `generate.server` (9.0 MB), the puzzle banks (1.9 MB) and the dictionary (0.9 MB) on first use. Expected gain: ≈1.3 s off the unlucky first deal. Fix size: M.

**F14. The same reads asked for many times.** Where: Every session. How bad: **nice**. Proof: one session: `appVersionFn` 11×, `getMyPracticeProgressFn` 9× (5 database calls each), `dailyStatusFn` 6× (section 6). Likely cause: each screen asks for itself (`useProgress.ts`, the Daily card, the updater). Expected gain: fewer round trips on 3G (≈0.6 s each). Fix size: S.

**F15. Public files revalidate on every visit.** Where: Fonts, tiles, the page on joulz.uk. How bad: **nice**. Proof: `public, max-age=0, must-revalidate` on the font, tiles and other public files (section 1). Likely cause: Cloudflare / Worker headers for `public/` files (assets are immutable already). Expected gain: one round trip a file saved on return visits where the worker isn't serving them. Fix size: S.

**F16. The Google Fonts stylesheet still loads on every page.** Where: Every page. How bad: **nice**. Proof: still requested; no measurable difference here (section 1). Likely cause: `src/routes/__root.tsx:116-121`, for Retro's pixel font only. Expected gain: a render-blocking request less on first paint. Fix size: S.

**F17. Sounds are re-decoded for every round.** Where: Long sessions. How bad: **nice**. Proof: ≈21 MB of decoding a round; a game played again re-decodes (section 9). Likely cause: `KEPT_GAMES = 2` (`src/lib/sound.ts:133`) lets older games' sounds go. Expected gain: less CPU and battery per intro; keep a few more small games. Fix size: S.

**F18. Four puzzles miss 100 ms a tap.** Where: Matchmaker, Lightbender, Pipeline, Cryptogrid at 4×. How bad: **nice**. Proof: 80–112 ms median, up to 240 ms (section 5). Likely cause: a 100 ms task every few seconds in each board while idle. Expected gain: taps under 100 ms on slow phones. Fix size: S.

**F19. Back during a practice round doesn't leave it.** Where: Any practice round. How bad: **should fix**. Proof: the address drops to the list, the round keeps playing (found while scripting section 9). Likely cause: `src/routes/practice.tsx:297-299`: the game's page follows the URL, the round's stage does not. Expected gain: Back does what a player expects. Fix size: S.

**F20. The offline worker's handover poll never stops.** Where: Every page, visible or hidden. How bad: **nice**. Proof: `getRegistration()` every 2 s, the only timer left on an idle page (section 10). Likely cause: `src/lib/offline/serviceWorker.ts:51, 183`. Expected gain: no wakeups while hidden. Fix size: S.

## Ranked top 20

| Rank | Finding | How bad | Fix size |
|---|---|---|---|
| 1 | F1. The Games route carries the practice round's code | blocker | M |
| 2 | F2. The Games catalogue redraws all 83 games in one task | blocker | M |
| 3 | F3. Home's first screen is heavy | blocker | M |
| 4 | F4. Apex draws 18 fps at normal speed | should fix | M |
| 5 | F5. Arcade rounds start at 8–20 fps on slow phones; six games slipped since October | should fix | M |
| 6 | F6. Courses built inside the 3-2-1; Spacewalk's long start | should fix | S |
| 7 | F7. The first tap and each game start decode too much sound | should fix | S |
| 8 | F8. The offline download starts at the new player's second game and re-downloads | should fix | S |
| 9 | F9. A stalled deal waits without a word; a failed one blames offline play | should fix | S |
| 10 | F10. Word checks wait a full round trip, plus a rate-limit call | should fix | M |
| 11 | F11. The offline worker slows second opens | should fix | S |
| 12 | F12. Home's Daily cards do 0.6–0.9 s of work in the tap | should fix | S |
| 13 | F19. Back during a practice round doesn't leave it | should fix | S |
| 14 | F13. The first deal on a fresh server waits ≈1.4 s | nice | M |
| 15 | F14. The same reads asked for many times | nice | S |
| 16 | F17. Sounds are re-decoded for every round | nice | S |
| 17 | F18. Four puzzles miss 100 ms a tap | nice | S |
| 18 | F15. Public files revalidate on every visit | nice | S |
| 19 | F16. The Google Fonts stylesheet still loads on every page | nice | S |
| 20 | F20. The offline worker's handover poll never stops | nice | S |

## Not measured

- **Any real phone.** Everything is headless Chromium with DevTools slowdowns; Joe does the phone testing. iOS Safari
  (WebKit, the home-screen app) in particular was not measured at all.
- **Real GPU raster.** Headless Chromium draws canvases in software on the throttled main thread, so section 5's slowed
  figures are pessimistic; whether reduced effects really switches on at normal speed on a phone is open.
- **The real Turnstile challenge** (stood in by a 700 ms answer; `challenges.cloudflare.com` was unreachable here).
- **Packet loss and flaky links.** CDP shapes bandwidth and latency only.
- **joulz.uk's server, database and isolates.** Server timings are on Node against a local PostgreSQL; how often a
  player meets a cold Worker isolate, and the Worker build's memory against the 128 MB limit, need the live logs and a
  Cloudflare build.
- **The HTTP cache behind this machine's proxy**: second opens on joulz.uk re-downloaded everything, so return-visit
  figures come from the local build only.
- **The service worker on a slow link** (CDP cannot slow a worker's own fetches): section 11's 3G figure is worked
  out from size.
- **Decoded audio actually held in memory** (Chromium does not report it); section 9 reports decoding work.
- **The tier moments, the Captain's run and dance, the 200 moment and "New best"** at speed: the no-input runs here
  never earned them, and `celebrations-perf.ts` runs on the rooms harness.
- **Rooms and the room TV** (another lane), beyond the time a room link takes to open; and the Daily and challenge
  flows past their first screens.
- **Minefield, Tenfall, Bonk and Pull!** in the arcade profiler (it stops at Letterfall, a retired game).
- **Touch to frame** in arcade games, directly (estimated from frame gaps).
- **Battery and heat** over a long session.

## Progress log (for a later session)

- Complete: sections 1–13, the five worst, the first five minutes, the findings, the top 20 and the not-measured list.
