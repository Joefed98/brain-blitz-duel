# Lookout (wordsearch): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordsearch/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. ~~Struck~~ lines were put right on 24 December and the sheets show them matching.
The rest are open only for the reason named. None needs painted art.

## Play
1. Board size, both sizes: the code's 7 × 7, 7 × 8, 8 × 9 and 9 × 9, where the picture draws about 8 × 8 and 9 × 11. **Decided** (Joe, 24 Dec).
2. Easy: square cells, so there is more sky under the chips until the message opens. The chips now stand right under the board, as in
   the picture. **Rule** (Easy boards have square cells).
3. ~~Normal, Hard and Expert rows stretched to at most 1.5 times the column width.~~ Now 1.75, as in the signed loss picture.
4. ~~Expert shows no row of word lengths.~~ Not a difference: the signed Expert play picture has none, and the code gives none.
5. A message line that breaks in the middle of a word shows a hyphen until the player sets a gap there. The picture shows every gap
   already set. **A state the picture does not show**.
6. ~~The gap under the length chips was 3 px short at 375 × 667.~~
7. ~~Done and Check have no small second line.~~ Not a difference: the picture has none either.

## Win
8. ~~The gold underlines sat under each chip.~~ They are now their own row, running past the chips as signed.
9. The star of light stands on the last word found, so its place changes with the deal; the picture's last word ends at the right
   edge. **Deal**.

## Loss
10. The picture's dark bands over the missed words are drawn, to match (`bands.webp`), as soon as the finish has the answers.
    **Decided** (Joe, 24 December): they show on a loss in Practice and the Daily; in a room the finish plays without them and the
    answer reveal shows what was missed. **Foundations**: the finish is not handed the revealed puzzle yet, so for now no mode
    shows them.
    Letters off a route now stay white, as signed; only Expert, which has no chips to darken, dims them.

## Performance box
11. ~~Part names and the result line were the app's own.~~ Now "All six words / Speed / Hidden message", "6 routes · Message read"
    and "4 of 6 routes traced", from the stored counts.
12. A loss shows its one stored part and the stored time, where the picture has Speed and the third part at 0. **Decided** (Joe, 24
    December midday: only the parts the server stores).

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left. **Foundations.**
