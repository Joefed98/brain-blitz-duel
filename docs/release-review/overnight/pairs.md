# Paired finish measurements

|Game|Width|Motion|Inside Δ|Above Δ|Win vs loss|
|---|---:|---|---:|---:|---:|
| sudoku | 390 | normal | -3.5 | -130.8 | 5.9 |
| sudoku | 390 | reduce | 8.2 | 12.5 | 18.3 |
| sudoku | 375 | normal | -9.3 | -11.8 | 22.6 |
| sudoku | 375 | reduce | -21.0 | -11.8 | 10.8 |
| tents | 390 | normal | -69.1 | 0.0 | -2.5 |
| kakuro | 390 | normal | 26.3 | 3.7 | -1.2 |
| numpyramid | 390 | normal | 21.4 | -38.1 | 49.6 |
| wordsearch | 390 | normal | 5.2 | 0.0 | 64.3 |
| strikeout | 390 | normal | -5.6 | -0.0 | 42.8 |
| wordslide | 390 | normal | 7.1 | 0.0 | 70.5 |
| maze | 390 | normal | 2.0 | -11.9 | 71.5 |
| flow | 390 | normal | 0.0 | 12.2 | 66.1 |
| nonogram | 390 | normal | -21.6 | 14.7 | 23.4 |
| unblock | 390 | normal | -6.6 | 0.9 | 64.5 |
| numhunt | 390 | normal | 3.6 | -12.5 | 72.0 |
| target | 390 | normal | 3.2 | 2.5 | -22.4 |
| tents | 390 | reduce | -66.2 | 0.0 | 26.6 |
| kakuro | 390 | reduce | 26.3 | 4.3 | -1.1 |
| numpyramid | 390 | reduce | 2.7 | 0.0 | 55.3 |
| equation | 390 | reduce | 2.3 | -29.7 | -17.7 |
| wordsearch | 390 | reduce | 5.1 | 0.0 | 25.3 |
| strikeout | 390 | reduce | 0.0 | 0.0 | 36.4 |
| wordslide | 390 | reduce | 2.1 | 0.1 | 72.0 |
| maze | 390 | reduce | -4.1 | -11.9 | 66.9 |
| flow | 390 | reduce | 0.4 | 16.0 | 81.4 |
| nonogram | 390 | reduce | -49.5 | 15.2 | -56.6 |
| unblock | 390 | reduce | 0.0 | 0.0 | 59.2 |
| numhunt | 390 | reduce | -0.0 | 11.8 | 72.1 |
| target | 390 | reduce | 3.9 | 0.0 | -22.4 |
| equation | 390 | normal | 43.4 | 55.5 | -4.9 |

## Interpretation

The browser submitted a solved answer. In the disposable stage harness, the grading callback waited for two animation frames and a screenshot before returning the real local grade. Captures followed roughly 1,110 ms after a normal win, 1,000 ms after timeout and 125 ms after a reduced-motion result. Timing is relative to the callback, not a claim about time on screen in every live mode. No animation or opacity overrides. Each timeout used a separate unfinished draft. See the [previous harness description](../final-browser/README.md#finish-evidence-and-limits). The second capture attempt for historical Operator checked whether the stage had already submitted to avoid clicking twice while the grading callback was waiting. The first attempt graded correctly but its extra click timed out.

The first two columns of readings are win minus submitted, measured on the exact same screen coordinates. The third is win minus timeout. Units are mean weighted RGB levels from 0 to 255. Use the final visible Box Six board or placed tray, with the arena as fallback. The interior is inset by six pixels. The 14 px band is 22 to 8 px above, spanning the middle half of the width. A dash means the band was unavailable. The position or shape of actual artwork may change during a verdict. The pre-grade shot can also contain local completion effects. Neither a changed background nor a darker board with bright, legible lettering proves the default glow requirement.

These measurements test the hypothesis that measuring a genuinely completed board would by itself reconcile the existing +12 interior, +10 glow and +12 win versus loss thresholds. It does not. The existing synthetic frame test uses a different trigger, tray and sample time. A shortfall here is a review signal and cannot be counted as a failure from that test. Keep its thresholds intact. Require independent component evidence before considering any different criterion.
