# Hover: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/hover/`.

## Play screen

1. **The saucer is smaller.** Signed about 50 px across; built 28 px (its collision circle). Arcade bounds rule: drawn
   art stays within 2 px of what collides. Same for its gold ring (28 px across).
2. **Fewer gates on screen.** Signed shows three gates about 120 px apart. The sim deals them 275 to 480 px apart, so one
   or two show at a time.
3. **The level gates' glass tubes are wider.** Signed about 20 px with a 32 px cap; built 42 px, the wall that collides.
4. **The start line stands higher.** Signed deck at y 540 (390x844); built y 475, just under the saucer, because the sim
   starts the saucer at the middle of the flight.
5. **Two thin violet lines** mark the flight's ceiling and floor (not in the picture). They are where the sim stops the
   saucer, and brighten as it nears them.
6. **The gold ring round a right pass** is cut by the screen's left edge, as the saucer flies 97 px from it.
7. **Forks, currents, the spare shield and a stall** have no signed picture. Built in the same look: violet brick with
   three gold arrows for the narrow lane and one pale arrow for the wide one, faint drifting arrows, a cyan bubble.
8. On a screen wider than a phone the course keeps a phone's view in the middle, with dimmed sky either side.

## Win finish

1. **The saucer is today's pixel saucer** (build note), so it has square blocks where the clip has a smooth, painted one.
2. The boost line is empty from the start of the climb; the clip leaves a 4 px gold stub at its left end.
3. The saucer starts from wherever it crossed the line, not always from the middle.

## Loss finish

1. Same pixel saucer.
2. The race strip stops at the distance really flown; the clip always shows it just short of the line.
3. The flash's glow is a little more violet than the clip's pink.

## Performance box

1. **Part names are the stored ones**, "Distance" and "Speed". The picture says "Race distance" and "Time bonus".
2. **The result line is the reveal's own wording** ("Across the line", "98% of the course"). The picture says "Finish line
   crossed" and "Short of the line". A long line takes two lines at 12 px.
3. The figures in the windows are Archivo with even-width digits; the picture has a narrower monospaced face.

## Every finish

1. **The header clock reads a red 0** at the end of a win, a crash or a lost ball. The pictures keep the game's icon there and
   show the 0 only when time ran out. The shared header draws it.
