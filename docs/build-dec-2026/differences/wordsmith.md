# Nucleus (wordsmith): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordsmith/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. ~~Struck~~ lines were put right on 24 December and the sheets show them matching.
The rest are open only for the reason named. None needs painted art.

## Play
1. Discs round the ring are the code's counts (8 or 9), where the pictures draw 7 at Easy and 10 at Expert. The discs are sized by
   the same rule, so a ring of 7 would measure the picture's 94 px and a ring of 10 its 81. **Deal**.
2. ~~The middle letter's rim turned blue when used.~~ It stays plain; the picked discs have the picture's thin blue ring.
3. "Banked", "Letter out" and each refusal show in the word pill for a moment. **A state the picture does not show**: without it a
   refused word would vanish with no reason given.
4. Tapping the count opens the list of banked words. **A state the picture does not show**.
5. When no word is left to play, Clear becomes Bank (the code's own rule). **Needed control**.
6. ~~Nothing on the play screen said whether the one refill was still to come.~~ A single bead stands beside the count and empties
   once the refill is used, with no words. The signed picture has no such mark. **Decided** (Joe, 24 December).

## Win
7. ~~Every disc turns gold, the spent ones too.~~ Not a difference: every disc in the picture is gold.

## Loss
8. ~~A spent disc had two thick arcs.~~ Now three thin ones, as signed. A round with no spent disc has none. **Deal**.

## Performance box
9. ~~Part names and the result line were the app's own ("Finished" both ways).~~ Now "Target reached / Speed / Charge efficiency",
   "Word value", "Target met in 13 charges" and "6 of 18 banked", from the stored counts.
10. A loss shows its one stored part and the stored time, where the picture has Speed and the third part at 0. **Decided** (Joe, 24
    December midday: only the parts the server stores).

## Polish pass, 25 December (`claude/polish-word-b-dec24`)

Found by laying each signed panel over the same board on the real play screen (`bun scripts/shots/looks-word-b-signed.ts
wordsmith`; sheets in `signed-state/`: signed, built, difference). Struck lines match in those sheets.

- ~~P1. Discs were flat circles with a line under them. Now a shaded face stands on its own gold ledge, seen at the left, right and
  foot; the amber centre sits in a steel cup with light on its upper left; a spent letter is glassy violet in the same cup.~~
- ~~P2. Letters were stretched wide and drawn 10% too big for the picture.~~ Same weight, the picture's own proportions (24 px high
  capitals at 390 × 844).
- ~~P3. Beads shrank on the smaller discs and had no rim. Now one size at every level, ringed dark then cream.~~
- ~~P4. The orbit had one band and even ticks. Now the picture's two bands, short ticks with every fifth running long, the groove
  inside, and the light on the upper left and lower right.~~
- ~~P5. The night was flat, with a dozen dots. Now the star field, four-pointed stars and grain.~~
- ~~P6. Win: rays straight out of the middle, a grey first letter under the glare, blunt sparkles set too wide, the links at the
  wrong slant. Now the leaning rays, small lasting lights at the top and foot with a wide bloom at the peak, fine eight-pointed
  stars, and links that leave each disc square to the ring.~~
- ~~P7. Loss: a glossy blue centre with a gold outline, faint soft arcs, washed-out buttons. Now the eclipse with its thin crescent,
  three clean arcs, and the darkened button strip.~~
- ~~P8. Box: 6 px high, a dial with twice the ticks, a red-brown panel, and a lens that came in too high.~~
- P9. The board stands 4 px higher than the picture at 390 × 844. Left: moving it moves where a letter is tapped. **Tap place**.
- P10. The target stands at the play picture's height in the finish too, where the (older) finish pictures have it 25 px lower.
  **The look picture wins**.
- P11. A ring of 10 (never dealt) would be 3 px smaller a disc than the picture's. **Tap place**.

## Shared
- ~~In Practice the header clock dropped to a red 0 as soon as a finish was held, on a win too.~~ Foundations holds it now: the
  time that was left, and 0 only when the clock ended the round.
