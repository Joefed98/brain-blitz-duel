# Three slow boards behind the 3-2-1: Downhill, Apex, Slipstream (for the frame rate session, 24 Dec 2026)

During the countdown the round's own board shows at 10 % behind the numbers (`src/components/moments/CountdownPreview.tsx`). The
play screen is drawn once unseen, copied to a still picture and taken down again. With the new looks these three take so long to
draw that the page stands still while it happens.

## Measured

One page at a time in headless Chromium with **no graphics chip** (3D drawn by the processor), two counts each, in a room, on the
batch as merged on 24 Dec 2026. These are not phone figures; compare the games with each other. Times in ms.

| Game | Size | Drawing the board, start to copied | Longest single stall | Stalls over 50 ms, together |
|---|---|---|---|---|
| Downhill (`downhill`) | 375 × 667 | 2,472 to 2,735 | 1,897 to 2,202 | 2,682 to 2,706 |
| | 390 × 844 | 2,288 to 2,292 | 1,650 to 1,675 | 2,406 to 2,439 |
| Apex (`racing`) | 375 × 667 | 3,081 to 3,750 | 2,183 to 2,402 | 3,039 to 3,501 |
| | 390 × 844 | 3,336 to 5,037 | 2,313 to 3,724 | 3,292 to 4,780 |
| Slipstream (`slipstream`) | 375 × 667 | 2,187 to 2,273 | 1,505 to 1,557 | 2,452 to 2,534 |
| | 390 × 844 | 2,191 to 2,234 | 1,491 to 1,528 | 2,421 to 2,479 |
| Ball Tracker (3D, for comparison) | both | 541 to 587 | 117 to 127 | 117 to 278 |
| Swerve (2D, for comparison) | both | 571 to 613 | 27 to 35 | 0 |

450 ms of every "start to copied" figure is a fixed wait for the art to settle. The board starts to be drawn 1.2 s after the intro
opens, or at once if everyone is Ready first.

## What it does to the screen

- **Everyone Ready at once, or Home's Play:** the drawing falls inside the 3-2-1, so on a machine this slow the count can stick or
  miss a number, and the faint board can come late or not at all.
- **The intro left to run:** the picture is ready in time, but the intro's demo freezes for the length of the stall.
- **At GO** the real board is drawn from the start again, so the same cost comes a second time.

## The checks

- `countdown-preview-check` fails on these three here, on the batch with or without this branch, because the picture is not ready
  when the check looks. It is left as it is, with no limit changed. The lines that fail:
  - Downhill, Apex, Slipstream: "one still screen, the drawn one gone (0, 0)" (no picture yet);
  - Apex, Slipstream: "nothing shows before the count" (the page is stuck so long that the count has begun when the check looks;
    `countdown-frames-check` looks at every frame and finds nothing before the count).
- `countdown-frames-check` passes. It lists, under its result line, any board that showed before GO because the machine was stuck
  (below).

## The board before GO on a stuck machine

`startGate.ts` (PR 909) keeps a still of the countdown over the play screen until the board's first frame, for at most 1.5 s
(`START_HOLD_MAX_MS`). If the page is stuck for longer, the still comes off and the board can be on show, at full strength, until GO.
Seen here on Apex and Top Bins (3 to 6.5 s before GO) and Golf Solitaire (27 ms), only with several pages drawing at once.

Tried and not kept, because the file belongs to PR 909: take the still off early only while the game says it is loading.
With it, none of Apex, Top Bins and Golf Solitaire showed a board before GO, at both sizes. In `look()`:

```ts
// now
if (waited > START_HOLD_MAX_MS) g.hold.release();
// tried
if (waited > START_HOLD_MAX_MS && stage.querySelector("[data-game-loading]")) g.hold.release();
```

The other side of it: a board that never reports a first frame would stay covered until `START_GIVE_UP_MS` (12 s).

## Where to look

- The picture: `CountdownPreview.tsx` (`PREPARE_AFTER_MS`, `SETTLE_MS`, `GIVE_UP_MS`).
- A game can be left without a faint board by adding it to `src/lib/duel/countdownPreviewHeld.ts`. Matchmaker is the only one
  there; adding these three would be Joe's call, as he asked for the board to show.
- Worth checking on a phone first: whether the count sticks on any of the three with Home's Play.
