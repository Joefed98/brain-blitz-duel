# Making the full browser suite faster and safer to run (24 Dec 2026)

The full suite is 42 shards of browser checks run on one laptop with 8 GB of memory (WSL gets about 5 GB), one shard at a
time, through `scripts/full-suite-local.sh`. It took about 20 hours, and a crash lost them. This page holds what was measured,
what was changed, and what was left alone because it would have made a check less reliable. Nothing here changes what a check
asserts, its depth or its limits. How to use the result: `docs/ci/full-suite-local.md`.

## How it was measured

* 14 of the 42 shards (a third: 124 checks and parts, every kind of shard) on the untouched base `096165ac`, through the real runner.
* Two lanes at once on a 4-core cloud machine, each held to **2 cores and 5.8 GB, no swap**, the runner seeing a small
  machine (dev-server guard on, timeouts doubled, one shard at a time), as on the laptop.
* Once a second: the memory of every process of the check (PSS, so memory two processes share counts once) and its CPU. From
  inside the check's own process (a preload, nothing edited): when its first page opened, its page loads, its deliberate waits.
* "Until its first page" is the set-up: starting and warming a dev server (or a build) and a browser. "Deliberate waits" are the
  check's own `waitForTimeout` calls (checks that open pages side by side can wait and load for longer than they run).
* Rows marked † ran while other tests of mine used the same cores: read them as up to a quarter too long.
* `arcade-play-desktop-check` starts `arcade-play-check` as a second process, so its page figures were not caught.

## Where the time went: the twenty slowest checks

One row per check (its slowest part), before any change.

| Check | Shard | Result | Wall | Until its first page | Page loads (time in them) | Deliberate waits | Peak memory | CPU or waiting |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `answer-board-size-check.ts` † | play21 | fail | 20 min 41 s | 41 s | 248 (46 min 09 s) | 10 min 24 s | 3.1 GB | CPU (1.7 cores) |
| `arcade-play-desktop-check.ts@1/2` | play24 | fail | 12 min 59 s | – | – | – | 3.9 GB | mostly CPU (1.3 cores) |
| `desktop-layout-check.ts@1/3` | play22 | pass | 9 min 37 s | 20 s | 85 (4 min 33 s) | 4 min 27 s | 2.1 GB | mostly CPU (1.2 cores) |
| `arcade-play-check.ts@5/5` | play5 | fail | 9 min 08 s | 1 min 46 s | 27 (12 s) | 3 min 31 s | 3.6 GB | half and half (1.1 cores) |
| `standard-live-check.ts` | play9 | pass | 8 min 05 s | 44 s | 15 (3 s) | 3 min 35 s | 5.0 GB | waiting (0.7 cores) |
| `bottom-clearance-check.ts@4/8` | play9 | fail | 6 min 17 s | 1 min 48 s | 15 (7 s) | 1 min 56 s | 3.9 GB | mostly CPU (1.1 cores) |
| `no-wrap-check.tsx@10/96` † | play-nowrap-1 | pass | 5 min 38 s | 19 s | 38 (3 min 39 s) | 1 min 26 s | 1.7 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@1/80` | play-theme-1 | pass | 5 min 21 s | 19 s | 49 (2 min 47 s) | 1 min 59 s | 2.2 GB | mostly CPU (1.2 cores) |
| `first-impressions-screens-check.ts` | play21 | pass | 4 min 48 s | 19 s | 48 (2 min 54 s) | 1 min 32 s | 2.1 GB | mostly CPU (1.2 cores) |
| `arcade-lowend-check.ts` | play5 | pass | 4 min 41 s | 1 min 42 s | 8 (6 s) | 53 s | 3.5 GB | mostly CPU (1.3 cores) |
| `arena-world-check.ts@1/4` | play22 | fail | 4 min 35 s | 18 s | 42 (2 min 23 s) | 1 min 50 s | 2.1 GB | mostly CPU (1.3 cores) |
| `hud-contrast-check.ts` | play21 | pass | 4 min 33 s | 14 s | 22 (1 min 16 s) | 33 s | 1.7 GB | waiting (0.7 cores) |
| `first-paint-check.ts` | play3 | fail | 4 min 26 s | 24 s | 34 (2 min 17 s) | 38 s | 2.0 GB | mostly CPU (1.4 cores) |
| `arcade-fill-check.ts@1/3` | play11 | fail | 4 min 18 s | 1 min 27 s | 18 (6 s) | 48 s | 3.8 GB | mostly CPU (1.2 cores) |
| `strip-fit-check.ts@1/4` | play21 | pass | 4 min 11 s | 18 s | 57 (9 min 09 s) | 48 s | 2.9 GB | CPU (1.8 cores) |
| `arcade-device-bottom-check.ts@1/8` | play1 | fail | 4 min 08 s | 1 min 36 s | 12 (5 s) | 1 min 19 s | 3.6 GB | half and half (1.0 cores) |
| `pattern-redesign-gravity-browser-check.ts` | play21 | pass | 4 min 06 s | 1 min 44 s | 9 (5 s) | 46 s | 4.1 GB | mostly CPU (1.3 cores) |
| `reveal-reduced-fit-check.ts` | play21 | pass | 4 min 02 s | 18 s | 32 (2 min 22 s) | 1 min 12 s | 1.8 GB | mostly CPU (1.3 cores) |
| `three-tilt-browser-check.ts` | play21 | pass | 3 min 58 s | 1 min 39 s | 9 (5 s) | 1 min 00 s | 4.1 GB | mostly CPU (1.3 cores) |
| `replay-play-check.ts` | play5 | pass | 3 min 42 s | 2 min 00 s | 10 (6 s) | 52 s | 3.6 GB | mostly CPU (1.2 cores) |

What the table says:

* **441 minutes for 14 shards.** 183 of them were four page shards, and there are 17 of those (`play-theme-*`, `play-nowrap-*`):
  about 13 of the 20-odd hours. Each of their 6,528 draws opens a clean browser context and fetched about 2,100 separate source
  files from a dev server: 3.9 s a draw, over half of the check.
* Every check that uses the real app spends **84 to 120 s** before its first page, on a dev server's start and first compile.
* `play21`, the shard that takes every unlisted check, had grown to 50 checks and **115 minutes**; the other 9 play shards measured took 9 to 23.
* Starting a Chromium takes about **0.2 s**. It is not where time goes.
* Over 4 GB before: `demo-intro-check` (4.4 to 5.7 GB), `standard-live-check` (5.0, a production build), `room-e2e-check` (4.9),
  `crash-reporting-live-check` (4.8, a build), `nav-check` (4.5), and by a little `pattern-redesign-gravity-browser-check`,
  `three-tilt-browser-check`, `arcade-play-check@1/5` and `bottom-clearance-check@6/8` (4.0 to 4.1).

## What changed

1. **One bundled test page** (`scripts/harness-bundle.ts`) for the checks on its `SHARED_HARNESS` list, built once per commit (~15 s).
   Same source, stubs, development React and CSS; nothing minified or dropped. Each check keeps an address of its own.
2. **One dev server of the real app per shard** (`scripts/full-suite-local/share.ts`) for checks that start a plain one. A check that
   starts its server with settings of its own (`account-flow`, `chat-report`, `room-e2e`, part of `app-shell`) still gets its own.
3. **Page shards run last and several at once** (`--page-jobs`): without a dev server two of them side by side
   peaked at 2.0 GB together.
4. **Lighter production builds** on a small machine (`scripts/full-suite-local/bunx`): 3.2 to 3.4 GB instead of 4.5, the same 5,655
   files (only the build time differs), no slower.
5. **`play21` split** into `play21`, `play26` to `play29` and `play-page-1` (`.github/ci/shards.ts`, the matrix in `full-suite.yml`).
6. **The run picks up where it stopped** (`scripts/full-suite-local/progress.ts`; "Carrying on after a crash" in the guide).

All of it is in the local runner; CI runs the checks as before, on the new shard list. No check file changed.
`scripts/safe-area-server.ts`, which the checks import, asks for the bundled page only inside a shared shard.

### Not done, and why

* **One shared browser.** It would save about 0.2 s a check and give up the strongest isolation there is (a process of its own).
* **`answer-board-size-check` on the bundled page** (17 to 21 min, would be ~9). Its `sprint 375x667` line depends on a race in the app: the
  answer board settles at 272×96 instead of 319×112. On its own dev server it passed 3 runs of 8, on the quicker bundled page none of
  5. So it was taken out, and has a shard of its own.
* **Checks that import source files by address inside the page** (`strip-fit`, `battery`, `phone-gap`, `small-text`, `first-paint` and others) need a
  dev server and keep it.

## Proof that a shared check is the same check

* **The page.** Every CSS rule (9,149 and 9,628 in the two sheets) is the same text in the same order. 36 draws compared element
  by element (box, colours, fonts, pseudo-elements) with the dev server: 20 identical; 11 differed only as the dev server differs from
  itself; 5 differed, each explained: two were colours respelt by a CSS optimiser (now off), two were moving things (a timer,
  an animation), and one was a "Left" tag that shows 10 s after a player leaves (the dev page was slow enough to reach it).
* **Ten times over.** Checks that pass alone ran ten rounds in a shared shard, with two to five lanes on the same four cores, and
  **passed every time**:
  * bundled page: `hud-contrast`, `first-impressions-screens`, `reveal-reduced-fit`, `leaderboards-daily-fit`, `intro-category-line`,
    `winner-name-fit`, `onboarding`, `room-extras`, `screen-bottom`, `touch-highlight`, `share`, `arena-world@4/4`, `theme-check@5/80` and `@44/80`,
    `no-wrap-check@7/96` and `@50/96`; `names-fit` (6 parts), `demo-intro` (6 parts) and `desktop-layout` (3 parts) one part a round;
  * shared app: `games-back`, `home-join-double-tap`, `gravity-browser`, `three-tilt-browser`, `transitions`, `app-shell`;
  * `play-tab-shift` (page), `nav` (page and app); and `room-e2e` at a smaller heap (1,536 MB; it now gets 2,048, to leave room as the app grows: 2 passes of 2).
  * on the merged branch, shared app: `replay-play`; `practice-flow` (5 parts) and `room-go` (3 parts) one part a round.
  * Not ten times: `arcade-lowend` and `beat-hold-browser` passed shared once on the old base, and fail on the new one with or without sharing
    (one problem fewer shared: 11 against 12, and 3 against 4; both time live frames).
* **Checks that already fail** can't "pass shared", so their reports were compared line by line, own server against shared:
  `arena-world@1-3`, `goal-line@2-3`, `desktop-fairness`, `bottom-clearance@1,3,4,6,7,8`, `arcade-device-bottom@1,7`, `arcade-fill@1` and
  `iceslide-levels` say the same words; `bottom-clearance@5`, `arcade-fill@2,3`, `arcade-device-bottom@6,8`, `arcade-play@1,3,5`
  and `first-paint` differ only in measured numbers, in one tap timeout (own server only) or one border line of a moving scene.
  **Not comparable:** `safe-area-screens`, `arcade-room-practice@1/3` and `arcade-device-bottom@2-5` ran into a time limit on
  one side (the machine was overloaded); `arcade-room-practice@2-3` had 1 and 3 screens time out on its own server only.
* **Frame times.** `arcade-play-desktop@1/2` misses its 18.3 ms limit here on a few games in every run (3 on the base, 6 in the "after" run), so
  it was run side by side, own server and shared, then with the cores swapped: 25.5 and 25.2, 21.8 and 22.3 ms for the slowest-but-one game (`flip`);
  28.5 to 29.3 and 25.4 to 27.7 for the slowest (`slipstream`); 5 and 4 games over the limit, then the same 4. Sharing makes no difference to it.

* **On the merged branch** (this work with the base of 24 Dec 2026, 23:12) the shared checks ran once more. Passed: `demo-intro@1–4`, `room-e2e`, `nav`,
  `play-tab-shift`, `home-join-double-tap`, `games-back`, `transitions`, `three-tilt-browser`, `screen-bottom`, `touch-highlight`, `share`, `onboarding`,
  `names-fit@1,4`, `arena-world@4/4`, `no-wrap-check@5/96`, `first-impressions-screens`, `reveal-reduced-fit`, `leaderboards-daily-fit`, `intro-category-line`,
  `winner-name-fit`. The 17 that failed failed on their own servers too, with the same report line for line (listed at the end).
* **A fault this found.** `room-go-check` ran out of memory at 5 GB in a shared shard and passed alone: a check that exits the moment it has
  stopped its server stays listed as a process for a second or two, `share.ts` took that for "still in use", and an idle 2.8 GB server stayed up
  beside the next check. Fixed, with an assertion in `full-suite-local-check` that fails on the old code.

## Before and after

The same 14 shards' checks, on the same code (`096165ac` with and without these changes), 2 cores a lane. After ran with 5.0 GB, before with 5.8.

| | Before | After |
| --- | --- | --- |
| Page shards (`play-theme-1,2`, `play-nowrap-1,2`) | 183 min, one at a time | **50 min**, two at a time on 4 cores |
| The other ten shards' checks (after: `play1, 3, 5, 6, 9, 11, 18, 21, 22, 24, 26–29`, `play-page-1`) | 258 min | **211 min** |
| Together | **441 min** | **261 min** |
| Longest shard | 115 min | 26 min |
| Highest memory | 5.7 GB | 4.0 GB (`room-e2e` 4.3 to 4.5) |

Every check had the same result before and after. (`play-page-1` was timed on the merged branch: 10 min.) The checks nothing changed for
(`strip-fit`, `score-chips-fit`, `card-art-fit`) ran 5 to 20 % slower in the "after" run, so the machine was a little slower then.

| Check | Before | After | Shard now |
| --- | --- | --- | --- |
| `no-wrap-check.tsx@1/96` | pass, 4 min 47 s | pass, 2 min 18 s | play-nowrap-1 |
| `no-wrap-check.tsx@10/96` | pass, 5 min 38 s | pass, 2 min 15 s | play-nowrap-1 |
| `no-wrap-check.tsx@19/96` | pass, 4 min 52 s | pass, 2 min 13 s | play-nowrap-1 |
| `no-wrap-check.tsx@28/96` | pass, 5 min 07 s | pass, 2 min 11 s | play-nowrap-1 |
| `no-wrap-check.tsx@37/96` | pass, 5 min 08 s | pass, 2 min 12 s | play-nowrap-1 |
| `no-wrap-check.tsx@46/96` | pass, 4 min 42 s | pass, 2 min 10 s | play-nowrap-1 |
| `no-wrap-check.tsx@55/96` | pass, 3 min 58 s | pass, 2 min 02 s | play-nowrap-1 |
| `no-wrap-check.tsx@64/96` | pass, 4 min 19 s | pass, 2 min 19 s | play-nowrap-1 |
| `no-wrap-check.tsx@73/96` | pass, 3 min 53 s | pass, 2 min 13 s | play-nowrap-1 |
| `no-wrap-check.tsx@82/96` | pass, 3 min 39 s | pass, 1 min 59 s | play-nowrap-1 |
| `no-wrap-check.tsx@91/96` | pass, 3 min 58 s | pass, 2 min 03 s | play-nowrap-1 |
| `no-wrap-check.tsx@11/96` | pass, 4 min 04 s | pass, 2 min 16 s | play-nowrap-2 |
| `no-wrap-check.tsx@2/96` | pass, 4 min 28 s | pass, 2 min 16 s | play-nowrap-2 |
| `no-wrap-check.tsx@20/96` | pass, 4 min 29 s | pass, 2 min 15 s | play-nowrap-2 |
| `no-wrap-check.tsx@29/96` | pass, 3 min 48 s | pass, 2 min 09 s | play-nowrap-2 |
| `no-wrap-check.tsx@38/96` | pass, 3 min 41 s | pass, 2 min 08 s | play-nowrap-2 |
| `no-wrap-check.tsx@47/96` | pass, 3 min 42 s | pass, 2 min 11 s | play-nowrap-2 |
| `no-wrap-check.tsx@56/96` | pass, 3 min 59 s | pass, 2 min 02 s | play-nowrap-2 |
| `no-wrap-check.tsx@65/96` | pass, 4 min 39 s | pass, 2 min 28 s | play-nowrap-2 |
| `no-wrap-check.tsx@74/96` | pass, 4 min 06 s | pass, 2 min 08 s | play-nowrap-2 |
| `no-wrap-check.tsx@83/96` | pass, 3 min 49 s | pass, 2 min 01 s | play-nowrap-2 |
| `no-wrap-check.tsx@92/96` | pass, 3 min 54 s | pass, 2 min 02 s | play-nowrap-2 |
| `theme-check.tsx@1/80` | pass, 5 min 21 s | pass, 3 min 02 s | play-theme-1 |
| `theme-check.tsx@17/80` | pass, 4 min 59 s | pass, 2 min 44 s | play-theme-1 |
| `theme-check.tsx@25/80` | pass, 4 min 39 s | pass, 2 min 37 s | play-theme-1 |
| `theme-check.tsx@33/80` | pass, 4 min 28 s | pass, 2 min 31 s | play-theme-1 |
| `theme-check.tsx@41/80` | pass, 4 min 24 s | pass, 2 min 33 s | play-theme-1 |
| `theme-check.tsx@49/80` | pass, 4 min 55 s | pass, 2 min 42 s | play-theme-1 |
| `theme-check.tsx@57/80` | pass, 4 min 29 s | pass, 2 min 33 s | play-theme-1 |
| `theme-check.tsx@65/80` | pass, 4 min 19 s | pass, 2 min 27 s | play-theme-1 |
| `theme-check.tsx@73/80` | pass, 4 min 24 s | pass, 2 min 26 s | play-theme-1 |
| `theme-check.tsx@9/80` | pass, 4 min 43 s | pass, 2 min 35 s | play-theme-1 |
| `theme-check.tsx@10/80` | pass, 4 min 08 s | pass, 2 min 29 s | play-theme-2 |
| `theme-check.tsx@18/80` | pass, 4 min 14 s | pass, 2 min 40 s | play-theme-2 |
| `theme-check.tsx@2/80` | pass, 4 min 10 s | pass, 2 min 28 s | play-theme-2 |
| `theme-check.tsx@26/80` | pass, 4 min 09 s | pass, 2 min 37 s | play-theme-2 |
| `theme-check.tsx@34/80` | pass, 4 min 12 s | pass, 2 min 36 s | play-theme-2 |
| `theme-check.tsx@42/80` | pass, 4 min 08 s | pass, 2 min 34 s | play-theme-2 |
| `theme-check.tsx@50/80` | pass, 4 min 18 s | pass, 2 min 42 s | play-theme-2 |
| `theme-check.tsx@58/80` | pass, 4 min 18 s | pass, 2 min 39 s | play-theme-2 |
| `theme-check.tsx@66/80` | pass, 3 min 50 s | pass, 2 min 19 s | play-theme-2 |
| `theme-check.tsx@74/80` | pass, 3 min 59 s | pass, 2 min 22 s | play-theme-2 |
| `arcade-device-bottom-check.ts@1/8` | fail, 4 min 08 s | fail, 2 min 31 s | play1 |
| `arcade-play-check.ts@1/5` | fail, 9 min 01 s | fail, 8 min 00 s | play1 |
| `arcade-fill-check.ts@1/3` | fail, 4 min 19 s | fail, 2 min 53 s | play11 |
| `beta-extras-check.ts` | pass, 2 min 56 s | pass, 3 min 23 s | play11 |
| `bottom-clearance-check.ts@6/8` | fail, 5 min 02 s | fail, 5 min 17 s | play11 |
| `demo-intro-check.ts@1/6` | pass, 3 min 05 s | pass, 1 min 07 s | play18 |
| `demo-intro-check.ts@2/6` | pass, 3 min 01 s | pass, 1 min 04 s | play18 |
| `demo-intro-check.ts@3/6` | pass, 2 min 49 s | pass, 1 min 11 s | play18 |
| `demo-intro-check.ts@4/6` | pass, 3 min 07 s | pass, 1 min 12 s | play18 |
| `room-e2e-check.ts` | pass, 2 min 25 s | pass, 2 min 15 s | play18 |
| `appearance-check.tsx` | pass, 36 s | pass, 44 s | play21 |
| `ascend-discs-check.ts` | pass, 22 s | pass, 31 s | play21 |
| `balance-nudge-check.ts` | fail, 30 s | fail, 33 s | play21 |
| `cards-offline-stamps-check.ts` | fail, 2 s | fail, 2 s | play21 |
| `cosmetics-motion-check.tsx` | pass, 46 s | pass, 49 s | play21 |
| `crash-reporting-live-check.ts` | pass, 55 s | pass, 1 min 09 s | play21 |
| `help-scroll-check.tsx` | pass, 1 min 46 s | pass, 1 min 48 s | play21 |
| `identity-motion-check.tsx` | pass, 1 min 39 s | pass, 1 min 44 s | play21 |
| `landscape-check.ts` | fail, 0 s | fail, 0 s | play21 |
| `logic-room-deadline-check.ts` | pass, 55 s | pass, 56 s | play21 |
| `minigolf-sync-check.ts` | pass, 40 s | pass, 45 s | play21 |
| `moments-intro-check.ts` | fail, 3 min 19 s | fail, 3 min 22 s | play21 |
| `moon-browser-check.ts` | pass, 19 s | pass, 18 s | play21 |
| `number-input-check.ts` | pass, 56 s | pass, 1 min 01 s | play21 |
| `practice-challenge-fit-check.ts` | pass, 1 s | pass, 1 s | play21 |
| `retro-demos-check.ts` | pass, 3 s | pass, 2 s | play21 |
| `reveal-beat-check.ts` | pass, 1 min 11 s | pass, 1 min 17 s | play21 |
| `score-chips-fit-check.ts` | pass, 3 min 17 s | pass, 3 min 38 s | play21 |
| `seasons-check.ts` | pass, 9 s | pass, 11 s | play21 |
| `showpiece-motion-check.tsx` | pass, 17 s | pass, 17 s | play21 |
| `strategy-bounds-check.ts` | pass, 1 s | pass, 2 s | play21 |
| `trophy-shelf-fit-check.ts` | pass, 1 s | pass, 2 s | play21 |
| `tv-connect-check.ts` | pass, 35 s | pass, 40 s | play21 |
| `word-demos-check.ts` | pass, 3 s | pass, 6 s | play21 |
| `arena-world-check.ts@1/4` | fail, 4 min 35 s | fail, 2 min 47 s | play22 |
| `desktop-fairness-check.ts` | fail, 2 min 29 s | fail, 1 min 47 s | play22 |
| `desktop-layout-check.ts@1/3` | pass, 9 min 37 s | pass, 6 min 25 s | play22 |
| `names-fit-check.ts@1/6` | pass, 2 min 02 s | pass, 1 min 10 s | play22 |
| `names-fit-check.ts@5/6` | pass, 2 min 01 s | pass, 1 min 13 s | play22 |
| `arcade-play-desktop-check.ts@1/2` | fail, 12 min 59 s | fail, 14 min 00 s | play24 |
| `arena-world-check.ts@3/4` | fail, 4 min 18 s | fail, 2 min 47 s | play24 |
| `card-art-fit-check.tsx@1/2` | pass, 3 min 13 s | pass, 3 min 30 s | play24 |
| `names-fit-check.ts@3/6` | pass, 2 min 16 s | pass, 1 min 18 s | play24 |
| `account-flow-check.ts` | pass, 2 min 54 s | pass, 2 min 26 s | play26 |
| `chat-report-check.ts` | pass, 1 min 48 s | pass, 2 min 00 s | play26 |
| `games-back-check.ts` | pass, 2 min 17 s | pass, 1 min 55 s | play26 |
| `home-join-double-tap-check.ts` | pass, 1 min 43 s | pass, 19 s | play26 |
| `nav-check.ts` | pass, 3 min 41 s | pass, 1 min 12 s | play26 |
| `pattern-overhaul-iceslide-levels-check.ts` | fail, 3 min 30 s | fail, 1 min 33 s | play26 |
| `pattern-redesign-gravity-browser-check.ts` | pass, 4 min 06 s | pass, 2 min 10 s | play26 |
| `three-tilt-browser-check.ts` | pass, 3 min 58 s | pass, 2 min 17 s | play26 |
| `transitions-check.tsx` | pass, 2 min 41 s | pass, 1 min 13 s | play26 |
| `strip-fit-check.ts@1/4` | pass, 4 min 11 s | pass, 5 min 05 s | play27 |
| `strip-fit-check.ts@2/4` | pass, 3 min 48 s | pass, 4 min 20 s | play27 |
| `strip-fit-check.ts@3/4` | pass, 3 min 54 s | pass, 4 min 33 s | play27 |
| `strip-fit-check.ts@4/4` | pass, 4 min 03 s | pass, 4 min 39 s | play27 |
| `battery-check.ts` | pass, 2 min 52 s | pass, 3 min 16 s | play28 |
| `live-art-motion-check.tsx` | pass, 2 min 27 s | pass, 2 min 29 s | play28 |
| `phone-gap-check.ts` | fail, 3 min 27 s | fail, 3 min 30 s | play28 |
| `practice-switch-check.ts` | pass, 1 min 47 s | pass, 1 min 52 s | play28 |
| `puzzle-frame-check.ts` | fail, 1 min 57 s | fail, 1 min 49 s | play28 |
| `small-text-check.ts` | fail, 2 min 52 s | fail, 2 min 44 s | play28 |
| `answer-board-size-check.ts` | fail, 20 min 41 s | fail, 17 min 05 s | play29 |
| `arcade-play-check.ts@3/5` | fail, 7 min 59 s | fail, 8 min 11 s | play3 |
| `beat-hold-browser-check.tsx` | pass, 1 min 08 s | pass, 1 min 00 s | play3 |
| `first-paint-check.ts` | fail, 4 min 26 s | fail, 4 min 11 s | play3 |
| `onboarding-check.ts` | pass, 2 min 17 s | pass, 59 s | play3 |
| `arcade-lowend-check.ts` | pass, 4 min 41 s | pass, 4 min 09 s | play5 |
| `arcade-play-check.ts@5/5` | fail, 9 min 08 s | fail, 7 min 25 s | play5 |
| `replay-play-check.ts` | pass, 3 min 42 s | pass, 1 min 38 s | play5 |
| `bottom-clearance-check.ts@1/8` | fail, 5 min 13 s | fail, 5 min 54 s | play6 |
| `screen-bottom-check.tsx` | pass, 2 min 48 s | pass, 1 min 43 s | play6 |
| `touch-highlight-check.tsx` | pass, 1 min 29 s | pass, 49 s | play6 |
| `arcade-device-bottom-check.ts@8/8` | fail, 2 min 13 s | fail, 34 s | play9 |
| `bottom-clearance-check.ts@4/8` | fail, 6 min 17 s | fail, 5 min 17 s | play9 |
| `standard-live-check.ts` | pass, 8 min 05 s | pass, 8 min 06 s | play9 |

## The whole suite

* **Here: about 21 hours before, about 10 after.** Before: 17 page shards at the 45.7 min average measured, and the 25 others from the ten
  measured. After: 28 ordinary shards add up to 6.2 h (14 of them measured, the rest added up from parts and proof runs, with a guess for
  11 checks never run here, ~45 min in all), and 18 page shards take 3.6 h two at a time.
* **On the laptop: about 10 hours instead of about 20**, if it follows the same proportion. That is an estimate, not a run. It assumes
  Linux sees 4 cores or more; with 2 the page shards go one at a time and it is nearer 12 to 13 hours.
* The base has since added eight parts of `practice-flow-check` and `room-go-check` (~2 min each), so allow another quarter of an hour.
* A crash now costs the shards running at that moment: 7 to 26 minutes of work each.
* `room-e2e-check` still peaks at 4.3 to 4.5 GB (4.9 before), over the 4 GB aim: it needs two phones and a server of its own. `demo-intro`,
  `arcade-play@1/5` and `gravity-browser` touch 4.0; the base's new `practice-flow-check` reaches 4.4 and `room-go-check` 4.1. None was stopped for memory at 5 GB.

## Checks that failed before anything was changed

On `096165ac`, in the 14 shards measured and in single runs, on their own servers. The base has moved on since (63 merges), so some may be fixed:

`arcade-play@1,3,5/5`, `arcade-play-desktop@1/2`, `arcade-device-bottom@1–8/8`, `bottom-clearance@1,3–8/8`, `arcade-fill@1–3/3`, `arcade-room-practice@1–3/3`,
`arena-world@1–3/4`, `goal-line@1–3/3`, `desktop-geometry`, `desktop-fairness`, `safe-area-screens` (its time limit), `answer-board-size`, `first-paint`,
`balance-nudge`, `cards-offline-stamps`, `landscape`, `moments-intro`, `pattern-overhaul-iceslide-levels`, `phone-gap`, `puzzle-frame`, `small-text`.

**On the merged branch, on their own servers as well as shared** (only the checks that ran there): `safe-area-screens` (10 problems: Box Six and Don't
Break the Chain, goal line not under the header), `goal-line@1–3/3` (`lightup` draws none), `arena-world@1–3/4`, `arcade-room-practice@1–3/3`, `desktop-fairness`
(`pool`), `desktop-geometry` and `desktop-layout@2/3` (arcade canvases drawn at 0.7 of their size), `room-extras` (the "finished" ping overlaps the play area),
`gravity-browser` (no `[data-topsy-box]`), `theme-check@3/80` (`--th-rail` in `src/polish-word/looks/thief.css`), `hud-contrast` ("no label-and-value pill
was drawn in any round"), `fission-repeat`, `beat-hold-browser`, `arcade-lowend` (Tilt turns its effects down at normal speed), `bottom-clearance@2/8` and `answer-board-size` (Sprint, some runs).

## Every check measured, before any change

| Check | Shard | Result | Wall | Until its first page | Page loads (time in them) | Deliberate waits | Peak memory | CPU or waiting |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `answer-board-size-check.ts` † | play21 | fail | 20 min 41 s | 41 s | 248 (46 min 09 s) | 10 min 24 s | 3.1 GB | CPU (1.7 cores) |
| `arcade-play-desktop-check.ts@1/2` | play24 | fail | 12 min 59 s | – | – | – | 3.9 GB | mostly CPU (1.3 cores) |
| `desktop-layout-check.ts@1/3` | play22 | pass | 9 min 37 s | 20 s | 85 (4 min 33 s) | 4 min 27 s | 2.1 GB | mostly CPU (1.2 cores) |
| `arcade-play-check.ts@5/5` | play5 | fail | 9 min 08 s | 1 min 46 s | 27 (12 s) | 3 min 31 s | 3.6 GB | half and half (1.1 cores) |
| `arcade-play-check.ts@1/5` | play1 | fail | 9 min 01 s | 1 min 42 s | 26 (13 s) | 3 min 04 s | 4.1 GB | mostly CPU (1.1 cores) |
| `standard-live-check.ts` | play9 | pass | 8 min 05 s | 44 s | 15 (3 s) | 3 min 35 s | 5.0 GB | waiting (0.7 cores) |
| `arcade-play-check.ts@3/5` | play3 | fail | 7 min 59 s | 1 min 35 s | 21 (9 s) | 3 min 10 s | 3.8 GB | half and half (1.0 cores) |
| `bottom-clearance-check.ts@4/8` | play9 | fail | 6 min 17 s | 1 min 48 s | 15 (7 s) | 1 min 56 s | 3.9 GB | mostly CPU (1.1 cores) |
| `no-wrap-check.tsx@10/96` † | play-nowrap-1 | pass | 5 min 38 s | 19 s | 38 (3 min 39 s) | 1 min 26 s | 1.7 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@1/80` | play-theme-1 | pass | 5 min 21 s | 19 s | 49 (2 min 47 s) | 1 min 59 s | 2.2 GB | mostly CPU (1.2 cores) |
| `bottom-clearance-check.ts@1/8` | play6 | fail | 5 min 13 s | 1 min 24 s | 15 (5 s) | 1 min 52 s | 4.0 GB | half and half (1.1 cores) |
| `no-wrap-check.tsx@37/96` † | play-nowrap-1 | pass | 5 min 08 s | 21 s | 38 (3 min 10 s) | 1 min 25 s | 1.8 GB | half and half (0.9 cores) |
| `no-wrap-check.tsx@28/96` † | play-nowrap-1 | pass | 5 min 07 s | 20 s | 38 (3 min 10 s) | 1 min 26 s | 1.8 GB | half and half (0.9 cores) |
| `bottom-clearance-check.ts@6/8` | play11 | fail | 5 min 02 s | 1 min 30 s | 14 (6 s) | 1 min 47 s | 4.0 GB | mostly CPU (1.1 cores) |
| `theme-check.tsx@17/80` | play-theme-1 | pass | 4 min 59 s | 18 s | 37 (2 min 33 s) | 1 min 41 s | 1.9 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@49/80` | play-theme-1 | pass | 4 min 55 s | 20 s | 36 (2 min 25 s) | 1 min 43 s | 1.9 GB | mostly CPU (1.2 cores) |
| `no-wrap-check.tsx@19/96` | play-nowrap-1 | pass | 4 min 52 s | 21 s | 38 (2 min 56 s) | 1 min 20 s | 1.7 GB | mostly CPU (1.1 cores) |
| `first-impressions-screens-check.ts` | play21 | pass | 4 min 48 s | 19 s | 48 (2 min 54 s) | 1 min 32 s | 2.1 GB | mostly CPU (1.2 cores) |
| `no-wrap-check.tsx@1/96` | play-nowrap-1 | pass | 4 min 47 s | 21 s | 38 (2 min 44 s) | 1 min 29 s | 2.1 GB | mostly CPU (1.3 cores) |
| `theme-check.tsx@9/80` | play-theme-1 | pass | 4 min 43 s | 17 s | 37 (2 min 25 s) | 1 min 38 s | 1.9 GB | mostly CPU (1.2 cores) |
| `no-wrap-check.tsx@46/96` † | play-nowrap-1 | pass | 4 min 42 s | 14 s | 38 (2 min 49 s) | 1 min 19 s | 1.9 GB | half and half (1.0 cores) |
| `arcade-lowend-check.ts` | play5 | pass | 4 min 41 s | 1 min 42 s | 8 (6 s) | 53 s | 3.5 GB | mostly CPU (1.3 cores) |
| `theme-check.tsx@25/80` | play-theme-1 | pass | 4 min 39 s | 17 s | 36 (2 min 23 s) | 1 min 42 s | 1.7 GB | mostly CPU (1.1 cores) |
| `no-wrap-check.tsx@65/96` | play-nowrap-2 | pass | 4 min 39 s | 17 s | 38 (2 min 37 s) | 1 min 26 s | 2.0 GB | mostly CPU (1.3 cores) |
| `arena-world-check.ts@1/4` | play22 | fail | 4 min 35 s | 18 s | 42 (2 min 23 s) | 1 min 50 s | 2.1 GB | mostly CPU (1.3 cores) |
| `hud-contrast-check.ts` | play21 | pass | 4 min 33 s | 14 s | 22 (1 min 16 s) | 33 s | 1.7 GB | waiting (0.7 cores) |
| `no-wrap-check.tsx@20/96` | play-nowrap-2 | pass | 4 min 29 s | 19 s | 38 (2 min 37 s) | 1 min 22 s | 1.9 GB | mostly CPU (1.3 cores) |
| `theme-check.tsx@57/80` | play-theme-1 | pass | 4 min 29 s | 16 s | 36 (2 min 14 s) | 1 min 32 s | 2.0 GB | mostly CPU (1.2 cores) |
| `no-wrap-check.tsx@2/96` | play-nowrap-2 | pass | 4 min 28 s | 21 s | 38 (2 min 27 s) | 1 min 27 s | 2.3 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@33/80` | play-theme-1 | pass | 4 min 28 s | 17 s | 36 (2 min 19 s) | 1 min 38 s | 1.8 GB | mostly CPU (1.2 cores) |
| `first-paint-check.ts` | play3 | fail | 4 min 26 s | 24 s | 34 (2 min 17 s) | 38 s | 2.0 GB | mostly CPU (1.4 cores) |
| `theme-check.tsx@41/80` | play-theme-1 | pass | 4 min 24 s | 17 s | 36 (2 min 14 s) | 1 min 37 s | 1.8 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@73/80` | play-theme-1 | pass | 4 min 24 s | 16 s | 36 (2 min 12 s) | 1 min 32 s | 1.9 GB | mostly CPU (1.2 cores) |
| `no-wrap-check.tsx@64/96` | play-nowrap-1 | pass | 4 min 20 s | 17 s | 38 (2 min 30 s) | 1 min 24 s | 1.9 GB | mostly CPU (1.3 cores) |
| `theme-check.tsx@65/80` | play-theme-1 | pass | 4 min 20 s | 16 s | 36 (2 min 11 s) | 1 min 30 s | 1.8 GB | mostly CPU (1.2 cores) |
| `arcade-fill-check.ts@1/3` | play11 | fail | 4 min 18 s | 1 min 27 s | 18 (6 s) | 48 s | 3.8 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@50/80` | play-theme-2 | pass | 4 min 18 s | 15 s | 36 (1 min 59 s) | 1 min 42 s | 1.9 GB | mostly CPU (1.1 cores) |
| `theme-check.tsx@58/80` | play-theme-2 | pass | 4 min 18 s | 15 s | 36 (1 min 59 s) | 1 min 31 s | 1.9 GB | mostly CPU (1.2 cores) |
| `arena-world-check.ts@3/4` | play24 | fail | 4 min 18 s | 15 s | 39 (2 min 17 s) | 1 min 42 s | 1.6 GB | mostly CPU (1.3 cores) |
| `theme-check.tsx@18/80` | play-theme-2 | pass | 4 min 14 s | 15 s | 37 (1 min 59 s) | 1 min 37 s | 1.8 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@34/80` | play-theme-2 | pass | 4 min 12 s | 16 s | 36 (2 min 01 s) | 1 min 43 s | 1.9 GB | half and half (1.1 cores) |
| `strip-fit-check.ts@1/4` | play21 | pass | 4 min 11 s | 18 s | 57 (9 min 09 s) | 48 s | 2.9 GB | CPU (1.8 cores) |
| `theme-check.tsx@2/80` | play-theme-2 | pass | 4 min 10 s | 15 s | 37 (2 min 03 s) | 1 min 35 s | 1.9 GB | mostly CPU (1.1 cores) |
| `theme-check.tsx@26/80` | play-theme-2 | pass | 4 min 09 s | 14 s | 36 (2 min 00 s) | 1 min 40 s | 1.7 GB | half and half (1.1 cores) |
| `arcade-device-bottom-check.ts@1/8` | play1 | fail | 4 min 08 s | 1 min 36 s | 12 (5 s) | 1 min 19 s | 3.6 GB | half and half (1.0 cores) |
| `theme-check.tsx@42/80` | play-theme-2 | pass | 4 min 08 s | 14 s | 36 (1 min 59 s) | 1 min 39 s | 2.0 GB | mostly CPU (1.1 cores) |
| `theme-check.tsx@10/80` | play-theme-2 | pass | 4 min 08 s | 15 s | 37 (2 min 01 s) | 1 min 38 s | 1.8 GB | mostly CPU (1.1 cores) |
| `no-wrap-check.tsx@74/96` | play-nowrap-2 | pass | 4 min 06 s | 17 s | 38 (2 min 21 s) | 1 min 22 s | 1.8 GB | mostly CPU (1.3 cores) |
| `pattern-redesign-gravity-browser-check.ts` | play21 | pass | 4 min 06 s | 1 min 44 s | 9 (5 s) | 46 s | 4.1 GB | mostly CPU (1.3 cores) |
| `no-wrap-check.tsx@11/96` | play-nowrap-2 | pass | 4 min 04 s | 17 s | 38 (2 min 16 s) | 1 min 24 s | 1.7 GB | mostly CPU (1.2 cores) |
| `strip-fit-check.ts@4/4` | play21 | pass | 4 min 03 s | 16 s | 53 (9 min 07 s) | 45 s | 2.5 GB | CPU (1.8 cores) |
| `reveal-reduced-fit-check.ts` | play21 | pass | 4 min 02 s | 18 s | 32 (2 min 22 s) | 1 min 12 s | 1.8 GB | mostly CPU (1.3 cores) |
| `theme-check.tsx@74/80` | play-theme-2 | pass | 4 min 00 s | 15 s | 36 (1 min 58 s) | 1 min 31 s | 1.9 GB | mostly CPU (1.1 cores) |
| `no-wrap-check.tsx@56/96` | play-nowrap-2 | pass | 3 min 59 s | 14 s | 38 (2 min 21 s) | 1 min 15 s | 1.9 GB | mostly CPU (1.3 cores) |
| `no-wrap-check.tsx@91/96` | play-nowrap-1 | pass | 3 min 58 s | 17 s | 37 (2 min 16 s) | 1 min 18 s | 1.9 GB | mostly CPU (1.3 cores) |
| `no-wrap-check.tsx@55/96` | play-nowrap-1 | pass | 3 min 58 s | 17 s | 38 (2 min 19 s) | 1 min 14 s | 1.9 GB | mostly CPU (1.2 cores) |
| `three-tilt-browser-check.ts` | play21 | pass | 3 min 58 s | 1 min 39 s | 9 (5 s) | 1 min 00 s | 4.1 GB | mostly CPU (1.3 cores) |
| `strip-fit-check.ts@3/4` | play21 | pass | 3 min 54 s | 14 s | 53 (8 min 12 s) | 45 s | 2.4 GB | CPU (1.8 cores) |
| `no-wrap-check.tsx@92/96` | play-nowrap-2 | pass | 3 min 54 s | 15 s | 37 (2 min 14 s) | 1 min 19 s | 1.7 GB | mostly CPU (1.3 cores) |
| `no-wrap-check.tsx@73/96` | play-nowrap-1 | pass | 3 min 53 s | 16 s | 38 (2 min 06 s) | 1 min 25 s | 1.8 GB | mostly CPU (1.2 cores) |
| `theme-check.tsx@66/80` | play-theme-2 | pass | 3 min 50 s | 15 s | 36 (1 min 54 s) | 1 min 29 s | 1.9 GB | mostly CPU (1.1 cores) |
| `no-wrap-check.tsx@83/96` | play-nowrap-2 | pass | 3 min 48 s | 15 s | 37 (2 min 06 s) | 1 min 15 s | 1.9 GB | mostly CPU (1.3 cores) |
| `strip-fit-check.ts@2/4` | play21 | pass | 3 min 48 s | 14 s | 53 (8 min 48 s) | 45 s | 2.5 GB | CPU (1.7 cores) |
| `no-wrap-check.tsx@29/96` | play-nowrap-2 | pass | 3 min 48 s | 15 s | 38 (2 min 07 s) | 1 min 23 s | 1.7 GB | mostly CPU (1.2 cores) |
| `replay-play-check.ts` | play5 | pass | 3 min 42 s | 2 min 00 s | 10 (6 s) | 52 s | 3.6 GB | mostly CPU (1.2 cores) |
| `no-wrap-check.tsx@47/96` | play-nowrap-2 | pass | 3 min 42 s | 14 s | 38 (2 min 00 s) | 1 min 19 s | 2.0 GB | mostly CPU (1.2 cores) |
| `no-wrap-check.tsx@38/96` | play-nowrap-2 | pass | 3 min 41 s | 14 s | 38 (2 min 00 s) | 1 min 22 s | 1.8 GB | mostly CPU (1.2 cores) |
| `nav-check.ts` | play21 | pass | 3 min 41 s | 1 min 57 s | 24 (33 s) | 34 s | 4.5 GB | mostly CPU (1.3 cores) |
| `no-wrap-check.tsx@82/96` | play-nowrap-1 | pass | 3 min 39 s | 14 s | 37 (2 min 03 s) | 1 min 15 s | 1.8 GB | mostly CPU (1.3 cores) |
| `pattern-overhaul-iceslide-levels-check.ts` | play21 | fail | 3 min 30 s | 2 min 13 s | 9 (4 s) | 20 s | 3.9 GB | mostly CPU (1.3 cores) |
| `phone-gap-check.ts` | play21 | fail | 3 min 27 s | 19 s | 15 (1 min 02 s) | 1 min 20 s | 2.1 GB | half and half (0.9 cores) |
| `moments-intro-check.ts` | play21 | fail | 3 min 19 s | 21 s | 34 (2 min 20 s) | 30 s | 2.1 GB | CPU (1.6 cores) |
| `score-chips-fit-check.ts` | play21 | pass | 3 min 17 s | 14 s | 39 (2 min 32 s) | 23 s | 1.7 GB | CPU (1.6 cores) |
| `card-art-fit-check.tsx@1/2` | play24 | pass | 3 min 13 s | 1 s | 33 (4 s) | 1 s | 2.4 GB | mostly CPU (1.4 cores) |
| `demo-intro-check.ts@4/6` | play18 | pass | 3 min 07 s | 14 s | 39 (4 min 10 s) | – | 5.7 GB | CPU (1.8 cores) |
| `demo-intro-check.ts@1/6` | play18 | pass | 3 min 05 s | 17 s | 41 (4 min 13 s) | – | 4.9 GB | CPU (1.8 cores) |
| `demo-intro-check.ts@2/6` | play18 | pass | 3 min 01 s | 14 s | 39 (4 min 14 s) | – | 4.9 GB | CPU (1.8 cores) |
| `beta-extras-check.ts` | play11 | pass | 2 min 56 s | 18 s | 34 (1 min 55 s) | 42 s | 2.3 GB | mostly CPU (1.4 cores) |
| `account-flow-check.ts` | play21 | pass | 2 min 54 s | 1 min 49 s | 12 (24 s) | 6 s | 3.7 GB | mostly CPU (1.2 cores) |
| `small-text-check.ts` | play21 | fail | 2 min 52 s | 16 s | 14 (59 s) | 31 s | 1.8 GB | half and half (0.9 cores) |
| `battery-check.ts` | play21 | pass | 2 min 52 s | 17 s | 12 (46 s) | 1 min 46 s | 2.1 GB | half and half (0.7 cores) |
| `demo-intro-check.ts@3/6` | play18 | pass | 2 min 50 s | 14 s | 39 (3 min 53 s) | – | 4.4 GB | CPU (1.8 cores) |
| `screen-bottom-check.tsx` | play6 | pass | 2 min 48 s | 20 s | 21 (1 min 24 s) | 1 min 05 s | 1.9 GB | mostly CPU (1.1 cores) |
| `transitions-check.tsx` | play21 | pass | 2 min 41 s | 1 min 29 s | 6 (3 s) | 34 s | 4.0 GB | mostly CPU (1.2 cores) |
| `desktop-fairness-check.ts` | play22 | fail | 2 min 30 s | 18 s | 12 (50 s) | 1 min 20 s | 1.9 GB | mostly CPU (1.2 cores) |
| `live-art-motion-check.tsx` | play21 | pass | 2 min 27 s | 1 s | 81 (46 s) | 1 min 32 s | 0.4 GB | waiting (0.3 cores) |
| `room-e2e-check.ts` | play18 | pass | 2 min 25 s | 1 min 37 s | 2 (11 s) | 3 s | 4.9 GB | mostly CPU (1.3 cores) |
| `onboarding-check.ts` | play3 | pass | 2 min 17 s | 21 s | 26 (1 min 38 s) | 25 s | 2.4 GB | mostly CPU (1.4 cores) |
| `games-back-check.ts` | play21 | pass | 2 min 17 s | 1 min 45 s | 4 (2 s) | 13 s | 3.7 GB | mostly CPU (1.3 cores) |
| `names-fit-check.ts@3/6` | play24 | pass | 2 min 16 s | 15 s | 18 (1 min 15 s) | 46 s | 1.7 GB | mostly CPU (1.2 cores) |
| `arcade-device-bottom-check.ts@8/8` | play9 | fail | 2 min 13 s | 1 min 39 s | 2 (1 s) | 14 s | 3.8 GB | mostly CPU (1.2 cores) |
| `names-fit-check.ts@1/6` | play22 | pass | 2 min 02 s | 16 s | 18 (1 min 04 s) | 45 s | 1.7 GB | mostly CPU (1.2 cores) |
| `names-fit-check.ts@5/6` | play22 | pass | 2 min 01 s | 14 s | 18 (1 min 01 s) | 50 s | 1.6 GB | half and half (1.1 cores) |
| `leaderboards-daily-fit-check.ts` | play21 | pass | 1 min 58 s | 19 s | 16 (57 s) | 40 s | 2.1 GB | mostly CPU (1.3 cores) |
| `puzzle-frame-check.ts` | play21 | fail | 1 min 57 s | 21 s | 5 (31 s) | 31 s | 2.0 GB | half and half (0.8 cores) |
| `chat-report-check.ts` | play21 | pass | 1 min 48 s | 1 min 26 s | 2 (1 s) | 1 s | 3.6 GB | mostly CPU (1.3 cores) |
| `intro-category-line-check.ts` | play21 | pass | 1 min 48 s | 16 s | 16 (1 min 09 s) | 26 s | 1.7 GB | CPU (1.5 cores) |
| `practice-switch-check.ts` | play21 | pass | 1 min 47 s | 19 s | 10 (42 s) | 20 s | 2.4 GB | mostly CPU (1.4 cores) |
| `help-scroll-check.tsx` | play21 | pass | 1 min 46 s | – | – | 1 min 03 s | 1.1 GB | waiting (0.4 cores) |
| `home-join-double-tap-check.ts` | play21 | pass | 1 min 42 s | 1 min 25 s | 4 (2 s) | 9 s | 3.5 GB | mostly CPU (1.3 cores) |
| `identity-motion-check.tsx` | play21 | pass | 1 min 39 s | 1 s | 61 (3 s) | 4 s | 0.5 GB | half and half (1.0 cores) |
| `touch-highlight-check.tsx` | play6 | pass | 1 min 29 s | 23 s | 11 (49 s) | 23 s | 2.1 GB | mostly CPU (1.2 cores) |
| `winner-name-fit-check.ts` | play21 | pass | 1 min 21 s | 15 s | 12 (45 s) | 28 s | 1.7 GB | mostly CPU (1.3 cores) |
| `reveal-beat-check.ts` | play21 | pass | 1 min 11 s | 21 s | 8 (39 s) | 12 s | 2.2 GB | mostly CPU (1.4 cores) |
| `beat-hold-browser-check.tsx` | play3 | pass | 1 min 08 s | 14 s | 8 (24 s) | 5 s | 2.1 GB | mostly CPU (1.3 cores) |
| `number-input-check.ts` | play21 | pass | 56 s | 21 s | 5 (31 s) | 7 s | 2.5 GB | mostly CPU (1.4 cores) |
| `crash-reporting-live-check.ts` | play21 | pass | 55 s | 52 s | 1 (1 s) | 3 s | 4.8 GB | mostly CPU (1.2 cores) |
| `logic-room-deadline-check.ts` | play21 | pass | 55 s | 19 s | 4 (23 s) | 22 s | 2.1 GB | mostly CPU (1.3 cores) |
| `cosmetics-motion-check.tsx` | play21 | pass | 46 s | 1 s | 32 (1 s) | 3 s | 0.5 GB | half and half (1.0 cores) |
| `minigolf-sync-check.ts` | play21 | pass | 40 s | – | – | – | 0.4 GB | half and half (1.1 cores) |
| `appearance-check.tsx` | play21 | pass | 36 s | 18 s | 4 (20 s) | 7 s | 2.0 GB | mostly CPU (1.3 cores) |
| `tv-connect-check.ts` | play21 | pass | 35 s | 18 s | 2 (15 s) | 1 s | 1.8 GB | half and half (1.0 cores) |
| `balance-nudge-check.ts` | play21 | fail | 30 s | 13 s | 1 (10 s) | 2 s | 1.5 GB | half and half (0.8 cores) |
| `ascend-discs-check.ts` | play21 | pass | 22 s | 14 s | 2 (13 s) | 4 s | 1.6 GB | mostly CPU (1.3 cores) |
| `moon-browser-check.ts` | play21 | pass | 19 s | 2 s | 4 (0 s) | – | 0.6 GB | half and half (1.1 cores) |
| `showpiece-motion-check.tsx` | play21 | pass | 17 s | 1 s | 9 (5 s) | 10 s | 0.5 GB | waiting (0.4 cores) |
| `seasons-check.ts` | play21 | pass | 9 s | – | – | – | 0.3 GB | waiting (0.3 cores) |
| `word-demos-check.ts` | play21 | pass | 3 s | – | – | – | 0.7 GB | half and half (1.0 cores) |
| `retro-demos-check.ts` | play21 | pass | 3 s | – | – | – | 0.3 GB | half and half (1.0 cores) |
| `cards-offline-stamps-check.ts` | play21 | fail | 2 s | 2 s | 1 (0 s) | – | 0.3 GB | half and half (0.9 cores) |
| `strategy-bounds-check.ts` | play21 | pass | 1 s | 1 s | 1 (0 s) | – | 0.2 GB | waiting (0.6 cores) |
| `trophy-shelf-fit-check.ts` | play21 | pass | 1 s | – | – | – | 0.1 GB | waiting (0.3 cores) |
| `practice-challenge-fit-check.ts` | play21 | pass | 1 s | 1 s | 2 (0 s) | – | 0.3 GB | half and half (0.8 cores) |
| `landscape-check.ts` | play21 | fail | 0 s | – | – | – | 0.1 GB | waiting (0.4 cores) |
