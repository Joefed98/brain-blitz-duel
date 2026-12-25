# The page motion kit

How a page, a dialog and a list arrive (24 Dec 2026; the why and the clips: `docs/page-motion/README.md`). Transform and
opacity only. Check: `bun scripts/page-motion-check.ts`. Clips: `bun scripts/shots/page-motion-clips.ts`.

| Move | What it does | Time | How to use it |
|---|---|---|---|
| `fade` | opacity 0.5 to 1 | 140 ms | Tab to tab: automatic. A screen that swaps without a route change: `data-motion="fade"` on its root |
| `forward` | from 16 px right, opacity 0.4 to 1 | 200 ms | Into a page: automatic |
| `back` | from 16 px left, opacity 0.4 to 1 | 160 ms | Out of a page: automatic |
| `rise` | a dialog's panel comes up from the bottom, its scrim fades | 280 ms in, 200 ms out | `{...useDialogMotion("rise")}` on the scrim of a dialog mounted only while open; `"fade"` for one in the middle of the screen. `Sheet` already moves like this |
| `settle` | rows or sections arrive 20 ms apart | 240 ms in all | `{...useSettle()}` on the list; `useSettle("fade")` if it measures its rows |
| press | a button or card sinks to 97 % | 120 ms | Nothing to add: every button, link and role already does it (`src/design/utilities.css`, "the pressed state"), with the light touch from `src/lib/pressFeel.ts` |

Rules:

1. **The button a player wants is never part of an entrance.** The room's footer (`RoomFooter`), `data-podium-actions` and
   the practice reveal's actions are left out of a settle already; mark any other with `data-motion-still`. Never put an
   entrance on an element that holds one.
2. **Nothing waits for a move.** No timer, no `await`, no pointer lock; a tap lands from the first frame.
3. **Pages are automatic.** `installPageMotion` (the root route) reads the app's history and names the move on the arriving
   page's column. Don't add an entrance to a page.
4. **Off** with Reduce Motion, with Battery saver, in a hidden tab, and in a browser under automation unless the page sets
   `window.__DUELZ_ALLOW_TRANSITIONS__`. Never on a game screen, never beside the tile's flight (`docs/transitions.md`).
5. **New times go in `motion.css`** as `--motion-*`, at most 250 ms. 280 ms is agreed for sheets, dialogs that rise like
   them, and the tile's flight only (Joe, 24 Dec 2026).
