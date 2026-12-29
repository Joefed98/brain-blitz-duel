# How screens change

**24 December 2026 (Joe): every change of page now arrives with a small, quick move, drawn by the page motion kit**
(`src/design/motion/`, its README has the moves and times; report and clips `docs/page-motion/README.md`). **This replaces
his decision of 29 November 2026, "no animation on every page swap".** What still holds from it: the game tile's flight below is
the only view transition in the app, and `src/router.tsx` has none, because a view transition takes no taps while it runs.
Nothing waits for the kit: since 26 December 2026 it moves the page left as well, as a picture that takes no taps, and a finger
ends the move. Sheets and the tile's flight stay at 280 ms, the agreed figure
for those two (Joe, 24 December 2026).

# The game tile's flight

Lane D, stage 11, PR 5b (29 Nov 2026). The one shared-element move: the game tile flies into its game page and back. The
kit stands aside while it runs. Code: `src/components/transitions/` (`screenSwap.ts`, `sharedElement.ts`,
`availability.ts`, `transitions.css`) and three lines in `src/routes/practice.tsx`. Check: `transitions-check` (the rules
and the swap without a browser, then the real app in Chromium at 390×844 and 375×667, normal and reduced motion). Clips:
`screenshots/lane-d-5b-tile-flight/` (`bun scripts/transitions-clips.cjs <origin> <dir>`).

- **What flies.** Tapping a game's tile on Games names the tile's art (GameIcon's own `data-game-icon`) as the shared element
  `game-art`; the page's header art is the other end. The browser morphs one into the other over `--jz-dur-sheet-in` (280 ms)
  on `--jz-ease` while the rest of the screen cross-fades over `--jz-dur-page` (220 ms). Back flies it home, but only to a tile
  that was on screen when the page opened.
- **Calm (reduced motion or Battery saver).** The same swap is the plain crossfade over `--jz-dur-reduced` (120 ms); nothing
  is named and nothing flies. Every transition ends on the new screen, fully visible (DESIGN.md rule 8); the CSS has no
  keyframes of its own.
- **Why a helper.** The Games screen sets its page state in the tap's own handler (`openPage` / `closePage`), so by the time
  anything else could start a transition the browser's "old screen" already showed the page. `swapScreen(update, plan)`
  runs that state change inside `document.startViewTransition` (flushed with `flushSync`), so the old screen is captured
  first. `update` runs exactly once whatever happens.
- **Keyboard.** Enter on a tile or on Back takes the same path (the app's handler calls the helper either way) and flies.
  **The browser's own Back** (a popstate: the browser button or an OS back gesture) is not a tap: nothing flies, and the
  page closes with the kit's `back`.
- **Where it can't run it doesn't.** No `document.startViewTransition`, a hidden tab, or a browser under automation (the
  checks') unless a page sets `window.__DUELZ_ALLOW_TRANSITIONS__` (ignored in a production build): the swap just happens,
  exactly as before.
- **One name at a time.** Exactly one element holds the name in each state (two would make the browser drop the whole
  transition); the destination is named by a MutationObserver the moment it is in the page; every name and the `html[data-vt]`
  mark are removed when the transition is over (or after 2.5 s at most).

Adding another flight (say a tile to a different page) means a new `swapScreen` call with its own plan, never a view
transition on every route: how pages change in general is the kit's (`src/design/motion/`).
