# Supplemental held-state measurements

These measurements are diagnostic only. They do not replace the installed frame check. Screenshots were sampled on fresh page loads at 390×844, 1,500 ms after the solved grade and 1,200 ms after timeout, or 500 ms for reduced motion. Mean light uses the existing RGB weighting and 6 px inset. The surrounding band uses the middle half of the width from 22 to 8 px above the rectangle. All values are rounded to one decimal. [Raw observations](samples.json).

The comparison uses the clean pre-timeout initial board for the unsolved reference, since nine solution-seeded mounts may have already begun a finish at the first reading. Each sample follows its own original rectangle. Box Six uses the actual board, otherwise the first measurable placed tray, falling back to the arena for hidden trays. Different board contents, extents and positions can change the readings. This is evidence of mismatch risk, not an assertion failure count or permission to lower a guard. A dash means no usable region. A stronger trial needs an identical board held immediately before verdict, then the same pixels immediately after, plus geometry, duration, visibility and a real loss.

The comparison columns correspond to the existing +12 board, +10 glow and +12 separation requirements. Reduced motion measurements are additional diagnostics.

|Game|Motion|Win minus initial|Glow change|Win minus loss|
|---|---|---:|---:|---:|
| sudoku | normal | -11.1 | 5.9 | 11.6 |
| tents | normal | -64.5 | 2.9 | -1.8 |
| kakuro | normal | -55.0 | -0.9 | -2.2 |
| numpyramid | normal | 34.5 | -36.0 | 49.8 |
| equation | normal | -4.6 | 31.8 | -8.5 |
| wordsearch | normal | -55.6 | 99.2 | 48.3 |
| strikeout | normal | -7.2 | -0.0 | 58.4 |
| wordslide | normal | -6.7 | 0.0 | 77.0 |
| maze | normal | 11.0 | -14.7 | 64.7 |
| flow | normal | 67.6 | 12.2 | 70.1 |
| nonogram | normal | -73.0 | 15.2 | 31.6 |
| unblock | normal | 3.7 | 0.0 | 69.8 |
| numhunt | normal | -6.1 | -0.6 | 66.1 |
| target | normal | -30.3 | 71.7 | -26.9 |
| sudoku | reduce | -0.3 | 2.6 | 23.0 |
| tents | reduce | -66.1 | 8.7 | 34.4 |
| kakuro | reduce | -48.9 | 4.8 | 3.9 |
| numpyramid | reduce | 41.0 | 53.0 | 56.4 |
| equation | reduce | -23.8 | -27.3 | 13.6 |
| wordsearch | reduce | -56.1 | 95.2 | 52.3 |
| strikeout | reduce | -6.6 | -0.0 | 67.0 |
| wordslide | reduce | -10.5 | 0.0 | -1.8 |
| maze | reduce | 18.5 | -6.9 | 82.4 |
| flow | reduce | 46.0 | 75.8 | 60.0 |
| nonogram | reduce | -84.0 | 57.4 | 27.8 |
| unblock | reduce | -28.0 | 79.5 | 44.7 |
| numhunt | reduce | -16.9 | -10.3 | 70.2 |
| target | reduce | -30.3 | 72.6 | -26.9 |
