# Pull! (`clayshoot`): differences from the signed pictures

Compared by eye at 390x844 and 375x667 against `docs/design/signed-dec-2026/clayshoot/` and on
`scripts/shots/signed-compare.ts`'s sheets (`docs/design/build-sheets-dec-2026/clayshoot/`; `body-before-after.jpg` there sets
clayRev 14 and 15 beside the picture). Second pass, 24 Dec 2026. Clays, gull and marks stand where the run has them. Most visible
first.

## Left, each with who decides

1. **Clay size, partly closed (Joe).** Picture: 104, 82 and 62 px across at 390x844. Built on clayRev 15: every clay 74 px (65
   before), 61 px at 375x667 (54). It is the largest that leaves the game playing the same: each further pixel on the radius is
   worth about 2 points of 200 to a weaker player. The picture's three sizes show depth, which the flat game doesn't have.
2. **Header, during the finish and the box (settled: the brief keeps the shared header as built).** The pictures leave the running score out; the shared header keeps it.
3. **Finishes, the shells.** The picture shows both spent on a win and one left on a loss. Built: what the gun really held.
4. **Performance box, pips.** The picture has 25. Built: one for each clay the level dealt.
5. **The gun is a little higher at the foot,** by the 24 Dec rule that nothing a player needs to see sits in the last 16 px: its
   reload chevrons ended 12 px up (9 px at 375x667). The breech still runs to the edge.
6. **Normal and Hard** have no picture and take the same look. Two or three clays from one side stack their marks upward, 38 px
   apart, as in Expert's picture for one a side.

## Closed on the second pass (the sheet shows them matching)

- The range is Codex's painting (`public/pull/range.webp`); the lit windows, marks, clays and gull sit right on it. The painting is
  brighter than the signed range, so a soft wash in code (`RANGE_WASH`) brings its sky and lawn to the picture's colours.
- The box's result line is in the picture's own words, from stored figures only (`roundEnd.line`): "25 of 25 clays
  broken" on a win (its own count when some got past), "18 hits, 7 clays flew past" on a loss. A run cut short before every clay
  has flown says "2 of 25 clays broken".
- The gull is 89 px across at 390x844, the picture's own size (37 before), and redrawn from the picture: the dark wing tip, the
  far wing, the white head and the forked tail, with a clean down-beat.
- The gun's steel has the picture's fine grain.
- One launch mark stays at the left edge through both finishes.
- Win: the four pieces have the picture's long curl and notch, and the peak has its few dark rays before the light ones open.
- Loss: the dusk on the grass is as brown and blue as the picture's.

Off the screen because the picture has no words on the range (still there for a screen reader): "Clays n/25", the row of pips,
"Accuracy n/20", "n of 2", "Reloading", "Next 2: left, right". The picture has no reload state: built as the barrels tipping
open, two shells sliding in and the gun closing over the 0.6 s the reload already takes. With both shells spent the chevrons bob.

## Polish review, 24 December

- The range wash now fades across the treetops and trap houses. The red walls, white frames and dark windows stay distinct. The clay has a less glossy dome, deeper orange edge and stronger ridges at its existing size.
- On win and timeout the finish supplies the flight. The live target canvas no longer leaves a frozen gull under the sunset. Timeout uses less haze across the traps and the left lamp is centred over its window.
- The board has heavier numbers and labels, thicker lit rings and two-tone pips. Reduced motion and Battery saver stop the decorative gun and scoreboard animations.
- The signed After artwork uses different vegetation, fence detail and grass texture from the supplied range painting. These details still differ. Clay widths, live shells, pip counts, shared header, gun clearance and the absence of Normal and Hard references remain as listed above.
- The comparison captured real flights by waiting for orange on the play canvas. The finish captures needed a longer lead to pause the browser clock. These adjustments were confined to temporary capture scripts.
