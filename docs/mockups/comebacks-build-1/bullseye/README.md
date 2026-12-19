# Flightpath (bullseye) build vs its signed gallery, 390 × 844

Sheets (each a mock | build pair, 390 × 844): `sheet-390x844-a.png` (start, play 1, play 2, win),
`sheet-390x844-b.png` (loss, reveal), `sheet-390x844-levels.png` (Easy, Normal, Hard, Expert);
`build-375x667-start.png` and `build-375x667-play.png` for the small phone. The mockup is draft PR 754's
`docs/mockups/retired-return-dec-2026/bullseye/390x844/` (round 2, the signed one).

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

1. **Hoop** (review fix): drawn whenever the arrow in play has one ("Thread the hoop"): a gold ring at the sim's
   radius with a dark backing ring and a soft halo, lit when the arrow is on line, in 2D and 3D. Hoops stand on the
   later arrows only (Easy from arrow 8, Normal 7, Hard and Expert 4), so the play 1, win and level frames (earlier
   arrows or after the last) have none; the gallery draws one in most frames.
2. **Arrow in flight** (review fix): the arrow is drawn in flight from bow to boss, long and close at first and
   shrinking toward the boss, with its fletching, pile and a "37 m/s" speed pill (play 2). The gallery's play 2 uses a
   chase camera behind the arrow; the build keeps the shooter's camera (a camera move would take every other piece of
   art off the sim's bounds).
3. **Hoop position**: on the line of a full-draw arrow to the gold, so it sits over the face (the gallery draws it off
   to the left, where no arrow at the gold could pass).
4. **Range depth**: drawn compressed along its length, so the boss sits higher and larger than the gallery's.
5. **Far trees** (the design page's fix): three layers of crowns and a row of poplars, richer than the gallery's.
6. **Light**: a warmer, brighter afternoon; the gallery's round 2 is darker with a festoon of lit bulbs higher up.
7. **Breath ring**: the gallery's frames show the cyan breath ring with "Holding breath 0.9 s"; the build's frames
   catch the oracle between draws, so the ring is not up in these frames (it shows while a draw is held).
8. **Hard and Expert**: "Sliding" with its arrows and the Expert bob show on the ends that have them; the build's level
   frames are earlier ends, so they show the "changing" wind (Hard) and "Gust" tags (Expert) instead.
9. **Win**: "Dead centre!" with the last end's rings and hoops; the inner ten lights gold.
10. **Loss**: "Time's up" with "k arrows still in the quiver" in the build's frame (a run that stopped shooting); the
    gallery's frame is "Wide in the gust", which the build shows when the last arrow misses in a gust.
11. **Pills, coach and controls bar**: as the gallery.
