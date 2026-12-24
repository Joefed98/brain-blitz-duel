# Touchdown: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/touchdown/`.

## Play screen

1. **The lander is smaller:** 45 px wide against 62 in the picture. The rule is that drawn art stays within 2 px of what
   lands and crashes, and the game's craft is 45 by 39.
2. **The pad and the ground are where the game deals them.** The picture's pad is 190 px wide in a valley. The game's are 168
   (Easy), 120 (Normal), 96 (Hard) and 84 (Expert), at five heights, with hills, rock stacks and towers beside them.
3. **The yellow zones are narrower than the picture's**, except on Easy: the paint is the game's own scoring zones.
4. **The pad's two end lamps are level with the deck.** The picture stands them on short masts, which a craft could fly through.
5. At 390x844 the lander starts lower than in the start picture: the sky above it is not part of the field the craft flies in.
6. The turn keys and the burn key stand 1 to 2 px higher than in the picture, to keep 16 px clear at the bottom.
7. At 375 wide everything over the sky is drawn 4% smaller than in the 375x667 picture.
8. Not in the final picture, drawn in the same manner: a gust (a bright packed run of the picture's wind), a landing's ring
   and sparks, and the next pad sliding in.

## In-play crash

1. The pieces are smaller than in the crash picture, in step with the smaller lander, and the sky stays violet. The picture
   turns it red.

## Win finish

1. **It is drawn in the look's pixels:** five square stars with stepped trails, then the crown of light. The older finish
   picture has soft light beams, which the notes rule out.
2. The stars go up off the last pad, so they stand left or right of the middle with it. The picture's pad is in the middle.
3. The sky stays violet and there is no "Course clear". The older win pictures under `look/full-set/` turn it gold.

## Loss finish (fuel)

1. A craft that ran dry and crashed lies in pieces where the light reaches it. The picture has it whole.
2. No red sky and no "Stranded", as above.

## Loss finish (time)

1. The craft holds where the clock stopped it, at whatever height and lean. The picture has it level over the pad.

## Performance box

1. **The result line is the reveal's own wording** ("5 of 5 pads"). The picture has "Five safe landings", "Stranded off pad" and "Time ran out on approach".
2. The figures are in Archivo. The picture has a monospaced face.
3. The columns are named Pads, Aim, Fuel and Speed as in the picture. They are the stored parts Landings, Precision, Efficiency
   and Speed.

## Every finish

1. **The header clock reads a red 0** at the end of a win, a crash or a lost ball. The pictures keep the game's icon there and
   show the 0 only when time ran out. The shared header draws it.
