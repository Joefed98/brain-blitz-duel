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

## Shared
- ~~In Practice the header clock dropped to a red 0 as soon as a finish was held, on a win too.~~ Foundations holds it now: the
  time that was left, and 0 only when the clock ended the round.

## Polish pass, 25 December (`claude/polish-word-b-dec24`)

Found by laying each signed panel over the same board on the real play screen (`bun scripts/shots/looks-word-b-signed.ts
wordthief`; sheets in `signed-state/`: signed, built, difference). Struck lines match in those sheets.

- ~~P1. Letters were flat tiles with a square lip. Now a face with its own rounded foot stands on a pale-edged ledge, gold under
  cream and deep blue under a borrowed letter.~~
- ~~P2. Letters were stretched 8% wide and sat 1 to 2 px high. Now the picture's own proportions and place.~~
- ~~P3. The vault's frame was a flat grey line and its wells had one thin outline. Now a rounded steel bar lit along its length, and
  wells with a shadow at the top and light on the lower lip.~~
- ~~P4. The picked row was a flat dark band. Now the double cyan ring with its inner glow, lighter at both ends.~~
- ~~P5. The sky had fine upright stripes. Now smooth navy with grain.~~
- ~~P6. The next-letter ring had no track and ran the wrong way round. Now a full dark track with the lit part closing clockwise.~~
- ~~P7. Win: words jumped to gold, pieces flew in from the right edge in clumps, lights had no bed. Now a word turns end over end
  with its underside showing, each piece drops straight onto its own light at an even pace, the burst has fine rays and sparks,
  and the bank and tray warm to the lights.~~
- ~~P8. Loss: hard green wedges, small stars, striped shutters, a plain lock. Now beams from both sides that fade out, glowing
  stars, brushed shutters with a cold light on each closing edge, four screws and the steel and brass lock.~~
- ~~P9. Box: thin flat border, flat hinges, score panel with no bevel, small figures. Now the bevelled steel door with its brass
  capped hinges, bevelled score panel, brass screws and brighter bolts; it swings in edge-on, back first, as drawn.~~
- P10. Clear and Enter stand 1 px higher than the picture at 390 × 844. **Tap place**: a button does not move for the look.
- P11. The letters in the tray stand 2 px lower than the picture at 390 × 844. **Tap place**.
- P12. In the finish pictures the letters keep an older, narrower tile. **Rule** (the newest look beats the finish pictures).
- P13. On a loss of 87 the score panel lights 8 small lamps in the picture and 9 here. They are counted from the stored score.
