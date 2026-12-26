# Roundabout (letterwheel): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/letterwheel/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. ~~Struck~~ lines were put right on 24 December and the sheets show them matching.
The rest are open only for the reason named. None needs painted art.

## Play
1. No "+3" counter beside the wheel. **Decided** (Joe, 24 Dec).
2. The Easy crossword is the code's own shape (6 columns by 9 rows in the sheet, the picture has 6 by 5) with square cells, so its
   cells are 47 px wide where the picture's are 58. **Deal, and the square-cell rule**.
3. A word spelt by tapping needs a way to send and clear it, which the picture (drawn for a swipe) does not show: the wheel's
   middle becomes the send button, and a round × (matching Shuffle) stands at the bottom right only while tapping. **Needed control**.
4. ~~Easy discs were 3 px too wide and the lowest ended 5 px low.~~
5. ~~Older figures and chips are gone.~~ Not a difference: the picture has none.

## Win
6. The beams run from the wheel to the first letter of each word lit at that moment, so their number and curves change with the
   deal (Expert has up to six at once, the picture three). **Deal**.
7. ~~The settled frame had one four-pointed star and no sparkles.~~ Now the eight-pointed star on the hub and small sparkles on
   five tiles; the gold itself is the picture's brighter one.

## Loss
8. ~~The light was a four-pointed star.~~ Now the wide, flat flare, with the picture's broad and fine rays, and the settled star.

## Performance box
9. ~~Part names and the result line were the app's own.~~ Now "Grid / Speed / Accuracy", "Slots", "All 11 slots filled" and
   "5 of 11 slots filled", from the stored counts.
10. The number of letters on the box's rim is the wheel's own (6 to 8, the picture shows 7). **Deal**.
11. A loss shows its one stored part and the stored time, where the picture has Speed and the third part at 0. **Decided** (Joe, 24
    December midday: only the parts the server stores).

## Polish pass, 25 December (`claude/polish-word-b-dec24`)

Found by laying each signed panel over the same board on the real play screen (`bun scripts/shots/looks-word-b-signed.ts
letterwheel`; sheets in `signed-state/`: signed, built, difference). Struck lines match in those sheets.

- ~~P1. The sky was flat: a handful of dots where the picture has a star field with four-pointed stars and a fine grain.~~
- ~~P2. The crossword sat 4 px high and ran 1 to 2 px wide of the picture on each side.~~
- ~~P3. Keys were a flat square with a line under it. Now a face with its own rounded corners stands on a stepped, pale-edged ledge;
  the picked word's crossings have the ledge too.~~
- ~~P4. Wells had a hairline edge and no depth. Now a wide pale rim round a recessed face.~~
- ~~P5. Wheel: thin even ticks, no bowl, thick dark star points. Now a dark bowl in a gold rim with long and short ticks, the light on
  its edge, and the slim star.~~
- ~~P6. Discs were a plain circle with a shadow, 2 px high, the seven- and eight-letter ones 2 to 3 px too big.~~ Only the drawing
  moved: where a letter is traced or tapped is unchanged, and the disc now stands centred on it.
- ~~P7. Wheel letters were lighter, navy, and a third smaller than signed at 375 × 667.~~
- ~~P8. Win: hard white stripes on flat keys, a fat star on each word, thin lines over the letters, a grey wheel with a hairline
  rim and a blunt hub star. Now brushed mint turning to framed gold over dark slots, fine-rayed bursts, glowing light that runs
  under the keys, white arcs and riding stars on a navy wheel, the hub's burst and its slim star.~~
- ~~P9. Loss: the rays met at the flare, not the wheel's middle; the wheel did not drift; its letters were too faint; the sunk
  squares had no edge.~~
- ~~P10. Box: it sat 8 px high, its rims were lit from below instead of above, it grew whole from nothing. Now it rises as the hub,
  with spokes and a star, its discs at full size, then opens; the empty wheel under it is the plain ring with spokes.~~
- P11. The words turn to gold in the deal's order, so the frames of a win show other words mid-turn than the picture. **Deal**.
- P12. The header's ring track and title are 1 px and one shade off. **Shared header**, not this game's.

## Shared
- ~~In Practice the header clock dropped to a red 0 as soon as a finish was held, on a win too.~~ Foundations holds it now: the
  time that was left, and 0 only when the clock ended the round.
