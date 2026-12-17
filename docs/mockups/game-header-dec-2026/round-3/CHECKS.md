# Check review · Hybrid A

**[Signed direction · Hybrid A with red countdown](../final/README.md)** · [Proposed check replacements](../final/CHECKS.md)

Earlier recommendations below are historical. The animated comparison’s red Option B supersedes the white and gold stills. Settings and check changes remain open.

[Gallery](README.md) · [Implementation plan](PLAN.md)

**No check changes are approved or included.** This is a source audit of the current main revision `546142874`, the foundations head `f2d73cc27` and the relevant Pattern variant. These are expected impacts, not results from running a hypothetical build.

Each appendix groups verbatim lines by file, revision and purpose. The links jump to the exact source ranges. Blocks include their inputs, selectors and neighbouring setup where needed to interpret the assertions. The original wording, including historical comments, is preserved. The PR does not apply any patch to those files.

| Appendix | What to review |
| --- | --- |
| [Clock, preferences and accessibility](clock-checks.md) | Visible digits, pulse, colour steps, device storage, overrides, spoken labels, sound and reduced motion |
| [Header, score and playable area](frame-checks.md) | Motif, label, width, menu, score, safe areas, arena, desktop and world geometry |
| [Race, privacy and Overcharge](room-checks.md) | Ties, feed, final visibility, frozen dots, pings, bonus messaging and overlays |
| [Puzzle branch differences](branch-checks.md) | Main and #729 status figures, board placement, finishes and Pattern’s additional finish case |

## Decisions that need review before code

| Source in scripts | Why the current expectation matters |
| --- | --- |
| `frame-timer-check.tsx` L81–145 | L110 forbids text in every look and place, including 9 and 0. A hidden-from-AT digit is still text. Keep the exact label, five steps and boundaries. Review the gold prohibition for B, the old selectors if retiring looks, and pulse tests if motion changes. |
| `game-controls-check.ts` L91–108 | The list, Bar default, persistence, invalid choice, override, ten-second constant and legacy formatter are pinned. Changing only the default leaves saved choices active. |
| `header-line-check.tsx` L33–85 and `game-motifs-check.tsx` L197–216 | The old category line, 16 px motif, muted 13 px name, timer sizes, free-width formula and exact component markup are pinned. L214 of the motif check caps literal placement sizes at 20 px. |
| `safe-area-screens-check.tsx` L545–573 and `arcade-play-check.ts` L676–692 | The left ring conflicts with the centre test and the old left-cell clearance assumption. Preserve the 52 px origin, full text, controls and playable bounds. |
| `desktop-geometry-check.tsx` L210–239 and L297–314 | The non-Bar path expects seconds at least 15 px. The probe queries descendants of a timer for some attributes on the timer itself. Verify what it observes before interpreting a result. |
| `header-overcharge-check.tsx` L32–192 and `strip-fit-check.ts` L160–185 | These expect bonus copy in the header, a hidden held strip, a return glide or the old Final round text. The world-bounds and private-dot assertions remain essential. |
| `score-bug-check.tsx` L153–194 | The score line, personal-best tick, bonus glow, subscription and category rule are inspected separately. Clearing the message alone would leave the header reacting to the bonus. |
| `race-strip-check.tsx` L48–81 and L112–130 | Preserve true progress, ordering, layer priority and final masking. Display offsets, the 22 px row, tied accessible text and transform rules need review. |
| `app-moments-check.tsx` L203–206 on main, L205–208 on #729, `room-extras-check.ts` L139–158 and `presentation-geometry-check.tsx` L279–299 | Pings currently hide siblings and explicitly protect the bar. Removing the bar can make the exclusion test empty. Keep the ring out of the hidden group. The generic 60 px grid belongs to other surfaces. |

All other quoted guards are regression coverage or conditional dependencies. An assertion that still applies should continue to pass. Retain checks on time, privacy, scoring, submissions, replay, arena bounds and reduced motion. No assertion should be bypassed by leaving invisible dummy elements or unused styles behind.
