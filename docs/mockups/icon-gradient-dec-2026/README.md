# App icon gradient options (24 Dec 2026)

Mockups only, for Joe to pick from. Nothing in `public/`, `src/` or `docs/design/app-icon/C3` changes.

Open `index.html`, or `sheet.webp` for the whole sheet as one picture.

| | Bolt | Background |
|---|---|---|
| Today | C3 | black |
| A (recommended) | pale to deep gold, lit left edge | black |
| B | C3 | black to navy |
| C | C3 | results slate and sheen |
| D | C3 | faint electric glow |
| E | A's gold | B's navy |
| F | A's gold | D's glow |

- `build.ts` relights the signed C3 pixels, so the bolt's outline and halo are the signed render's.
- `opening.ts` shoots the opening from the real app (dev server on 4173) with styles laid over the page.
- `measure.ts` prints the contrast at 29 and 16 px. `sheet.ts` saves the sheet.
