# Swerve (swerve) build vs its signed gallery, 390 × 844

Sheets: `sheet-390x844-a.png` (start, play 1, play 2), `sheet-390x844-b.png` (win, loss, reveal: the game's reveal art and
the app's reveal), `sheet-390x844-levels.png` (Easy, Normal, Hard, Expert); `build-375x667-start.png` and
`build-375x667-play.png` for the small phone, `build-390x844-reveal-of200.png` for the "of 200" strip. The mockup is
draft PR 754's `docs/mockups/retired-return-dec-2026/swerve/390x844/` (round 2, the signed one). Build frames: the real
app (practice, `?game=swerve`) for the start frame and the reveal; the game's own 2D renderer on the oracle's run of a
dealt seed (301794028), under the app's header, for play 1 (tick 400), play 2 (tick 640, the Lance ready), win, loss
(the same run with every input zeroed) and the levels (tick 1000), the same pixels the stage draws in its 390 × 792 box.
The 3D view (behind the switch) draws the same scene.

Every difference:

1. **Header**: the app's current game header (small name, timer bar), not the gallery's shared header (#739, a gallery
   only so far). Same for every game in this build.
2. **Reveal**: the app's current AnswerReveal with the signed "of 200" under the number, not reveal B (#745, a gallery
   only): no Supercharged word beside a Breakdown button, no art behind the score. The game's own reveal art (shown on a
   scored run; the app's frame is the capture tool's idle run, 0 points) is the gallery's: the planet, a few rocks left
   far behind, the ship close up and the three pills ("109 shards", "28 near misses", "20 Lance breaks").
3. **Rock shapes**: round (32-point outlines swinging 0.5 % of the radius; in 3D an icosphere within ±0.4 %), where the
   gallery's are lumpy. The gallery's lumps reach 10 to 20 % past the round: at the ship that is 10 to 40 px of art
   that would not collide (CLAUDE.md rule 3). The facets and teal veins are kept.
4. **Iron colour**: dark metal with a few bright facets toward the light; near the camera more facets catch the light
   than in the gallery, so a close iron rock reads lighter grey than the gallery's slate.
5. **Ship**: the gallery's ship is a thick gold wedge seen from above and behind; the build's chevron is flatter and
   seen more from behind (the chase camera sits just behind and above it), its wing tips at the sim's 10 u ship radius.
6. **Field density**: the gallery fills the sky with many small far rocks; the build draws the dealt field (the next
   two seconds of waves) plus display-only scenery rocks well outside the box, so the far sky is emptier, most of all on
   Easy (the sparse level).
7. **Shards**: the gallery's shards are large glowing cubes; the build draws each cloud as small cyan squares at the
   sim's cloud radius (36 u), so the win frame's spray is finer.
8. **Easy's lock-on**: the build draws the "Locked" ring round the whole rock under the sight (the sim's 28 u lock), the
   gallery a small crosshair beside it.
9. **Split tag and bolts**: the gallery's play frames show a bolt in flight and a "Split" tag on a fresh split; the
   build shows these only on the ticks they happen (frames at other ticks have none).
10. **Hard**: the gallery's iron canyon walls fill both edges; the build's canyon walls are the sim's wall rocks (r 30)
    at the box's sides, fewer and further out, tagged "Iron canyon". The spinning cluster tag shows only while a cluster
    is in view.
11. **Expert**: the gallery's storm turns the whole sky brown; the build tints it and fades the far field (the sim's
    storm stretch), and the drift arrow is drawn across the rock's own path.
12. **Loss frame**: the gallery shows the hit burst and "Iron: last shield"; the build's frame is 40 ticks after the
    breach (the ship tumbling, no burst left) with "Hull breached / Shields gone at 27 s".
13. **Play 2**: the gallery adds the near-miss ring with "Near miss +1 charge" and a dotted steer hint on the same frame
    as "Lance ready"; the build shows the ring on the near-miss tick only.
14. **Win edge and loss edge**: gold on a clean run, red on a breach, as signed; a win with hits says "Through the
    field!" with the shields left (the gallery shows only the clean run).
15. **Fire button**: round red ring, the gold "Lance" tile when the meter is full, "Round over" at the end, as signed;
    the touch target is a separate 72 px control so a thumb can fire while the other drags.
