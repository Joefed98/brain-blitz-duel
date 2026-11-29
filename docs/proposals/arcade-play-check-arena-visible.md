# Proposal (not to merge without Joe): arcade-play-check judges the arena's visible part

29 Nov 2026. Goes with #512 (the touch arena's exact band rule). Joe keeps #491's HUD band on touch arenas.

## The lines (scripts/arcade-play-check.ts, each marked "Changed with Joe's approval, 29 Nov 2026")

- **Cause 2, the band (Breaker, Gemstone, Meteor, Pinball, Tilt, Mahjong).** `playScreen` reads the slot's declared band
  (`--arena-crop`, `--arena-crop-b`, scaled to the drawn box) as `cut`; `arenaFits` works out the world's visible part
  `seen` (the box less the band) and judges overflow, largest fit, centred and top-anchored on it. Tolerances unchanged.
  The aspect line still reads the whole box, so a world of the wrong shape (main's 434 × 813 Breaker) still fails. Off the
  arena, and on the arena for games with no band, `cut` is 0 and every line reads the same numbers as before (the same
  pattern Joe approved in arena-world-check and desktop-layout-check on 28 Nov 2026).
- **Cause 3, Ball Tracker.** #491 moved its 36 px strip into the arena's side panel, so on the arena its box starts at the
  top: `STRIP_IN_PANEL` drops ABOVE_PX.balltrack there. Off the arena the 36 px stays.

## Before and after (1280×800 touch-screen laptop, the arena, panels showing)

| Game | main 85329f72, check as on main | #512 + this proposal |
| --- | --- | --- |
| Breaker | world 434 × 813 (+2.87 px off 420:784); overflows; not top-anchored | play run ok; layout proof timed out waiting for Ready (cold dev server, first game) |
| Gemstone | 482 × 893 (+3.15 px off 390:720); overflows; not centred | ok |
| Meteor | layout proof timed out (cold dev server, first game); on #512 alone: overflows; not centred | ok |
| Pinball | overflows; not centred | ok |
| Tilt | 604 × 1127 (+1.4 px off 440:820); overflows; not centred | ok |
| Mahjong | 452 × 773 (+1.04 px off 356:608); overflows; not top-anchored | ok |
| Ball Tracker | box starts at 0.0 px, want 36.0 | ok |

Breaker on #512, measured by a scratch probe (not a check): world 435.55 × 813.03 (0.00 px off its shape), band 29.04 px,
visible part 0.01 px from the slot's top and 0.00 from its bottom, inside every proposed tolerance.
