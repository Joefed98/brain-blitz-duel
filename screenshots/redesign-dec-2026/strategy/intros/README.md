# Normal introductory recordings

| Game | Eight-second playback | Key frames and reduced motion | Full input row |
|---|---|---|---|
| Coral Pop | [Both sizes](coral-pop.webp) | [Sheet](coral-pop.jpg) | [bubbleRev 15](../../../../src/lib/duel/bundledDemos/bubble-v15.json) |
| Rainbow Bridge | [Both sizes](rainbow-bridge.webp) | [Sheet](rainbow-bridge.jpg) | [inkRev 18](../../../../src/lib/duel/bundledDemos/inkbridge-v18.json) |

The animations show the 390 × 844 and 375 × 667 Chromium viewports together. Open the original WebP if a preview shows just the first frame. Each sheet includes the actual reduced-motion intro in its last column.

## Coral Pop label correction

[Compare the previous and corrected tick 477, plus ordinary gameplay at both sizes](coral-bank.png). The current reef holds BANK and COMBO above the speed label, which has a dark outline for contrast over the plants. The intro and live aim use the same renderer. All original demo inputs, including Rainbow Bridge's draw and release sequence, are unchanged.

The gameplay column uses actual pointer input on the mounted Normal practice game in Chromium. On seed 428011710, drag by (−155, −180) world units, release, then immediately hold a second drag of (+75, −210). The first shot clears four bubbles off a wall. The measured gap between the BANK and Fast ×3 glyphs, excluding strokes, was 16.0 CSS px at 390 × 844 and 13.1 CSS px at 375 × 667.

## Reduced-motion sizing investigation

The large discrepancy is height-dependent. These are measured CSS pixels in the mounted practice intro, with the same puzzle and a separate reduced-motion context. The animated dimensions exclude the surrounding border.

| Game | Viewport | Animated canvas | Still image | Still tray |
|---|---|---:|---:|---:|
| Coral Pop | 390 × 844 | 313.7 × 550 | 210 × 367 | 350 × 367 |
| Coral Pop | 375 × 667 | 212.4 × 373 | 210 × 367 | 335 × 367 |
| Rainbow Bridge | 390 × 844 | 292.9 × 550 | 210 × 393 | 350 × 393 |
| Rainbow Bridge | 375 × 667 | 198.3 × 373 | 200.4 × 375 | 320 × 375 |
| Gemstone | 390 × 844 | 297 × 550 | 210 × 387 | 350 × 387 |
| Gemstone | 375 × 667 | 201.1 × 373 | 203.5 × 375 | 325 × 375 |

[FrameStill](../../../../src/components/puzzles/FrameStill.tsx#L8) fixes the display width at 210 px even though the two current files are 420 px wide. [IntroStill](../../../../src/components/duel/IntroStage.tsx#L97) only scales down. It measures the full-width wrapper, so the tray is wider than the actual image. The old caption is hidden by the [intro stylesheet](../../../../src/styles.css#L1347) and occupies no space. The [animated slot](../../../../src/components/duel/IntroStage.tsx#L46) fits the available width and height at the game aspect. On the taller screen this leaves 185 vertical pixels unused around Coral Pop's still and 159 around Rainbow Bridge's. The short screen already limits both paths by height.

Gemstone confirms the same behaviour outside the two new recordings. Tilt and Ball Tracker use the same default in source. Neither was modified or individually measured. Other intro types can supply different fallback components.

**Recommendation pending approval.** Give image-based stills the same aspect-fitted slot and frame as the animated demo, sized from the image's own aspect even when a demo is unavailable. Keep the static image, existing alt treatment, Ready button and no-animation path. Leave other fallback types alone. Check density on tall displays before enlarging 420 px sources. No shared layout, still asset or eligibility changes were made.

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
