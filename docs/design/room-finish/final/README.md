# Joulz results · 23 December

**Joe’s review** · One design across four comparison sheets. Open the PNGs at original size for the 390×844 and 375×667 views. Each pair puts the earlier screen on the left. The six-frame strips read across, with Evolution above the final sequence.

| Sheet | What changed |
| --- | --- |
| [01 · Round standings](01-standings.png) | Championship keeps its medals, seat colours, navy rows and gold edge. The recap becomes “15 points behind Jo” on Sol’s phone and “You lead Kit by 3” on Maya’s. A small cyan **Best** sits with the gain. The two columns use the polish labels “This round” and “Gain”. |
| [02 · Winner reveal and match finish](02-finish.png) | Evolution keeps its metal steps and continuous results table. The trophy lights first. Each player’s equipped art, avatar and colour land with their score. Personal statistics sit above the expandable rows. The four outcomes show first, second, last and joint first. |
| [03 · Head to head](03-duel.png) | Broadcast keeps the place tile, stacked rows, gain lines and six-round breakdown. Championship supplies the margin, row spacing and palette. At 520 each with three rounds left, the headline reads “All square”. Reserve “A draw” for a completed tie. |
| [04 · Leaderboards](04-boards.png) | Joulz Rating, Logic and the pinned view use the room’s rank column, navy rows, right-aligned values and gold self marker. Visible players retain their 60 px card bands. Logic keeps its category accent and first player’s card. |

The room references are [15 December’s A, B and C](../README.md). That study had no leaderboard screens. The board comparisons use the [Stage 7 card-band captures](../../../../screenshots/stage7-band/) listed in [Leaderboards](../../../leaderboards.md), dark at 390 and light at 375. The archived shots retain their original scroll edges. The earlier duel shows a lead, so the final uses a different score fixture to show the requested tie. The Evolution strip repeats the locked frame for the extra lighting beat.

## Six beats on the shared clock

The [polish timing](../polish/README.md#winner-timing) governs this close six-player match. Sixth through fourth arrive at 450 ms intervals. Steps lift at 1.35 s, bronze lands at 2.25 s and identical anonymous charges start at 3.25 s. No score-dependent fill, identity or finalist total appears early.

| Time | What Joe sees |
| --- | --- |
| 6.25 s | Both charges hold level. The first count beat stops. |
| 6.95 s | Gold lands on the last beat. The trophy goes dark for 300 ms. |
| 7.25 s | Light catches the cup for 700 ms. Keep the audio pause. |
| 7.95 s | Maya’s Galaxy card drops onto gold, compresses 6 px and settles. A single cyan burst and the winner haptic mark contact. The stored 1048 lands large and settles to the regular size. |
| 9.35 s | Kit’s Lava card and 1045 appear together. The three-point margin is now visible. |
| 10.55 s | Finished unlocks the breakdown, sharing and eligible rematch controls. |

No confetti or screen frame. For other room sizes light the cup 700 ms before the shared winner cue. Reveal joint winners simultaneously on equal steps. Skip settles only this phone. Reduced motion holds anonymous cards, then shows settled values at the cues without travel, beams or flash. Rejoining follows the shared clock.

## Behaviour carried forward

The [room behaviour](../README.md#behaviour-to-preserve) and [polish wording](../polish/README.md) apply throughout. Each example represents a stored server result. Values are illustrative. Never infer a score locally, count through invented scores or treat a pending result as zero.

- **Sequence.** Single-round results precede cumulative standings. Two players get the duel, larger rooms get the table. The last result goes straight to the shared winner scene and then the match finish. Preserve rated, knockout and series overrides, personal statistics, eligible awards and automatic highlights with Skip.
- **Order.** Use the supplied previous and current ranks. Hide movement in round one. Keep the new-leader emphasis and settle within 2.3 s, with tap to settle and Continue available. Mark all equal round highs. Total Score compares total then less cumulative answer time. Placings compares placing points, raw total then time. Label that mode, show round and cumulative points, measure gaps in points and keep raw scores separate. Explain whichever tie-break decided the order. Shared ranks skip the next ordinal.
- **Personal line.** Compare against the next higher rank, or the runner-up when first. Use the ordinal when the name would crowd the headline. On equal scores show the actual tie-break, such as “1.24 s behind Maya” and “Level on 520 points”. Format the difference from the ranking times to the millisecond, dropping trailing zeroes. A 1 ms gap reads “0.001 s”. A fully shared lead reads “Joint first”.
- **Room size and identity.** Keep the seat colour through Play again, equipped nameplate and avatar with initial or icon fallback. Names open player cards. Keep round expansion separate on each podium step and result row. From 11 seats, pin the viewer outside the visible list and remove the pin when their row returns. The three 16-seat views follow Luca. Collapse large finishes to leaders and self with See all.
- **Departure.** An inactive Finn retains 324 and gains zero. The next comparison removes a seat with status `left`. At the finish `goneAtEnd` may mark Left without moving a player. An eligible lone player can Finish now, bypassing the reveal and using the recorded forfeit outcome without changing scores.
- **Controls.** Continue marks readiness. Advance when all connected active players continue or the ten-second deadline expires. Keep chat beside Continue and retain the hidden next-game card when applicable. The pictured host can request Play again. An eligible acting lead may take over if the host is away. Others wait, with Share and chat subject to availability and Leave to Home in the menu. No automatic restart.
- **Boards.** Open around the player with five neighbours each side where available. Scroll within the list. The gap to pass includes the extra point. Keep Friends, country and Global in order, season and peak options, category picker, compact top three and full podium via Top of the board. Page by 50 to 500. Pin self offscreen and return via Back to you. Preserve privacy and deletion rules. Hidden rows retain rank and value without identity, colour or card access.
- **Fit.** Archivo and the project’s `--jz-*` palette throughout the final screens. Gold denotes action, self or first place. Names shrink to 10 px minimum or use two lines. All six names in the stress view have 24 characters. Use at least 44×44 px for actions, including the full name and chevron hit regions. Keep focus visible and announce settled movement and margin once.

Static pictures only. Both viewport sizes were checked visually. Touch, motion and accessibility behaviour remain design specifications for review.
