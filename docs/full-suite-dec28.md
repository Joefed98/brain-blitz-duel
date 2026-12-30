# The full suite on the December batch, 28 December 2026

Report only. This branch is never merged. No app code, check, fixture or limit was changed.

**3 new failures need an answer before merging.**

- Commit: `6cc679d0ff302e48623c6c55dc7abb5dcdc1b3ee`, the head of `claude/gameplay-batch-dec22`, pull request 813.
- Checks in the suite: 436, in 48 shards, at normal depth.
- First run: 436 ran, 390 passed, 43 failed, 3 timed out.
- Each one that failed or timed out ran again by itself, once. 4 passed the second time and 42 did not.
- Nothing was tested on a phone. Nothing was merged. Nothing was deployed.

## The new failures, in short

Three causes make 19 failed checks. None is a fault a player on a phone would see. Two are checks that are out of date. One is a small slip in drawing code.

**1. The lobby while the rounds are dealt.** `theme-check`, 12 parts.

- What failed: the lobby's text is too faint to read, 1.92 to 4.47 where 4.5 is wanted.
- Cause: a new full screen message, "Dealing six rounds", now covers the lobby. The check still measures the lobby hidden behind it.
- Brought in by [pull request 945](https://github.com/Joefed98/brain-blitz-duel/pull/945) (`98a5a1679`), then reworked in [pull request 972](https://github.com/Joefed98/brain-blitz-duel/pull/972) (`6e40b112c`).
- Would a player see it: no. The check is out of date.
- Worth knowing: touches pass through the message to the lobby behind it, so a player could press a button they can't see. This was read in the code, not tried.

Possible change, for Joe's yes, in `scripts/theme-check.tsx`. Old:

```ts
          if (fades.some((f) => x >= f.left && x <= f.right && y >= f.top - 16 && y <= f.bottom))
            continue;
```

New:

```ts
          if (fades.some((f) => x >= f.left && x <= f.right && y >= f.top - 16 && y <= f.bottom))
            continue;
          if (document.querySelector("[data-moment][data-overlay]") && !el.closest("[data-moment]")) continue;
```

Tried in a scratch copy, and this screen passes. The cost: no text at all is then measured for contrast on this screen, not even the message's own.

**2. "Challenge a friend" on the room's answer screen.** `no-wrap-check`, 6 parts.

- What failed: "Challenge" is cut off, 73 px of text in 1 px.
- Cause: below 480 px wide the words are now hidden on purpose and the button shows its icon. Screen readers still get the words. The check only knows one older way of hiding words.
- Brought in by [pull request 928](https://github.com/Joefed98/brain-blitz-duel/pull/928) (`dfeb2af51`, `src/components/results/reveal-strip.css`).
- Would a player see it: no. The check is out of date.

Possible change, for Joe's yes, in `scripts/no-wrap-check.tsx`. Old:

```ts
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0)
```

New:

```ts
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0 || cs.clipPath === "inset(50%)")
```

Tried in a scratch copy, and all 28 draws of these screens pass.

**3. Tenfall's tiles on a very narrow board.** `arcade-play-check` part 4, first run only.

- What failed: `arcTo` was given a radius of -0.0242051, which the browser refuses.
- Cause: `src/lib/arcade/tenDropLook.renderer.ts`, line 185, uses the tile's corner size less 3 px. On a board under about 115 px wide that goes below zero.
- When it happens: a touch screen window at least 1,180 px wide shrinks to phone size in one step. For one frame the side panel's 320 px is still taken off, which leaves a 70 px board. This was repeated twice with the same figure, both times with the check's own stopped clock. It did not happen in 4 tries with a normal clock.
- Brought in by [pull request 866](https://github.com/Joefed98/brain-blitz-duel/pull/866) (`3d2030de6`).
- Would a player see it: no phone should reach it. At worst one frame is not drawn. The game books its next frame first, so it carries on.
- The check is right. No check line should change. The code needs a floor of zero on that radius, and on the one like it at line 178.

Also worth an answer, though it is not new: the batch's pull request says `arcade-play` is fixed. Fission and Minefield still fail in it, on the batch and on `main`.

## How it was run

On a cloud machine with 4 cores, 13.4 GB of usable memory and no graphics chip. The batch's own runner was used, one shard at a time in each lane, each lane in its own copy of the batch with its own private network. The page shards and the other small shards ran three at a time. Every shard that measures frame time or runs a big test server ran with nothing beside it. The browser is Chromium 1243, already on this machine. The project's Playwright asks for 1248, which this machine doesn't have. The type check, the production build and the fast checks were not repeated.

## Every check, shard by shard

"Alone" is the second run, by itself. It is only filled in for a check that did not pass the first time.

### play1

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-play-check.ts@1/5` | pass | 8 min 52 s |  |
| `arcade-device-bottom-check.ts@1/8` | pass | 2 min 38 s |  |

### play2

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-play-check.ts@2/5` | pass | 8 min 30 s |  |
| `arcade-device-bottom-check.ts@2/8` | pass | 2 min 39 s |  |

### play3

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-play-check.ts@3/5` | fail | 8 min 49 s | fail, 8 min 40 s |
| `beat-hold-browser-check.tsx` | fail | 50 s | fail, 42 s |
| `onboarding-check.ts` | pass | 51 s |  |
| `first-paint-check.ts@1/2` | pass | 1 min 54 s |  |
| `first-paint-check.ts@2/2` | pass | 1 min 54 s |  |

### play4

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-play-check.ts@4/5` | fail | 8 min 37 s | fail, 8 min 30 s |
| `safe-area-screens-check.tsx` | pass | 3 min 42 s |  |

### play5

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-play-check.ts@5/5` | pass | 7 min 07 s |  |
| `replay-play-check.ts` | pass | 1 min 26 s |  |
| `arcade-lowend-check.ts` | fail | 3 min 46 s | fail, 3 min 12 s |

### play6

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@1/8` | pass | 5 min 42 s |  |
| `screen-bottom-check.tsx` | pass | 1 min 42 s |  |
| `touch-highlight-check.tsx` | pass | 45 s |  |
| `desktop-no-cut-check.ts@1/2` | pass | 1 min 44 s |  |
| `desktop-no-cut-check.ts@2/2` | pass | 1 min 40 s |  |

### play7

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@2/8` | pass | 5 min 43 s |  |
| `arcade-device-bottom-check.ts@6/8` | pass | 49 s |  |
| `arcade-room-practice-check.ts@2/3` | pass | 1 min 40 s |  |
| `countdown-frames-check.ts@1/12` | pass | 1 min 44 s |  |

### play8

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@3/8` | pass | 4 min 55 s |  |
| `arcade-device-bottom-check.ts@7/8` | pass | 42 s |  |
| `arcade-room-practice-check.ts@3/3` | pass | 1 min 23 s |  |
| `countdown-frames-check.ts@2/12` | pass | 1 min 36 s |  |

### play9

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@4/8` | pass | 5 min 07 s |  |
| `arcade-device-bottom-check.ts@8/8` | pass | 29 s |  |
| `standard-live-check.ts@1/3` | pass | 2 min 25 s |  |
| `standard-live-check.ts@2/3` | pass | 2 min 56 s |  |
| `standard-live-check.ts@3/3` | pass | 2 min 56 s |  |
| `countdown-frames-check.ts@3/12` | pass | 1 min 51 s |  |

### play10

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@5/8` | pass | 5 min 44 s |  |
| `arcade-device-bottom-check.ts@3/8` | pass | 2 min 33 s |  |
| `countdown-preview-check.ts@1/2` | fail | 2 min 10 s | fail, 2 min 08 s |
| `countdown-frames-check.ts@4/12` | pass | 1 min 47 s |  |

### play11

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@6/8` | pass | 5 min 14 s |  |
| `arcade-fill-check.ts@1/6` | pass | 1 min 23 s |  |
| `arcade-fill-check.ts@4/6` | pass | 1 min 24 s |  |
| `beta-extras-check.ts` | pass | 2 min 39 s |  |
| `countdown-frames-check.ts@5/12` | pass | 1 min 32 s |  |

### play12

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@7/8` | pass | 4 min 52 s |  |
| `arcade-fill-check.ts@2/6` | pass | 1 min 16 s |  |
| `arcade-fill-check.ts@5/6` | pass | 1 min 15 s |  |
| `chat-notice-check.tsx` | pass | 2 min 08 s |  |
| `countdown-frames-check.ts@6/12` | pass | 1 min 24 s |  |

### play13

| Check | Result | Time | Alone |
|---|---|---|---|
| `bottom-clearance-check.ts@8/8` | fail | 4 min 18 s | fail, 5 min 09 s |
| `arcade-fill-check.ts@3/6` | fail | 1 min 25 s | pass, 3 min 03 s |
| `arcade-fill-check.ts@6/6` | pass | 1 min 08 s |  |
| `play-tab-shift-check.ts` | pass | 1 min 32 s |  |
| `celebrations-check.tsx` | fail | 3 min 15 s | fail, 3 min 02 s |
| `countdown-frames-check.ts@7/12` | pass | 1 min 15 s |  |

### play14

| Check | Result | Time | Alone |
|---|---|---|---|
| `room-extras-check.ts` | pass | 2 min 19 s |  |
| `desktop-geometry-check.tsx@1/3` | pass | 1 min 07 s |  |
| `desktop-geometry-check.tsx@2/3` | pass | 1 min 12 s |  |
| `desktop-geometry-check.tsx@3/3` | pass | 43 s |  |
| `room-16-check.ts` | pass | 1 min 50 s |  |
| `countdown-preview-check.ts@2/2` | pass | 2 min 33 s |  |
| `countdown-frames-check.ts@8/12` | pass | 1 min 23 s |  |

### play15

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-room-practice-check.ts@1/3` | pass | 1 min 35 s |  |
| `fission-repeat-check.ts` | fail | 1 min 01 s | fail, 56 s |
| `app-shell-check.ts` | pass | 2 min 51 s |  |
| `demo-intro-check.ts@6/6` | pass | 46 s |  |
| `practice-flow-check.ts@1/5` | pass | 2 min 46 s |  |
| `practice-flow-check.ts@4/5` | pass | 2 min 46 s |  |
| `room-go-check.ts@1/3` | pass | 2 min 28 s |  |
| `welcome-check.ts@1/3` | pass | 2 min 27 s |  |

### play17

| Check | Result | Time | Alone |
|---|---|---|---|
| `share-check.ts` | pass | 56 s |  |
| `number-demos-check.ts@1/2` | pass | 1 min 13 s |  |
| `goal-line-check.ts@1/3` | pass | 12 s |  |
| `goal-line-check.ts@2/3` | pass | 12 s |  |
| `goal-line-check.ts@3/3` | pass | 12 s |  |
| `countdown-frames-check.ts@9/12` | pass | 1 min 15 s |  |
| `practice-flow-check.ts@3/5` | pass | 2 min 46 s |  |
| `room-go-check.ts@3/3` | pass | 1 min 48 s |  |
| `signed-finish-check.ts@1/2` | pass | 2 min 25 s |  |
| `welcome-check.ts@2/3` | pass | 2 min 05 s |  |

### play18

| Check | Result | Time | Alone |
|---|---|---|---|
| `demo-intro-check.ts@1/6` | pass | 48 s |  |
| `demo-intro-check.ts@2/6` | pass | 48 s |  |
| `demo-intro-check.ts@3/6` | pass | 53 s |  |
| `demo-intro-check.ts@4/6` | pass | 47 s |  |
| `room-e2e-check.ts` | pass | 1 min 21 s |  |
| `countdown-frames-check.ts@10/12` | pass | 1 min 14 s |  |

### play19

| Check | Result | Time | Alone |
|---|---|---|---|
| `demo-intro-check.ts@5/6` | pass | 47 s |  |
| `replay-board-check.ts` | pass | 2 min 54 s |  |
| `arcade-device-bottom-check.ts@4/8` | pass | 4 min 04 s |  |
| `countdown-frames-check.ts@11/12` | pass | 1 min 16 s |  |
| `signed-finish-check.ts@2/2` | pass | 1 min 50 s |  |

### play20

| Check | Result | Time | Alone |
|---|---|---|---|
| `offline-check.ts@1/2` | pass | 8 min 01 s |  |
| `offline-check.ts@2/2` | pass | 4 min 27 s |  |
| `arcade-device-bottom-check.ts@5/8` | pass | 3 min 53 s |  |
| `number-demos-check.ts@2/2` | fail | 1 min 18 s | fail, 1 min 17 s |
| `practice-flow-check.ts@2/5` | pass | 2 min 41 s |  |
| `practice-flow-check.ts@5/5` | pass | 24 s |  |
| `room-go-check.ts@2/3` | pass | 1 min 45 s |  |
| `welcome-check.ts@3/3` | pass | 2 min 11 s |  |

### play21

| Check | Result | Time | Alone |
|---|---|---|---|
| `help-scroll-check.tsx` | pass | 1 min 55 s |  |
| `moments-intro-check.ts` | pass | 2 min 16 s |  |
| `event-ticker-room-check.ts@1/6` | pass | 1 min 28 s |  |
| `event-ticker-room-check.ts@2/6` | pass | 1 min 33 s |  |
| `event-ticker-room-check.ts@3/6` | pass | 1 min 24 s |  |
| `event-ticker-room-check.ts@4/6` | pass | 1 min 22 s |  |
| `event-ticker-room-check.ts@5/6` | pass | 1 min 27 s |  |
| `event-ticker-room-check.ts@6/6` | pass | 1 min 21 s |  |
| `event-ticker-frames-check.ts@1/3` | pass | 1 min 06 s |  |
| `event-ticker-frames-check.ts@2/3` | pass | 1 min 06 s |  |
| `event-ticker-frames-check.ts@3/3` | pass | 1 min 12 s |  |
| `appearance-check.tsx` | pass | 35 s |  |
| `ascend-discs-check.ts` | pass | 25 s |  |
| `balance-nudge-check.ts` | pass | 23 s |  |
| `brand-icons-check.ts` | pass | 10 s |  |
| `cards-offline-stamps-check.ts` | pass | 4 s |  |
| `cosmetics-motion-check.tsx` | pass | 35 s |  |
| `crash-reporting-live-check.ts` | pass | 58 s |  |
| `identity-motion-check.tsx` | pass | 1 min 06 s |  |
| `landscape-check.ts` | pass | 4 min 04 s |  |
| `live-show-tv-check.ts` | pass | 49 s |  |
| `logic-room-deadline-check.ts` | pass | 48 s |  |
| `minigolf-sync-check.ts` | pass | 25 s |  |
| `moon-browser-check.ts` | pass | 12 s |  |
| `no-clock-ui-check.ts` | pass | 2 min 17 s |  |
| `number-input-check.ts` | pass | 40 s |  |
| `offline-start-check.ts` | pass | 3 s |  |
| `page-motion-check.ts` | pass | 13 s |  |
| `practice-challenge-fit-check.ts` | pass | 1 s |  |
| `retro-demos-check.ts` | pass | 2 s |  |
| `reveal-beat-check.ts` | fail | 50 s | fail, 46 s |
| `score-chips-fit-check.ts` | pass | 2 min 06 s |  |
| `showpiece-motion-check.tsx` | pass | 16 s |  |
| `staged-demos-check.ts` | pass | 2 s |  |
| `strategy-bounds-check.ts` | pass | 1 s |  |
| `three-switch-check.ts` | pass | 10 min 02 s |  |
| `trophy-shelf-fit-check.ts` | pass | 1 s |  |
| `tv-connect-check.ts` | pass | 36 s |  |
| `word-demos-check.ts` | pass | 3 s |  |
| `shop-check.ts` | pass | 4 s |  |
| `seasons-check.ts` | pass | 6 s |  |

### play22

| Check | Result | Time | Alone |
|---|---|---|---|
| `desktop-layout-check.ts@1/3` | pass | 7 min 24 s |  |
| `desktop-fairness-check.ts@1/2` | pass | 47 s |  |
| `desktop-fairness-check.ts@2/2` | pass | 1 min 18 s |  |
| `arena-world-check.ts@1/8` | fail | 1 min 45 s | fail, 2 min 26 s |
| `arena-world-check.ts@5/8` | pass | 1 min 45 s |  |
| `names-fit-check.ts@1/6` | pass | 1 min 54 s |  |
| `names-fit-check.ts@5/6` | pass | 1 min 22 s |  |

### play23

| Check | Result | Time | Alone |
|---|---|---|---|
| `desktop-layout-check.ts@2/3` | pass | 3 min 54 s |  |
| `desktop-layout-check.ts@3/3` | pass | 3 min 39 s |  |
| `arena-world-check.ts@2/8` | fail | 1 min 42 s | fail, 2 min 12 s |
| `arena-world-check.ts@6/8` | fail | 1 min 49 s | fail, 2 min 18 s |
| `names-fit-check.ts@2/6` | pass | 1 min 50 s |  |
| `names-fit-check.ts@6/6` | pass | 1 min 09 s |  |

### play24

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-play-desktop-check.ts@1/2` | pass | 12 min 31 s |  |
| `arena-world-check.ts@3/8` | pass | 1 min 35 s |  |
| `arena-world-check.ts@7/8` | fail | 1 min 31 s | fail, 2 min 19 s |
| `card-art-fit-check.tsx@1/2` | pass | 2 min 38 s |  |
| `names-fit-check.ts@3/6` | pass | 1 min 20 s |  |
| `countdown-frames-check.ts@12/12` | pass | 1 min 12 s |  |

### play25

| Check | Result | Time | Alone |
|---|---|---|---|
| `arcade-play-desktop-check.ts@2/2` | fail | 13 min 01 s | pass, 12 min 36 s |
| `arena-world-check.ts@4/8` | fail | 1 min 40 s | fail, 2 min 13 s |
| `arena-world-check.ts@8/8` | pass | 1 min 36 s |  |
| `card-art-fit-check.tsx@2/2` | pass | 2 min 54 s |  |
| `names-fit-check.ts@4/6` | pass | 1 min 12 s |  |

### play26

| Check | Result | Time | Alone |
|---|---|---|---|
| `games-back-check.ts` | pass | 45 s |  |
| `home-join-double-tap-check.ts` | pass | 19 s |  |
| `pattern-overhaul-iceslide-levels-check.ts` | timeout | 5 min 00 s | timeout, 5 min 00 s |
| `pattern-redesign-gravity-browser-check.ts` | fail | 2 min 10 s | timeout, 5 min 00 s |
| `three-tilt-browser-check.ts` | pass | 1 min 56 s |  |
| `transitions-check.tsx` | pass | 53 s |  |
| `nav-check.ts` | pass | 1 min 50 s |  |
| `account-flow-check.ts` | fail | 2 min 40 s | fail, 2 min 34 s |
| `chat-report-check.ts` | fail | 4 min 01 s | fail, 3 min 51 s |

### play27

| Check | Result | Time | Alone |
|---|---|---|---|
| `strip-fit-check.ts@1/4` | timeout | 5 min 00 s | pass, 3 min 10 s |
| `strip-fit-check.ts@2/4` | timeout | 5 min 00 s | pass, 3 min 18 s |
| `strip-fit-check.ts@3/4` | pass | 4 min 44 s |  |
| `strip-fit-check.ts@4/4` | pass | 4 min 22 s |  |

### play28

| Check | Result | Time | Alone |
|---|---|---|---|
| `battery-check.ts` | pass | 2 min 47 s |  |
| `practice-switch-check.ts` | pass | 1 min 29 s |  |
| `phone-gap-check.ts` | pass | 3 min 07 s |  |
| `small-text-check.ts` | pass | 1 min 26 s |  |
| `puzzle-frame-check.ts` | pass | 3 min 27 s |  |
| `live-art-motion-check.tsx` | pass | 1 min 30 s |  |

### play29

| Check | Result | Time | Alone |
|---|---|---|---|
| `answer-board-size-check.ts` | fail | 13 min 07 s | fail, 12 min 27 s |
| `cast-check.ts@1/10` | pass | 52 s |  |
| `cast-check.ts@2/10` | pass | 46 s |  |
| `cast-check.ts@3/10` | pass | 37 s |  |
| `cast-check.ts@4/10` | pass | 35 s |  |
| `cast-check.ts@5/10` | pass | 32 s |  |
| `cast-check.ts@6/10` | pass | 28 s |  |
| `cast-check.ts@7/10` | pass | 34 s |  |
| `cast-check.ts@8/10` | pass | 36 s |  |
| `cast-check.ts@9/10` | pass | 39 s |  |
| `cast-check.ts@10/10` | pass | 40 s |  |

### play30

| Check | Result | Time | Alone |
|---|---|---|---|
| `offline-practice-check.ts@1/8` | pass | 3 min 21 s |  |
| `offline-practice-check.ts@2/8` | pass | 3 min 59 s |  |
| `offline-practice-check.ts@3/8` | pass | 3 min 15 s |  |
| `offline-practice-check.ts@4/8` | pass | 3 min 17 s |  |

### play31

| Check | Result | Time | Alone |
|---|---|---|---|
| `offline-practice-check.ts@5/8` | pass | 3 min 51 s |  |
| `offline-practice-check.ts@6/8` | pass | 3 min 26 s |  |
| `offline-practice-check.ts@7/8` | pass | 3 min 20 s |  |
| `offline-practice-check.ts@8/8` | pass | 4 min 31 s |  |

### play-nowrap-1

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@1/126` | pass | 2 min 29 s |  |
| `no-wrap-check.tsx@10/126` | pass | 2 min 28 s |  |
| `no-wrap-check.tsx@19/126` | pass | 2 min 39 s |  |
| `no-wrap-check.tsx@28/126` | pass | 2 min 28 s |  |
| `no-wrap-check.tsx@37/126` | pass | 2 min 48 s |  |
| `no-wrap-check.tsx@46/126` | pass | 2 min 36 s |  |
| `no-wrap-check.tsx@55/126` | pass | 2 min 49 s |  |
| `no-wrap-check.tsx@64/126` | fail | 2 min 33 s | fail, 3 min 09 s |
| `no-wrap-check.tsx@73/126` | pass | 2 min 18 s |  |
| `no-wrap-check.tsx@82/126` | pass | 2 min 19 s |  |
| `no-wrap-check.tsx@91/126` | pass | 2 min 31 s |  |
| `no-wrap-check.tsx@100/126` | pass | 2 min 24 s |  |
| `no-wrap-check.tsx@109/126` | pass | 2 min 28 s |  |
| `no-wrap-check.tsx@118/126` | pass | 2 min 35 s |  |

### play-nowrap-2

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@2/126` | pass | 2 min 41 s |  |
| `no-wrap-check.tsx@11/126` | pass | 2 min 42 s |  |
| `no-wrap-check.tsx@20/126` | pass | 2 min 51 s |  |
| `no-wrap-check.tsx@29/126` | pass | 2 min 48 s |  |
| `no-wrap-check.tsx@38/126` | pass | 2 min 50 s |  |
| `no-wrap-check.tsx@47/126` | pass | 2 min 44 s |  |
| `no-wrap-check.tsx@56/126` | pass | 3 min 00 s |  |
| `no-wrap-check.tsx@65/126` | pass | 2 min 30 s |  |
| `no-wrap-check.tsx@74/126` | pass | 2 min 35 s |  |
| `no-wrap-check.tsx@83/126` | pass | 2 min 31 s |  |
| `no-wrap-check.tsx@92/126` | pass | 2 min 46 s |  |
| `no-wrap-check.tsx@101/126` | pass | 2 min 34 s |  |
| `no-wrap-check.tsx@110/126` | pass | 2 min 36 s |  |
| `no-wrap-check.tsx@119/126` | pass | 2 min 34 s |  |

### play-nowrap-3

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@3/126` | pass | 2 min 33 s |  |
| `no-wrap-check.tsx@12/126` | pass | 2 min 22 s |  |
| `no-wrap-check.tsx@21/126` | pass | 2 min 45 s |  |
| `no-wrap-check.tsx@30/126` | pass | 2 min 41 s |  |
| `no-wrap-check.tsx@39/126` | pass | 2 min 40 s |  |
| `no-wrap-check.tsx@48/126` | pass | 2 min 32 s |  |
| `no-wrap-check.tsx@57/126` | pass | 2 min 20 s |  |
| `no-wrap-check.tsx@66/126` | pass | 2 min 18 s |  |
| `no-wrap-check.tsx@75/126` | pass | 2 min 20 s |  |
| `no-wrap-check.tsx@84/126` | pass | 2 min 18 s |  |
| `no-wrap-check.tsx@93/126` | pass | 2 min 23 s |  |
| `no-wrap-check.tsx@102/126` | pass | 2 min 39 s |  |
| `no-wrap-check.tsx@111/126` | pass | 2 min 26 s |  |
| `no-wrap-check.tsx@120/126` | pass | 2 min 27 s |  |

### play-nowrap-4

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@4/126` | pass | 2 min 34 s |  |
| `no-wrap-check.tsx@13/126` | pass | 2 min 33 s |  |
| `no-wrap-check.tsx@22/126` | pass | 2 min 38 s |  |
| `no-wrap-check.tsx@31/126` | pass | 2 min 50 s |  |
| `no-wrap-check.tsx@40/126` | pass | 2 min 40 s |  |
| `no-wrap-check.tsx@49/126` | pass | 2 min 44 s |  |
| `no-wrap-check.tsx@58/126` | pass | 2 min 42 s |  |
| `no-wrap-check.tsx@67/126` | pass | 2 min 29 s |  |
| `no-wrap-check.tsx@76/126` | pass | 2 min 44 s |  |
| `no-wrap-check.tsx@85/126` | fail | 2 min 42 s | fail, 3 min 09 s |
| `no-wrap-check.tsx@94/126` | pass | 2 min 35 s |  |
| `no-wrap-check.tsx@103/126` | fail | 2 min 51 s | fail, 3 min 24 s |
| `no-wrap-check.tsx@112/126` | pass | 2 min 40 s |  |
| `no-wrap-check.tsx@121/126` | pass | 2 min 44 s |  |

### play-nowrap-5

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@5/126` | pass | 2 min 52 s |  |
| `no-wrap-check.tsx@14/126` | pass | 2 min 37 s |  |
| `no-wrap-check.tsx@23/126` | pass | 2 min 28 s |  |
| `no-wrap-check.tsx@32/126` | fail | 2 min 47 s | fail, 3 min 40 s |
| `no-wrap-check.tsx@41/126` | pass | 2 min 26 s |  |
| `no-wrap-check.tsx@50/126` | pass | 2 min 30 s |  |
| `no-wrap-check.tsx@59/126` | pass | 2 min 29 s |  |
| `no-wrap-check.tsx@68/126` | pass | 2 min 22 s |  |
| `no-wrap-check.tsx@77/126` | pass | 2 min 20 s |  |
| `no-wrap-check.tsx@86/126` | pass | 2 min 24 s |  |
| `no-wrap-check.tsx@95/126` | pass | 2 min 24 s |  |
| `no-wrap-check.tsx@104/126` | fail | 2 min 31 s | fail, 3 min 21 s |
| `no-wrap-check.tsx@113/126` | pass | 2 min 27 s |  |
| `no-wrap-check.tsx@122/126` | pass | 2 min 28 s |  |

### play-nowrap-6

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@6/126` | pass | 2 min 49 s |  |
| `no-wrap-check.tsx@15/126` | pass | 2 min 57 s |  |
| `no-wrap-check.tsx@24/126` | pass | 2 min 46 s |  |
| `no-wrap-check.tsx@33/126` | fail | 2 min 55 s | fail, 3 min 26 s |
| `no-wrap-check.tsx@42/126` | pass | 2 min 35 s |  |
| `no-wrap-check.tsx@51/126` | pass | 2 min 22 s |  |
| `no-wrap-check.tsx@60/126` | fail | 2 min 24 s | fail, 3 min 28 s |
| `no-wrap-check.tsx@69/126` | pass | 2 min 21 s |  |
| `no-wrap-check.tsx@78/126` | pass | 2 min 30 s |  |
| `no-wrap-check.tsx@87/126` | pass | 2 min 35 s |  |
| `no-wrap-check.tsx@96/126` | pass | 2 min 32 s |  |
| `no-wrap-check.tsx@105/126` | pass | 2 min 34 s |  |
| `no-wrap-check.tsx@114/126` | pass | 2 min 26 s |  |
| `no-wrap-check.tsx@123/126` | pass | 2 min 24 s |  |

### play-nowrap-7

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@7/126` | pass | 2 min 40 s |  |
| `no-wrap-check.tsx@16/126` | pass | 2 min 43 s |  |
| `no-wrap-check.tsx@25/126` | pass | 2 min 55 s |  |
| `no-wrap-check.tsx@34/126` | pass | 2 min 56 s |  |
| `no-wrap-check.tsx@43/126` | pass | 2 min 44 s |  |
| `no-wrap-check.tsx@52/126` | pass | 2 min 36 s |  |
| `no-wrap-check.tsx@61/126` | fail | 2 min 37 s | fail, 3 min 02 s |
| `no-wrap-check.tsx@70/126` | pass | 2 min 38 s |  |
| `no-wrap-check.tsx@79/126` | pass | 2 min 37 s |  |
| `no-wrap-check.tsx@88/126` | pass | 2 min 43 s |  |
| `no-wrap-check.tsx@97/126` | pass | 2 min 48 s |  |
| `no-wrap-check.tsx@106/126` | pass | 2 min 47 s |  |
| `no-wrap-check.tsx@115/126` | pass | 2 min 26 s |  |
| `no-wrap-check.tsx@124/126` | pass | 2 min 35 s |  |

### play-nowrap-8

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@8/126` | pass | 2 min 54 s |  |
| `no-wrap-check.tsx@17/126` | pass | 2 min 48 s |  |
| `no-wrap-check.tsx@26/126` | pass | 2 min 55 s |  |
| `no-wrap-check.tsx@35/126` | pass | 2 min 56 s |  |
| `no-wrap-check.tsx@44/126` | pass | 2 min 33 s |  |
| `no-wrap-check.tsx@53/126` | pass | 2 min 40 s |  |
| `no-wrap-check.tsx@62/126` | pass | 2 min 29 s |  |
| `no-wrap-check.tsx@71/126` | pass | 2 min 24 s |  |
| `no-wrap-check.tsx@80/126` | pass | 2 min 37 s |  |
| `no-wrap-check.tsx@89/126` | fail | 2 min 41 s | fail, 3 min 10 s |
| `no-wrap-check.tsx@98/126` | pass | 2 min 44 s |  |
| `no-wrap-check.tsx@107/126` | pass | 2 min 43 s |  |
| `no-wrap-check.tsx@116/126` | pass | 2 min 47 s |  |
| `no-wrap-check.tsx@125/126` | pass | 2 min 41 s |  |

### play-nowrap-9

| Check | Result | Time | Alone |
|---|---|---|---|
| `no-wrap-check.tsx@9/126` | fail | 2 min 51 s | fail, 3 min 33 s |
| `no-wrap-check.tsx@18/126` | pass | 2 min 47 s |  |
| `no-wrap-check.tsx@27/126` | pass | 2 min 35 s |  |
| `no-wrap-check.tsx@36/126` | pass | 2 min 29 s |  |
| `no-wrap-check.tsx@45/126` | pass | 2 min 21 s |  |
| `no-wrap-check.tsx@54/126` | pass | 2 min 29 s |  |
| `no-wrap-check.tsx@63/126` | pass | 2 min 20 s |  |
| `no-wrap-check.tsx@72/126` | pass | 2 min 13 s |  |
| `no-wrap-check.tsx@81/126` | pass | 2 min 22 s |  |
| `no-wrap-check.tsx@90/126` | pass | 2 min 27 s |  |
| `no-wrap-check.tsx@99/126` | pass | 2 min 26 s |  |
| `no-wrap-check.tsx@108/126` | pass | 2 min 32 s |  |
| `no-wrap-check.tsx@117/126` | pass | 2 min 36 s |  |
| `no-wrap-check.tsx@126/126` | pass | 2 min 35 s |  |

### play-page-1

| Check | Result | Time | Alone |
|---|---|---|---|
| `hud-contrast-check.ts` | pass | 2 min 07 s |  |
| `first-impressions-screens-check.ts` | pass | 1 min 53 s |  |
| `reveal-reduced-fit-check.ts` | pass | 2 min 01 s |  |
| `leaderboards-daily-fit-check.ts` | pass | 2 min 09 s |  |
| `intro-category-line-check.ts` | pass | 50 s |  |
| `winner-name-fit-check.ts` | pass | 48 s |  |

### play-theme-1

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@1/104` | pass | 3 min 44 s |  |
| `theme-check.tsx@9/104` | pass | 3 min 07 s |  |
| `theme-check.tsx@17/104` | pass | 2 min 48 s |  |
| `theme-check.tsx@25/104` | pass | 3 min 07 s |  |
| `theme-check.tsx@33/104` | pass | 2 min 55 s |  |
| `theme-check.tsx@41/104` | pass | 3 min 00 s |  |
| `theme-check.tsx@49/104` | fail | 2 min 39 s | fail, 3 min 23 s |
| `theme-check.tsx@57/104` | pass | 2 min 50 s |  |
| `theme-check.tsx@65/104` | pass | 2 min 56 s |  |
| `theme-check.tsx@73/104` | pass | 2 min 52 s |  |
| `theme-check.tsx@81/104` | pass | 2 min 51 s |  |
| `theme-check.tsx@89/104` | pass | 3 min 03 s |  |
| `theme-check.tsx@97/104` | pass | 3 min 08 s |  |

### play-theme-2

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@2/104` | pass | 3 min 09 s |  |
| `theme-check.tsx@10/104` | pass | 3 min 36 s |  |
| `theme-check.tsx@18/104` | pass | 3 min 17 s |  |
| `theme-check.tsx@26/104` | pass | 3 min 34 s |  |
| `theme-check.tsx@34/104` | pass | 3 min 01 s |  |
| `theme-check.tsx@42/104` | pass | 3 min 10 s |  |
| `theme-check.tsx@50/104` | fail | 2 min 54 s | fail, 3 min 30 s |
| `theme-check.tsx@58/104` | pass | 3 min 02 s |  |
| `theme-check.tsx@66/104` | pass | 3 min 10 s |  |
| `theme-check.tsx@74/104` | pass | 2 min 49 s |  |
| `theme-check.tsx@82/104` | pass | 2 min 47 s |  |
| `theme-check.tsx@90/104` | pass | 2 min 58 s |  |
| `theme-check.tsx@98/104` | pass | 2 min 54 s |  |

### play-theme-3

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@3/104` | pass | 3 min 10 s |  |
| `theme-check.tsx@11/104` | pass | 3 min 04 s |  |
| `theme-check.tsx@19/104` | pass | 3 min 09 s |  |
| `theme-check.tsx@27/104` | pass | 3 min 06 s |  |
| `theme-check.tsx@35/104` | pass | 3 min 02 s |  |
| `theme-check.tsx@43/104` | pass | 3 min 05 s |  |
| `theme-check.tsx@51/104` | fail | 3 min 03 s | fail, 3 min 35 s |
| `theme-check.tsx@59/104` | pass | 3 min 17 s |  |
| `theme-check.tsx@67/104` | pass | 3 min 19 s |  |
| `theme-check.tsx@75/104` | pass | 3 min 07 s |  |
| `theme-check.tsx@83/104` | pass | 3 min 07 s |  |
| `theme-check.tsx@91/104` | pass | 3 min 14 s |  |
| `theme-check.tsx@99/104` | pass | 2 min 55 s |  |

### play-theme-4

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@4/104` | pass | 2 min 51 s |  |
| `theme-check.tsx@12/104` | pass | 2 min 50 s |  |
| `theme-check.tsx@20/104` | pass | 3 min 26 s |  |
| `theme-check.tsx@28/104` | pass | 3 min 15 s |  |
| `theme-check.tsx@36/104` | pass | 3 min 07 s |  |
| `theme-check.tsx@44/104` | fail | 2 min 50 s | fail, 3 min 31 s |
| `theme-check.tsx@52/104` | pass | 2 min 48 s |  |
| `theme-check.tsx@60/104` | pass | 2 min 56 s |  |
| `theme-check.tsx@68/104` | pass | 2 min 48 s |  |
| `theme-check.tsx@76/104` | pass | 2 min 55 s |  |
| `theme-check.tsx@84/104` | pass | 2 min 50 s |  |
| `theme-check.tsx@92/104` | pass | 3 min 00 s |  |
| `theme-check.tsx@100/104` | pass | 2 min 42 s |  |

### play-theme-5

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@5/104` | pass | 2 min 49 s |  |
| `theme-check.tsx@13/104` | pass | 2 min 49 s |  |
| `theme-check.tsx@21/104` | pass | 2 min 54 s |  |
| `theme-check.tsx@29/104` | pass | 3 min 02 s |  |
| `theme-check.tsx@37/104` | pass | 2 min 53 s |  |
| `theme-check.tsx@45/104` | fail | 2 min 36 s | fail, 3 min 23 s |
| `theme-check.tsx@53/104` | pass | 2 min 48 s |  |
| `theme-check.tsx@61/104` | pass | 2 min 53 s |  |
| `theme-check.tsx@69/104` | pass | 2 min 50 s |  |
| `theme-check.tsx@77/104` | pass | 2 min 37 s |  |
| `theme-check.tsx@85/104` | pass | 2 min 34 s |  |
| `theme-check.tsx@93/104` | fail | 2 min 43 s | fail, 3 min 40 s |
| `theme-check.tsx@101/104` | pass | 2 min 46 s |  |

### play-theme-6

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@6/104` | pass | 3 min 05 s |  |
| `theme-check.tsx@14/104` | pass | 3 min 11 s |  |
| `theme-check.tsx@22/104` | pass | 3 min 12 s |  |
| `theme-check.tsx@30/104` | pass | 3 min 16 s |  |
| `theme-check.tsx@38/104` | pass | 3 min 15 s |  |
| `theme-check.tsx@46/104` | fail | 3 min 02 s | fail, 3 min 31 s |
| `theme-check.tsx@54/104` | pass | 3 min 05 s |  |
| `theme-check.tsx@62/104` | pass | 3 min 04 s |  |
| `theme-check.tsx@70/104` | pass | 3 min 07 s |  |
| `theme-check.tsx@78/104` | pass | 2 min 52 s |  |
| `theme-check.tsx@86/104` | pass | 2 min 51 s |  |
| `theme-check.tsx@94/104` | fail | 3 min 35 s | fail, 4 min 04 s |
| `theme-check.tsx@102/104` | pass | 3 min 12 s |  |

### play-theme-7

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@7/104` | fail | 3 min 06 s | fail, 3 min 46 s |
| `theme-check.tsx@15/104` | pass | 3 min 12 s |  |
| `theme-check.tsx@23/104` | pass | 3 min 09 s |  |
| `theme-check.tsx@31/104` | pass | 3 min 12 s |  |
| `theme-check.tsx@39/104` | pass | 2 min 59 s |  |
| `theme-check.tsx@47/104` | fail | 3 min 01 s | fail, 3 min 27 s |
| `theme-check.tsx@55/104` | pass | 2 min 59 s |  |
| `theme-check.tsx@63/104` | pass | 3 min 02 s |  |
| `theme-check.tsx@71/104` | pass | 3 min 03 s |  |
| `theme-check.tsx@79/104` | pass | 2 min 59 s |  |
| `theme-check.tsx@87/104` | pass | 3 min 10 s |  |
| `theme-check.tsx@95/104` | pass | 3 min 24 s |  |
| `theme-check.tsx@103/104` | pass | 3 min 00 s |  |

### play-theme-8

| Check | Result | Time | Alone |
|---|---|---|---|
| `theme-check.tsx@8/104` | fail | 3 min 11 s | fail, 3 min 50 s |
| `theme-check.tsx@16/104` | pass | 3 min 02 s |  |
| `theme-check.tsx@24/104` | pass | 3 min 06 s |  |
| `theme-check.tsx@32/104` | pass | 2 min 38 s |  |
| `theme-check.tsx@40/104` | pass | 2 min 40 s |  |
| `theme-check.tsx@48/104` | fail | 2 min 36 s | fail, 3 min 18 s |
| `theme-check.tsx@56/104` | pass | 2 min 43 s |  |
| `theme-check.tsx@64/104` | pass | 2 min 49 s |  |
| `theme-check.tsx@72/104` | pass | 2 min 53 s |  |
| `theme-check.tsx@80/104` | pass | 2 min 49 s |  |
| `theme-check.tsx@88/104` | pass | 2 min 54 s |  |
| `theme-check.tsx@96/104` | pass | 2 min 59 s |  |
| `theme-check.tsx@104/104` | pass | 3 min 05 s |  |

## The failures, in four groups

### Group a: on the expected list (22)

| Check | First run | Alone | On `main` | What failed | Figures | Verdict |
|---|---|---|---|---|---|---|
| `reveal-beat-check.ts` | fail | fail | not run | Box Six, 390x844: the settled board is not the size it was | 324 x 324, `main` 328 x 328 | Expected. |
| `answer-board-size-check.ts` | fail | fail | not run | 62 answer boards or cell sizes are smaller than on `main`, or can't be read | 62, and 62 in the pull request | Expected. The same count. |
| `pattern-overhaul-iceslide-levels-check.ts` | timeout | timeout | fail, the same lines | Skid: ran out of time. Given longer, its Normal deals differ from its stored list | 300 s twice. 628 s to the end, 140 s on `main` | Expected. It fails the same lines on `main`. It took over four times as long on the batch, one run each, and the reason was not looked into. |
| `pattern-redesign-gravity-browser-check.ts` | fail | timeout | not run | Topsy-Turvy: waits for the old 3D board, which never comes | 120 s wait, then 300 s limit alone | Expected. The signed painted tray replaced that board. |
| `account-flow-check.ts` | fail | fail | not run | The test server stops during sign-up, so all four parts fail | 4 of 14 lines, both runs | Expected. Its own test server gets 4 GB and needs more. |
| `chat-report-check.ts` | fail | fail | not run | Waited too long for the screen | 2 of 20 lines, then 1 | Expected. The same 4 GB test server. |
| `fission-repeat-check.ts` | fail | fail | not run | Fission: Move left and Move right can't be found as 44 px targets | 10 lines | Expected. The pull request says `main` fails too. |
| `number-demos-check.ts@2/2` | fail | fail | not run | Kakuro's demo is never handed in | 1 demo | Expected. It waits for the demo to be recorded again. |
| `bottom-clearance-check.ts@8/8` | fail | fail | not run | Swapword, 390x844: a step in colour in the bottom strip | `#13302f` to `#112d2d`, 3 shades, 2 allowed | Expected. |
| `celebrations-check.tsx` | fail | fail | not run | Six screens differ from the stored copies | 6 of 92, both runs: `podium`, `standings`, `final2`, `lobby3`, `reveal150`, `home` | Expected. The stored copies are older than the new art. The pull request names four of the six. `podium` and `final2` differ in the same kind of way: podium art and medal pictures. |
| `arena-world-check.ts@7/8` | fail | fail | not run | Tenfall: no world drawn on the phone, sideways tablet and computer | NaN x NaN | Expected. Tenfall reports no size to the check. The pull request gives this cause under parts 1 and 2. |
| `beat-hold-browser-check.tsx` | fail | fail | not run | The dim and the reveal at the end of a round are never seen | 13 lines, both runs | Expected. Left failing by Joe. |
| `arcade-play-desktop-check.ts@2/2` | fail | pass | not run | Vertigo draws too slowly | 18.8 ms, then 16.9 ms alone. Limit 18.3. Racing 16.7 and Stampede 17.3 alone | Expected, and the machine. It passes alone. Joe's laptop is the real test of frame time. |
| `arena-world-check.ts@4/8` | fail | fail | not run | Orbit shows a different amount of its world on each device | 450 x 895 phone, 450 x 700 sideways tablet and computer | Expected. The pull request gives this cause under parts 5 and 7. It now falls in part 4. |
| `countdown-preview-check.ts@1/2` | fail | fail | not run | The game is not at the same point after GO with and without the picture | 2 of 734 lines alone. Chain the first time, Swerve alone | Expected, comes and goes. A different game each time. |
| `arcade-lowend-check.ts` | fail | fail | not run | First run: Tilt turns its effects down at normal speed. Alone: the test server stopped before Tilt opened | 17.4 ms a frame unthrottled, then no figure | Expected, and the machine. The two runs failed in different ways, so this machine can't judge Tilt. |
| `no-wrap-check.tsx@64/126` | fail | fail | pass, this screen only | Final round reveal, 10 players, 375x667: no text to judge | 0 texts found, 2 on main | Expected. Only part 64 is on the list, but this is the same screen and the same cause at another size. The final round's reveal shows only your own score, so commit 56c1e18f2 (pull request 890) took away its Room button, which had nobody else to show. No text is left there for the check to measure. A player loses nothing useful. |
| `no-wrap-check.tsx@60/126` | fail | fail | pass, this screen only | Final round reveal, 10 players, 390x844: no text to judge | 0 texts found, 2 on main | Expected. Only part 64 is on the list, but this is the same screen and the same cause at another size. The final round's reveal shows only your own score, so commit 56c1e18f2 (pull request 890) took away its Room button, which had nobody else to show. No text is left there for the check to measure. A player loses nothing useful. |
| `no-wrap-check.tsx@61/126` | fail | fail | pass, this screen only | Final round reveal, 10 players, 820x1180: no text to judge | 0 texts found, 2 on main | Expected. Only part 64 is on the list, but this is the same screen and the same cause at another size. The final round's reveal shows only your own score, so commit 56c1e18f2 (pull request 890) took away its Room button, which had nobody else to show. No text is left there for the check to measure. A player loses nothing useful. |
| `no-wrap-check.tsx@9/126` | fail | fail | pass, this screen only | Final round reveal, 10 players, 414x896: no text to judge | 0 texts found, 2 on main | Expected. Only part 64 is on the list, but this is the same screen and the same cause at another size. The final round's reveal shows only your own score, so commit 56c1e18f2 (pull request 890) took away its Room button, which had nobody else to show. No text is left there for the check to measure. A player loses nothing useful. |
| `arena-world-check.ts@1/8` | fail | fail | not run | Minefield shows a different amount of its world on each device | 367.5 x 678.5 phone, 401.25 x 469 sideways tablet, 366.375 x 468.375 computer | Expected. |
| `arena-world-check.ts@2/8` | fail | fail | not run | Rainbow Bridge shows a different amount of its world on each device | 390 x 776 phone, 400 x 748 sideways tablet | Expected. |

### Group b: not on the list, fails the same way on `main` (2)

| Check | First run | Alone | On `main` | What failed | Figures | Verdict |
|---|---|---|---|---|---|---|
| `arcade-play-check.ts@3/5` | fail | fail | fail, the same (Fission only) | Fission: the two move buttons are not between the arena and the bottom edge, at all five sizes | 2 lines at each of 5 sizes. `main` has the same lines and more | The buttons sit over the bottom 44 px of the arena on purpose. The check expects them under it. The pull request says `arcade-play` passes now. It does not. |
| `arena-world-check.ts@6/8` | fail | fail | fail, the same (Bonk only) | Bonk: no world drawn on the phone, sideways tablet and computer | NaN x NaN, the same on main | Bonk reports no size to the check. The pull request already says so. |

### Group c: the machine (3)

| Check | First run | Alone | On `main` | What failed | Figures | Verdict |
|---|---|---|---|---|---|---|
| `arcade-fill-check.ts@3/6` | fail | pass | pass (Slipstream only) | Slipstream, 414x896 home-screen app: a line along the bottom edge of the world, 3 px outside | 61% of the edge, limit 60% | Passes alone, and passed 6 more times out of 6. The check stops the game at a different moment each time, so this was most likely one moment of the moving picture just over the limit. The cause was not proved. |
| `strip-fit-check.ts@1/4` | timeout | pass | not run | Ran out of time | 300 s the first time, 190 to 198 s alone | The machine. A shard of heavy arcade checks was running beside it the first time. |
| `strip-fit-check.ts@2/4` | timeout | pass | not run | Ran out of time | 300 s the first time, 190 to 198 s alone | The machine. A shard of heavy arcade checks was running beside it the first time. |

### Group d: new on this batch (19)

| Check | First run | Alone | On `main` | What failed | Figures | Verdict |
|---|---|---|---|---|---|---|
| `arcade-play-check.ts@4/5` | fail | fail | Minefield fails the same, Tenfall passes | Two games. Minefield: the arena is not the fixed shape the check expects, both runs. Tenfall: a drawing error, first run only | Minefield 375.0 x 542.9 at 375x667, wanted 380:644. Tenfall: corner radius -0.0242051 | Minefield is old: it fails the same line on `main` (322.4 x 539.0). Tenfall is new fault 3: a real slip in the new drawing code that no phone should reach. |
| `no-wrap-check.tsx@85/126` | fail | fail | pass, this screen only | Challenge a friend, room reveal, dark, 390x844: "Challenge" is cut off | 73 px of text in 1 px. Passes on main | Out of date check, new fault 2. The words are hidden on purpose on a phone and the button shows its icon. |
| `no-wrap-check.tsx@103/126` | fail | fail | pass, this screen only | Challenge a friend, room reveal, dark, 414x896: "Challenge" is cut off | 73 px of text in 1 px. Passes on main | Out of date check, new fault 2. The words are hidden on purpose on a phone and the button shows its icon. |
| `no-wrap-check.tsx@32/126` | fail | fail | pass, this screen only | Challenge a friend, room reveal, 375x667: "Challenge" is cut off | 73 px of text in 1 px. Passes on main | Out of date check, new fault 2. The words are hidden on purpose on a phone and the button shows its icon. |
| `no-wrap-check.tsx@104/126` | fail | fail | pass, this screen only | Challenge a friend, room reveal, light, 414x896 home-screen app: "Challenge" is cut off | 73 px of text in 1 px. Passes on main | Out of date check, new fault 2. The words are hidden on purpose on a phone and the button shows its icon. |
| `no-wrap-check.tsx@33/126` | fail | fail | pass, this screen only | Challenge a friend, room reveal, light, 375x667: "Challenge" is cut off | 73 px of text in 1 px. Passes on main | Out of date check, new fault 2. The words are hidden on purpose on a phone and the button shows its icon. |
| `no-wrap-check.tsx@89/126` | fail | fail | pass, this screen only | Challenge a friend, room reveal, light, 390x844: "Challenge" is cut off | 73 px of text in 1 px. Passes on main | Out of date check, new fault 2. The words are hidden on purpose on a phone and the button shows its icon. |
| `theme-check.tsx@49/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (guest), 820x1180: text contrast | 2.50 and 3.89, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@50/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (guest), 1366x768: text contrast | 1.99 to 4.47, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@51/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (guest), 1920x1080: text contrast | 3.48 to 4.31, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@44/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (host), 390x844: text contrast | 4.16 is the first of 6, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@45/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (host), host) (tablet 820x1180: text contrast | 2.43 to 4.47, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@93/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (host), light, host) (414x896 home-screen app: text contrast | 1.00 to 2.93, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@46/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (host), 1366x768: text contrast | 3.73 to 4.39, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@94/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (guest), light, 414x896: text contrast | 1.07 to 2.82 seen, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@7/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (host), 414x896: text contrast | 1.92 to 3.90, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@47/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (host), 1920x1080: text contrast | 3.46 to 4.31, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@8/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (guest), 414x896: text contrast | 1.92 to 3.90, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |
| `theme-check.tsx@48/104` | fail | fail | pass, this screen only | Lobby, dealing the rounds (guest), 390x844: text contrast | 1.94 to 4.16, limit 4.5. Passes on main | Out of date check, new fault 1. The new full screen message "Dealing six rounds" covers the lobby. The check still measures the hidden lobby text. |

## What could not be run, and what Joe's machine would need to confirm

Every check in the suite ran. These results still need Joe's own machine:

- **Frame times.** This machine has no graphics chip. `arcade-play-desktop` part 2 (Vertigo most of all, then Racing and Stampede) and `arcade-lowend` (Tilt) can't be settled here.
- **Checks with their own big test server.** `account-flow` and `chat-report` ran with the 4 GB they ask for, and that is too little. They were not tried with more.
- **Topsy-Turvy and Kakuro.** Their checks wait for something that no longer comes, so they prove nothing about the games today.

Other limits:

- The browser was Chromium 1243, not the 1248 the project asks for.
- Only the failures in groups b and d, and a few others, were tried on `main`. Where the table says "not run", the verdict rests on the expected list.
- On `main`, only the failing game or screen was run, not the whole part, because the parts hold different games there.
- The fast checks, the type check and the production build were not repeated.
- Nothing was tested on a phone.
