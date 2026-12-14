# Crowns gallery (mockups only, December 2026)

Crowns (id `queens`) before its second half, drawn to the rules of the Logic galleries Joe signed off on 14 Dec 2026
(draft PR 721, `docs/mockups/logic-galleries/`). **Mockups only.**

- The rules, deal and scoring are the first half's (PR 692) and do not change.
- Nothing under `src/` changes for this round, and no stamp is dealt.

Common Ground has no gallery: its look is already signed off in the Attention gallery (draft PR 719,
`docs/mockups/attention-galleries/`).

## How to look at it

- **`crowns.html?s=<state>`** is one phone screen. Add `&t=<seconds>` to freeze a frame of the finish. The states are:
  - `easy`, `normal`, `hard` and `expert`: mid-play at each level.
  - `hard-zoom` and `expert-zoom`: the close-up of a Hard or Expert board.
  - `win` and `loss`: the finish, on the Normal board.
  - `grey`: Normal with the colour taken out.
- **`pair.html?s=<state>&w=390&h=844`** puts today beside the mockup at the same size:
  - Easy pairs with today's Easy.
  - Hard, Expert and the close-ups pair with today's Expert.
  - Win and loss pair with today's Easy, because today has no finish.
- **`sheet.html`** is the contact sheet: today's Easy and Expert on the left, the mockup's nine states on the right, at
  390×844 and 375×667.
- **`today.html?s=easy|expert`** is today's screen.
  - It is the first half's real stage component (`src/puzzles/queens.tsx`), bundled from `src/today-entry.tsx`.
  - It sits on today's Logic puzzle background and gets the same taps as the mockup's mid-play state.
  - The game isn't registered yet, so today it has no game frame: no header, timer or controls.

The pictures are in `screenshots/crowns-gallery/`:

- `crowns-<state>-<375x667|390x844>.png`: today | mockup pairs, at 2×.
- `crowns-gallery.png`: the contact sheet.
- `crowns-win-strip.png` and `crowns-loss-strip.png`: frames of the finish, with each frame's time printed under it.

Every board drawn is a real deal: Easy seed 5, Normal 11, Hard 3 and Expert 7 (from the bank). They come from the first
half's generator (`src/make-boards.ts` writes `src/boards.json`). Each has exactly one solution, and a person can
finish it without guessing.

To rebuild:

```bash
bun docs/mockups/crowns-gallery/src/make-boards.ts
```

```bash
bun docs/mockups/crowns-gallery/src/today-build.ts
```

```bash
node docs/mockups/crowns-gallery/src/build.mjs
```

```bash
node docs/mockups/crowns-gallery/src/shoot.mjs
```

Add `--check` to the last command to run its checks without drawing pictures.

## What the mockup shows

- **The frame is the Logic galleries' own** (round 3's kit, copied unchanged):
  - the header (Crowns, the timer ring, Best, "?");
  - the goal line, fitted to its box: "One crown in every row, column and region, never touching", or "Two crowns…" on Expert;
  - the level chip;
  - one info row;
  - the board;
  - the dock (Undo and Reset).
- **The teal Logic category gradient sits behind** (today's puzzle background).
- **One big figure**: crowns placed against the goal ("3 / 7 crowns", "9 / 20 crowns"), in the info row. It turns gold on
  a win and red on a loss. No figure is shown twice: time left and points appear only in the finish strip.
- **The board is centred.** It sits between the info row and the controls, and its centre is in the same place at every
  level.
  - Every level fills the width, 12 px from each side (Joe's review, 14 Dec 2026): a 351 px board at 375×667 and 366 px
    at 390×844. Easy's squares are 68–71 px, Normal's 48–50, so there's no empty band at Easy or Normal.
  - It uses the height too (round 3): the squares grow taller than they are wide, up to 1.5 times, so the board stands
    13–14 px clear of the figure row and the controls at 375×667 (351×421) and 43–45 px at 390×844 (366×541), with the
    Logic gradient round it. At 390×844 Normal's squares are 50×75 px, Easy's 71×106.
  - Every row above and below the board is the same at every level.
- **Regions are lit tiles**: a clear colour face, a ledge and a light across the top, in ten colours that are each clear
  on their own.
- **Region edges read without colour.** Thick dark walls run where two regions meet, and thin seams between squares of
  one region. The `grey` state shows the Normal board with the colour taken out: every region is still plain.
- **Crowns and marks can't be confused.**
  - A crown is a gold metal crown, 70% of the square, with an ink outline, pearls and a gleam.
  - A mark is a small, faint ink ×, 20% of the square.
  - A tap cycles a square: empty → × → crown → empty. That is the first half's input, unchanged.
- **Every tap target is 44 px or more**, with one exception. Nine or ten columns can't be 44 px wide on a 375 or 390 px
  phone: Hard's squares on the whole board are 37–39 px and Expert's 34–35 px.
  - So Hard and Expert have a whole board | close-up switch: two 44 px buttons at the right of the figure row.
  - The close-up shows a 6×6 window at 56–59 px a square. Its edges fade where the board runs on.
  - Easy, Normal and the controls are 44 px or more everywhere.
- **The win plays on the board.** The light runs down the board row by row. As it reaches a row, that row's crowns
  flare: a gold ring round the square, a halo and the crown swelling a little.
  - Then the payoff, once the last row is lit: every crown flashes gold at once (a burst behind it, eight short rays, the
    crown white-gold for an instant) and a band of gold light sweeps across the board, left to right, and is gone.
  - The board keeps a gold rim from the flash on. Nothing is washed over the regions at any point, so the board ends
    in its full colour, never paler.
  - A "Solved" strip then replaces the controls.
- **The loss plays on the board too.** At the buzzer, the clash shows first: the wrong crown turns red, with red rings
  and red links to every crown it touches. Then the solution's missing crowns appear faintly as dashed outlines. An "Out
  of time" strip replaces the controls.
- **No banner is laid over play**, and no text is cut with "…". The shooter fails on text under 10 px, an ellipsis,
  text wider than its box, anything drawn past the screen's edge, an off-centre board, a board whose centre moves
  between levels, a board not 12 px from each side, a band of more than 60 px above or below the board, and a tap target under 44 px (other than the whole-board squares above). It also fails if the figure
  runs under the close-up switch.

## For Joe

- **The 44 px rule can't be met on Hard's and Expert's whole board.** The close-up is the proposed answer. It adds a
  tap to switch views. An alternative is to accept 35–40 px squares.
- The numbers in the frame (Best 171, the points and time left) are placeholders.
- Today's side is the first half's bare stage. Once registered, it gets the shared game frame like every puzzle.
