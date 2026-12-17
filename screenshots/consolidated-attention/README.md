# Attention after arcade integration

The integrated build at `708a451a9` was compared with approved #732 at `e93f3f4f870e86279d485350659b308e8354eccd` in Chromium. Seed 41 was used on Easy and Expert. All 16 comparisons matched for measured arena, controls, tray, game elements and counter boxes. The shared tray remained transparent with no image, border, shadow or rounding. Pointer events stayed disabled on that layer.

These Expert captures show the combined layouts. The [earlier six-category comparison](../shared-puzzle-frame/README.md) covers the original central frame change. The five other categories still need final handover comparisons.

| Game | 375 × 667 | 390 × 844 |
|---|---|---|
| maze | ![maze at 375](combined-maze-375.png) | ![maze at 390](combined-maze-390.png) |
| pairmatch | ![pairmatch at 375](combined-pairmatch-375.png) | ![pairmatch at 390](combined-pairmatch-390.png) |
| spotdiff | ![spotdiff at 375](combined-spotdiff-375.png) | ![spotdiff at 390](combined-spotdiff-390.png) |
| bomb | ![bomb at 375](combined-bomb-375.png) | ![bomb at 390](combined-bomb-390.png) |
