# Fission · burstRev 17

[358 server proofs](burst17-proofs.csv) · [Exact check lines for separate review](burst17-checks.md) · [Round 4 audit](round4.md)

Only Fission changed. Revision 17 wraps revision 16's simulation and scoring. The same ordered seed lists, Overcharge window, levels, four-unit step, cannon bounds, artwork and control positions remain in use. The room generator chooses the stamp after choosing the same seed. The new `burstPreDirectional` pin restores revision 16. Demo playback keeps its own stamp. Spacewalk, Wavefront A, the shared stage, headers, layout, stored data and lockfile were left alone.

## Controls and grading

- The [stage](../../src/puzzles/burst.tsx) tracks each key or captured direction pointer by identity. The most recently pressed source still down takes priority. Releasing or cancelling it resumes the previous hold. Repeated keys, duplicate capture-loss callbacks and same-direction restarts produce no extra movement. A reversal can happen on the very next tick.
- The [input controller](../../src/lib/arcade/burstControls.ts) holds one pending shot. A move and tap together send the movement first. The shot goes on the first free tick, at most two ticks later (33 ms of simulation time). If a third consecutive movement takes the slot the shot expires. Multiple taps before dispatch coalesce. A shot never waits for a cooldown. Blur, visibility changes and locking clear pending controls. A cancelled canvas tap clears its pending shot. Only dispatch changes the fire bit.
- The [game](../../src/lib/arcade/burst.ts) derives the unique permitted event from its pre-step state. A move is k=7 with b=c=d=0 and a=0 or 390 for a start or reversal. A release requires a hold, with a equal to the current rounded x. At a wall the hold remains active until released or reversed. Ending while held is valid. Fire uses k=0 with a=c=d=0 and b alternating from 1. Both held direction and fire phase enter the new checkpoint checksum.
- The [server](../../src/lib/duel/burst.ts) checks the canonical wire body before any repair. This catches dropped or truncated fields, bad order, duplicate ticks, range violations, snap bits and events past the declared end. The simulation refuses invalid transitions before applying movement. Invalid inputs or events after the actual ending return a flagged zero. The exact empty tick-zero draft is accepted for the first animation frame. Diagnostic counters remain outside grading.

## Evidence

| Level | Fresh unflagged 200s | Altered wins rejected | Input events | Fire events | Largest log |
|---|---:|---:|---:|---:|---:|
| Easy | 95/95 | 95 | 27,379 | 4,222 | 411 |
| Normal | 89/89 | 89 | 54,294 | 7,165 | 747 |
| Hard | 88/88 | 88 | 61,020 | 8,174 | 795 |
| Expert | 86/86 | 86 | 64,329 | 8,436 | 864 |

[Proof generator and verifier](../../scripts/burst17-proofs.ts) ran the original flawless policy from scratch with the same reaction settings (250, 267, 283 or 300 ms) and 150 ms movement setting. The policy now dispatches effective edges for 17. The [new fixture](../../scripts/fixtures/burst17-wins.json.gz) was re-read separately through the live controller, simulation, server replay and gradeAnswer. All input samples, checkpoints and final states agreed. Every step stayed within four units. Every corresponding revision 16 log also graded 200. Removing only the two new input fields from each successful final state gave exactly the old gameplay state. Changing the first move to a snap on a copy of every winner resulted in 358 flagged zeroes.

[Historical fixture](../../scripts/fixtures/burst16-base.json.gz) was captured on 937d43e24 before implementation. Across all four levels it covers no stamp and explicit values 1–16, including fallback values. All 68 cases with historical snaps reproduced the same puzzle, wire log, replay state, checkpoints and grade, excluding only measured replay duration. The first comparison caught an accidental extra property in the generated puzzle. It was removed and the original fixture passed unchanged.

The [callback check](../../scripts/burst17-input-check.mjs) covers overlapping fingers, cancellations, wall release, keyboard repeats, switching methods, 80 successive direction changes, a full shot queue, stale tap expiry, initial and held drafts, randomized mixed input and held endings at each level. It rejects 22 malformed or unavailable event cases plus a move after game over. The [Chromium check](../../scripts/burst17-browser-check.mjs) uses the actual React stage, canvas recorder and buttons in an isolated page. Server functions are stubbed in the browser bundle only. Every captured draft is graded separately on the server. Mixed keyboard/mouse and three-touch runs both recorded left, right, fire, left, release. This also exercises blur, pointer cancellation and lost pointer capture. Chromium used the uncommitted local shim for /usr/bin/chromium. No physical device testing.

## Passing verification

| Command or script | Result |
|---|---|
| burst17-proofs.ts --record and burst17-proofs.ts | Pass, identical per-deal results |
| burst17-input-check.mjs | Pass |
| burst17-browser-check.mjs | Pass |
| burst17-legacy.ts | Pass, 68 cases |
| retro-b-legacy.ts | Pass, 36 historical grades |
| cross16-legacy.ts | Pass, 20 historical grades |
| cross17-check.ts | Pass, all four levels |
| arcade-self-replay-check.ts --part=1/4 through --part=4/4 | Pass, 371 distinct entries, 14,810 runs. Every index 0–370 present once |
| arcade-self-replay-check.ts 40 burst/directional | Pass, 40/40 on new final entry 370 |
| burst-ladder-check.ts | Pass, 140 checks |
| burst-renderer-performance-check.ts | Pass |
| burst-swing-score-check.ts | Pass |
| arcade-score-bands-check.ts | Pass, 31,821 checks |
| arcade-help-bands-check.ts | Pass, 384 checks |
| arcade-input-check.ts | Pass |
| server-input-check.ts | Pass |
| practice-stamps.ts --check | Pass, 104 games |
| retro-levels-check.ts | Pass, 33 checks |
| reduced-motion-end-check.ts | Pass |
| design-lint-check.ts | Pass |
| tsc --noEmit -p tsconfig.json | Pass |
| Additional strict TypeScript compilation of burst17-legacy.ts and burst17-proofs.ts | Pass |

The full self-replay runner received a new optional input generator for the new entry. Its independently randomized fields would otherwise generate illegal holds. No existing entry, sampling rate, assertion or seed stream changed. The negative-input tests exercise rejection separately.

The live skill measurement `arcade-skill-bands.ts burst --rev=now --levels=all` completed 210 runs. Medians from weak to flawless were 30, 107, 182, 190, 196, 200 and 200. This is a measurement, without a pass threshold.

## Remaining failures

### Earlier stamps, fixtures and demo assumptions

| Existing check | Finding |
|---|---|
| burst-standard-check | 3/90,692 failed on room, practice and band versions |
| burst-small-check | 25/418 failed on old metadata, old bank/seed comparisons, intro and demo expectations and the historical oracle against the current deal |
| fission-carry-check | 2/224,946 failed on live versions |
| arcade-standard-check burst | 2/387 failed on the dealt version and band registry expecting 15 |
| scoring-audit-arcade-check | 3/917 failed on live Spacewalk, Wavefront and Fission stamp numbers |
| retro-overhaul-check | 4/4,885 failed on live Fission and Wavefront stamps |
| overcharge-o1-check burst | 8/98 failed on revision 15 versus 14 deal identity, live metadata and historic demo eligibility |
| retro-b-input-audit | Line 22 explicitly requires revision 16 from the live generator. New failure after the approved stamp change |
| retro-b-check | Line 32 first grades a historical Spacewalk 16 log as 17, scoring 190 versus 200. Its later historical Fission section also needs the 16 pin |

### Shared layout

- **arcade-play-check burst** failed on fixed aspect, bottom clearance and separate controls. Live play completed 942 ticks with the timer moving from 90 to 75 and mean frames of 16.8 ms. No Ready timeout in this run.
- **fission-repeat-check** failed the historical 880 bottom boundary and separate arrow detector in four runs, including the viewport resize. The measured edge was 862. The standalone control test operated both buttons.

### Gameplay regressions

No remaining gameplay, grading or input regression was identified in the cases tested. The suite still has the failures above. No existing assertion was edited. [Review the exact current and proposed lines](burst17-checks.md) before authorizing any changes. Prior [Ready investigation](checks.md#ready-investigation) and [Wavefront evidence](round4.md) remain available.
