# Downhill (`downhill`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/downhill/`. Start with `match.jpg`: the signed picture beside ours at the same kind of
moment, both sizes. The others are made by `bun scripts/shots/signed-compare.ts downhill --3d` from real play, so they show whatever
the dealt course has there; the easy look sheet is about a second out of the gate, the earliest the tool can hold a live run. They show
the 3D view, which is what players see (`src/config/threeConfig.ts`). `2d/` is the earlier build's flat view (reduced motion, Battery
saver, weak phones), not made again in this pass. Built on downhillRev 3, view only: no stamp, input or score changed.

Most visible first.

## The course

1. **The gates are further apart.** Signed: eight or so climb the picture close together, the next one about 140 px wide just
   above the skier. Ours: the dealt course sets them 40 to 60 m apart, so four or five are in sight and the next one is near the top
   third. Closer gates are another course, which needs a new stamp.
2. **The arch, the bolt board and the crowd come at the end.** Signed: in sight on every picture. Ours: the course is 1.7 km, so
   they fill the picture only at the foot. On the way down each hamlet has its chalets and church, and people stand at both splits.
3. **He skis past the gate, not against it.** Signed: his arm brushes the panel at the peak of the turn. The best line in the game
   turns before the gate, so his hardest lean comes a few metres up the hill of it.
4. **The skier is a little smaller in a turn**: about 105 px high at 390x844 against about 130 px signed, arm and all. It was 95 px.
   Nearer still and the next gate leaves the top of the picture before he can aim for it.
5. **Blue rings round his boots** show the push beat. No signed picture has them; the how-to tells players to push as they meet.
6. **The nets stand further out**, because the whole width between them can be skied.
7. **The peaks have no light rays** across them.
8. **The split board is smaller**, about 160 px wide at 390x844 against 215 px: it stands on its arch 52 m on, so it can be read
   before he is under it.
9. **The snow he throws in a turn is softer**: puffs with a few bright grains, where the signed one is a dense clump of grains.

## Finishes

10. **Win: he crosses where he skied**, so the arch and the church can be left or right of the middle. The signed one is always centred.
    The two striped flags stand beside him wherever he crosses.
11. **Win: the flags spring up as he crosses.** In the signed clip they stand on the line before he reaches it, which would show a
    narrower line than the one the game counts (net to net, 27 m).
12. **Win: the red arch is about a quarter wider** (210 px against 170 px at 390x844) with the crowd behind it, not beside it.
13. **Win: the light at his boots is fainter.** The signed one is a white bloom across the bottom third.
14. **Out of time: the village foot is not in the picture**, because time runs out up the course. The lit pool round him, the darkened
    slope and the last puff of snow are as signed.
15. **Penalty: up the course, not at the finish line.** Crossing the line is always 150 or more, so it is always the win. The red
    flag beside him is the signed one.
16. **Slower** plays when time runs out with his last split behind par: that is how the shared `downhillSetback` reads it. The
    signed picture has him at the line behind another skier's time, which the game does not store.
17. **The header keeps the shared clock, held where play ended, and the score.** The signed win shows "1st 51.28" there.

## Box

18. **The part names are the stored ones**: "Course" and "Time" for "Course completed" or "Course progress" and "Adjusted time" or
    "Finish time". They take one line where the signed ones take two.
19. **The result line has the time but no place**, which is not stored. "Time ran out on the slope" is as signed, also on the
    slower loss, where the signed line is "Second place · 53.41 s".
20. **The figures are Archivo**, not the picture's typewriter face (one font for the app).

Fixed in this pass: the camera is nearer, so skier and gates are bigger; his full lean comes sooner and the cape streams out over the
outside of the turn; two clear ski tracks; deeper grooves in the snow; bare rock on the peaks and the peaks standing over the village;
denser hamlets; a bigger, raised split board; the win's two striped flags, their stars and beams, round snowflakes and the camera drawing
back so he stands at the signed size; the sharper stop at the line; the net no longer throws a blocky shadow; the box over a dimmed
picture with its score up among the icicles.

Taken off the play screen because the look carries no text or labels: the GATES, TIME and KM/H pills, the hint chips, the words
(CLEAN, TUCK, PERFECT PUSH, MISSED), the lean bar, the finger ghosts, the tuck's turn arcs and the speed streaks. The tilt
button stays as a round icon at the top right on a phone that can tilt.
