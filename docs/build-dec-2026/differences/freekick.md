# Top Bins (`freekick`): what still differs from the signed pictures

Built on freekickRev 10, view only: no stamp, input or score changed. Compared by eye at 390x844 and 375x667 with
`scripts/shots/looks-stills.ts` (the shared compare tool has not landed yet). Most visible first.

1. **Goal size.** Signed goal: about 6.0 x 2.9 m. Ours is the sim's real goal, 7.32 x 2.44 m, so it looks wider and lower
   (390x844: mouth 374 x 128 px against the signed 370 x 180 px). Changing it changes what is a goal, so it needs a stamp.
2. **Camera height at 375x667.** The goal's bar sits 18 px lower and the net 40 px shorter than the signed picture. The camera
   is the sim's own (`fk8Camera`): the flick is read through it, so it was not moved.
3. **Corner targets.** Signed: a gold quarter circle in each top corner. Ours: the full gold ring the sim scores (650 mm on
   Easy down to 420 mm on Expert), faint until it is hit. Drawing a quarter would show a target that is not the one paid.
4. **Keeper's place.** Signed: always to the right of the wall. Ours: where the sim stands him, so the wall can hide him.
5. **Number 10.** About 10% larger than the signed picture at 390x844, because the sim's camera stands nearer the ball.
6. **Boards.** The signed board is plain blue behind the net on most frames. Ours always shows the JOULZ boards.
7. **Pitch.** The front third is a little lighter green than the signed grass and its blades are sparser (7,000 on a phone).
8. **Faces.** Cut to 192 x 384 px a man, so they are softer than the signed close-ups. Not visible at play size.
9. **Flags.** One or two fewer flags show on a short screen: a flag that would cover the kick lamps is not drawn.
10. **Finish, win.** Signed finish pictures show the older wide stadium; the finish idea (floodlights up, beams over the stand,
    the crowd on its feet, the last ball in the net) is on the new look, where the masts sit at the very top of the screen.
11. **Finish, loss by the clock.** The banks go out one after the other as signed; the lamp row also dims and takes a cyan
    tint from the one spotlight, where the signed lamps stay plain.
12. **Finish, woodwork.** The sim has no post or bar: a miss is wide, short, in the wall or saved. This finish plays for every
    last miss that was not a save; the ball comes back to the kicker from where the miss ended.
13. **Box, part names.** Signed: "10 goals" and "4 top corners". Ours: the stored names, "Goals" and "Top corners"; the counts
    are not in the stored parts' figures.
14. **Box, result line.** Signed: "Curled into the top corner", "Keeper saved the last kick". Ours: the stored result line. The
    last kick's own story is not stored.

Taken off the play screen because the look carries no text or labels: "Kick 1 of 10", "Goals 0", "Wind", "Rain: less curl",
"Keeper reads left", "Wall jumps", "Late jumper", the flick coach, the hint line and the finish word. The wind now shows as
two gold pennants over the back of the net (not in the signed picture; they are only there on a windy kick), and a late jump
only as the jump itself.
