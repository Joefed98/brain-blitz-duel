# Round moments · Final review

**Joe’s remaining pick is how much of the game shows through.** Start with the first frame at [390 × 844](opacity-390x844.png) or [375 × 667](opacity-375x667.png). The columns show **15%, 25% and 35% game opacity** from left to right. A higher number makes the game easier to see.

| Sheet | 390 × 844 | 375 × 667 |
| --- | --- | --- |
| Selected intro | [Three games](intro-390x844.png) | [Three games](intro-375x667.png) |
| Countdown | [Five frames per strength](countdown-390x844.png) | [Five frames per strength](countdown-375x667.png) |
| Larger final round | [Five frames per strength](last-round-390x844.png) | [Five frames per strength](last-round-375x667.png) |

## Intro

[Round 2](../round-2/README.md) B Medium keeps the full demo, goal, instructions, score line, auto-start ring and Ready. The level uses A’s unfilled mark. Chat is a bare icon. Each points part is just its icon, label and amount. The signed demo stills are Charge & Bank round 8, Swerve mid-play and Shikaku round 3 Easy.

## Countdown

C Bold keeps its three rings, dial marks, category-coloured digit and larger final round. B Medium supplies the smooth gold bolt for both the fill and the burst. The preview uses the live opening board from main at the same position as play. It fades out under the existing title to avoid a second header. A soft shadow separates the bolt, rings and number from the board.

| Beat | What the player sees |
| --- | --- |
| 3 · 1,000 ms | The frozen board is visible immediately. One ring lights and the bolt fills to a third. |
| 2 · 1,000 ms | The board stays still. Two rings light and the bolt reaches two thirds. |
| 1 · 1,000 ms | All three rings light and the bolt fills. The game still accepts no input. |
| GO! · 3,000 ms from the start of 3 | The board reaches full strength, the clock starts and input opens together. Frame four samples the burst 120 ms into play. |
| Play · 485 ms after GO | First clear sample after the GO layer leaves. Play is already running. |

The existing burst lasts 380 ms at 1.8×, or 2.6× in the final. The word settles in 110 ms and fades from 280 to 450 ms. The layer clears at 480 ms and the green edge light fades over 1,200 ms. All strengths share the same GO and play frames. At red zero the game’s own finish starts immediately.

## Size check

The smaller phone keeps every score part on one line. The demos are 291, 337 and 311 px high at 375 × 667, and 468, 514 and 488 px at 390 × 844, in sheet order. Chat and Ready retain their 52 px height. The footer ends 32 px above the bottom at both sizes. The final dial grows from 86% to 90% of screen width. The game stays in its native layout underneath, so the central bolt temporarily hides some clues or scenery.

These are still mockups rendered from the room components with local data. Input and timing describe the intended handoff. No app code changed.
