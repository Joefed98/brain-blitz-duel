# Number galleries (mockups only, December 2026)

Phone mockups of Joe’s agreed plan for the Number category: Exact, Ballpark, Integer Pyramid, Counterweight, Kakuro
and Checkout. Operator and Brimful retire and are skipped. **Mockups only**: nothing under `src/` or `supabase/`
changes, no stamp is dealt, and this branch is never merged.

Open `index.html` for the whole picture list. Every other page is one phone screen:

- `<game>.html?s=easy|normal|hard|expert|…` draws one state; add `&t=<seconds>` to freeze an animation frame.
- `compare.html?g=<game>` puts today’s Normal frame (cut from the audit sheet on PR 704, in `assets/today/`) beside
  the proposal’s Normal frame.

Pictures are in `screenshots/number-galleries/` at 375×667 and 390×844 (2×). `…-strip.png` pictures are frame strips
with each frame’s time printed under it.

## The frame every game shares

- **Header** (56 px): the game’s name with the Number diamond, the timer ring (the timer’s own colours, no numbers),
  Best and help.
- **Goal line** (34 px): what to do, then chips (par, stage, counts) and the level. Chips sit here and nowhere over
  the board, so nothing covers a pill.
- **The working figure** (86 px): one big number per game in the same place, with the working under it, updated as
  you go (Exact’s closest number, Ballpark’s number to place, the pyramid stone’s sum, Counterweight’s two forces,
  Kakuro’s run total, Checkout’s score left).
- **The board** is centred vertically in the space between the figure and the controls, and grows up and down
  round that centre with the level. At 375×667 the tallest boards shrink their rows to fit, with a floor on every
  size.
- **The dock** (controls, 16 px above the bottom). A finish replaces it with the result strip (a tick on green or a
  cross on red, the line, the points).

Tokens are copied from `src/design/tokens.css` (dark). Game art inside the board uses its own materials (brass,
stone, iron, the dartboard). No text under 10 px; nothing is cut with “…”.

## Rebuilding

```bash
node docs/mockups/number-galleries/src/build.mjs
```

```bash
NODE_PATH=$(npm root -g) node docs/mockups/number-galleries/src/shoot.mjs
```

```bash
node docs/mockups/number-galleries/src/index.mjs
```

`shoot.mjs [filter]` serves this folder locally, takes every picture in `src/shots.mjs` at both sizes, and fails on
any console error, any network request, any text under 10 px or any text cut with an ellipsis.
