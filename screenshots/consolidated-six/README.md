# Six-category phone comparison

[Implementation and source heads](../../docs/consolidated-release-manifest.md) · [All 184 measurements](measurements.csv) · [Logic handover and approved sheets](../../docs/redesign-logic-dec-2026/final-sizing.md)

All 46 puzzle games were captured at Normal and Expert in local touch-enabled Chromium on 375 × 667 and 390 × 844 viewports with practice seed 41. The integrated captures use the assembled implementation at `bda825348d43f10e25dc64fffe1fba86c43efa96`. The Logic reference was built directly from the approved commit. The five other reference sets are the previous approved source captures, with each source SHA reverified. Safe Cracker’s reference timed out once and was recaptured individually with a longer wait.

| Source | Games | Matched pairs |
|---|---:|---:|
| #730 Logic | 14 | 56 |
| #731 Pattern | 8 | 32 |
| #732 Attention | 4 | 16 |
| #733 Number | 6 | 24 |
| #734 Speed | 6 | 24 |
| #735 Word | 8 | 32 |

The capture probe compared rounded CSS bounds, foreground and background colours, font sizes and pointer-event styles on the available stage, arena, controls, figures, buttons, SVGs and canvases. The central tray was clear or absent. The CSV records the share of pixels differing by at least 18 luminance levels. Animation, clocks and the accepted transparent tray can change these values. These are fresh matched opening positions, so the reference is the implementation behind the original contact sheets. The comparison does not measure every gesture, transition, finish or physical device.

## Logic sizing

Each measured board agrees with the approved handover. Mosaic includes clues. Flood uses its Expert paint clip. Both grids had 240 cell elements and a 16 px gap to the control dock. The six-colour Shikaku assignment and chestnut `#A4522D` Flood styling are unchanged from the approved source. The earlier four-colour assignment remains available.

| Board | 390 × 844 | 375 × 667 |
|---|---:|---:|
| Trail | 357 × 555 | 345 × 483 |
| Box Six | 380 × 460 | 365 × 383 |
| Regions | 368 × 509 | 353 × 391 |
| Shikaku | 370 × 549 | 355 × 483 |
| Mosaic | 380 × 578 | 364 × 497 |
| Colour Flood | 374 × 658 | 318 × 481 |

## Selected pairs

Images are unedited. The controls and artwork in moving games may appear at different points in the action.

### Trail · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Trail 730 at 390](730-trail-normal-390.png) | ![Trail all at 390](all-trail-normal-390.png) |
| 375 × 667 | ![Trail 730 at 375](730-trail-normal-375.png) | ![Trail all at 375](all-trail-normal-375.png) |

### Box Six · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Box Six 730 at 390](730-sudoku-normal-390.png) | ![Box Six all at 390](all-sudoku-normal-390.png) |
| 375 × 667 | ![Box Six 730 at 375](730-sudoku-normal-375.png) | ![Box Six all at 375](all-sudoku-normal-375.png) |

### Regions · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Regions 730 at 390](730-fillomino-normal-390.png) | ![Regions all at 390](all-fillomino-normal-390.png) |
| 375 × 667 | ![Regions 730 at 375](730-fillomino-normal-375.png) | ![Regions all at 375](all-fillomino-normal-375.png) |

### Shikaku · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Shikaku 730 at 390](730-shikaku-normal-390.png) | ![Shikaku all at 390](all-shikaku-normal-390.png) |
| 375 × 667 | ![Shikaku 730 at 375](730-shikaku-normal-375.png) | ![Shikaku all at 375](all-shikaku-normal-375.png) |

### Mosaic · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Mosaic 730 at 390](730-nonogram-normal-390.png) | ![Mosaic all at 390](all-nonogram-normal-390.png) |
| 375 × 667 | ![Mosaic 730 at 375](730-nonogram-normal-375.png) | ![Mosaic all at 375](all-nonogram-normal-375.png) |

### Colour Flood · Expert

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Colour Flood 730 at 390](730-flood-expert-390.png) | ![Colour Flood all at 390](all-flood-expert-390.png) |
| 375 × 667 | ![Colour Flood 730 at 375](730-flood-expert-375.png) | ![Colour Flood all at 375](all-flood-expert-375.png) |

### Heave · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Heave 731 at 390](731-push-normal-390.png) | ![Heave all at 390](all-push-normal-390.png) |
| 375 × 667 | ![Heave 731 at 375](731-push-normal-375.png) | ![Heave all at 375](all-push-normal-375.png) |

### Labyrinth · Expert

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Labyrinth 732 at 390](732-maze-expert-390.png) | ![Labyrinth all at 390](all-maze-expert-390.png) |
| 375 × 667 | ![Labyrinth 732 at 375](732-maze-expert-375.png) | ![Labyrinth all at 375](all-maze-expert-375.png) |

### Counterweight · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Counterweight 733 at 390](733-balance-normal-390.png) | ![Counterweight all at 390](all-balance-normal-390.png) |
| 375 × 667 | ![Counterweight 733 at 375](733-balance-normal-375.png) | ![Counterweight all at 375](all-balance-normal-375.png) |

### Tenfall · Expert

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Tenfall 734 at 390](734-tendrop-expert-390.png) | ![Tenfall all at 390](all-tendrop-expert-390.png) |
| 375 × 667 | ![Tenfall 734 at 375](734-tendrop-expert-375.png) | ![Tenfall all at 375](all-tendrop-expert-375.png) |

### Bonk · Expert

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Bonk 734 at 390](734-whack-expert-390.png) | ![Bonk all at 390](all-whack-expert-390.png) |
| 375 × 667 | ![Bonk 734 at 375](734-whack-expert-375.png) | ![Bonk all at 375](all-whack-expert-375.png) |

### Forage · Normal

| Viewport | Approved source | Combined |
|---|---|---|
| 390 × 844 | ![Forage 735 at 390](735-wordhunt-normal-390.png) | ![Forage all at 390](all-wordhunt-normal-390.png) |
| 375 × 667 | ![Forage 735 at 375](735-wordhunt-normal-375.png) | ![Forage all at 375](all-wordhunt-normal-375.png) |
