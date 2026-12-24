# Word Thief (wordthief): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordthief/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. Most visible first.

## Play
1. When more than seven letters are waiting they take a second or third row, and the bank above gives up that height (at
   375 × 667 with three rows the bank's rows stand 37 px apart, against 51). The picture never shows more than seven.
2. A Done button (teal) stands between Clear and Enter once the target is reached: play goes on after it, and this is how a
   player ends early. It is not in the picture.
3. Clear and Enter are dimmed while there is no word to clear or enter. The picture always shows them lit.
4. More than six banked words squeeze the rows; the picture shows six.
5. "Next in", the row of arriving letters and the Extra figure of the older screen are gone, as in the picture. A refusal shows in
   the word strip for a moment.

## Win and loss
6. The count stands on the background above the bank, as in the newest look. The finish pictures still have it inside a steel
   header, so the bank starts 30 px higher there and has no header here.
7. The wells to the right of a gold bar are hidden; the picture keeps them, very faint.
8. The loss's lights carry a small ring at the target. It is not in the picture.

## Performance box
9. Part names and the result line are the stored ones: "Finish / Speed / Extra points" and "Solved in 41.0 s"; on a loss
   "Progress / Time" and "Tried 2 words" (the app's shared verdict line, which counts words here, not points). The picture has
   "Bank target / Speed / Extra deposits", "18 banked · 6 over target" and "8 of 12 banked".
   A loss has one stored part, so the shared box adds the stored time as its second row where the picture has Speed and the
   third part at 0.

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`, `msRemaining={holding
  ? 0 : …}`). The pictures keep the time that was left.
