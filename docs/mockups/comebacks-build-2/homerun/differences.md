# Home Run (homerunRev 7): the build beside its signed gallery

Sheets: [sheet-390x844.jpg](sheet-390x844.jpg) (frames 01–06), [levels-390x844.jpg](levels-390x844.jpg) (07–10),
[sheet-375x667.jpg](sheet-375x667.jpg). Mockup frames from draft #754 (`docs/mockups/retired-return-dec-2026/homerun/`,
round 2, signed 18 Dec 2026); build frames from `bun scripts/shots/capture.ts homerun` with the rev-7 driver
(`scripts/shots/drivers/homerunV7.ts`, the flawless batter's real innings cut at each frame; the level frames are a
random real deal at that level, so their count, shift and pitch differ from the mockup's).

Every difference, frame by frame:

1. **2D, not 3D (all frames).** The gallery is a three.js night park; the build keeps the live game's 2D park (the
   2D renderer is the fallback the design page names) with every rev-7 element drawn on it: the grown ball, the lens,
   the coloured wakes, the lit gaps, the radar, the chips. So the light towers, the fans' depth, the padded wall and the
   "Joulz Park" scoreboard are the 2D park's (the stands, the 334 / 365 / 400 boards, the DEEP / JOULZ signs).
2. **The batter (all frames).** The 2D park's batter is Captain Joulz's black kit with gold trim, not the gallery's navy
   #7 with a cool rim light; he stands at the 2D plate's place (right of centre), not the gallery's left.
3. **The camera (all frames).** One fixed view from behind the plate (the 2D park's warp); the gallery's frame 03 and 04
   follow the ball into the outfield. The hit is shown as its trail and landing ring from the plate.
4. **The view (all frames).** 390 × 656, the world's rows 64 down (`HR7_CROP`), filling the play area full width to the
   controls at 390 × 844 (play area 52–700, 8 px above the controls). At 375 × 667 the view scales whole and keeps its
   aspect, so it is narrower than the screen with dark sides (arcade-play rules), as Top Bins.
5. **The header (all frames).** The shared arcade header (game name, live score, menu, the clock bar), not the
   gallery's icon-tile header with "Practice, Easy" under the name.
6. **The count board (all frames).** B three dots, S two, O two, the diamond and the runs, as the gallery, a little
   smaller (120 × 48) with "PERFECT ×n" under it while a perfect streak runs (not in the gallery).
7. **The radar (all frames).** The field as a fan with the seven fielders and the lit gaps, the shift named in cyan
   under it, as the gallery, smaller (76 × 64).
8. **Lit gaps (01–03, 07–10).** Drawn as cyan bands from 190 ft to just short of the wall (brighter for the gap the
   last ball went into), where the gallery lights the grass between fielders in 3D.
9. **01 start.** The coach card has the gallery's words; it shows for the first 4.5 s, as the first pitch is released at
   5 s on rev 7 (the gallery shows no pitch in the frame either). The build shows the 2D park's fielders at their
   places, the gallery the 3D ones.
10. **02 play.** The build's pitch in this frame is a changeup (green wake, "Read Changeup, slow tumble"), the
    gallery's a curveball (red wake, "Read Curveball, topspin"); the deal decides. The lens has a gold ring, the
    gallery's a cyan spin arrow round it.
11. **03 gap hit.** The call is two chips at the middle of the field ("Gap hit, triple" in gold, "Perfect contact" in
    cyan), where the gallery puts "Gap hit, double" at the top right and "Perfect contact" by the plate on a camera
    following the ball.
12. **04 win.** The flawless innings ends on the clock, so the finish reads "19 runs!" with "14 home runs, 5 gap hits,
    the clock beaten" under a gold edge; "Home run!" with its distance and runs shows when the innings' last pitch is a
    home run (the gallery's case). The edge is gold (the signed rule; the gallery frame was green). No "Joulz Park"
    board flashing; the fireworks over the stands are drawn on a home-run win but are off in the capture (reduced motion).
13. **05 loss.** "Strike three" with "Bases empty, caught looking. Three out." under a red edge and a red dim, as the
    gallery; this deal's last strike comes with the bases empty (the gallery's are loaded). The zone is not filled red.
14. **06 reveal.** Practice's reveal (the gauge, the tier, the breakdown line, Back / Play again), not the room strip
    ("of 200" under the number) in the gallery frame; the room strip is the shared AnswerReveal. The picture is the
    field from above with each batted ball as a dot (gold home run, cyan gap hit, white hit, red ring caught), not the
    gallery's 3D spray arcs; the stats are "Home runs", "Gap hits", "Good takes", as the gallery's three chips.
15. **The controls (all frames).** A Contact | Power switch (two 44 px targets, the chosen one white) beside the
    "Swipe to swing" pad, and the hint under them, as the gallery. The pad's edge is gold while a pitch is live (the
    gallery's gold edge in 03 and 04); the switch is disabled only when the round is locked.
16. **07 easy.** The timing ring closes on the ball as it comes in; the frame here caught the ball after the plate, so
    no ring shows (the gallery's does). The lens and "Read Changeup, slow tumble" as the gallery.
17. **08 normal.** "Oppo shift" on this deal (the gallery's "Pull shift"); the lens names the pitch, as the gallery.
18. **09 hard.** No lens; "Same tunnel" shows on a tunnelled pitch only (none in this frame's pitch). Wakes stay on Hard
    and Expert (the open question in the design page; kept, as the gallery draws them).
19. **10 expert.** "Climbs the wall" sits by the centre fielder at the wall on every Expert pitch, as the gallery; "Low
    arm slot" shows only on a low-slot pitch (none in this frame), "Same tunnel" on a tunnelled one (shown here).
20. **The ball.** Drawn at the sim's size, 2.2 px at the release growing to 11 px at the plate (the design page's build
    fix; the gallery still drew the old 6.5 px sim ball).

At 375 × 667 ([sheet-375x667.jpg](sheet-375x667.jpg)), beyond the twenty above:

21. **The world's size.** The play area is about 375 × 480, so the 390 × 656 view scales whole to about 285 × 480,
    with the 2D park's own scenery (stands and lights) beside it, where the gallery keeps the field full width and
    flattens its camera. This is the arcade play rule every arcade world keeps (whole, its own aspect; the edge-to-edge
    mode breaks arcade-play-check), the same decision as Top Bins. Everything on the field (board, radar, chips, lens,
    finish words) scales with it, so the count board's and radar's small words are about 7 px tall.
22. **The controls.** Full width, as the gallery, with the hint at 11 px under them.
23. **06 reveal.** Practice's reveal at its 375 layout: the breakdown line takes two lines with "See breakdown" under
    it, and the celebration figure crosses "First game, this one" while it plays (the shared reveal, every game). The
    home runs land over the fence and stack, so fourteen read as one gold dot.
