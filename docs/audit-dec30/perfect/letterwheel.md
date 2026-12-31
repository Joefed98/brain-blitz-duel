# Roundabout · letterwheel

**Unfinished. Do not merge this game.** First of the ten. [Design brief](../../design/game-briefs-dec30/letterwheel.md) · Word · wheel revision 7.

## Before changing this game

The [first shared screen](quick-after.csv) put Roundabout at the top by Play wait across 390 and desktop, 4,107 / 4,778 ms. The [ready count](quick-ready.csv) brought that to 3,604 / 3,882. The countdown itself belongs here. The problem I can remove is work at the handover and while a player is thinking.

In a copy of the harness I counted calls to the stage, the live look, the crossword and the wheel face. In two seconds with no input the stage rendered **19 times** at both 390 × 844 and 1280 × 800. The crossword rendered 19 times and so did the face, although no letters had changed. The stage never reads the timer prop. In a separate production trace the wheel also spent 11.2 ms at 390 and 52.6 ms at 1440 reading sizes for an old control that this version never draws.

I used Normal seed 41030, a stepped clock, seven letters in order, then cleared. On the touch viewport that was seven taps and Clear, on desktop seven key presses and seven Backspaces. In that sequence the crossword and face each rendered another **11 / 19** times. Both sequences showed the full word in order and returned to an empty hub. Sending keyboard events to the touch-only context in an initial probe did nothing, consistent with the desktop key guard.

## Plan

Let the live stage follow the deal, lock state, saved state and its real callbacks. Leave the clock in the header. Keep the old size observer only for the older wheel. Reuse the crossword until its letters, pinned slot, orientation, availability or finish change, and keep the wheel face while its letter count stays the same. Leave wheel hit testing, gesture timing, typing, word submission and server feedback alone. Exercise crossings, both ways of tracing, typing, repeated letters and a full solve. Check the start, input delivery, layout and server replay separately.

No design or gameplay change. The [how-to and game page](../../gameplay/games/letterwheel.md), example, demo, tile and brief still describe this round.

### Additional evidence before the edit

In the [final shared screen](quick-shared.md) this game showed 8.6 ms of synchronous height work at 390 in a separate instrumented start. I checked the server’s dictionary scan too. The older bonus jar can cost a few milliseconds per board, but the current deal enters `dealRoundaboutPlay` before the old banks and bypasses the jar. Leave that code alone.

The server graded 14 traces as 14/14 and 200 in the first local touch solve. My test double sent back the original answer including its timeline, so its answer screen showed 13/14. The real Practice response returns `graded.answer` without that timeline. Correct the driver, verify the number on the answer screen and keep the app’s reveal untouched.

Saved 384 synthetic grades before the edit. With 32 seeds per level the existing player models produced good → great means of 192.50 → 199.25 on Easy, 126.75 → 184.56 on Normal, 87.13 → 135.06 on Hard and 66.72 → 94.03 on Expert.

The desktop trace also attributed 72 ms of layout to the crossword's first synchronous width read. The board already has the same corner radius in CSS while it waits for a measurement. Use the first resize notification before paint to set the existing pixel value, with the original direct measurement if an observer is unavailable. Check the settled radius as well as the size. Read the wheel's position before adding the row of flashes on a correct word. That leaves the order of visible actions alone and avoids an extra layout between style writes.

## Changes

The timer still reaches the stage wrapper. The wheel updates only when the puzzle, lock, state key, callback or its own state changes. Crossword selection and letters now stay stable across changes to the path. The disc art needs only the number of letters. The old puck's size observer no longer runs on the current wheel. The board uses the existing CSS radius until its first resize notification. A correct word reads the wheel's position once before flashing the cells. All the trace, keyboard, grading, finish and word-check paths keep their previous decisions and delays.

## Replay and checks on the first candidate

- **Pass** · `depth-letterwheel-check`, `letterwheel-check`, `letterwheel-levels-check`, `roundabout-play-check`. The latter grades a timed solution for every board in the current banks through the server.
- **Pass** · `audit/perfect/history.ts letterwheel` matched all 144 recorded deals. `audit/perfect/hands.ts letterwheel 32` regraded the 384 saved runs identically. The models' score gaps stayed at 6.75, 57.81, 47.94 and 27.31 points respectively. The near-perfect hand reached 200 on 30, 12, 3 and 2 of 32 seeds by level.
- **Pass** · ESLint on `hands.ts`, `roundabout-play.ts` and `live.ts`.
- **Fail** · ESLint on the two existing puzzle files. Prettier reported 162 → 158 errors and React Refresh reported five warnings in each build. None touched added lines.
- **Pass** · `moments-group4-check`, `puzzle-surface-check`, `sound-review-fixes-check`, `standard-word-check`, `word-completion-check`, `word-levels-proof-check`, `word-overhaul-check`, `word-play-legacy-check`, `word-polish-check`, `word-redesign-check`, `word-star-check`.

## Stop point

**Fail → pass** · TypeScript `tsc --noEmit` caught four references to the selected slot in the older wheel view. I restored that variable to the shared scope and the final type check passed. The corrected harness bundle built, its driver lint passed and `depth-letterwheel-check` passed again. The first production build passed before the correction. The second build and the repeat game suite stopped at Joe's instruction while `letterwheel-check` was running.

The final candidate has no after timings, measured render counts, layout comparison, verified touch and keyboard solves, or completed replay rerun. The figures above do not validate the final edit. No recommendation to merge.
