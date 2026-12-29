# Art needed: Speed, part A

None left. Everything in Bonk, Ascend and Don't Break the Chain is drawn in code, and Pull!'s one painted piece is in.

| Piece | File | Delivered |
| --- | --- | --- |
| Pull!'s range, empty | `public/pull/range.webp`, 780 x 1584 px, 135 KB | `codex/painted-art-dec24`, 24 Dec 2026; the placeholder is gone |

To repaint it: replace the file and give `RANGE_URL` in `src/lib/arcade/clayRange.renderer.ts` a fresh `?v=`. The loss lights the
houses' windows by position, so keep them centred at (61, 466) and (316, 466) of 390 x 792.
