# Landing Lights: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts landing`. Most visible first.

1. ~~The win's lights were cooler and the main beam wider.~~ Fixed 24 Dec: the apron's warm pool and the beam as signed.
2. ~~A loss left the grass too light, and a green strip under the field.~~ Fixed 24 Dec: the dark falls over all of it.
3. ~~A plane on the win's lower row leaned a little less far out.~~ Fixed 24 Dec.
4. ~~The box's score, rule and rows sat 5 px low; the radar was dull.~~ Fixed 24 Dec.
5. ~~The line under the parts was the reveal's.~~ It is the signed one, with the field's
   own count (the stored `pts`; Joe, 24 Dec): "All 18 aircraft landed", "17 aircraft landed", and once a low-fuel plane, which
   counts 2, is among them, "34 landed, low fuel counts 2".

**Left, each by a rule already settled:**
- **The runways keep the game's own lengths** (144 to 158 across, 108 down, of the 360 × 640 field), so they are about a
  third shorter than in the picture, most on Easy. A path only counts when it ends on the near half of the runway as the game
  measures it; a longer drawing would show ground that does not count.
- **The field keeps one even scale.** On a 390 × 844 phone the picture stretches the layout down the screen; stretching would
  show planes further apart than the game measures them. The grass, the road and its lamps still fill the whole play area.
- **The loss is two planes touching.** That is the only way this round is lost (`outcomes.data.ts`); the picture shows the
  clock at 0 with one plane still up. The same finish plays on the two planes that touched, ringed red, with the lamps on the
  runways they never reached. The planes already landed stay on the apron, as many as the run landed.
- **The part names are the stored ones** (Joe, 24 Dec): "Landings", "Survive", "Clean" for "Safe time" and "Clean flying"; no
  "Unfinished cap" is stored for this game. "1 still airborne" is not stored either. A run that ends with no points has no paid
  parts: the box then shows the stored facts "Low fuel" and "Close calls".
- **The field ends 16 px above the bottom of the screen**, the rule every arcade screen keeps (`arcade-device-bottom-check`);
  the picture runs to the edge.

Not in the pictures, so chosen here: the reveal's traffic map stands on the same night field; on a computer the grass runs on
past the road to the panel and rail; an arrival fades in where the play area runs on past the field; under reduced motion the
finish shows its settled last frame.
