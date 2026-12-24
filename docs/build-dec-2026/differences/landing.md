# Landing Lights: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts landing`. Most visible first.

1. **The runways keep the game's own lengths** (144 to 158 across, 108 down, of the 360 × 640 field), so they are about a
   third shorter than in the picture, most on Easy. A path only counts when it ends on the near half of the runway as the game
   measures it; a longer drawing would show ground that does not count.
2. **The field keeps one even scale.** On a 390 × 844 phone the picture stretches the layout down the screen; stretching would
   show planes further apart than the game measures them. The grass, the road and its lamps still fill the whole play area.
3. **The loss is two planes touching.** That is the only way this round is lost (`outcomes.data.ts`); the picture shows the
   clock at 0 with one plane still up. The same finish plays on the two planes that touched, ringed red, with the lamps on the
   runways they never reached. The planes already landed stay on the apron, as many as the run landed.
4. **The box's words are the stored ones**: "Landings", "Survive", "Clean". The picture says "Safe time" and "Clean flying",
   and on a loss shows "Unfinished cap −63"; no such part is stored for this game, so it is not shown.
5. **The count** is bold white on the field with no box, as the build note asks.
6. **The field ends 16 px above the bottom of the screen**, the rule every arcade screen keeps (`arcade-device-bottom-check`);
   the picture runs to the edge.
7. **A plane on the lower row of the win** leans a little less far out than in the picture.

Until the shared round end lands (the foundations' stage 2), two shared things still show: the small pink ring of dots at the
top of the field as a run ends (the old shared end beat), and a stage that draws once a second from 2 s after the end.

Not in the pictures, so chosen here: the reveal's traffic map stands on the same night field; on a computer the grass runs on
past the road to the panel and rail; an arrival fades in where the play area runs on past the field; under reduced motion the
finish shows its settled last frame.
