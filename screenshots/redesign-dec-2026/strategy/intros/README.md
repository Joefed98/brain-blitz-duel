# Normal introductory recordings

| Game | Eight-second playback | Key frames and reduced motion | Full input row |
|---|---|---|---|
| Coral Pop | [Both sizes](coral-pop.webp) | [Sheet](coral-pop.jpg) | [bubbleRev 15](../../../../src/lib/duel/bundledDemos/bubble-v15.json) |
| Rainbow Bridge | [Both sizes](rainbow-bridge.webp) | [Sheet](rainbow-bridge.jpg) | [inkRev 18](../../../../src/lib/duel/bundledDemos/inkbridge-v18.json) |

The animations show the 390 × 844 and 375 × 667 Chromium viewports together. Open the original WebP if a preview shows just the first frame. Each sheet includes the actual reduced-motion intro in its last column.

## What the first 480 ticks teach

**Coral Pop.** A held aim shows the launcher, power arc and guide. The first release at tick 60 banks left at 91. The second at 180 banks right at 204 and clears three at 251. A longer drag fires at twice the speed at 310. A final left bank at 443 clears another three at 472. The first bounce sets up a match, so three rebounds earn two scoring banks. The guide uses the same painter as a live drag. It previews the recorded release direction and power for up to 54 ticks. The game records releases and has no continuous finger path to replay.

**Rainbow Bridge.** The stroke begins at 21. A small ring follows incoming points and the dock points out Release just before the press. The first drop starts at 148 and reaches the pot at 215. A different ramp guides the second drop from 365 to 434. A third drawing starts before the loop ends. All 79 stroke samples and both presses in this interval come from the recorded input stream. The horizontal dock is a non-interactive illustration of the current controls, including Drop Again during flight. The ribbon, falling coin, collisions and catches are rendered from the replay.

## Provenance and replay

These runs use scripted controls on the fixed, unpinned Normal intro deals. Neither is a recording of a person. [The recorder](../../../../scripts/strategy-intro-record.ts) plays from tick zero to the actual end of each run. Coral Pop converts four deliberately paced drags through dragLaunch and bubFastLevel, then follows the existing skill bot's remaining directions on the same example. Rainbow Bridge samples polylines through InkInputQueue, including two in-flight strokes on the live levels. The control paths were planned against the deals, using the existing proofs as a reference. Both runs generate their own events, checkpoints and diagnostics. Only the resulting versioned rows are registered as bundled fallbacks.

| Normal run | Seed | Inputs | Final tick | Checkpoints matched | Server grade | Flagged |
|---|---:|---:|---:|---:|---:|---|
| bubbleRev 15 | 1512584765 | 57 | 3220 | 10/10 | 190 | No |
| inkRev 18 | 928676175 | 344 | 2491 | 8/8 | 190 | No |

[The new verification script](../../../../scripts/strategy-intro-replay-check.ts) compares the full public example, stamp, input seed, final state and all checkpoints. It calls the server's gradeAnswer and both replay functions locally. Direct simulation and the intro's runAtTick playback agree at **all 480 ticks per game**. Intermediate seeks retain the completed run's claimed score, so only full runs are graded. No production write or sign-in is involved.

## Selection and rendering

The existing public lookup reads the live row, applies acceptIntroDemo and calls pickIntroDemo. A matching live recording keeps precedence. The new bundle plays when the row is missing or refused. The original records still fail current eligibility and replay on their own stamps. Eligibility, live preference, stored data and archive behaviour are unchanged. Tests exercise both fallback cases and live precedence. A rate-limited public read can still return the still before selection. No live database row was inspected or replaced.

The standard intro uses the game renderer on the existing demo canvas. For these two stamps the painters also composite the same arena scenery normally supplied by a separate layer. The fitted transforms are uniform. Only these two demos place the existing badge clear of their full-width HUD. The unchanged reduced-motion path skips the loop and displays exported frames at ticks 163 and 191, respectively. The previous still files remain intact.

## Reproduction

* Run `bun scripts/strategy-intro-record.ts bubble` or `bun scripts/strategy-intro-record.ts inkbridge` to print a recording to stdout.
* Run `bun scripts/strategy-intro-replay-check.ts` to check the shipped files.
* Set PLAYWRIGHT_CHROMIUM to the local shim for /usr/bin/chromium. Run `bun scripts/shots/strategy-intros.ts --frames` for 120 samples at 15 fps per viewport and the reduced-motion captures. Without the option it captures key frames only. The separate `--stills` option exports just the two versioned WebP stills.
* The [capture harness](../../../../scripts/shots/strategy-intros.ts) supplies the result of the existing fallback selection to the local practice route. It steps the mounted demo clock and practice countdown together, allowing slow screenshots without triggering automatic Ready. The capture is a deterministic review of playback. It does not measure real-time rendering performance or test a physical device.

[Check results and the 13 outstanding failures](../verification.md)
