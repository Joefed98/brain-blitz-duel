[Roster](../README.md#what-to-build) / Study 04

# The Vault

A visible next lock makes walking away interesting. Five 15-second vaults, three doors each. Strategy, best in a two-player room.

[375 × 667](375x667.png) · [390 × 844](390x844.png) · [Moment](moment.png) · [Full 2× sheet](sheet.png)

![The Vault play on two phones followed by the payoff](sheet.png)

## The clock

| Seconds | What happens |
|---|---|
| 0–2 | The safe face carries six numbered studs. Light two whose sum is the centre number. A line below the safe shows the second door’s target. |
| 2–5 | Tap two studs and turn the handle. Correct buys 12 loose points. A wrong committed pair jams this vault. You may still solve later vaults. |
| 5–8 | The pins you used retract. The next target is now full size. Bank 12 or find another pair from four pins. Success brings the pot to 24. Decisions are immediate, these times describe a typical run. |
| 8–12 | Two pins remain. The final lock adds a moving index. If the sum works, tap Risk for 40 as the needle crosses the notch to reach 40. The final target has been visible under the safe since the start. |
| 12–14 | Bank at any unlocked stop, even while considering the next pair. A wrong turn, missed notch or an exposed pot at 14 wipes this vault only. A third success auto-banks. |
| 14–15 | Hold the empty or sealed safe. Reveal rival deposits. Refill at 15, 30, 45 and 60. Earlier deposits stay shut. |

**What gets better with practice** — Reserve the right pair. For a first target of 10 with pins 1, 3, 4, 6, 7, 9, taking 1 and 9 spoils a future 8 made by 1 and 7. Taking 4 and 6 leaves 1 + 7 and then 3 + 9 for 12. A bad opening can still be worth banking.

**Scoring** — Each vault pays one of 0, 12, 24 or 40. Five clean triples give 200. At 24 you need better than a 60% chance to justify risking it on expected points, but trailing by 25 changes that decision. Show loose value separately from the stored score.

**Same deal and private answers** — Seed deals six unique pins and three targets from a server-only permutation witness. Enumerate disjoint pairs, require a complete path and at least one plausible dead end. Deal the same needle phase and speed. Require two reachable 24-tick windows after an ordinary solve. Replay pin IDs, bank and turn ticks at 60 Hz. No client verdict.

**Biggest risk** — A solved pair puzzle may make bank automatic. Log how often a solvable third door is declined by leaders. If never, test a narrower final window with a clearer warning. Drop the idea if it still feels like Charge & Bank with sums.
