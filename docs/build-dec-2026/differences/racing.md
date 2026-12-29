# Apex (`racing`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/racing/`. Start with `match.jpg`: each signed circuit beside our own drawing of it at its
fork, and the finishes at Sunset Park as signed, both sizes. The others are made by `bun scripts/shots/signed-compare.ts racing --3d` from
real play, so they show whichever circuit the deal gave; the signed finishes and boxes are all at Sunset Park. They show the 3D view,
which is what players see (`src/config/threeConfig.ts`). `2d/` is the earlier build's flat view (reduced motion, Battery saver, weak
phones), not made again in this pass. Built on racingRev 6, view only: no stamp, input or score changed.

Most visible first.

## The road

1. **The other road is not where it was signed.** Signed: it leaves to the left, on its own curve, filling the left half of
   the picture on all three circuits. Ours: where the sim puts it, beside the main road behind a low gold and navy kerb, on
   the left at Sunset Park and on the right at Harbour Run and Ridge Loop. Moving it changes what the car can drive on, so it
   needs a new stamp.
2. **So the park gate, the quay and the tunnel mouth are smaller and further off at the fork.** The ridge now has its rock face there, on
   the left of the road; the tunnel itself is on the right, about a quarter of the signed width.
3. **The bend is the dealt circuit's own.** Signed: a tight right-hander straight after the fork. Ours is gentler, and goes
   left at Harbour Run.
4. **White edge lines run all the way round.** They are the sim's track limits. The signed frames show them only in places.
5. **Harbour's crane and ships stand further off**: the sim's road has no water at its fork.

## The car

6. **It is about 6% wider at 390x844 and 5% at 375x667**, so that its wheels sit on the sim's own edges.
7. **The diffuser is darker** where the signed one is warm bronze under the sunset, and the red a little deeper.

## Dials

8. **The lap dial's second figure is smaller**: 2 with a small /2, as on the signed play screen. The signed finishes set both
   at one size.
9. **The push button is dark in a finish when the push has been spent.** The signed finishes always show it white and ready.
10. **Its round button is drawn on the road, not the shared `PlayButton`.** The shared one is a bar with a word; the signed one
    is a plain 48 px disc with two arrows, in the corner over the track.

## Finishes

11. **The start line is on a different bend**: the main stand is on the right where the signed one has woods and the park gate, because
    the finish line is the start line and that is where the stand is.
12. **Win: the chequered line lies square across the road the car is on**, so it slopes with the bend, about 25 px higher up the picture
    than signed at 390x844. The orange racing line runs over it, as signed.
13. **Win: less of the blue car shows** at the left edge: its nose and one wheel, where most of the signed one is in the picture. The road is
    as wide as the sim's, and nearer it would touch ours.
14. **Win: the sparks have no white glow at the wheels.**
15. **Out of time: no chequered line ahead.** The signed car runs out of time just short of it. A real race runs out of time
    wherever it is.
16. **Overtaken** plays when the clock runs out after the car has left the tarmac or hit the tyres: that is how the shared
    `racingSetback` reads it, as the game stores no rivals. The signed picture shows the blue car winning at the line with
    193, which cannot happen: crossing the line is always 150 or more, so it is the win.
17. **The speed dial holds the speed the race ended at**, so it reads 0 when the car had already stopped, as on the loss sheets from
    real play (the run lifts off the throttle to let the clock run out).
18. **The header keeps the shared clock, held where play ended, and the score.** The signed win has a green flag and "1st 74.62".

## Box

19. **"Race" on one line** where the signed part reads "Course completed" or "Course progress" on two: the stored part's name.
    "Finish time" is the same. The boards' size and place match to 4 px at both sizes.
20. **The result line is built from what is stored**: "Both laps · 83.7 s" for "1st place · 74.62 s", because the place is not stored;
    "Time ran out on lap two" as signed, also on the overtaken loss, where the signed line is "Passed at the line · 74.98 s".

Fixed in this pass: each circuit's sky and sun face the way signed at its fork (the moon and the glow are in the picture); warmer, clearer
light at Sunset Park; the ridge's rock face; higher stacks of containers and the crane over them at Harbour; the win's band of lamps, three
beams and gold sparks; the blue car's place and size in each finish; the dial holding its speed; the box over a dimmed picture.

Taken off the play screen because the look carries no text or labels: "LAP 1/2", the race clock (the header has it),
"KM/H", sector times, the lane's name, the circuit's name, the clean-sector bars, the first-race steering hint and
"CLEAN" / "LAP 2" / "FINISH!". Other players' names stay over their cars.
