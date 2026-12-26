[Roster](../README.md#what-to-build) / Study 08

# Sounding

Find a wreck from intersecting sonar returns. The interesting move is where you listen next. Logic, strongest as a quiet Daily.

[375 × 667](375x667.png) · [390 × 844](390x844.png) · [Moment](moment.png) · [Full 2× sheet](sheet.png)

![Sounding play on two phones followed by the payoff](sheet.png)

## The clock

| Seconds | What happens |
|---|---|
| 0–4 | A buoy pings a six-by-six sea. The number is distance in horizontal plus vertical squares. Its diamond wave shows every possible site. |
| 4–10 | Move a second buoy to any square and tap Ping. A new diamond appears. Keep both rings visible. Multiple candidates can remain. |
| 10–18 | Tap a candidate and press Dive. A hit raises the brass wreck. A miss costs a sounding and shows the distance from the dive site. A direct ping of zero still needs Dive. |
| 18–36 | Second chart. A lighthouse on a different edge gives the free opening reading. Try to put all remaining candidates at different distances. |
| 36–55 | Third chart starts inland among reefs. Reefs exclude sites but never bend a sonar reading. |
| 55–75 | Final chart. A line of symmetric candidates makes the obvious centre ping useless. Pull the wreck up and hold its wake. Earlier solves advance immediately. |

**What gets better with practice** — Choose a measurement that splits the remaining sites. Parallel lines produce pretty echoes and almost no information. A strong player can see that before committing. In the sheet, columns and rows start at one. From (2,3) the reading is three and from (5,5) it is two. The dive at (4,4) is a calculated gamble. Both (3,5) and (5,3) still fit.

**Scoring** — Four wrecks give 150. Add 30 by 50 seconds falling linearly to zero at 75, rounded down. Add 20 minus four per paid reading over the combined chart allowance, floor zero. Missed dives count as readings. Partial is 30 per raised wreck. Blank zero.

**Same deal and private answers** — Seed four reef masks, first buoy positions and hidden sites on the server. Enumerate candidate buckets for each possible next ping and store a worst-case decision tree. Use its minimum guaranteed extra depth per chart as allowance, capped at three by rejecting harder deals. Replay requests in order, answer with distance only until a successful dive. Verify a perfect timed path without lucky guesses.

**Biggest risk** — Server waits could dominate the clock. Measure three sequential ping responses under mobile jitter. If a player waits longer for the answer than for their decision, batch two buoy drops per request or reserve it for Daily.
