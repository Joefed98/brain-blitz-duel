# The game tile's flight

Lane D, stage 11, PR 5b (29 Nov 2026; Joe: no animation on every page swap). **One** screen change animates, the game tile
flying into its game page and back; every other screen change in the app (tabs, More, Profile, a filter, a room) stays
instant. Code: `src/components/transitions/` (`screenSwap.ts`, `sharedElement.ts`, `availability.ts`, `transitions.css`) and
three lines in `src/routes/practice.tsx`. Check: `transitions-check` (the rules and the swap without a browser, then the real
app in Chromium at 390×844 and 375×667, normal and reduced motion). Clips: `screenshots/lane-d-5b-tile-flight/` (`bun
scripts/transitions-clips.cjs <origin> <dir>`).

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
  **The browser's own Back** (a popstate: the browser button or an OS back gesture) is not a tap: the page closes instantly,
  like every other screen change.
- **Where it can't run it doesn't.** No `document.startViewTransition`, a hidden tab, or a browser under automation (the
  checks') unless a page sets `window.__DUELZ_ALLOW_TRANSITIONS__` (ignored in a production build): the swap just happens,
  exactly as before.
- **One name at a time.** Exactly one element holds the name in each state (two would make the browser drop the whole
  transition); the destination is named by a MutationObserver the moment it is in the page; every name and the `html[data-vt]`
  mark are removed when the transition is over (or after 2.5 s at most).

Adding another flight (say a tile to a different page) means a new `swapScreen` call with its own plan, never a general route
transition.
