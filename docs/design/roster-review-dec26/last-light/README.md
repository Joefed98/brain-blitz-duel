[Roster](../README.md#what-to-build) / Study 05

# Last Light

Two fireworks vanish into a cloud. Fire each at its invisible apex. A compact Speed game for a room that likes watching a near miss.

[375 × 667](375x667.png) · [390 × 844](390x844.png) · [Moment](moment.png) · [Full 2× sheet](sheet.png)

![Last Light play on two phones followed by the payoff](sheet.png)

## The clock

| Seconds | What happens |
|---|---|
| 0–2 | A red triangular rocket climbs a rail beside a tower. Four evenly timed heights establish the slow-down. Its visible twin on the training scale demonstrates a burst at rest. |
| 2–4 | The rocket passes under a cloud. Tap the left pad when you think it stops rising. An early tap leaves a low, small bloom. |
| 4–6 | The blue rocket climbs from the opposite roof. Its speed differs. A shape on the pad matches the tail, even without colour. |
| 6–9 | Trigger the second burst. From volley two the trails overlap. The second launch can peak first. |
| 9–12 | Clouds clear, restoring both arcs. Tick marks show how far each trigger fell before or after the apex. TV superimposes everybody’s blooms at their actual heights. |
| 12–14 | The closest pair hangs over the skyline. Five volleys begin at 0, 14, 28, 42 and 56. Finish at 70. |

**What gets better with practice** — Extrapolate deceleration, then divide attention. A higher rocket need not take longer to peak. The best player can keep two different intervals alive without counting aloud.

**Scoring** — Ten rockets worth 20 each. With absolute error e in simulation ticks, award max(0, 20 − ceil(max(0,e − 6) / 2)). Six ticks either side is full, 26 away earns ten. One tap per rocket, blanks zero. Five perfect pairs make 200.

**Same deal and private answers** — Select integer launch ticks, starting velocities and constant gravity from the room seed. Simulate at 60 Hz, precompute the earliest highest tick privately and send the visible trajectory samples through cloud entry only. No hidden sprite to inspect. Reject timings with less than a second visible or overlapping perfect windows closer than 24 ticks. Replay pad edges against the stored schedule. No network arrival-time scoring.

**Biggest risk** — Device latency may decide the winner. Test the same recorded gesture on slow and fast displays and compare signed error. If offsets consume the six-tick grace, widen the plateau or keep it out of ranked. Use still expanding outlines instead of flash effects.
