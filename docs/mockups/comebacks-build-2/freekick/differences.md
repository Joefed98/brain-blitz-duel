# Top Bins (freekickRev 8): the 3D build beside its signed gallery

Round 2 (Joe's review of #767, 18 Dec 2026): the stadium is now 3D on `src/lib/three` (`freekick3d.ts`, laid out by the
pure `freekick3dLayout.ts`). The 2D renderer stays the fallback and draws the overlay (line, chips, HUD, finish) on top
of the 3D view. Sheets (mockup left, build right): `sheet-390x844.jpg` (start, draw, pass, win, loss, reveal),
`sheet-375x667.jpg` (the same at 375 × 667), `levels-390x844.jpg` (Easy, Normal, Hard, Expert). Mockup: draft #754
(`docs/mockups/retired-return-dec-2026/freekick/`, round 2).

Build frames come from the dev server with the 3D view on at full tier (`capture.ts --3d`):
- 02, 03, 04 and 06 are the driver's showcase run: the best-scoring plan, a real flawless run to 200.
- 01 and 05 are a real practice run left alone, shot as it ran.
- 07–10 are a real deal at each level.

## The "ten from ten" at 135 bug (fixed)

The old capture driver's solve played the leftmost direct goal on every kick. That gave ten goals but no hoop, no
under-the-wall goal and no pass, so the run scored 135, "Nearly there". Every crossing was also the same point by the
left post, and the reveal's map spread the ten dots past it, outside the goal.

The fixes:
- The driver now plans the showcase run over every kick option (`showcase()` in `scripts/shots/drivers/freekickV8.ts`).
- The stage keeps its Direct / Short pass switch on the audit log's mode in development, so the run plays as planned.
- The reveal map keeps each goal's dot inside the goal mouth, where the ball went in.

The frames show a real 200: "Through the hoop, ten from ten", 10 goals, best run 10, 4 skill shots, and every dot in
the goal.

## Every difference

Header and chrome (the app's shared parts):

1. **Header:** the shared practice header (game name, kebab, time bar), not the mockup's room header with the category
   ring. At low scores the gold score line under the number shows as a short stub before it ("_67"). That stub is
   main's ScoreBug (Frame 2a), not this branch.
2. **Switch:** the shared `Segmented` control (navy track, the picked side outlined), not the mockup's white pill. The
   words, the 44 px targets and the hint are the same.
3. **Reveal (practice):** practice's reveal (gauge, tier word, the goal-mouth map, the Goals / Best run / Skill shots
   tiles, ten kick tiles and the breakdown line), not the mockup's room strip ("176 of 200") over a 3D goal view.
   Rooms use the shared strip, with "of 200" under the number.

World:

4. **3D as signed:**
   - the gallery's stadium: chalk lines, box, D, posts and net, three crowd tiers with side stands, roof,
     floodlights and haze, the "TOP BINS / JOULZ" boards;
   - modelled players on the gallery's capsule rig: the red wall, the yellow keeper and the navy runner;
   - the gold hoop as a lit rim with studs and its own light.

   The camera is the sim's own (`fk8Camera`), so the 3D scene and the drawn line agree to the pixel.
5. **Keeper dive:** once a kick settles, the keeper flies into his dive at the ball over 14 ticks. On a goal he falls
   just short, on a save he gets there. The mockup draws the same at full stretch.
6. **Sparkle on top bins:** gold sparks burst from the hoop on a top-bin goal. The rim flares and the net bulges
   where the ball went in, as the mockup.
7. **The ball:** the sim's 0.22 m ball plus 1.8 px of radius at its distance, the most the bounds rule allows (2 px).
   It is still a little smaller than the mockup's.
8. **Fit:** the world fills the slot full width from the header to the controls at both sizes (`portraitFill`, as
   #765). At 375 × 667 there are no dark sides; the camera's view is a little shorter, so the goal sits a little
   higher.
9. **Wall side:** the deal puts the wall on each kick's side, so on these deals it stands on the right where the mockup
   drew it on the left.
10. **Crowd:** the build's own seeded crowd texture, a little finer than the mockup's.

Play:

11. **Start (01):** a real kick 1 with the coach card ("Draw your shot") and the dotted curl to the hoop, with the "Top
    bin" chip, as the mockup. The card is a little smaller.
12. **Draw (02):** the live line with the "Curl" and "Power N%" chips, as the mockup. "Keeper reads right" is shown
    with the cyan ghost of the dive he expects and an arrow, and "Wall jumps" over the wall. The line is a thin white
    stroke, where the mockup has a broad ribbon.
13. **Pass (03):** the build frame is the flawless run's tenth kick, after the runner has struck it, not the mockup's
    moment before ("Strike as he meets it"). The runner stands beside the ball's spot and never covers the wall
    (freekick-v8-check proves this every tick). He reads large in the foreground, as the mockup's.
14. **Chips:** every chip stays whole inside the world, 6 px from either edge.

Finish edges:

15. **Win edge:** gold (Joe's rule), where the mockup drew green. "Top bins!" / "Through the hoop, ten from ten" in gold,
    with the sparks at the hoop and the keeper at full stretch. The exposure lifts a little.
16. **Loss edge:** red. The build's loss is a run left alone, so it reads "Full time" / "None from ten"; the mockup's is a
    save ("Saved" / "He read it. Four from ten."). The stadium dims under the edge as the mockup's.
17. **Footer after the round:** the switch stays shown, with the hint as during play (the mockup's reads "Round over").

Levels:

18. **Easy:** a three-man wall, "Keeper slow" and a big hoop, as the mockup.
19. **Normal:** a four-man wall with a jumper and "Keeper reads left", as the mockup's kind.
20. **Hard:** "Rain: less curl" with rain streaks and a five-man wall, as the mockup. The late jumper's chip shows only
    on the kick that has one.
21. **Expert:** "Rain: less curl" and "Wind ← N" stacked under the HUD strip, a smaller hoop and a five-man wall. The
    defender ("Closing down") and "Keeper feints" show only on the kicks that deal them, so neither is in this frame.

## Checks: arcade-play-check

arcade-play-check fails for Top Bins on its layout lines only, all from `portraitFill`, left alone as Joe asked:
- the world-aspect line (390:682);
- the 16 px lines (play column and lowest control 16 px above the bottom, with and without a home bar).
