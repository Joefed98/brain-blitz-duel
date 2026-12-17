# Joulz · Final polish

[Round 1](../README.md) · [Round 2](../round-2/README.md) · [Winner timing](#winner-timing)

**Keep the approved hybrid, versus and Championship layouts.** Sol’s first question after moving up two places is how close third is. The answer sits beside fourth place. The news strip carries the lead and round best.

![Round 2 and final polish. Sol is 39 points behind Jo. Maya leads Kit by four.](compare/hybrid-390.png)

## Affected screens

Each comparison shows Round 2 on the left. Open a single screen for a full-size phone view.

| State | Side by side | Revised screen |
|---|---|---|
| Fourth · Total Score | [390 × 844](compare/hybrid-390.png) · [375 × 667](compare/hybrid-375.png) | [390 × 844](hybrid-390.png) · [375 × 667](hybrid-375.png) |
| Fifth · Placings | [390 × 844](compare/placings-390.png) · [375 × 667](compare/placings-375.png) | [390 × 844](placings-390.png) · [375 × 667](placings-375.png) |
| Long names | [390 × 844](compare/names-390.png) · [375 × 667](compare/names-375.png) | [390 × 844](names-390.png) · [375 × 667](names-375.png) |
| One round left | [390 × 844](compare/close-390.png) · [375 × 667](compare/close-375.png) | [390 × 844](close-390.png) · [375 × 667](close-375.png) |
| Level scores · time separates the leaders | [390 × 844](compare/time-390.png) · [375 × 667](compare/time-375.png) | [390 × 844](time-390.png) · [375 × 667](time-375.png) |
| Head to head · three rounds left | [390 × 844](compare/duel-draw-390.png) · [375 × 667](compare/duel-draw-375.png) | [390 × 844](duel-draw-390.png) · [375 × 667](duel-draw-375.png) |
| Time tie-break · Kit finishes second | [390 × 844](compare/final-time-390.png) · [375 × 667](compare/final-time-375.png) | [390 × 844](final-time-390.png) · [375 × 667](final-time-375.png) |
| Time tie-break · Maya wins | [390 × 844](compare/final-winner-390.png) · [375 × 667](compare/final-winner-375.png) | [390 × 844](final-winner-390.png) · [375 × 667](final-winner-375.png) |

**Standings.** Read place, movement and distance to the next player together. “This round” and “Gain” replace the technical bar label. Sol’s 110 out of 200 fills 55% of the line. In Placings, five of ten points fills half. The written gain stays visible alongside the coloured line. Long names use two lines and take priority over repeating the personal gain. Keep the existing new-leader emphasis as the cards settle, then rest on the named margin.

**Head to head.** At 520 each with three rounds left, use “All square”. Keep “A draw” for a [completed match](../round-2/end-draw-375.png) level on all ranking criteria.

![Round 2 and the revised tie-break from Kit’s phone, including both answer times](compare/final-time-375.png)

**Final results.** Both players have 1048. Maya used 184,620 ms and Kit used 185,860 ms. The difference is 1,240 ms, so both phones explain the result as **1.24 s**. The winner comparison starts from Round 2’s ordinary win. The new winner and runner-up frames show the same tied-score match from opposite seats.

These are illustrative times. For an actual result, subtract the two cumulative time values used by [ranking](../../../../src/lib/duel/ranking.ts) before formatting. Use [the room’s answer-time calculation](../../../../src/lib/duel/scoring.ts), including its historical rules. Show seconds to millisecond precision as needed, dropping trailing zeroes. A 1 ms decision must remain visible as 0.001 s. Apply the time explanation only if all higher-priority values tie, including placing points where applicable. Equal time as well means a shared place. Keep expandable podium rounds, personal statistics, awards, replay, chat, sharing and host-dependent rematch behaviour as in [Round 2](../round-2/README.md#final-results).

## Winner timing

![At the same 7.25-second instant, the old scene is dark and the revised scene has illuminated the trophy](compare/trophy-375.png)

**Give the illuminated trophy 700 ms.** Bring the light up at 7.25 s instead of 7.88 s. Take the extra 630 ms from the preceding dark hold. Keep the winner at 7.95 s and the room finish at 10.55 s. The comparison uses the original artwork at the same instant in each timeline. The change is when the light appears.

| Six-player close finish | Round 2 | Final polish |
|---|---|---|
| Anonymous finalists and charge | Through 6.95 s | Through 6.95 s |
| Dark hold | 6.95–7.88 s | 6.95–7.25 s |
| Illuminated trophy | 7.88–7.95 s | **7.25–7.95 s** |
| Winner, then runner-up | 7.95 s and 9.35 s | Unchanged |
| Finished phase | 10.55 s | Unchanged |

![The shorter hold, illuminated trophy, announcement and second place](compare/timing-390.png)

| Storyboard | Full-size sheets |
|---|---|
| Same instant in both versions | [390 × 844](compare/trophy-390.png) · [375 × 667](compare/trophy-375.png) |
| Revised sequence | [390 × 844](compare/timing-390.png) · [375 × 667](compare/timing-375.png) |

For every room size, light the trophy 700 ms before the existing [winner cue](../../../../src/lib/fx/showTimings.ts). Keep the audio pause. Reserve the burst, identifying light and winner haptic for the announcement. Until then both finalists have neutral placeholders, with no names, totals, player colours or score-dependent fill. Preserve the simultaneous joint reveal. [Tap to skip](../round-2/show-skip-375.png) still settles this phone without advancing the shared clock. Reduced motion keeps the [anonymous still](../round-2/show-still-375.png), then reveals the [settled result](../round-2/show-calm-375.png) at the existing cues without beams, travel or a flash.

**Scope.** Static mockups and proposed presentation timings only. Answer reveal frames in earlier journeys are placeholders owned by [#745](https://github.com/Joefed98/brain-blitz-duel/pull/745) pending sign-off. This pass leaves them untouched.
