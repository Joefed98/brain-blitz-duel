# Swerve (swerve) build vs its signed gallery, 390 × 844

Sheets (each a mock | build pair, 390 × 844): `sheet-390x844-a.png` (start, play 1, play 2, win),
`sheet-390x844-b.png` (loss, reveal), `sheet-390x844-levels.png` (Easy, Normal, Hard, Expert);
`build-375x667-start.png` and `build-375x667-play.png` for the small phone. The mockup is draft PR 754's
`docs/mockups/retired-return-dec-2026/swerve/390x844/` (round 2, the signed one).

Every build frame is the real app (Practice, 3D on at the full tier, as on a capable phone), shot by
`scripts/shots/comebacks-frames.ts` (re-shot 18 Dec 2026 for Joe's review of PR 765): start is an idle run's first
second; play, win and the levels are played oracle runs of dealt seeds (the logs the game's check proves reach 200
through the server replay); the loss is a run that stops short (or, for Swerve, flies straight); the reveal is the
played 200 run's own AnswerReveal. The header shows the live run score. Win and loss are the in-world finish (gold or
red edge and the words), which the stage now holds for 2.6 s before the reveal (`endHoldMs`; before this fix the
reveal replaced the world within a frame, so no player ever saw them).

Differences common to all four games:

- **Header**: the app's current game header (small name, live score, timer bar), not the gallery's shared header
  (#739, a gallery only so far).
- **Reveal**: the app's current AnswerReveal with the signed "of 200" under the number, not reveal B (#745, a gallery
  only): no level word beside a Breakdown button, no game picture behind, the parts in the card under the arc.
- **Win edge**: gold (Joe's signed fix) where a gallery frame is green or red-headed.
- **Header score**: the build's numbers are the run's own; the gallery's are illustrative.

Every other difference:

1. **Rocks** (review fix): teal rocks are dark rock with glowing teal veins (a vein map on a bumped rock skin) and iron
   rocks dark textured metal, in 3D, never grey wireframe spheres. They stay round (rule 3: the gallery's lumps reach
   10 to 20 % past the collision circle); the gallery's iron is lighter, with large flat facets.
2. **Loss break-up** (review fix): on a breach the ship's wings tear apart and tumble, with a white-pink burst, gold and
   teal debris and sparks, as the gallery; the gallery's frame is the burst at its peak with "Iron: last shield", the
   build's a moment later with the debris spread.
3. **Engine glow** (review fix): two engine cores with halos and flickering flames under the wings.
4. **Ship**: a flatter gold chevron seen more from behind than the gallery's thick wedge; it rides lower or higher in
   frame as the player steers (the play frames catch it to the side).
5. **Field density** (round 2 review fix, swerveRev 3): the field is the gallery's busy belt, twenty to thirty rocks in
   view at every level, mostly teal with some iron, smaller than rev 2's (big 16 u, small 9, iron 13 to 17). The
   gallery's far sky also has many specks of rock beyond the two seconds of field the build draws, and its rocks are
   lumpier (rule 3 keeps the build's round). A rock passing right beside the ship is still drawn at its true size, so a
   close one looks large for a moment, as in the gallery's play 2.
6. **Shards**: small cyan squares at the sim's cloud radius, finer than the gallery's glowing cubes.
7. **Split tag, bolts and near-miss ring**: shown only on the ticks they happen.
8. **Easy's lock-on**: "Locked" ring round the whole rock under the sight, where the gallery draws a crosshair beside it.
9. **Hard**: the canyon walls are the sim's wall rocks (20 u) at the box's sides, fewer and smaller than the gallery's
   walls of iron; the level frame catches a stretch without them.
10. **Expert**: the storm tints the sky and streaks it with debris lines; the gallery's sky is brown throughout. The
    "Drifting" tag and arrow show on drifting rocks.
11. **Start**: the build's start frame is an idle run's first second, the field already arriving round the coach card.
12. **Fire button**: round red ring, the gold "Lance" tile when full, "Round over" at the end, as signed.
