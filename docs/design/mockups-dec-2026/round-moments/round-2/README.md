# Round 2 · Keep the live screens

Read left to right across **Today**, **A · Light**, **B · Medium** and **C · Bold**. Pick the intro and countdown independently. Open the full PNG to inspect the text and the rings.

| Moment | 390 × 844 | 375 × 667 |
| --- | --- | --- |
| Full intro | [Compare the three games](intro-390x844.png) | [Compare the three games](intro-375x667.png) |
| Countdown | [Five frames per column](countdown-390x844.png) | [Five frames per column](countdown-375x667.png) |

**At expiry, the red zero goes straight into the game’s own finish.** No shared card or extra hold. The [first review](../README.md) stays available for history only.

## Intro

Today shows the actual room intro on [main at 73e2e2b](https://github.com/Joefed98/brain-blitz-duel/tree/73e2e2bc2611570fd50b2d891ea9b00c65047651/src/components/duel) using the app’s built-in example while no saved recording is supplied. [Today with the same signed demos](demo-baseline.png) isolates the change of artwork at both sizes.

All three proposals keep the live order, copy and controls. The demo gets the largest area, followed by the goal, how to play, points, time and score breakdown. Chat, the auto-start ring, Ready and the ready count stay together at the foot. The room has two players, with neither ready. The 30-second wait shows 26 seconds remaining.

- **A · Light** gives the name more weight, balances the goal across lines and separates the score chips from the background.
- **B · Medium** adds a category-coloured light behind the demo, a raised level badge and a metal Ready face. The light rises as the demo appears.
- **C · Bold** carries the demo light along circuit traces on both sides, with a wider title and a sharper cut of light across Ready.

The demo images are stills from [Charge & Bank round 8](https://github.com/Joefed98/brain-blitz-duel/tree/3e8ea8c282ce83a93d846f1c7899e47337ba0874/docs/design/mockups-dec-2026/joulz/round-8/chargebank), [Swerve](https://github.com/Joefed98/brain-blitz-duel/tree/b891cf6f28aaf65a0684e3d352dfb5d632a3e843/docs/design/mockups-dec-2026/claude/action/swerve) and [Shikaku round 3](https://github.com/Joefed98/brain-blitz-duel/blob/dca526b6b39813ba1f0a480f135238873e6f25ad/docs/design/mockups-dec-2026/logic/round-3/shikaku/round-3.png). The arcade demos show the arena below the header. Shikaku shows the board. Each uses the matching phone layout. In play the demo would loop as today.

## Countdown

Today uses [CountdownCharge with full effects](https://github.com/Joefed98/brain-blitz-duel/tree/73e2e2bc2611570fd50b2d891ea9b00c65047651/src/components/moments). The audit still shows the plain digit. All columns keep the game header above the bolt, three rings, and the number below. The live game appears at GO! The last row repeats Swerve in round 6 of 6 so the larger C treatment can be compared with today’s final.

- **A · Light** gives the digit a little more space and deepens the light under the existing bolt.
- **B · Medium** moves a bright edge up with each third of the gold fill and lights the corresponding metal ring.
- **C · Bold** cuts facets into the bolt and lights a marker on each ring. The final round enlarges the dial and carries the facets into the bigger burst.

| Shared clock | What appears |
| --- | --- |
| 0–1,000 ms | 3 · One third charged, outer ring lit |
| 1,000–2,000 ms | 2 · Two thirds charged, second ring lit |
| 2,000–3,000 ms | 1 · Full charge, all three rings lit |
| 3,000 ms | Play starts immediately. GO! takes the digit’s place. Frame four samples the burst 120 ms into play. |
| 3,485 ms | First sample after the GO layer clears. The game has already been running for 485 ms. |

The bolt bursts over 380 ms at the existing 1.8× scale, or 2.6× in the final. GO! settles in 110 ms, fades from 280 to 450 ms and leaves the DOM at 480 ms. The existing green edge light fades over 1,200 ms. No new timing or input gate. The last two frames show main’s live game rendering, distinct from the signed demo artwork above.

## Size review

At 375 × 667 the demo loses 177 px of available height compared with 390 × 844. The A demos measure 303, 349 and 323 px high respectively on the smaller phone. B and C reserve 6 px above and below for light. The score chips fit one row, the footer ends 32 px above the bottom and Ready stays 52 px high at both sizes. The final C dial measures 90% of screen width, leaving room for its heavier outer ring. All new lettering uses Archivo. These are browser renders of the room components with local fixture data. No device testing or changes to the app.
