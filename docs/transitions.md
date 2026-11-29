# Route transitions

Lane D, stage 11 (29 Nov 2026). A light crossfade between the app's own browsing screens through the browser's View
Transitions API. Code: `src/components/transitions/` (`routeTransitions.ts`, `transitions.css`), installed by
`src/router.tsx`. Checks: `transitions-check` (rules and CSS without a browser; then the real app in Chromium at 390×844 and
375×667, normal and reduced motion). Clips for review: `screenshots/lane-d-5a-transitions/` (`bun
scripts/transitions-clips.cjs <origin> <dir>`).

- **Which navigations.** Only between two of `TRANSITION_SCREENS` (the tabs, You / More and what it opens, Profile,
  Friends, the leaderboards, Challenges, a game's page and so on), and only a move to another path or a game's page
  (`?page=`) opening, closing or changing. Never the first screen, a chip, a filter, a search word or a hash, and never
  into or out of a room, a round (`/practice?game=`), a daily or challenge run, a rated match or a tournament, where timing
  matters and the screen must never be held.
- **How it looks.** The root fades over `--jz-dur-page` (220 ms) on `--jz-ease`; the tab bar, rail and header are the
  same pixels in the old and the new screen, so they stay still. No movement, no keyframes of our own.
- **Calm.** Reduced motion or Battery saver: the same fade at `--jz-dur-reduced` (120 ms), nothing else moves. Every
  transition ends on the new screen, fully visible (DESIGN.md rule 8).
- **Never where it can't run.** Not without `document.startViewTransition` (the router then just navigates), not in a
  hidden tab, not under automation (the checks' browsers) unless a page sets `window.__DUELZ_ALLOW_TRANSITIONS__`
  (ignored in a production build).
- **How it is decided.** On the router's `onBeforeLoad`, before the router asks for a transition, the script sets the
  router's `defaultViewTransition` to true or false for that navigation and marks `html[data-vt]` ("fade" or "calm"), which
  the CSS keys on and which is dropped 600 ms after the commit. The router's own `types` callback is not used: browsers
  with `startViewTransition` but no view-transition types (Safari 18.0–18.1) ignore it and would animate every navigation.

To add a screen to the list, add its pathname to `TRANSITION_SCREENS` (never a screen that holds a live round or a room).
