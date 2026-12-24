# Ascend (`numhunt`): differences from the signed pictures

Compared by eye at 390x844 and 375x667 against `docs/design/signed-dec-2026/numhunt/` and on
`scripts/shots/signed-compare.ts`'s sheets (`docs/design/build-sheets-dec-2026/numhunt/`). The Normal board was the same deal as the picture. Most visible first.

1. **Performance box, result line.** Picture: "All 24 numbers in order" / "21 of 24 numbers found". Built: the shared stored
   line (`usePerformanceBox().line`), as the build guide asks. Where: the third stone, both outcomes.
2. **Performance box, loss parts.** Picture: "Numbers found" and "Early taps". Built: "Numbers found" and "Time" ("60 s of 60"). The
   rounds dealt today store one figure for an unfinished round, so the shared box adds the time; no early-tap points exist.
3. **Loss, top of the field.** The picture has a hard-edged lighter strip behind the dial, 83 px deep. Built: the whole field
   dims evenly.
4. **Win, last coin's numeral.** The picture's glow greys the numeral on the last coin at the peak. Built: it stays dark, so
   it can be read.
5. **Coin places.** Every coin is within 2 px of the picture (Normal, both sizes).
6. **Rays.** The picture's rays run a degree or two differently towards the top right.
7. **Performance box, height on the screen.** 3 px higher than the picture at 390x844, from the shared box's plain
   centre in the play area.
8. **Easy and Hard** have no numbers to match: Easy's picture has no dial or arrow and neither has the build; Hard has no
   picture and takes Normal's look with 64 px coins (52 px at 375x667).
