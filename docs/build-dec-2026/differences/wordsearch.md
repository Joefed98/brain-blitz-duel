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
10. ~~The picture's dark bands over the missed words were not drawn.~~ They show on a loss in Practice, the Daily and a challenge
    (`live.webp`, `bands.webp`). In a room the finish plays without them, because the answers never reach a phone early, and the
    answer reveal shows what was missed. **Decided** (Joe, 24 December).
    Letters off a route now stay white, as signed; only Expert in a room, with no chips to darken and no bands, dims them.

## Performance box
11. ~~Part names and the result line were the app's own.~~ Now "All six words / Speed / Hidden message", "6 routes · Message read"
    and "4 of 6 routes traced", from the stored counts.
12. A loss shows its one stored part and the stored time, where the picture has Speed and the third part at 0. **Decided** (Joe, 24
    December midday: only the parts the server stores).

## Polish pass, 25 December (`claude/polish-word-b-dec24`)

Found by laying each signed panel over the same board on the real play screen (`bun scripts/shots/looks-word-b-signed.ts
wordsearch`; sheets in `signed-state/`: signed, built, difference). Struck lines match in those sheets.

- ~~P1. The capsules were a tenth thinner than signed, and longer past their end letters.~~
- ~~P2. Letters on the bigger boards were smaller than signed.~~
- ~~P3. At 375 × 667 a board above Easy did not use the full width.~~
- ~~P4. Theme, length chips, word guide and message each sat a few pixels off; the chip row was narrower.~~
- ~~P5. The fourth and fifth words' colours came in another order.~~ Two words that meet end to end also no longer share a colour.
- ~~P6. The message broke its lines at other words than signed.~~
- ~~P7. The reading light was taller and stood lower.~~
- ~~P8. Done was pinker, and both buttons had a hard ledge where the picture has a soft rim.~~
- ~~P9. Win: the northern light was a few thin lines, with no light on the right edge, no violet over the routes and no warm light
  on the letters; the star was fat; the message did not open out into the buttons' room.~~
- ~~P10. Loss: the bands over the missed words were thinner and stopped short of the edges, their chips were faded, the light at the
  left was missing, and the routes kept their full colour.~~
- ~~P11. Box: it sat 9 px high, with a flat sky (no arcs or star dust), plain dots for stars, evenly stepped rows, smaller type and a
  Continue button without its gold rim.~~
- P12. Done and Check stand 3 px higher than the picture. **Rule** (the shared 12 px above the foot of the play area).
- P13. The gap the reading light stands in stays one letter wide; the picture narrows it. Narrowing it would move the letters, and so
  the places a tap sets a gap, on every tap. **Rule** (where a tap is graded must not move).
- P14. The header's ring track and title are 1 px and one shade off. **Shared header**, not this game's.

## Shared
- ~~In Practice the header clock dropped to a red 0 as soon as a finish was held, on a win too.~~ Foundations holds it now: the
  time that was left, and 0 only when the clock ended the round.
