# Rummy Rush: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/rummy/`. Most visible first. Positions are CSS px at 390 x 844 unless said. Written from the sheets `bun scripts/shots/signed-compare.ts rummy` made on 24 December 2026: the built side is a real round, played to its end in the app.

## Left to close
1. **Box, height on the screen.** Signed: centred on the whole screen (y 422, and y 334 at 375 x 667). Built: centred in the play area under the header, 26 px lower (28 px at 375 x 667). The shared host places it (README: "The host centres it in the play area").
2. **Box, the two ledges.** Signed "Club run, 3 cards 60" over "Diamond run, 4 cards 80". The server stores one part for both, "Combined cards", so the upper ledge shows it and the lower one is a plain brass-screwed ledge, as in the signed loss, even when a second group stands in its well. Joe, 24 December: boxes show only the parts the server stores.
3. **Box, the green plate** reads "Turn par" (the stored name), signed "Turn efficiency".
4. **Box, result line.** Signed "Out in 5 turns with two runs." and "One run and four loose cards.". Built: "Out in 5 turns." from the stored turns, without "with two runs"; the loss keeps the reveal's "3 of 7 combined". The server stores the cards combined, not the groups or their kind.
5. **Header timer.** Signed keeps the coloured ring and the game's icon through a round that ends early. Built: a red ring round a red 0 from the finish's first frame. The shared header's clock reads 0 once a run is over.
6. **First 0.4 s of a finish.** Twelve 4 px red dots spread 12 to 32 px from a point near the top centre (x 195, y 101) and fade. The app's shared effects layer draws them on the submit cue (`src/components/duel/FxLayer.tsx`).
7. **Loss, the group's light.** Settled, the built mint edge keeps a halo about 10 px wide; the signed one has drawn in to a thin line by its fifth frame.
8. **Box, the cards in the wells.** The suit marks further down each card are spaced for a full card, so the 6 shows two rows of marks above the ledge where the picture squeezes in three.
9. **Box, the score's figures** have plain bevelled strokes; the picture's have fine facets cut across each stroke.
10. **The discard pile's under-cards** show about 2 px less to the left and right than the picture's.

## Different on purpose (a note or rule beats the picture)
1. **The turn count has no dark pill** and is bold white (the brief: a pill behind a count is out of date).
2. **No suit rings and no "7 / 7" or "3 / 7"** in the finishes: no tallies in a scene, the box counts.

## Not in any signed picture, built to match
- **Eight cards in hand** (after a draw): both rows hold four, at the four-card row's spacing. A loose card just drawn stands 10 px above its row; one that joins a group sits level with it.
- **The hand's order:** groups first, one to a row, the shorter first; then the loose cards, lowest first.
- **Two groups at the clock** are both lit mint and stay in their rows; with no group, every card turns face down.
- **A refused tap:** the card shakes, or both piles light when it was their turn. No words.
- **The stock spent:** an empty slot, and the clock's finish.
- **The answer's picture** of the run keeps its layout with the signed baize, cards and gold light. Its small tags are in Archivo now; they fell back to the browser's own font before.
