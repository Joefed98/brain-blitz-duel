# Summit: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/tripeaks/`. Most visible first. Positions are CSS px at 390 x 844 unless said.

## Left to close
1. **Box, label words.** Signed "28 cards cleared", "Best run 8 cards", "Stock efficiency". Built: the stored names "Cards cleared", "Longest run", "Stock par" (the box may only show what the server stores).
2. **Box, result line.** Signed "All three peaks cleared." and "One peak cleared. Stock empty.". Built: whatever `usePerformanceBox().line` carries (the reveal's own words).
3. **Box, height on the screen.** Signed: centred on the whole screen (y 422). Built: centred in the play area under the header, 26 px lower. The shared host places it.
4. **Covered cards.** The shade runs top to bottom; the picture's also falls to the right, so its right edges are up to 25 levels in 255 darker.
5. **Table cloth.** The grain is a little stronger than the picture's.

## Different on purpose (a note or rule beats the picture)
1. **Counts.** The pictures put "1 / 7" and "Run 7" in dark pills. Built: bold white on the baize, the draws 18 px under the stock instead of over its foot, the run between the waste and the park slot.
2. **Both finishes.** No "28 / 28" or "21 / 28" ring (no rings, bars or tallies in a scene). The win holds on the three lit mountains; the loss holds on the cleared peaks' mountains over the dimmed table. With no peak cleared, the waste is lit mint instead.
3. **Finish and box backgrounds** show older cards (62 px peaks, a 146 px stock, a 62 px park slot). Built with the final play screen's sizes.
4. **Mid picture, 8 and 10 in the third row** are drawn covered although every card on them has gone. Built bright: they can be played.

## Not in any signed picture, built to match
- **Parking without its button.** The older table's "Park a card" button is not in the look, so the park slot does its job: tap it and it lights gold with every card that can be parked, then tap one; or drag an open card there. The inputs sent are the same.
- **A parked card that can be played** stands out of its slot in gold (the mid picture) on Easy and Normal, which already lit playable cards. Hard and Expert keep it in the slot, as they show no such help. Easy and Normal's soft gold edge on playable cards is kept from the older table; no picture shows a moment with one.
- A peak's mountain rises as its last card goes, so the finish has only the last one to raise.
- The words the table wrote (NEXT, PARK, RUN, DISCARD, NO PLAYS LEFT) are gone from the play screen.
- **The combo word** ("CHARGED", the app's shared layer) moved from over the piles to the open baize between the peaks and the piles.
- At 375 x 667 the answer reveal shows the top three quarters of the table and scrolls, as the older table did.
