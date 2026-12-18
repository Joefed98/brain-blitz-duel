# Consolidated recovery · visual comparison

[Verification record](verification.md) · [Pending R and B2](review.md) · [Original failure register](../recovery/register.md)

Implementation `b7bd0604c5cb39c15964f71a447a8481489fb74d`. Production changes since the laptop run are limited to mood membership, Roofbound's decorative strip and Colour Flood's in-frame sizing. The stills below combine approved sources, prior diagnostic frames for unchanged surfaces and separate captures of the two corrections. Times and seeds differ between mockups and live play. No new graphics work is included.

## Approved fixes

[Colour Flood source evidence](https://github.com/Joefed98/brain-blitz-duel/tree/ef74dff5e32907362a156acf6d441db6a4d8561f/screenshots/flood-first-paint). The first two sheets are the Logic session's before and after captures. The independent check confirmed stability in ordinary practice and rooms. The late room trace still moves 48 px. Keep the fitted grid correction and resolve viewport timing centrally.

![Flood practice comparison](flood-practice.png)
![Flood room comparison](flood-room.png)

## Arcade

The mockup column uses crops from the approved sheets [linked here](../recovery/visual.md). The integrated frames are from the diagnostic build. Roofbound's unchanged normal rendering was independently rechecked against the correction. The other three games below and Blockzone have no new artwork edits.

| Approved | Integrated | Recommendation |
|---|---|---|
| <img src="roof.png" width="180"> | <img src="../recovery/flip.png" width="180"> | **Roofbound** · keep the correction. Only the decorative strip freezes under reduced motion. [Independent pixel results](roof.jsonl). |
| <img src="ref.png" width="180"> | <img src="../recovery/wavefront.png" width="180"> | **Wavefront** · retain the formation and ship. The [standalone edge](../recovery/wavefront-app.png) has 33 dark rows at a 34 px inset. Check the fill separately from player clearance. |
| <img src="fission.png" width="180"> | <img src="../recovery/burst.png" width="180"> | **Fission** · retain the reachable arrows. Both occupy 207×44 at y 818–862. The usual 16 px guard expects 880 on a 896 px screen. Do not expose controls to a home indicator to force that result. The inset and field coverage still require reconciliation. |
| <img src="meteor.png" width="180"> | <img src="../recovery/snake-390.png" width="180"> | **Meteor** · preserve the purple line. Investigate exterior colour continuity. The seam deltas of 56 and [61](../recovery/snake-app.png) exceed 30. |
| <img src="bz.png" width="180"> | <img src="../recovery/blockfall-390.png" width="180"> | **Blockzone** · keep the cyan perimeter. Isolate and address the 15 external dark rows separately. Seam values 180 and [181](../recovery/blockfall-app.png) remain failures. |

## Safe Cracker · B2 pending

Left is the automatic software tier, right is forced full resolution on the same Chromium software renderer, at 1440×900 and DPR 1. The CSS vault stays 430×340. Its buffers measure 301×237 and 430×340 respectively. These are native screenshot crops. See the [software](software.png) and [full](full.png) screens. The reduced tier softens fine edges on the dials, screws and latch. Digits and controls remain legible. Retain full resolution for hardware and unknown renderers. A physical GPU was not tested.

![Software and forced full vault](vault.png)

## Answer geometry

Same scenarios on [Attention](https://github.com/Joefed98/brain-blitz-duel/tree/e93f3f4f870e86279d485350659b308e8354eccd) and [Pattern](https://github.com/Joefed98/brain-blitz-duel/tree/485507453d1f18c44cf14c9d219336a5c0c98d19) versus isolated integrated source. The capture probe took screenshots after each stability read. The five geometry failures are identical on the original heads and integration. Timing differences remain in animated areas. Preserve both accepted layouts. Require an explicit review of replacement geometry guards before retiring the old comparisons.

| Scenario | Approved branch | Integrated | Measurement |
|---|---|---|---|
| Double Take 375x667 | <img src="att-spotdiff-375x667.png" width="174"> | <img src="lab-spotdiff-375x667.png" width="174"> | Height 110.21 vs 115.88, width 177.01 vs 154.5 |
| Double Take 375x667-low | <img src="att-spotdiff-375x667-low.png" width="174"> | <img src="lab-spotdiff-375x667-low.png" width="174"> | Pass |
| Double Take 390x844 | <img src="att-spotdiff-390x844.png" width="174"> | <img src="lab-spotdiff-390x844.png" width="174"> | Pass |
| Double Take 390x844-low | <img src="att-spotdiff-390x844-low.png" width="174"> | <img src="lab-spotdiff-390x844-low.png" width="174"> | Height 207 vs 227.81, width 332 vs 303.75 |
| Flow 375x667 | <img src="pat-flow-375x667.png" width="174"> | <img src="lab-flow-375x667.png" width="174"> | Pass |
| Flow 375x667-low | <img src="pat-flow-375x667-low.png" width="174"> | <img src="lab-flow-375x667-low.png" width="174"> | Cell radius 4.62 vs 4.712 |
| Flow 390x844 | <img src="pat-flow-390x844.png" width="174"> | <img src="lab-flow-390x844.png" width="174"> | Cell radius 4.852 vs 4.946 |
| Flow 390x844-low | <img src="pat-flow-390x844-low.png" width="174"> | <img src="lab-flow-390x844-low.png" width="174"> | Cell radius 4.852 vs 4.946 |

## Puzzle finishes

[Submitted, win and timeout captures](../overnight/gallery.md) · [Observations](../overnight/liveframe.txt). Keep outcome contrast, alignment and reduced-motion requirements open. The existing captures cover a subset of the 13 games. A momentary animation sample does not establish peak brightness or full coverage.

| Flow | Submitted | Win | Timeout |
|---|---|---|---|
| Normal | <img width="155" src="../overnight/finishes/flow-390-normal-win-pre.png"> | <img width="155" src="../overnight/finishes/flow-390-normal-win.png"> | <img width="155" src="../overnight/finishes/flow-390-normal-loss.png"> |
| Reduced | <img width="155" src="../overnight/finishes/flow-390-reduce-win-pre.png"> | <img width="155" src="../overnight/finishes/flow-390-reduce-win.png"> | <img width="155" src="../overnight/finishes/flow-390-reduce-loss.png"> |
