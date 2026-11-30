# Stray timer digits in the last ten seconds (29 Nov 2026): not on main

Lane C's shots showed large red seconds ("10", "7") in the game header on a phone and in the Cabinet's SCORE card. Found with
`bun scripts/shots/timer-digits-probe.ts` (plays Breaker with a skill-band bot to 10 s and 7 s remaining, photographs the frame
and lists every visible one- or two-digit number with its colour, size and class chain):

- **Before #507** (3e7d83b8): `span.game-timer-seconds`, `rgb(255, 90, 110)`, 17 px in the phone header and 40 px in the Cabinet's
  score card (`.cab-card .arena-game-timer`), "10" then "7". That is the old timer's last-ten-seconds digits
  (`game-fx.css` `.game-timer[data-timer-look="bar"] > .game-timer-seconds`, `--jz-loss-text`).
- **On main ec94823e** (includes #507): no such element. The only numbers on the page near the timer are the score (the Cabinet's
  white live score, 64 px) and the HUD; `TimerBar` draws no text, and no `.game-timer-seconds`, `fx-timer-*` class or rule exists in
  `src` (frame-timer-check fails if one comes back).

So the digits come from a tree that still has the pre-#507 timer code or CSS (a merge that kept the old TimerBar.tsx /
game-fx.css / styles.css / game-frame.css, or a dev server or browser still serving the old build), not from main. To check a tree:
`grep -rn "game-timer-seconds\|fx-timer" src` must print nothing, and `bun scripts/frame-timer-check.tsx` must pass.

- `breaker-375x667-10s-7s.jpg`, `breaker-1366x768-10s-7s.jpg`: before above, after below.
