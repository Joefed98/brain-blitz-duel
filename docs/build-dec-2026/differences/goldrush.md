# Gold Rush: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/goldrush/`.

An item struck through was fixed on 24 December and its sheet now matches, or was settled by Joe's decision of that day. Each
open item ends with why it is open.

## Play screen

1. **The digger, the finds and the crate are smaller.** The digger is 24 art pixels long at rest against about 46 in the
   picture; the gold nugget is 24 wide against 38. Each counts as one cell of 22 in the game, and an art pixel is about 2 px on
   the screen, so one over on each side is all the 2 px bounds rule allows. The drill reaches out to its picture's length as it digs.
   *The 2 px bounds rule.*
2. ~~Rocks were brown or grey by column.~~ They are mixed freely, as signed, and a falling rock keeps its look.
3. ~~The sheets showed a digger with nothing aboard.~~ They show the signed moment: driving sideways into a find, the load over it.
4. **The screen shows 9 of the mine's 13 columns**, the picture's own scale, and slides sideways with the digger; at the two
   sides a strip of bedrock wall shows. *The game's mine is wider than the picture's.*
5. **The depot stands one row higher**, on two posts. *The game parks the digger above the ground.*
6. Not in any picture, drawn in the same manner: a placed charge, a blast, a rock about to fall, a damaged digger, and the
   three-second wait for a new one ("Back in 3").

## Win finish

1. ~~The depth gauge and its words stayed on.~~ They go as the round ends, as signed.
2. The gold runs through the tunnels the player really dug. The picture has one straight shaft with three arms. *What was really
   played.*
3. A win at the buzzer (150 or more banked) far from the depot has no roof on screen; the gold comes down the shaft from the top.

## Loss finish (time)

1. ~~The cyan light ran along the digger's own shaft.~~ The shaft stays dark, with the picture's short dashes ahead of the coins.
2. ~~The depth gauge and its words stayed on.~~ They go, as in the win.
3. ~~The depot went dark behind its shutter.~~ Its roof lamp stays lit, as signed.
4. The load falls as far as the shaft is open under the digger. With rock under it, the coins pile up there. *What was really played.*
5. The picture starts under the depot, so its shutter closes in view. Deep down the shutter is off screen. *What was really played.*

## Performance box

1. ~~The gems carry no numbers.~~ Settled 24 December: the box shows only the parts the server stores. "Banked" and "Trips"
   stand on two tags under the gems.
2. ~~The result line is the reveal's own wording.~~ "Last haul banked" and "Cargo lost at zero", as signed, whenever the stored
   load says so. A win with cargo still aboard, or a loss with none, keeps the reveal's line ("225 banked in 1 trip").
3. **The score is in Archivo.** The picture has a serif face. *The one-font rule.*

## Every finish

1. ~~The header clock read a red 0 at the end of every round.~~ It holds the time left when play ended (the game's icon until the last ten seconds), and shows 0 only when time ran out, as signed.

## Polish pass at both sizes

- The lamp is softer at the drill tip. The finds cast a wider coloured glow with less white clipping. The win tunnels keep a thicker gold core as they settle. A cyan-white glint leads the lost load down an open shaft, except under Reduce Motion or Battery saver.
- Recut the four cart stones and added angled lamp reflections. Separated the two stored tags and lightened the score weight. Archivo stays in place of the serif figures. No per-gem scores are available.
- The mine, stratum, depth, cargo, path, roof visibility and fall distance depend on the deal and play. Collision limits still bound the digger, finds and crate.
