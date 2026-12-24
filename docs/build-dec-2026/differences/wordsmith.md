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

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left. **Foundations.**
