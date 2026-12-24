# Lamplighter (`lightup`): differences from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert (the signed levels), and looked at on Normal and Hard. Sheets were
made with the session's own side-by-side tool; `scripts/shots/signed-compare.ts` had not landed when this was written.

## Play screen (`look/start-mid-play.png`)

1. **A 0 wall is ticked later than drawn.** The picture ticks every 0 from the first frame. The game ticks a 0 only once
   every open square beside it is lit or dotted (`lightUpWallTicked`, Joe's Logic review, 15 Nov 2026, and
   `logic-overhaul-2-check` asserts "a 0 opens unticked"). Kept as the game plays today; changing it needs Joe's yes.
2. The town's lit windows and the bulbs on the strings glow a touch differently (a few levels of brightness), and the
   stars fall in slightly different places: the scene is redrawn in code, as the pack holds a picture and no source.
3. Beam, wall and square edges differ by under a pixel.

## Finish (`finish/finishes.png` "New win", `finish/loss-from-final/finishes.png` LOSS)

1. Drawn on the new look: square Easy squares, the town behind, the count with no pill, ticks on met walls. The finish
   pictures still show the older tall squares, plain navy ground and pill (the look wins, as the block says).
2. The faint four-point stars at beam crossings are not drawn: they belong to the older look.
3. The reflector's petals are drawn as nine curved leaves; the picture's have a fine dark edge that is not drawn.

## Performance box (`box/performance.png`)

1. The parts and line come from the score, so names can be longer than the picture's and shrink to fit.
2. The rivets' slots are left out (under 2 px).

## On phones with a notch or a home bar

The background fades to the app's black behind the notch and the home bar, as every puzzle screen does
(`bottom-clearance-check`). The pictures have neither, and a phone without them is unchanged.
