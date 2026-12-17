# Consolidated phone comparisons

The working draft includes the approved Pattern, Attention, Number, Speed and Word heads. Logic is still pending. See the [manifest](../../docs/consolidated-release-manifest.md) for exact revisions and the [measurements](measurements.csv) for every comparison.

| Source | Games | Pairs at Normal and Expert | Result |
|---|---:|---:|---|
| Pattern #731 | 8 | 32 | Matched |
| Attention #732 | 4 | 16 | Matched |
| Number #733 | 6 | 24 | Matched |
| Speed #734 | 6 | 24 | Matched after the lane correction |
| Word #735 | 8 | 32 | Matched |
| Retro #743 | 3 | 12 | Matched after the lane correction |

## What changed

The Retro gutter selector also matched Tenfall and Bonk because all five games use the arena fill attribute. It added 16 px to both Speed boards. The correction excludes the two Speed lanes from the Retro rule and preserves the device inset for Retro. The table gives canvas dimensions in CSS pixels. All four sizes matched again at both tested levels.

| Game | Phone | Approved | First integration | Corrected |
|---|---|---|---|---|
| Tenfall | 375 × 667 | 375 × 543 | 375 × 559 | 375 × 543 |
| Tenfall | 390 × 844 | 390 × 720 | 390 × 736 | 390 × 720 |
| Bonk | 375 × 667 | 375 × 513 | 375 × 529 | 375 × 513 |
| Bonk | 390 × 844 | 390 × 690 | 390 × 706 | 390 × 690 |

The shared tray had transparent paint, no image, border, radius or shadow wherever present. Some arcade stages omit it. Pattern retains its local tall-phone compensation and the shared 72 px reservation. The combined frame supports both Word's row counters and Attention's gold tone.

## Scope and method

These are fresh captures of the approved commits and integration under the same local Chromium practice harness. Each pair uses the same seeded deal (41), level and viewport with touch enabled. These are comparisons to the source implementations behind the handover sheets. Original handover collages use different clocks, input sequences and crops. No physical phone, production account or live match was used.

For each pair the harness compared rounded CSS rectangles, foreground and background colours, font sizes and pointer-event styles for available stages, arenas, controls, counters, buttons, SVGs and canvases. The CSV includes the percentage of pixels whose luminance differs by at least 18 levels as a visual review aid. Animation phase, targets in motion, countdowns and the intended removal of the tray can change these values. Matching geometry does not imply frame-for-frame pixel identity, a test of every input sequence or a replay of every finish.

The initial combined captures use the puzzle checkpoint. The two Speed lanes and three Retro games were captured again with the corrected CSS. In the CSV, `fixed` marks this second pass and `retro` denotes #743. The legacy room count change has no practice rendering path. The open approval register covers existing check changes separately.

## Selected comparisons

The left column is the approved source. The right column is the integrated draft. Captures are unedited. The moving games can show different moments.

### Heave · Normal

| Viewport | Approved | Integrated |
|---|---|---|
| 375 × 667 | ![Heave 731 at 375](731-push-normal-375.png) | ![Heave combined at 375](combined-push-normal-375.png) |
| 390 × 844 | ![Heave 731 at 390](731-push-normal-390.png) | ![Heave combined at 390](combined-push-normal-390.png) |

### Labyrinth · Expert

| Viewport | Approved | Integrated |
|---|---|---|
| 375 × 667 | ![Labyrinth 732 at 375](732-maze-expert-375.png) | ![Labyrinth combined at 375](combined-maze-expert-375.png) |
| 390 × 844 | ![Labyrinth 732 at 390](732-maze-expert-390.png) | ![Labyrinth combined at 390](combined-maze-expert-390.png) |

### Counterweight · Normal

| Viewport | Approved | Integrated |
|---|---|---|
| 375 × 667 | ![Counterweight 733 at 375](733-balance-normal-375.png) | ![Counterweight combined at 375](combined-balance-normal-375.png) |
| 390 × 844 | ![Counterweight 733 at 390](733-balance-normal-390.png) | ![Counterweight combined at 390](combined-balance-normal-390.png) |

### Tenfall · Expert

| Viewport | Approved | Integrated |
|---|---|---|
| 375 × 667 | ![Tenfall 734 at 375](734-tendrop-expert-375.png) | ![Tenfall fixed at 375](fixed-tendrop-expert-375.png) |
| 390 × 844 | ![Tenfall 734 at 390](734-tendrop-expert-390.png) | ![Tenfall fixed at 390](fixed-tendrop-expert-390.png) |

### Bonk · Expert

| Viewport | Approved | Integrated |
|---|---|---|
| 375 × 667 | ![Bonk 734 at 375](734-whack-expert-375.png) | ![Bonk fixed at 375](fixed-whack-expert-375.png) |
| 390 × 844 | ![Bonk 734 at 390](734-whack-expert-390.png) | ![Bonk fixed at 390](fixed-whack-expert-390.png) |

### Forage · Normal

| Viewport | Approved | Integrated |
|---|---|---|
| 375 × 667 | ![Forage 735 at 375](735-wordhunt-normal-375.png) | ![Forage combined at 375](combined-wordhunt-normal-375.png) |
| 390 × 844 | ![Forage 735 at 390](735-wordhunt-normal-390.png) | ![Forage combined at 390](combined-wordhunt-normal-390.png) |

### Spacewalk · Normal

| Viewport | Approved | Integrated |
|---|---|---|
| 375 × 667 | ![Spacewalk retro at 375](retro-cross-normal-375.png) | ![Spacewalk fixed at 375](fixed-cross-normal-375.png) |
| 390 × 844 | ![Spacewalk retro at 390](retro-cross-normal-390.png) | ![Spacewalk fixed at 390](fixed-cross-normal-390.png) |
