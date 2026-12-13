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

## Pages and states

| Page | States (`?s=`) | Notes |
|---|---|---|
| `exact.html` | easy, normal, hard, expert, par, win, loss | Deals brute-forced so each level’s par is its true fewest steps (2, 3, 4, 5). Par bonus: 20 at par or fewer, falling evenly to 0 at twice par. |
| `ballpark.html` | easy, normal, hard, expert, placed, scoring, win, loss | Ruler height grows 66 % → 100 % of the stage by level (about 560 px at 390×844). Scoring: bullseye within 1.5 %, full credit within 3 %, falling evenly to 0 at 20 %. |
| `pyramid.html` | easy, normal, hard, expert, decoy, win, loss | 3 to 6 rows. Decoys: Hard 22 (a real stone is 21), Expert 81 (a real stone is 80). |
| `counterweight.html` | easy, normal, hard, expert, win, loss | Chains lengthen by level so the board grows. Expert hides the numbers, as today; the bars still show the gap. |
| `kakuro.html` | easy, normal, hard, expert, clue, notes, win, loss | Real fills at 5 × 5, 6 × 6, 7 × 6 and 7 × 7 (uniqueness not checked: mockup grids). |
| `checkout.html` | easy, normal, hard, expert, tap, win, loss | Treble and double rings drawn wider than a real board’s for thumbs. Finish ring glows cyan (gold is kept for the x4 ring and the win). |

Score figures in the result strips (+196 and so on) are illustrative, not computed by the game’s scoring.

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
