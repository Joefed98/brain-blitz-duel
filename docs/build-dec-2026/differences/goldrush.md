# Gold Rush: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/goldrush/`.

## Play screen

1. **The digger, the finds and the crate are smaller.** The digger is 24 art pixels long at rest against about 46 in the
   picture; the gold nugget is 24 wide against 38. The rule is that drawn art stays within 2 px of what the game counts, and
   every one of them counts as a single cell of 22. The drill reaches out to its picture's length only while it digs, and
   only into the cell being dug.
2. **The screen shows 9 of the mine's 13 columns**, the picture's own scale, and slides sideways with the digger. At the two
   sides a strip of bedrock wall shows.
3. **When the digger is right of the middle, the gauge stands over the left-hand cells.** The picture has it over a cell
   too. It is 12 px wide.
4. **The depot stands one row higher**, on two posts, because the digger parks above the ground, not in it.
5. Rocks: a rock is brown or grey by its column. The picture mixes them freely.
6. Not in any picture, drawn in the same manner: a placed charge (its square, seconds and fuse), a blast, a rock about to
   fall, a damaged digger, and the three-second wait for a new one ("Back in 3").

## Win finish

1. The gold runs through the tunnels the player really dug, and all of them on screen are lit by the end. The picture has one
   straight shaft with three arms.
2. A win at the buzzer (150 or more banked) far from the depot has no roof on screen. The gold then comes down the shaft from
   the top of the picture.
3. The depth gauge and its words stay on. The picture has none.

## Loss finish (time)

1. The load falls as far as the shaft is open under the digger. With rock right under it, the coins pile up there.
2. The picture starts under the depot, so its shutter closes in view. Deep down the shutter is off screen.
3. The cyan light also runs along the digger's own shaft. The picture leaves that shaft dark.

## Performance box

1. **The gems carry no numbers.** The picture gives each kind of gem its value and count. The round stores neither.
   It stores "Banked" and "Trips", which stand on two tags under the gems.
2. **The result line is the reveal's own wording** ("225 banked in 1 trip"). The picture has "Last haul banked" and "Cargo lost at zero".
3. The score is in Archivo. The picture has a serif face.

## Every finish

1. **The header clock reads a red 0** at the end of a win, a crash or a lost ball. The pictures keep the game's icon there and
   show the 0 only when time ran out. The shared header draws it.
