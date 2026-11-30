# Frame 2a PR 2b: the live-score publisher for the 11 own-loop stages

`bun scripts/shots/score-bug-shots.ts` (a skill-band bot's input log, practice, second 14 of the page clock), before = the score bug
branch (PR 2, a3c75e76: no publisher), after = PR 2b. Breaker, Meteor, Spacewalk and High Rise now show their running score (gold number and
fine line) in the phone header and the Cabinet's score card; before, they showed nothing (no best yet; they published no live score).
Pinball is unchanged: its own HUD already shows the score, so the bug draws nothing here. Scores differ between the two runs only because
the page clock keeps running in real time between the steps.

- `phone-375x667.jpg`: the header and the top of the world at 375x667. `cabinet-1366x768.jpg`: the Cabinet's score card at 1366x768.
