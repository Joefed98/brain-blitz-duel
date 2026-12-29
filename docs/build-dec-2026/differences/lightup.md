# Lamplighter (`lightup`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (the signed levels), and looked at on Normal and Hard. First by eye, then with
`scripts/shots/signed-compare.ts` on real deals. Gone over again on 25 December 2026 (the polish pass): before, after and signed
side by side in `docs/design/build-sheets-dec-2026/lightup/polish-before-after.jpg`.

## Play screen (`look/start-mid-play.png`)

1. **A 0 wall is ticked later than drawn.** Not a difference to close (Joe): the game ticks a 0 once every open square beside
   it is lit or dotted, as it plays today.
2. ~~Beams show a seam at each square's middle, and their soft edge runs past the last square's glass.~~ Closed in the polish
   pass: a beam through a square is one piece, and it stops with the square.
3. ~~The town, the strings of bulbs, the stars, the walls, brackets and glass.~~ Match: measured from the picture.

## Finish (`finish/finishes.png` "New win", `finish/loss-from-final/finishes.png` LOSS)

1. Drawn on the new look: square Easy squares, the town behind, the count with no pill, ticks on met walls. The finish
   pictures still show the older tall squares, plain navy ground and pill (the look wins, as the block says).
2. **The lamps rise 0.3 of a square, the picture's about 0.5.** The picture's tall Easy squares give a lamp room to jump; in the
   signed square ones that jump covered the number of the wall above, so it is held inside the lamp's own square.
3. ~~On a win the beams were wider and flatter than the picture's, ran past the board, and the crossings had no glint.~~ Closed:
   cream core, gold body and thin halo, sampled from the picture; stopped at the last lit square; glints at the crossings.
4. ~~On a loss the lamps were flat coins, the beams went out with the squares, and the warm glow greyed the wall numbers.~~
   Closed: bright lamps with a soft rim and a star, the beams still seen in the dark, the numbers white.
5. ~~The brackets vanished as the finish began.~~ Closed: they stay, on a win and a loss.

## Performance box (`box/performance.png`)

1. The parts and line come from the score, so names can be longer than the picture's and shrink to fit.
2. ~~The lantern opened and its words came at 1.0 s, after the score had finished counting.~~ Closed: it opens by 0.35 s, so
   the count is seen. The rivets, lid, glass and lettering match.

## With the game's own results (`docs/design/build-sheets-dec-2026/lightup/`, 24 December)

1. Settled by Joe, 24 December: the parts keep their stored names, and a loss keeps its one scored part with the time.
2. The line is the signed one on a win ("12 lamps, 38 squares"), from the stored figures. On a loss the squares still dark are
   not stored, so the line is the answer screen's ("35 of 38 squares lit").
3. In Practice the header's timer reads a red 0 through a loss; the picture keeps the green ring. That is the shared Practice
   screen (`src/routes/practice.tsx`), not this game.

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.
