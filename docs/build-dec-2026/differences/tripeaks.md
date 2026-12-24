# Summit: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/tripeaks/`. Most visible first. Positions are CSS px at 390 x 844 unless said. Written from the sheets `bun scripts/shots/signed-compare.ts tripeaks` made on 24 December 2026: the built side is a real round, played to its end in the app.

## Left to close
1. **Box, height on the screen.** Signed: centred on the whole screen (y 422, and y 334 at 375 x 667). Built: centred in the play area under the header, 26 px lower (28 px at 375 x 667). The shared host places it (README: "The host centres it in the play area").
2. **Box, label words.** Signed "28 cards cleared", "Best run 8 cards", "Stock efficiency". Built: the stored names "Cards cleared", "Longest run" and "Stock par", the last on one line. Joe, 24 December: boxes show only the parts the server stores.
3. **Box, result line.** Signed "All three peaks cleared." and "One peak cleared. Stock empty.". Built: the same words, from the stored peaks and stock. "Stock empty." is left off while the stock still has cards, as in the clock's sheet ("One peak cleared.").
4. **The shared combo layer over a finish.** When the last card lands on a long run, the app's own combo word ("CHARGED", "LIGHTNING") and its cyan light round the screen's edge are still fading for up to 1.5 s of the win (faint at the edges of the 390 x 844 half-way frame). `src/components/fx/ComboCharge.tsx`; no signed picture has either. Mid-play on Easy at 390 x 844 shows the light at full strength.
5. **Header timer.** Signed keeps the coloured ring and the game's icon through a round that ends early. Built: a red ring round a red 0 from the finish's first frame. The shared header's clock reads 0 once a run is over.
6. **First 0.4 s of a finish.** Twelve 4 px red dots spread 12 to 32 px from a point near the top centre (x 195, y 101) and fade. The app's shared effects layer draws them on the submit cue (`src/components/duel/FxLayer.tsx`).
7. **Win, half way.** The signed second frame flares all three peak stars to about 50 px with wide light behind them. Built: the first two peaks were lit when they were cleared, so only the last one flares.
8. **Covered cards.** The shade runs top to bottom; the picture's also falls to the right, so its right edges are up to 25 levels in 255 darker.
9. **Table cloth.** The grain is a little stronger than the picture's.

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
