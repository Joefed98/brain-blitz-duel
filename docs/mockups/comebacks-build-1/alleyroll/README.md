# Ringer (alleyroll) build vs its signed gallery, 390 × 844

Sheets (each a mock | build pair, 390 × 844): `sheet-390x844-a.png` (start, play 1, play 2, win),
`sheet-390x844-b.png` (loss, reveal), `sheet-390x844-levels.png` (Easy, Normal, Hard, Expert);
`build-375x667-start.png` and `build-375x667-play.png` for the small phone. The mockup is draft PR 754's
`docs/mockups/retired-return-dec-2026/alleyroll/390x844/` (round 2, the signed one).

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

1. **Marquee and lamps** (review fix): the RINGER sign is a lacquer marquee ringed by 11 bulbs top and bottom; nine
   lamps on each frame post and twelve lamps down each side of the lane chase in turn, as the gallery. The build's bulbs
   are smaller and closer together than the gallery's, and the gallery's tall posts and the gap between the marquee and
   the board are gone (the marquee sits on the board's top).
2. **Camera and cabinet**: the board is the sim's board (deeper than wide), so it stands a little more upright and
   larger in frame.
3. **Ball size**: drawn at the sim's radius (9 px on a 200 px lane), about half the gallery's ball (rule 3).
4. **Speed lanes**: where the sim has them (lane y 200–470), ahead of the waiting ball, shorter than the gallery's.
5. **Light trail**: the gallery's white curve of the last roll is not drawn; the ball itself rolls the sim's path.
6. **Ring**: six cream cups with brass rims on a maroon dais, the called cup gold, as the gallery; the cups are larger
   and closer together (drawn at the catch radius plus the ball's). Expert's outer ring overlaps the pockets' area.
7. **Pills**: "Called 60 ×2" (the sim's cup is 60); the gallery said "Called 40 ×2". "Streak n" replaces the called
   pill from a streak of 3.
8. **Labels**: "100" under each pocket (the gallery put it beside); 40/30/20 and 10 match; 50 sits under the dais.
9. **Win**: "All nine in!" with the called and bank counts; no confetti, no "+80" float, no ball in the last cup.
10. **Loss**: "Time's up" with "n of 9 scored" (or "Gutter ball" when the last ball scored 0), the world dimmed.
11. **Coach**: one line card on the first ball, as the gallery; its words wrap to two lines.
12. **Easy's aim guide**: shown only while swiping, so not in these frames; the gallery shows a fixed dotted arc.
13. **Tags**: Boost, Pin, Reverses, Dead panel, Bank +5, ×2 as the gallery; "Reverses" can cover the right pocket on
    Hard and Expert.
14. **Levels**: the build's level frames are four seconds into each level's played run, so the ball and tags sit where
    that run has them, not where the gallery placed them.
