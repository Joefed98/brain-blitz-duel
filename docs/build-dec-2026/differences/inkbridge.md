# Rainbow Bridge (`inkbridge`): differences left

Compared with `docs/design/signed-dec-2026/inkbridge/` at 390x844 and 375x667, second pass, 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/inkbridge/` (`look-*.jpg`, `finish-*.jpg`, `box-*.jpg` made by
`bun scripts/shots/signed-compare.ts inkbridge` on a played run). Drawing code: `src/lib/arcade/inkRainbow.renderer.ts`,
`src/puzzles/inkBridgeBox.tsx`. New look for `inkRev` 19 only; older rounds keep their own painter.

## Left, because the game's own shapes set it (closing any of these changes play, so a new stamp)

1. **Pot width.** The lip is where the coin is caught. Normal matches; Easy's mouth is 110 px, so its pot is wider and squat;
   Hard's and Expert's are narrower (48 and 42 px).
2. **Birds are 52 px wide, signed 63.** They are drawn exactly to the box the coin hits.
3. **Where things stand.** The spout, pot, anchors and birds are dealt, so each round lays them out differently.
4. **375x667: the course is 18 % smaller** than at 390x844. The game's sky is 730 units tall and the slot is 599 px.
5. **Bend preview.** Its depth is the game's own bend, so a short or unanchored line shows only a dash or two.
6. **"Drop again"** shows next to Release while a coin falls. It is part of the game; the signed picture shows three buttons.

## Left, because a played round differs from the picture

7. **First bow of the win** runs along the winning coin's own path, so its shape differs in every round.
8. **Second bow of the win** lands on a free anchor when one stands at least 120 px to the side of the pot. Otherwise it
   lands in the clouds, because a bow to a nearer anchor looked pinched.
9. **Loss with nothing drawn:** only the dusk, the crouch and the pot's light play. With no coin potted the pot stays dark.
10. **Desktop arena:** no signed picture.

Nothing here needs painted art or a decision, unless Joe wants a new stamp for 1 to 5.

Dropped on purpose, because a build note beats the picture or the brief asks for no words: Easy's dashed guide line, the
"LIVE" and "LINE LIMIT" words, the first-time hint, the "Too close" label (still read out by screen readers), and the
"LEVEL n!" pop-up.

## Struck on the polish pass (third pass, 24 Dec; the sheets show they match)

- ~~Round buttons: dark edge, no pale ring, reset arrow a different shape.~~ Ring, icons and their weight are the signed mockup's own drawing.
- ~~Finish ink bar as bright and bordered as in play.~~ Once the round is over it is the quiet navy trough with the ink left in it and one white par tick.
- ~~Captain Joulz about 7 % taller than signed beside the pot.~~
- ~~Performance box 5 px too high; coin sockets and rim heavier; closing line narrower; sparks bigger.~~

## Struck on the second pass (the sheets show they match)

- ~~Performance box numerals in the app's font.~~ They are now the signed serif figures, stored as cut outlines (no font
  file is loaded): Liberation Serif Bold, SIL Open Font License 1.1.
- ~~Performance box strap shows more rainbow than signed.~~
- ~~Performance box line.~~ "All 10 coins landed in the pot.", from the stored count.
- ~~Finish beats earlier or later than the signed clip.~~
- ~~Course behind the box not dimmed.~~
- ~~Header timer at 0 after a win.~~ It now holds the time left, as signed (the shared round end, 24 Dec).

Not checked here: a live room, and any phone.
