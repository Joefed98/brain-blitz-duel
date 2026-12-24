# Nucleus (wordsmith): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordsmith/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. Most visible first.

## Play
1. Discs round the ring are the code's counts: 9 at Easy, Normal and Expert in the sheets, 8 at Hard. The pictures draw 7 at
   Easy and 10 at Expert, so at 390 × 844 the Easy discs are 87 px where the picture's are 94, and Expert's 87 where the
   picture's are 81.
2. The middle letter's rim turns blue when it is in the word being spelt (it is a letter like the rest). The picture leaves it plain.
3. "Banked", "Letter out" and each refusal show in the word pill for a moment. The picture shows only the word and its value.
4. Tapping the count opens the list of banked words. It is not in the picture.
5. When no word is left to play, Clear becomes Bank (the code's own rule). It is not in the picture.
6. The older screen's Refill and Uses figures are gone, as in the picture, so nothing on the play screen says whether the one
   refill is still to come. The word pill's value and the dark discs filling again are the only signs of it.

## Win
7. Every disc turns gold, the spent ones too. The picture has no spent disc on its win.

## Loss
8. A spent disc has two arcs of light round it, the picture three thinner ones. A round with no spent disc has none.
   Both losses (the clock, and a run banked with nothing left to make) play this one finish, as signed. The second hardly happens: of 462
   rings (42 Easy, all 210 Normal, all 210 Expert; Hard not sampled), none could be drained to a dead end below its target.

## Performance box
9. Part names and the result line are the stored ones: "Finish / Speed / Letters"; on a loss "Progress / Time". The line reads
   "Finished" both ways: that is all the app's shared verdict line says for this game. The picture has "Target reached / Speed /
   Charge efficiency", "Word value" on the loss, "Target met in 13 charges" and "6 of 18 banked".
   A loss has one stored part, so the shared box adds the stored time as its second row where the picture has Speed and the
   third part at 0.

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`, `msRemaining={holding
  ? 0 : …}`). The pictures keep the time that was left.
