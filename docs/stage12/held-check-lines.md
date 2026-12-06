# Two held check lines (for Joe)

Two failures on main (953a29413) come from checks that haven't caught up with approved changes. Nothing is missing
from the app. Each fix is a single check line, held here for Joe's yes and not yet applied. With both lines applied
locally on 953a29413, theme-check part 1/56 and desktop-layout-check parts 1/3, 2/3 and 3/3 all pass.

## 1. theme-check: the intro dot is now the game's motif

Failure on main, theme-check part 1/56: 8 problems, "the category dot is , not the accent". They come from Box Six,
Breaker, Minefield and Gemstone, each at 414x896 (home-screen app) and 375x667.

Stage 12 PR 1 (2db9455f5) draws the game's motif in place of the dot, in the family colour. On dark pages that is the
same token as the accent. Swish and Slice are retired, have no motif, and still draw the dot, so they pass.

`scripts/theme-check.tsx`, line 682.

Old:

```ts
              dot: colour(intro.querySelector(".game-frame-dot"), "backgroundColor"),
```

New:

```ts
              dot: intro.querySelector(".game-frame-dot") ? colour(intro.querySelector(".game-frame-dot"), "backgroundColor") : colour(intro.querySelector("[data-intro-motif]"), "color"), // Changed with Joe's approval, <date> (stage 12 PR 1: the motif in the dot's place)
```

With it: theme-check part 1/56 passes, from 8 problems to none.

## 2. The room fixture's round order is one round short

Failure on main, desktop-layout-check part 1/3: 12 problems, "a progress segment without its category colour (null,
rgb(28, 42, 82))". They come from the standings, the round leaderboard, Apex's live round and the arcade answer
reveal, each with 16 players, at 1440x900, 1920x1080 and 1024x768.

Since 4fbdefc72 (stage 4 PR 4.4, 1 Dec 2026), the shared room fixture in `scripts/theme-screens.ts` sets
`round_count` to `rounds + 1` for rooms in progress (line 182). Its `round_order` still has only `rounds` entries, so
the room panel's last segment has no game and draws the neutral colour. A real room always stores its full round
order.

`scripts/theme-screens.ts`, line 167.

Old:

```ts
  const order = Array.from({ length: rounds }, (_, i) =>
```

New:

```ts
  const order = Array.from({ length: status === "in_progress" && !opts.finalRound ? rounds + 1 : rounds }, (_, i) => // Changed with Joe's approval, <date> (the order covers round_count, as a real room's does)
```

With it:

- desktop-layout-check part 1/3 passes, from 12 problems to none, on 76 screens.
- Parts 2/3 (28 screens) and 3/3 (27 screens) pass.

This fixture feeds every room screen in theme-check and no-wrap-check. Only theme-check part 1/56 was run locally;
the Full suite runs the rest.
