# Lookout (wordsearch): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordsearch/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. Most visible first. "Decided" lines are not work for Codex.

## Play
1. Board size, both sizes: the code's 7 × 7, 7 × 8, 8 × 9 and 9 × 9, where the picture draws about 8 × 8 and 9 × 11. Decided (Joe, 24 Dec).
2. Easy, both sizes: square cells, so until the message opens the letters stand in open sky: at 390 × 844 about 190 px under the
   theme and 190 px above the length chips (centre to centre). The picture's rows fill that space. Follows the square-cell rule.
3. Normal, Hard and Expert: rows stretch to at most 1.5 times the column width (the signed loss picture is about 1.75). It shows
   most on Expert at 390 × 844, with about 90 px of sky above the letters and 100 px below until the message opens.
4. Expert shows no row of word lengths (the code gives none at Expert). The signed Expert picture shows five.
5. The message's rows break where the code's line fitting puts them, and a break in the middle of a word shows a hyphen until the
   player sets a gap there. The picture shows every gap set, so no hyphen, and its longest message on three lines.
6. The gap under the length chips is 3 px less than the picture's at 375 × 667.
7. Done and Check have no second line of small text under the label (the older round's sub-text is not in the picture either).

## Win
8. The gold underlines sit 3 px under each length chip. In the picture they run about 28 px to the right of the chips.
9. The star of light stands on the last word found, so its place changes with the deal. In the picture it is at the right edge.
   It settles just beside its letter, so the letter still reads.

## Loss
10. The phone never holds the missed words' places (they stay on the server until the reveal), so the picture's dark bands over
    the missed rows cannot be drawn. Instead every letter off a traced route dims to about 45 % and the missed words' chips
    darken. The answer reveal then rings the missed words.

## Performance box
11. Part names and the result line are the stored ones: "Finish / Speed / Message" and "Solved in 2.9 s"; on a loss
    "Progress / Time" and "4 of 6 words".
    The picture has "All six words / Speed / Hidden message", "6 routes · Message read" and "4 of 6 routes traced".
    A loss has one stored part, so the shared box adds the stored time as its second row where the picture has Speed and the
    third part at 0.

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`, `msRemaining={holding
  ? 0 : …}`). The pictures keep the time that was left.
