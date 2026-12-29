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

### Six more since the batch's latest looks (25 Dec 2026)

Found while re-running the checks, measured the same way (one count a size; two for Flightpath), 375 × 667 then 390 × 844:

| Game | Drawing the board, start to copied | Longest single stall |
|---|---|---|
| Puck Rush (`puckrush`) | 4,218 and 4,974 | 2,951 and 3,894 |
| Swish (`bintoss`) | 3,578 and 4,028 | 2,566 and 3,076 |
| Flightpath (`bullseye`) | 2,884 to 2,945 and 3,295 to 3,391 | 1,785 to 1,832 and 2,122 to 2,264 |
| Top Bins (`freekick`) | 2,770 and 3,080 | 2,074 and 2,348 |
| Vertigo (`vertigo`) | 1,575 and 1,654 | 1,185 and 1,236 |
| Cue Ball (`pool`) | 1,507 and 1,559 | 828 and 910 |

450 ms of every "start to copied" figure is a fixed wait for the art to settle. The board starts to be drawn 1.2 s after the intro
opens, or at once if everyone is Ready first.

## What it does to the screen

- **Home's Play or Play again (3D games):** PR 909 keeps the loading screen up until the board is drawn, for at most 2.5 s
  (`introClock.ts`, `HOLD_MAX_MS`), so the 3 does not stick. Its cost is a longer wait on "Making a puzzle", and a machine slower
  than that can still stick on a number.
- **Everyone Ready at once in a room:** the drawing falls inside the 3-2-1, so on a machine this slow the count can stick or miss
  a number, and the faint board can come late or not at all.
- **The intro left to run:** the picture is ready in time, but the intro's demo freezes for the length of the stall.
- **At GO** the real board is drawn from the start again, so the same cost comes a second time.

## The checks

- `countdown-preview-check` fails on these three here, on the batch with or without this branch, because the picture is not ready
  when the check looks. It is left as it is, with no limit changed. The lines that fail:
  - Downhill, Apex, Slipstream: "one still screen, the drawn one gone (0, 0)" (no picture yet);
  - Apex, Slipstream: "nothing shows before the count" (the page is stuck so long that the count has begun when the check looks;
    `countdown-frames-check` looks at every frame and finds nothing before the count).
  - Run on their own, Swish, Flightpath and Vertigo fail on the same two lines, and Top Bins in one run of two. With more of the
    machine busy, Blockzone, Roofbound, Cue Ball and Puck Rush failed too.
- `countdown-frames-check` passes. It lists, under its result line, any board that showed before GO because the machine was stuck
  (below).

## The board before GO on a stuck machine

`startGate.ts` (PR 909) keeps a still of the countdown over the play screen until the board's first frame, for at most 1.5 s
in a room (`START_HOLD_MAX_MS`) and 4 s in practice (`START_HOLD_OWN_CLOCK_MS`). If the page is stuck for longer, the still comes off and the board can be on show, at full strength, until GO.
Seen here in rooms, with two to four pages drawing at once, on Apex, Top Bins, Cue Ball, Puck Rush and Golf Solitaire, from 27 ms to 10.7 s
before GO; past 12 s (`START_GIVE_UP_MS`) there is no GO at all.

Tried and not kept, because the file belongs to PR 909: take the still off early only while the game says it is loading.
With it, none of Apex, Top Bins and Golf Solitaire showed a board before GO, at both sizes. In `look()`:

```ts
// now
if (waited > (ownClock ? START_HOLD_OWN_CLOCK_MS : START_HOLD_MAX_MS)) g.hold.release();
// tried (before practice had its own figure)
if (waited > START_HOLD_MAX_MS && stage.querySelector("[data-game-loading]")) g.hold.release();
```

The other side of it: a board that never reports a first frame would stay covered until `START_GIVE_UP_MS` (12 s).

## Where to look

- The picture: `CountdownPreview.tsx` (`PREPARE_AFTER_MS`, `SETTLE_MS`, `GIVE_UP_MS`).
- A game can be left without a faint board by adding it to `src/lib/duel/countdownPreviewHeld.ts`. Matchmaker is the only one
  there; adding these three would be Joe's call, as he asked for the board to show.
- Worth checking on a phone first: how long "Making a puzzle" stays up on the three with Home's Play, and whether the count sticks in a
  room when everyone taps Ready at once.
