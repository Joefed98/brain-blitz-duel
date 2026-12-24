# Apex (`racing`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/racing/`, made by `bun scripts/shots/signed-compare.ts racing` from real play. The
top level is what players get today, the flat view, because the 3D switch is off for every arcade game
(`src/config/threeConfig.ts`); its car, trees, cranes, hills and stand are pictures cut from the 3D view. `3d/` holds the 3D
view, switched on for the shot. Built on racingRev 6, view only: no stamp, input or score changed.

Which circuit a sheet shows is its deal's: Ridge Loop and Harbour Run on the look sheets, Ridge Loop on the finishes and
boxes. The signed finishes and boxes are all at Sunset Park, so their sky, trees and road colour differ for that reason alone.

Most visible first.

## The road

1. **The other road is not where it was signed.** Signed: it leaves to the left, on its own curve, filling the left half of
   the picture on all three circuits. Ours: where the sim puts it, beside the main road behind a low gold and navy kerb, on
   the left at Sunset Park and on the right at Harbour Run and Ridge Loop. Moving it changes what the car can drive on, so it
   needs a new stamp.
2. **At the fork the park gate, the quay and the tunnel mouth are smaller and further off**, because of item 1. The ridge's
   tunnel mouth is about 30 px wide on the sheets against about 120 px signed, with trees round it where the signed one has
   the rock face, and the moon is out of the picture.
3. **The bend is the dealt circuit's own.** Signed: a tight right-hander straight after the fork. Ours is gentler, and goes
   left at Harbour Run.
4. **White edge lines run all the way round.** They are the sim's track limits. The signed frames show them only in places.
5. **Harbour's crane and boxes stand further off**, the crane about two thirds of its signed height, and the ships lie off
   the other side of the lap: the sim's road has no water at its fork.

## The car

6. **It is about 6% wider at 390x844 and 5% at 375x667**, so that its wheels sit on the sim's own edges.
7. **The diffuser is near black** where the signed one is warm bronze under the sunset.
8. **The two thin lines behind the wheels are fainter in the flat view**, and show only at speed.

## Dials

9. **The lap dial's second figure is smaller**: 2 with a small /2, as on the signed play screen. The signed finishes set both
   at one size.
10. **The push button is dark in a finish when the push has been spent.** The signed finishes always show it white and ready.
11. **Its round button is drawn on the road, not the shared `PlayButton`.** The shared one is a bar with a word; the signed one
    is a plain 48 px disc with two arrows, in the corner over the track.

## Finishes

12. **Win: the chequered line lies square across the road** and is about 60 px deep under the car at 390x844; signed it is
    slightly skewed and about 30 px deep, because the sim's line is 1.2 m deep.
13. **Win: the blue car shows its front wheel and nose at the left edge**, nearer than signed, where most of the car is in
    the picture. The road is narrower on that side here.
14. **Win: the light over the road is a round flash with four beams**; the signed one is a wide band of lamps along the trees.
15. **Out of time: no chequered line ahead.** The signed car runs out of time just short of it. A real race runs out of time
    wherever it is, and on the sheet that is a third of the way into lap two.
16. **Out of time: the speed dial falls to 0** as the car stops. The signed one holds 268.
17. **Overtaken** plays when the clock runs out after the car has left the tarmac or hit the tyres: that is how the shared
    `racingSetback` reads it, as the game stores no rivals. The signed picture shows the blue car winning at the line with
    193, which cannot happen: crossing the line is always 150 or more, so it is the win.
18. **The header keeps the shared clock (0) and the score.** The signed win has a green flag and "1st 74.62" there.

## Box

19. **It is about 5% bigger**: the score board is 222 px wide against 210 px, and starts 10 to 15 px higher.
20. **The part names are the stored ones**: "Race" on one line for "Course completed" or "Course progress" on two. "Finish
    time" is the same.
21. **The result line is the stored one**: "both laps" or "67% of 2 laps" for "1st place, 74.62 s", "Time ran out on lap two"
    and "Passed at the line". Neither the place nor the time is in the stored parts.

Taken off the play screen because the look carries no text or labels: "LAP 1/2", the race clock (the header has it),
"KM/H", sector times, the lane's name, the circuit's name, the clean-sector bars, the first-race steering hint and
"CLEAN" / "LAP 2" / "FINISH!". Other players' names stay over their cars.
