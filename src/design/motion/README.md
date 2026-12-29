# The page motion kit

How a page, a dialog and a list arrive (24 Dec 2026; whole-page moves 26 Dec 2026; the why and the clips:
`docs/page-motion/README.md`). Transform and opacity only. Check: `bun scripts/page-motion-check.ts`. Clips:
`bun scripts/shots/page-motion-clips.ts`. Dropped frames: `bun scripts/shots/page-motion-frames.ts`.

## Which move

**The table is `routeMoves.ts`: one row a route, and nothing else decides.** Adding a route without a row does not compile.

| What happens | Row | Move | Time |
|---|---|---|---|
| Tab to tab | `kind: "tab"`, `place` in the bar | `right` or `left`: the two pages go across edge to edge, the way the bar goes | 220 ms |
| One step deeper, and Back | `kind: "page"` | `forward`: slides over from the right, the page under it giving way. `back`: the same, the other way | 240 ms in, 200 ms back |
| Something on top of the page, and Back | `kind: "over"` | `up`: rises from the bottom. `down`: sinks back | 280 ms in, 200 ms back |
| A page opened by a search parameter inside its own route (a game's page, a player's profile) | `deeper: ["page"]` | `forward`, `back` | as above |
| Any other change of search (a filter, a sub-tab, a day) | none | none: it switches plainly | 0 |
| A signed moment (a round's intro, match found, the end of a match) | `moment`, or a pair in `MOMENTS` | none from the kit: the moment has its own | its own |

Which way: to a tab is always out of a page, and between two pages the one earlier in the phone's history is out.

The small moves of 24 December (`fade` 140 ms, `forward` 200 ms and `back` 160 ms from 16 px) stand in where a whole page should
not cross: beside the rail (a computer, a sideways tablet), on the way out of a game screen, and on a phone the app has already
found too slow for its full effects (`html[data-reduced-effects]`, `src/lib/fx/lowEnd.ts`).

## The other parts

| Move | What it does | Time | How to use it |
|---|---|---|---|
| `rise` | a dialog's panel comes up from the bottom, its scrim fades; it sinks as it closes | 280 ms in, 200 ms out | `<DialogScrim className="fixed inset-0 …">` in place of the scrim's `div`, or `{...useDialogMotion("rise")}` on it; drawn only while open. `"middle"` for a panel that stops higher up. `Sheet` already moves like this |
| `fade` | opacity 0.5 to 1 | 140 ms | A screen that swaps without a route change: `data-motion="fade"` on its root |
| `settle` | rows or sections arrive 20 ms apart | 240 ms in all | `{...useSettle()}` on the list; `useSettle("fade")` if it measures its rows |
| press | a button or card sinks to 97 % | 120 ms | Nothing to add: every button, link and role already does it (`src/design/utilities.css`, "the pressed state"), with the light touch from `src/lib/pressFeel.ts` |

## Rules

1. **The button a player wants is never part of an entrance.** The room's footer (`RoomFooter`), `data-podium-actions` and
   the practice reveal's actions are left out of a settle already; mark any other with `data-motion-still`. Never put an
   entrance on an element that holds one.
2. **Nothing waits for a move.** No timer, no `await`, no pointer lock. A finger that comes down during a page's move ends the
   move at once, so the tap lands on the page where it is drawn.
3. **Pages are automatic.** `installPageMotion` (the root route) reads the app's history and names the move on the arriving
   page's column. Don't add an entrance to a page: a `useMomentEnter` list that came with the page is simply there.
4. **The page left is only a picture.** Its own nodes stay for the length of the move in `[data-motion-ghost]`: no taps, no
   focus, not read out, gone at the end. Never look for a page's elements in there (`:not([data-motion-ghost] *)`).
5. **Off** with Reduce Motion, with Battery saver, in a hidden tab, when the phone drew its own swipe back, and in a browser
   under automation unless the page sets `window.__DUELZ_ALLOW_TRANSITIONS__`. Never on a game screen, never beside the tile's
   flight (`docs/transitions.md`).
6. **New times go in `motion.css`** as `--motion-*`, at most 250 ms. 280 ms is agreed for sheets, what rises like them, and
   the tile's flight only (Joe, 24 Dec 2026).
