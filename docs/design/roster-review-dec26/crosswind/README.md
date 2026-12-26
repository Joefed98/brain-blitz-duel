[Roster](../README.md#what-to-build) / Study 01

# Crosswind

Joulz could own the moment sixteen little pennants unfurl and everybody realises they aimed too far left. Five 15-second flights. Room flagship, Strategy.

[375 × 667](375x667.png) · [390 × 844](390x844.png) · [Moment](moment.png) · [Full 2× sheet](sheet.png)

![Crosswind play on two phones followed by the payoff](sheet.png)

## The clock

| Seconds | What happens |
|---|---|
| 0–2 | A lighthouse sweeps a white beam over a buoy. Drag the launch rail to choose a starting column. The target is fixed for this flight. |
| 2–5 | Lean your phone’s on-screen sail left or right with a thumb. Each sailor contributes one vote for that wind. Commit both sail and starting column by 5. Miss the vote and you launch centrally with a neutral vote. |
| 5–6 | All pennants open together. Majority sets a one-column drift in its direction, a tie gives calm. A 9–7 right wind moves everybody right. In double-drift heats the majority moves everyone two columns. Show the tally on TV. |
| 6–10 | A rudder sweeps from −4 to +4 and back. Lock it once. Centre and adjacent stops dwell for 18 ticks, outer stops for nine. Good prediction buys an easier catch. A dotted line shows the calm endpoint. Wind acts after steering. Try to land dead centre. A short correction preserves a separate, unscored clean-sail pennant for bragging rights. |
| 10–13 | Launch together. The boats fan out across the water. A crosswind bends the trails in the final third. |
| 13–15 | Freeze from overhead. Show your offset and the nearest rival, then reset. Start new flights at 15, 30, 45 and 60. |

**What gets better with practice** — Read the crowd twice. Can I vote for the wind I want and set up for it, or will everybody else have the same idea? The correction gives a beginner a rescue. Change the harbour geometry by shifting the target and alternating a single or double drift in later flights. The sheet shows a start one left of centre, rudder +1 and a right drift of one, landing one right of centre.

**Scoring** — Five independent landings. 40 centre, 28 one column out, 14 two out, otherwise zero. Require an explicit rudder lock, even for straight ahead. A perfect read scores 5 × 40. Rank only by stored points. Display pennants separately.

**Same deal and private answers** — Derive five target columns (−1 to +1), drift sizes (1 or 2) and scenery. Start columns are −1, 0, +1. For every target, start and wind the server checks that target minus start minus drift fits [−4,4]. Store sealed votes, broadcast one signed wind event, replay the rudder lock tick and integer endpoints without clipping. Keep the target steering table private. Practice substitutes a labelled seeded crew. Same input from everyone changes the same weather for everyone. Start the sweep at −3 moving right. Loop in both directions without repeating the end stops. A full return cycle takes 198 ticks, inside the 240-tick steering phase.

**Biggest risk** — The rescue may make the vote cosmetic. Compare centre rates by initial prediction. If everyone simply corrects every time, increase the difference in dwell times, then kill it if voters still feel irrelevant. Never make the minority mathematically unable to win.
