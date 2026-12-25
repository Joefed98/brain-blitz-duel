# Rummy Rush: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/rummy/`. Most visible first. Positions are CSS px at 390 x 844 unless said. Updated by the polish pass of 24 December 2026 (`claude/polish-cards-dec24`) from the sheets `bun scripts/shots/signed-compare.ts rummy` made then: the built side is a real round, played to its end in the app.

## Left to close
1. **Box, the two ledges.** Signed "Club run, 3 cards 60" over "Diamond run, 4 cards 80". The server stores one part for both, "Combined cards", so the upper ledge shows it and the lower one is a plain brass-screwed ledge, as in the signed loss, even when a second group stands in its well. Joe, 24 December: boxes show only the parts the server stores.
2. **Box, the green plate** reads "Turn par" (the stored name), signed "Turn efficiency".
3. **Box, result line.** Signed "Out in 5 turns with two runs." and "One run and four loose cards.". Built: "Out in 5 turns." from the stored turns; the loss keeps the reveal's "3 of 7 combined". The server stores the cards combined, not the groups or their kind.
4. **First 0.4 s of a finish.** Twelve 4 px red dots spread 12 to 32 px from a point near the top centre (x 195, y 101) and fade. The app's shared effects layer draws them on the submit cue (`src/components/duel/FxLayer.tsx`), for every game, so it is not this branch's to change.

## Closed by the polish pass
- **Card back:** lattice, seal, rings and bolt redrawn line for line off this game's picture, where it is largest.
- **Win:** the first group stays where it stood, then the stock and both groups open at the clip's pace, bend a little past and settle; thin gold edges, gold light on the cloth, and no black edge building up under the fanned stock.
- **Loss:** the group's edge draws in to a thin mint line, the piles dim cold instead of green, and the loose cards turn one at a time at the clip's pace.
- **Discard pile:** the under-cards show as far as the picture's.
- **Box:** cards in the wells drawn with the picture's close rows of marks and both sizes, faceted score figures with pointed heads, wood grain, dial, ledges.
- **Box, height on the screen.** Now centred on the whole screen, as signed.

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
- **A shorter screen than 375 x 667** (a browser's bar showing): the three rows of cards close up and the second hand row keeps 18 px clear of the foot; it ran off it before.
