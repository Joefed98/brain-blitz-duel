# Ascend (`numhunt`): differences from the signed pictures

Compared by eye at 390x844 and 375x667 against `docs/design/signed-dec-2026/numhunt/` and on
`scripts/shots/signed-compare.ts`'s sheets (`docs/design/build-sheets-dec-2026/numhunt/`). Second pass, 24 Dec 2026. The sheets
can catch the box the moment it is ready, with the flag still going up. Most visible first.

## Left, each with who decides

1. **Performance box, loss parts (Joe, 24 Dec: only what the server stores).** Picture: "Numbers found" and "Early taps". Built: "Numbers found" and "Time" ("60 s of
   60"). The rounds dealt today store one figure for an unfinished round, so the shared box adds the time; no early-tap points
   exist.
2. **Coin places.** Every coin is within 2 px of the picture (Normal, both sizes).
3. **Easy and Hard** have no numbers to match: Easy's picture has no dial or arrow and neither has the build; Hard has no
   picture and takes Normal's look with 64 px coins (52 px at 375x667).

## Closed on the second pass (the sheet shows them matching)

- The box's result line is in the picture's own words, from stored figures only (`roundEnd.line`): "All 24 numbers
  in order" / "12 of 24 numbers found".
- The box's cyan flag stands over the score, half up while it counts and all the way up once it settles, with the glint at its
  tip. It was missing from the sheets before.
- Loss: the hard-edged lighter strip stays behind the dial while the field under it dims.
- Win: the glow greys the last coin's numeral, and the rays open in the picture's four broad beams.
- The box stands 3 px lower, as in the picture.

## Polish review, 24 December

- The field now reserves at least 16 px below the last coin. At 375×667 this raises the lower limit by just over 5 px. The coin and its button stay concentric. The server still reads the same number.
- Brighter bevels, a cool edge under the gold face and heavier numbers bring the coins and the score stones closer to the references. The flag now climbs in two steps during the count and stands fully raised at ready. Reduced effects skip the decorative motion.
- Both finishes retain the real last coin and the actual remaining coins. The signed normal deal, tap sequence and capture phase differ from the live captures. The loss box still uses Time as described above. No Hard reference was supplied.
- The 375×667 Expert capture has a regular five-column arrangement. The signed example is scattered and already partly solved. The actual deal controls the arrangement and tapped coins.
