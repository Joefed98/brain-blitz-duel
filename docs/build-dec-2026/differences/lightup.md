# Lamplighter (`lightup`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (the signed levels), and looked at on Normal and Hard. First by eye, then with
`scripts/shots/signed-compare.ts` on real deals.

## Play screen (`look/start-mid-play.png`)

1. **A 0 wall is ticked later than drawn.** The picture ticks every 0 from the first frame. The game ticks a 0 only once
   every open square beside it is lit or dotted (`lightUpWallTicked`, Joe's Logic review, 15 Nov 2026, and
   `logic-overhaul-2-check` asserts "a 0 opens unticked"). Kept as the game plays today; changing it needs Joe's yes.
2. ~~The town's lit windows and the bulbs on the strings glow a touch differently, and the stars fall in slightly different
   places.~~ Matches: stars, windows, strings and glows are measured from the picture.
3. ~~Beam, wall and square edges differ by under a pixel.~~ Matches: margins, brackets and glass are measured from the picture.

## Finish (`finish/finishes.png` "New win", `finish/loss-from-final/finishes.png` LOSS)

1. Drawn on the new look: square Easy squares, the town behind, the count with no pill, ticks on met walls. The finish
   pictures still show the older tall squares, plain navy ground and pill (the look wins, as the block says).
2. ~~The faint four-point stars at beam crossings are not drawn.~~ Drawn, at the crossings and the beams' tips.
3. ~~The reflector's petals are drawn as nine curved leaves without the picture's fine dark edge.~~ Matches: small pointed
   petals with the edge, the orange ring, and the settled lamps' wide glow. The dimmed lamps of the loss match too.

## Performance box (`box/performance.png`)

1. The parts and line come from the score, so names can be longer than the picture's and shrink to fit.
2. ~~The rivets' slots are left out.~~ Drawn. The lettering's size and weight, the lid and the glass now match as well.

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.

## With the game's own results (`docs/design/build-sheets-dec-2026/lightup/`, 24 December)

1. **The box's words are the stored ones.** Parts read "Finish", "Clean", "Speed" where the picture writes its own names, and the line is the
   answer screen's ("Solved in 2.3 s", "35 of 38 squares lit").
2. **A loss has one scored part**, so the shared host adds the time as a second ("120 s of 120"). The picture shows two scored parts.
3. In Practice the header's timer reads a red 0 through the finish, on a win too; the picture keeps the green ring. That is
   the shared Practice screen (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : ...}`), not this game.
