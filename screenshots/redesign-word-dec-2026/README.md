# The Word redesign: before and after

One sheet per game and size (375×667, 390×844). Top row: today (base `f2d73cc2`); bottom row: the branch.
Columns: the win (the solve's last frame, the board lighting word by word), the loss (the buzzer's reveal), an Easy
deal and an Expert deal (boards as dealt, untouched). Drawn by `bun scripts/shots/capture.ts` (`--untouched` for the
level boards) and `bun scripts/shots/sheets.ts`.

Nucleus's win shows only five words: the capture enters the example's words in order, and on the Charge stamp the
outer letters run dry, as the rule says. Roundabout's win on the branch is drawn on a different board of the same wheel
than today's (the capture's seeded run); its loss column shows the same deal on both.
