[Roster](../README.md#what-to-build) / Study 07

# Word Ferry

Send one little word across the river. It has to join the word on each bank, and the ferry never comes back. Word, for ranked after dictionary review.

[375 × 667](375x667.png) · [390 × 844](390x844.png) · [Moment](moment.png) · [Full 2× sheet](sheet.png)

![Word Ferry play on two phones followed by the payoff](sheet.png)

## The clock

| Seconds | What happens |
|---|---|
| 0–5 | The first bank reads sun, the other reads pot. Pick flower to make sunflower and flowerpot. A right sailing stamps both receipts at dispatch. |
| 5–12 | Two more crossings come into view. Drag any available cargo between banks. You may rearrange before dispatch. A cargo can belong on more than one crossing. |
| 12–20 | Dispatch all three. Any correct loads stay across. Wrong loads return to the dock with one failed dispatch recorded. No letter hints. |
| 20–40 | Next three crossings. Solve the most constrained pair first. In the first dock, snow takes ball before park, and sea takes horse before shoe. |
| 40–60 | Final three. The split changes meaning in each direction. Show both completed words for every delivered boat. |
| 60–75 | Clean up stranded cargo until the bell. A perfect last crossing lights nine windows on the harbour. Times describe pace, the next dock opens as soon as the previous one clears. |

**What gets better with practice** — Compound vocabulary helps, but scarce shared cargo makes this a matching problem. A correct local fit must be extendible to a whole assignment before it is permanently accepted.

**Scoring** — Nine deliveries finish for 150. Add 30 by 48 seconds, linearly down to zero at 75, rounded down. Clean sailing adds 20 less five per failed dispatch, floor zero. Otherwise 14 per accepted boat minus five per failed dispatch, minimum zero. A perfect 45-second log earns 200.

**Same deal and private answers** — Draw three reviewed three-row sets from a private British English compound list. Ship only banks and shuffled cargo. Enumerate complete matchings, require an accessible solution and reject ambiguous spelling. At dispatch accept a maximum jointly compatible subset of placements with top-row priority on ties. Keep the graph server-side and return accepted slots only. Use a timed perfect assignment as the deal witness.

**Biggest risk** — Rejecting a real pair feels like a dictionary error. Show the stranded other row at reveal and explicitly call it a cargo conflict. If testers still argue, accept only banks whose plausible branches all complete. Check regional vocabulary with real guests.
