# Apex (`racing`): what still differs from the signed pictures

Built on racingRev 6, view only: no stamp, input or score changed. Compared by eye at 390x844 and 375x667 with
`scripts/shots/looks-stills.ts` (the shared compare tool has not landed yet). Most visible first.

1. **The other road.** Signed: it leaves to the left on its own curve, on all three circuits. Ours: where the sim puts it,
   beside the main road behind a low gold and navy kerb: on the left at Sunset Park, on the right at Harbour Run and Ridge
   Loop. Moving it changes what the car can drive on, so it needs a stamp.
2. **At the fork.** Because of that, the park gate, the quay and the tunnel mouth stand smaller and further off than in the
   signed fork pictures.
3. **The bend at the fork.** Signed: a tight right-hander. Ours: the dealt circuit's own bend, gentler (left at Harbour Run).
4. **Harbour's ship.** Signed: a blue ship beside the crane at the fork. Ours: the crane is there; the ships lie off the
   seaward side of the lap, because the sim's road has no water at its fork.
5. **Road width.** The sim's road is four car widths between its edge lines, narrower beside the car than the signed one.
6. **White edge lines.** Ours keeps the sim's track limits all the way round; the signed frames show them only in places.
7. **Diffuser.** Signed: warm bronze under the sunset. Ours: near black.
8. **Crowd.** Dots of colour in rows, not people, when the car is right beside the stand.
9. **End of the other road.** Its surface stops in a straight edge where it rejoins; signed pictures never show that place.
10. **Win.** The signed chequered line is slightly skewed and stays under the car; ours is square to the road and the car rolls on
    over it for 3.4 s at falling speed, so the line has gone by the last frame. The signed frames hold one still.
11. **Win.** The gold beams on the road are fainter than signed on Harbour Run, in full daylight.
12. **Rivals.** The signed pictures always have a blue car. Ours are the other players' real cars, so practice has none.
13. **Loss, overtaken.** It plays when the clock runs out with another player's car ahead. Crossing the line second is still
    the win, as `outcomes.data.ts` reads it.
14. **Box, part names and result line.** The stored ones: "Race" and "Finish time", and the stored line, where the signed boards say
    "Course completed" and "Passed at the line". The finishing place is not in the stored parts.
15. **Flat view** (3D off, reduced motion): the earlier painted circuit and car with the new dials, push button, finishes and box.

Taken off the play screen because the look carries no text or labels: "LAP 1/2", the race clock (the header has it),
"KM/H", sector times, the lane's name, the circuit's name, the clean-sector bars, the first-race steering hint and
"CLEAN" / "LAP 2" / "FINISH!". Other players' names stay over their cars.
