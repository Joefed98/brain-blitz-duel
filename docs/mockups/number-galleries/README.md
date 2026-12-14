# Number galleries (mockups only, December 2026)

Phone mockups of Joe’s agreed plan for the Number category: Exact, Ballpark, Integer Pyramid, Counterweight, Kakuro
and Checkout. Operator and Brimful retire and are skipped. **Mockups only**: nothing under `src/` or `supabase/`
changes, no stamp is dealt, and this branch is never merged.

**Signed off by Joe, 14 Dec 2026.** Number is finished; this draft PR is the build reference. Build Integer Pyramid
from round 5, Checkout from round 3, and Exact, Ballpark, Counterweight and Kakuro from round 2.

Open `index.html` for the whole picture list (round 5 first, then rounds 4, 3, 2 and 1). Every other page is one phone screen:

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

## Round 5 (Joe’s verdict on round 4)

Integer Pyramid only; the rest of Number stays signed off (round 4 lists which round each game is built from). Round 5’s
page is `round-5/pyramid.html` (source `src/round5/pages/pyramid.js`, round 4’s page with a new height rule), and its
sheets are in `screenshots/number-galleries/round-5/`, made by `src/round5/sheets.mjs`, today on the left of round 5.

| Page | States (`?s=`) | What changed from round 4 |
|---|---|---|
| `round-5/pyramid.html` | easy, normal, hard, expert, hard-after, expert-after, win, loss | The pyramid and its tray together fill the height between the figure (“N to go”) and Undo / Skip, 8 px clear of each. Stones grow taller where the width allows (up to 1.1 × their width); any height left goes into the gaps between rows and above the tray (the tray’s gap 18 px wider, so it reads as its own shelf), so the group stays centred. Width (bottom row 10 px from each side), stone look, gold seams, the tray matching the bottom row and round 3’s decoy are unchanged. At the finish there is no tray, so the row gaps are capped and the pyramid is centred. |

Sheets: `pyramid-r5-levels-390x844`, `pyramid-r5-levels-375x667` (Easy, Normal, Hard and Expert; Hard and Expert before
the decoy goes in).

## Round 4 (Joe’s sign-off of round 3)

Number is signed off: Checkout as round 3 shows it; Exact, Ballpark, Counterweight and Kakuro as round 2 shows them;
Integer Pyramid as round 3 shows it but for its size. Round 4’s page is `round-4/pyramid.html` (source
`src/round4/pages/pyramid.js`, round 3’s page with a new board size), and its sheets are in
`screenshots/number-galleries/round-4/`, made by `src/round4/sheets.mjs`, today on the left of round 4 at each level.

| Page | States (`?s=`) | What changed from round 3 |
|---|---|---|
| `round-4/pyramid.html` | easy, normal, hard, expert, hard-after, expert-after, win, loss | The stones grow so the bottom row fills the width with a 10 px margin each side at every level, and the tray stones match them. The pyramid and tray stay centred together between the working figure and the Undo / Skip row; where a short phone has too little height, both shrink together just enough to fit. Easy’s three-stone row is wider and sits in the middle; its stones are capped in height, so it stays smaller than Expert. Stone art, gold seams and round 3’s decoy (red only after it is put in) are unchanged. |

Sheets: `pyramid-r4-levels-390x844`, `pyramid-r4-levels-375x667` (Easy, Normal, Hard and Expert; Hard and Expert before
the decoy goes in).

## Round 3 (Joe’s verdict on round 2)

Exact, Ballpark, Counterweight and Kakuro are signed off as they are in round 2, and so is everything on Integer
Pyramid but the decoy. Round 3’s pages are `round-3/checkout.html` and `round-3/pyramid.html` (sources
`src/round3/pages/`, round 2’s pages with these changes), and its sheets are in `screenshots/number-galleries/round-3/`,
made by `src/round3/sheets.mjs`. Each sheet puts today (from the audit sheet on PR 704) on the left of round 3.

| Page | States (`?s=`) | What changed from round 2 |
|---|---|---|
| `round-3/checkout.html` | easy, normal, hard, expert, tap, win, loss | The board fills the width with a 10 px margin each side, taking the spare height under it, at every level; it stays centred between the header and the controls (on a short phone the stage’s height sets it). The lit board, the glowing ring, “Game shot” and “Bust” are unchanged. |
| `round-3/pyramid.html` | easy, normal, hard, expert, hard-after, expert-after, win, loss | The red decoy mark is feedback for a mistake, so it appears only after the decoy’s number is put in. Hard and Expert are the frame before: the decoy waits in the tray looking like every stone, and the stone it would fit is ringed. hard-after and expert-after are the frame after: the decoy in that stone, cracked, with the cross and the explanation, and the real stone’s number still in the tray. |

Sheets: `checkout-r3-levels-390x844`, `checkout-r3-normal-375x667`, `pyramid-r3-levels-390x844`,
`pyramid-r3-decoy-390x844`, `pyramid-r3-expert-375x667`.

## Round 2 (Joe’s review of round 1)

Round 2 starts from today’s game and upgrades it rather than replacing it. Its pages are `round-2/<game>.html`
(sources `src/round2/pages/`, on the same kit plus `src/round2/kit2.css`), and its pictures are pairs, today on the left
and round 2 on the right, in `screenshots/number-galleries/round-2/` at 375×667 and 390×844. Today’s frames are cut
from the audit sheet on PR 704 at the same level and size (`assets/today-levels/`); the audit drew every board
untouched, so the win and loss pictures set today’s Normal frame beside them.

Rules for every game in round 2:

- **Today’s gradient behind every board**: the Number green over the navy, a third at the top to a tenth at the foot,
  with the glow from the top (today’s puzzle backdrop in `src/polish-layout/game-frame.css`). No board panel hides it.
- **No figure twice.** The one big working figure sits under the goal line in every game; nothing else on screen
  repeats it (no readout on the board, no copy in the working line, the dock or the result strip).
- **Centred and growing**: every board, with its tray where it has one, is centred between the header and the
  controls and grows up and down with the level.

| Page | States (`?s=`) | Pictures (`<game>-r2-…`) | What changed from round 1 |
|---|---|---|---|
| `round-2/exact.html` | easy, normal, hard, expert, win, loss | 1-easy, 2-normal, 3-expert, 4-win, 5-loss | Today’s lit target and brass tiles, tiles at today’s size or larger. No “made” box: a made number is an ordinary brass tile with its step’s badge (①). No empty sockets: used tiles leave and the rest re-centre. The chain is one row of small pills (later steps use badges, “① − ②”, so no number repeats), then a dot for each step par still allows. Figure: how far off your closest is; on the win the par bonus; on the loss how far off, with a route that worked in cyan. |
| `round-2/ballpark.html` | easy, normal, hard, expert, win, loss | 1-easy, 2-normal, 3-expert, 4-win, 5-loss | The tall ruler, wider (about 30 % of the width), its ends above and below the track. While you place: only your marks, no true spot, gap bar or “% off”. At the end of the line: the marks drop onto their true spots and the right side carries each gap bar and how far off it was. |
| `round-2/pyramid.html` | easy, normal, hard, expert, decoy, win, loss | 1-easy, 2-normal, 3-expert, 4-win, 5-loss | The tray moves into the board, so the pyramid and the tray are centred together (no gap above); bigger stones. Figure: stones still to place. Expert shows the decoy dropped in, cracked, with its explanation. |
| `round-2/counterweight.html` | easy, normal, hard, expert, win, loss | 1-easy, 2-normal, 3-expert, 4-win, 5-loss | Today’s cream number tiles on the beam, the wooden post and tray. The beam spans the stage and tilts up to 16° by the difference in turning force; every weight hangs straight down from its notch. The balance shows once (the figure): no readout on the post, no force bars. |
| `round-2/kakuro.html` | easy, normal, hard, expert, clue, notes, win, loss | 1-easy, 2-normal, 3-expert, 4-win, 5-loss | As round 1. Figure: what the run still needs, so its clue shows once (on the grid); the squares chip leaves at the finish. |
| `round-2/checkout.html` | easy, normal, hard, expert, tap, win, loss | 1-easy, 2-normal, 3-expert, 4-win, 5-loss | As round 1. What’s left shows once (the figure), the darts once (the darts row); the board’s “Game shot” and “Bust” aren’t repeated in the figure. |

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

```bash
NODE_PATH=$(npm root -g) node docs/mockups/number-galleries/src/shoot.mjs --round=2
```

```bash
NODE_PATH=$(npm root -g) node docs/mockups/number-galleries/src/round3/sheets.mjs
```

`build.mjs` writes all three rounds. `shoot.mjs [filter]` (round 1) and `shoot.mjs --round=2 [filter]` (round 2’s pairs) serve this folder locally, takes every picture in `src/shots.mjs` at both sizes, and fails on
any console error, any network request, any text under 10 px or any text cut with an ellipsis.
