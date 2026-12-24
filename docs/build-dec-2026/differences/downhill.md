# Downhill (`downhill`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/downhill/`, made by `bun scripts/shots/signed-compare.ts downhill --3d` from real play. The top
level is the 3D view, which is what players see since the 3D switch came on (`src/config/threeConfig.ts`). `2d/` holds the flat
view, for reduced motion, Battery saver and weak phones; its Captain, chalets, spruces, church, people and peaks are pictures cut from the 3D view.
Built on downhillRev 3, view only: no stamp, input or score changed.

The tool lays the easy sheet beside the signed start. Ours is about a second out of the gate there, the earliest the tool can
hold a live run, so the start gate itself is already behind the camera; it stands round him for the first second of every run.

Most visible first.

## The course

1. **The gates are further apart.** Signed: eight or so climb the picture close together, the next one about 140 px wide just
   above the skier. Ours: the dealt course sets them 40 to 60 m apart, so four or five are in sight and the next one is 90 to
   150 px across near the top third. Closer gates are another course, which needs a new stamp.
2. **The arch, the bolt board and the crowd come at the end.** Signed: in sight on every picture. Ours: the course is 1.7 km, so
   they fill the picture only at the foot. On the way down each hamlet has its chalets and church, and people stand at both splits.
3. **The skier is smaller**: about 95 px high in a turn at 390x844 against about 118 px signed, and about 85 px against 180 px
   beside the signed start. The camera is the one already built and proved before this build; the build note says to leave it.
4. **His lean is what the player asks for.** The signed turn is the full 38 degrees with the cape flung out. The same pose is in
   the game at full lean; the sheets catch him part way into it.
5. **Two blue rings round his boots** show the push beat. No signed picture has them; the how-to tells players to push as they meet.
6. **The nets are a plainer orange weave** and stand further out, because the whole width between them can be skied.
7. **The peaks are softer**, with less bare rock and no light rays.
8. **The snow's cut lines are finer and straighter**; the signed ones show a few deep grooves.

## Finishes

9. **Win: the two striped flag poles are off the sides of the picture.** They stand on the nets, 27 m apart, because that whole
   width is the finish line in the game. The gold light comes in from the sides without them.
10. **Win: he crosses where he skied**, so the arch can be left or right of the middle, and on the sheets it is about 40% wider
    than signed and cut by the left edge at 390x844. The signed one is always centred.
11. **Win: the thrown snow is finer and fainter**, a haze of small grains where the signed one is a burst of round white flakes.
12. **Out of time: the village foot is not in the picture**, because time runs out up the course. The lit pool round him, the darkened
    slope and the last puff of snow are as signed.
13. **Penalty: up the course, not at the finish line.** Crossing the line is always 150 or more, so it is always the win. The red
    flag beside him is the signed one.
14. **Slower** plays when time runs out with his last split behind par: that is how the shared `downhillSetback` reads it. The
    signed picture has him at the line behind another skier's time, which the game does not store.
15. **The header keeps the shared clock, held where play ended, and the score.** The signed win shows "1st 51.28" there.

## Box

16. **The part names are the stored ones**: "Course" and "Time" for "Course completed" or "Course progress" and "Adjusted time" or
    "Finish time". They take one line where the signed ones take two.
17. **The result line has the time but no place**, which is not stored. "Time ran out on the slope" is as signed, also on the
    slower loss, where the signed line is "Second place · 53.41 s".
18. **The figures are Archivo**, not the picture's typewriter face (one font for the app).
19. **The snow on its roof is a little flatter** and its icicles hang inside the board, not over its red edge. The gantry's
    place and size match to 3 px at both sizes.

Taken off the play screen because the look carries no text or labels: the GATES, TIME and KM/H pills, the hint chips, the words
(CLEAN, TUCK, PERFECT PUSH, MISSED), the lean bar, the finger ghosts, the tuck's turn arcs and the speed streaks. The tilt
button stays as a round icon at the top right on a phone that can tilt.
