# Home Run (homerunRev 7): the 3D build beside its signed gallery

Round 2 (Joe's review of #767, 18 Dec 2026): the night park is now 3D on `src/lib/three` (`homerun3d.ts`, laid out by the
pure `homerun3dLayout.ts`), and the 2D park stays as the fallback. The 2D renderer draws the overlay (count board, radar,
lens, chips, finish) on top of the 3D view. Sheets (mockup left, build right):
[sheet-390x844.jpg](sheet-390x844.jpg) (frames 01–06), [sheet-375x667.jpg](sheet-375x667.jpg) (the same at 375 × 667),
[levels-390x844.jpg](levels-390x844.jpg) (07–10). Mockup frames come from draft #754
(`docs/mockups/retired-return-dec-2026/homerun/`, round 2).

Build frames come from the dev server with the 3D view on at full tier (`capture.ts --3d`):
- 02, 04 and 06 are the rev-7 driver's flawless innings.
- 01, 03 and 05 are a real practice innings left alone (no swings), shot as it ran.
- 07–10 are a real deal at each level.

The deal decides each frame's count, pitch and shift, so those differ from the mockup's.

Every difference, frame by frame:

1. **The header (all frames).** The shared arcade header (game name, live score, menu, the clock bar), not the
   gallery's icon-tile header with "Practice, Easy" under the name. At low scores the gold score line under the number
   shows as a short stub before it ("_57"). That stub is main's ScoreBug (Frame 2a), not this branch.
2. **The park (all frames).** The gallery's night park, ported in the gallery's own frame and sizes:
   - grass, the infield dirt and plate circle, the mound, the chalk lines and boxes, the bags;
   - the 10 ft wall along the sim's fence with its gold cap and the distance boards;
   - two crowd tiers;
   - four light towers with lamp banks and halos;
   - the Joulz Park board over centre field.

   The board reads "RUNS n OUTS m" (this game's count) where the gallery's reads "HOME 3 AWAY 2". The crowd is the
   build's own seeded texture, a little finer than the gallery's.
3. **The camera.** The gallery's: behind the plate, eye (0.7, 4.3, 8.2) m looking out at 40°. It follows a batted ball
   out (the gallery's clip) and lifts to the board and fireworks for a home-run win. The batter stands lower left with
   the zone beside him, as the gallery.
4. **The batter.** Captain Joulz's navy #7 on the gallery's capsule rig, with his bat and the gallery's stance, load,
   contact and follow poses. A cool rim light from behind, as the gallery.
5. **The fielders.** The gallery's figures (bigger in the outfield), standing where the sim puts them for this batter's
   shift, facing the plate. The lit gaps are cyan bands on the grass, from 190 ft to just short of the wall.
6. **The view.** The world fills the slot full width from the header to the controls at both sizes (`portraitFill`, as
   #765), with no dark sides at 375 × 667.
7. **The count board and radar.** As the gallery, a little smaller: the count board is 120 × 48, with "PERFECT ×n"
   under it while a streak runs; the radar is 76 × 64, with the shift named in cyan.
8. **01 start.** The build frame is about 25 s into a real innings ("Ball 1"). The coach card ("Swing or take") shows
   only in the first 4.5 s, so it is not in this frame.
9. **02 play.** The call chip ("Strike 1") sits over the pitcher. The frame is between pitches, so no lens or wake
   shows. The lens, when it shows, is the 2D overlay's, with a gold ring where the gallery's has a cyan spin arrow.
10. **03 play.** The gallery's frame is a gap hit on a following camera ("Gap hit, double", "Perfect contact"). The
    left-alone innings has no hit, so this frame is a pitch on its way, with "Read Curveball, topspin" at 390 × 844.
    The flawless innings' 19 hits are the run behind frame 04.
11. **04 win.** The flawless innings ends on the clock, so the finish reads "19 runs!" with "14 home runs, 5 gap hits,
    the clock beaten". The camera is lifted to the Joulz Park board, and fireworks burst beside and over it. The edge is
    gold (the signed rule; the gallery's frame was green). "Home run!" with its distance shows when the last pitch is a
    home run (the gallery's case).
12. **05 loss.** "Strike three" over a red edge and a red dim, with the lights down (exposure 0.8), as the gallery.
    This innings ends with the bases empty (the gallery's were loaded), and the zone is not filled red.
13. **06 reveal.** Practice's reveal (the gauge, tier, breakdown line, Back / Play again), not the room strip with "of
    200" under the number (rooms use the shared AnswerReveal strip). Its picture is the field from above with each
    batted ball as a dot, not the gallery's 3D spray arcs. Its stats are "Home runs", "Gap hits" and "Good takes".
14. **The controls.** The Contact | Power switch beside the "Swipe to swing" pad, with the hint under them, as the
    gallery. The pad's edge is gold while a pitch is live.
15. **The ball.** The sim's ball at its distance: 2.2 px at the release, growing to 11 px at the plate against the
    92 px zone. three-sports-check proves the 3D ball keeps that size against the zone at every flight share. After
    the plate it holds where it crossed the zone.
16. **07 easy.** The timing ring is shown on the ball at the release, as it starts closing; the gallery's frame shows it
    near the plate. The lens reads "Read Fastball, backspin" (the gallery's reads a changeup).
17. **08 normal.** "Straight up" on this deal (the gallery's "Pull shift"). The frame is between pitches ("Strike
    three!"), so no lens shows.
18. **09 hard.** No lens, as the gallery. "Same tunnel" shows on a tunnelled pitch only, and there is none in this frame.
    A runner stands on second.
19. **10 expert.** "Climbs the wall" sits by the centre fielder at the wall, as the gallery, placed through the 3D
    camera. "Low arm slot" shows on a low-slot pitch only, and there is none in this frame. "Deep pull shift" as the
    gallery.

At 375 × 667 ([sheet-375x667.jpg](sheet-375x667.jpg)), beyond the nineteen above:

20. **The world's size.** The 3D park fills the slot (375 × about 480) with the same camera, so less of the stands shows
    above the field than at 390 × 844. The 2D overlay is drawn 390 world px wide and scaled to 375, so its words are
    about 4 % smaller.
21. **03 play.** At this size the frame caught the gap between pitches, so no ball or lens shows.

The 2D fallback (no 3D) draws the same 390-wide view at the slot's height, with the top of the park cut to fit so the
plate stays at the bottom.

## Checks: arcade-play-check

arcade-play-check fails for Home Run on its layout lines only, all from `portraitFill`, left alone as Joe asked:
- the world-aspect line (390:656);
- the 16 px lines (play column and lowest control 16 px above the bottom, with and without a home bar).
