# Word Thief (wordthief): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordthief/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. ~~Struck~~ lines were put right on 24 December and the sheets show them matching.
The rest are open only for the reason named. None needs painted art.

## Play
1. When more than seven letters are waiting they take a second or third row, and the bank above gives up that height (at
   375 × 667 with three rows the bank's rows stand 37 px apart, against 51). The picture never shows more than seven. **Deal**.
2. A Done button (teal) stands between Clear and Enter once the target is reached: play goes on after it, and this is how a
   player ends early. **Needed control**.
3. ~~Clear and Enter are dimmed while there is no word.~~ Not a difference: the play pictures only show them with a word in, and
   then they are lit here too. On the win they are now fully lit, as signed.
4. More than six banked words squeeze the rows; the picture shows six. **Deal**.
5. ~~Older figures are gone.~~ Not a difference: the picture has none.

## Win and loss
6. The count stands on the background above the bank, as in the newest look. The finish pictures still have it inside a steel
   header, so the bank starts 30 px higher there. **Rule** (the newest look beats the finish pictures).
7. ~~The wells to the right of a gold bar were hidden.~~ Very faint now, as signed. The bars, lights and burst also have the
   picture's fine stars, four lights glint once settled, and a word stays separate letters until its bar turns.
8. ~~The loss's lights carried a ring at the target.~~ Gone.

## Performance box
9. ~~Part names and the result line were the app's own.~~ Now "Bank target / Speed / Extra deposits", "Bank progress",
   "18 banked · 6 over target" and "8 of 12 banked", from the stored counts.
10. A loss shows its one stored part and the stored time, where the picture has Speed and the third part at 0. **Decided** (Joe, 24
    December midday: only the parts the server stores).

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left. **Foundations.**
