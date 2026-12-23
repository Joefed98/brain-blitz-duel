# Round moments

Joe can pick A, B or C independently for each moment. Open a sheet at full size. Each row shows one game, with the three options side by side. Read each strip from left to right.

| Moment | 390 × 844 | 375 × 667 |
| --- | --- | --- |
| Game intro | [Nine cards](intro-390x844.png) | [Nine cards](intro-375x667.png) |
| Countdown | [Five frames per option](countdown-390x844.png) | [Five frames per option](countdown-375x667.png) |
| Time’s up | [Three frames per option](times-up-390x844.png) | [Three frames per option](times-up-375x667.png) |

## Game intro

- **A · Centre card** puts the game motif above the title and dims the board to focus attention on one instruction.
- **B · Bottom sheet** leaves the top of the arena open for a preview and puts Ready within thumb reach.
- **C · Split briefing** keeps the title and level at the top and shows a worked control example above Ready.

The previews use mid-play artwork. The figures belong to the example, and the live round starts clean. The arcade examples use Normal and the puzzle uses Easy. Ready is the only active card control, 56 px high with a 4 px ledge.

## Countdown

- **A · Centre dial** loses a third of its ring per beat, sitting above the flight path in Swerve and between clues in Shikaku.
- **B · Header lights** steps through four positions in the name and score space, leaving the whole arena visible.
- **C · Launch arrows** counts down pairs of chevrons near the controls, then lights all three pairs on Go.

Each digit lasts 1,000 ms. Go appears at 3,000 ms as play opens and clears after 120 ms. The fifth frame shows the first unobstructed view. Go adds no wait. The board stays still through 3, 2 and 1. The live header returns in full for play.

## Time’s up

- **A · Clock tab** unfolds from the empty timer track so the player can still see their last move.
- **B · Freeze** dims the stopped board and puts a clock and “Time’s up” at the centre.
- **C · Closing gate** brings two sets of arrows together near the controls to signal that input has closed.

At 0 ms the unfinished round freezes with a steady red zero. The message is in place at 120 ms and clears at 600 ms for the game’s own finish. These are proposed visual beats only. An earlier finish takes priority. No verdict or new score appears. Reduced motion uses a short crossfade with steady digits.

## Reference and size notes

- Charge & Bank uses [round 8](https://github.com/Joefed98/brain-blitz-duel/tree/3e8ea8c282ce83a93d846f1c7899e47337ba0874/docs/design/mockups-dec-2026/joulz/round-8/chargebank) and Swerve uses the [Action gallery](https://github.com/Joefed98/brain-blitz-duel/tree/b891cf6f28aaf65a0684e3d352dfb5d632a3e843/docs/design/mockups-dec-2026/claude/action/swerve). Shikaku uses the Easy rows from [round 3](https://github.com/Joefed98/brain-blitz-duel/blob/dca526b6b39813ba1f0a480f135238873e6f25ad/docs/design/mockups-dec-2026/logic/round-3/shikaku/round-3.png). Each countdown uses the matching start artwork. Intro and timeout use mid-play.
- Compared with the room audit, the player sees the game while counting down. The mockups begin once its preview is available. The [signed Hybrid A header](https://github.com/Joefed98/brain-blitz-duel/tree/35646147d4746edddb0463fdef69fc43e16c2d4f/docs/mockups/game-header-dec-2026/final) supplies the red zero. Countdown B temporarily covers the name and score. All other options retain the reference header layout.
- Both sizes use the gallery’s own board, control positions and header. Swerve’s double-resolution art displays at phone size. On the shorter phone, the Charge & Bank arrows sit in the narrower gap above the pads and the clock tab shortens with the meter. The cards narrow by 15 px. The same copy, order, type sizes and timing apply at both sizes.
- New lettering uses Archivo and the design tokens. Gold marks Ready and the player’s existing score. The reference game art retains its own colours. The menu keeps its 44 px target. The timed cues take no taps.
