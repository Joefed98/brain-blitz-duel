# Ringer (alleyroll) build vs its signed gallery, 390 × 844

Sheets: `sheet-390x844-a.png` (start, play, win), `sheet-390x844-b.png` (loss, reveal, intro card),
`sheet-390x844-levels.png` (Easy, Normal, Hard, Expert); `build-375x667-start.png` for the small phone. The mockup is
draft PR 754's `docs/mockups/retired-return-dec-2026/alleyroll/390x844/`. Build frames: the real app (practice,
`?game=alleyroll`) for start, intro and reveal; the game's own renderer on oracle runs, under the app's header, for
play, win, loss and the levels (the same pixels the stage draws in its 390 × 792 slot).

Every difference:

1. **Header**: the app's current game header (small name, score, timer bar), not the gallery's shared header (#739,
   a gallery only so far: not built in the app). Same for every game in this build.
2. **Reveal**: the app's current AnswerReveal with the signed "of 200" under the number (`build-390x844-reveal-of200.png`;
   `sheet-390x844-b.png` was taken before it and still says "points"), not reveal B (#745, a gallery only): no Supercharged
   word, no game picture behind, stars beside the arc. The game's own reveal lines show the gallery's three pills
   ("3 called cups", "2 banks", "7 in a row") with the parts below them.
3. **Camera and cabinet**: the board is the sim's board (deeper than wide), so it stands a little more upright and
   larger in frame; the gallery's tall posts and the gap between the marquee and the board are gone (the marquee sits on
   the board's top). The fair's bulb strings at the sides are soft glows, not bulbs.
4. **Ball size**: drawn at the sim's radius (9 px on a 200 px lane), about half the gallery's ball, because what is
   drawn must be what collides (rule 3).
5. **Speed lanes**: where the sim has them (lane y 200–470), so they sit ahead of the waiting ball, shorter than the
   gallery's, which ran from the release line to the controls.
6. **Lane length**: the lane runs to the controls bar as in the gallery; the gallery's light trail of the last roll
   (white curve) is not drawn.
7. **Ring**: six cream cups with brass rims on a maroon dais, the called cup gold, as the gallery; the cups are larger
   and closer together (drawn at the catch radius plus the ball's). Expert's outer ring overlaps the pockets' area.
8. **Pills**: "Called 60 ×2" (the sim's cup is 60, so ×2 is 120); the gallery said "Called 40 ×2", which matched no
   rule on its own design page. "Streak n" replaces the called pill from a streak of 3 (the gallery's frame 02 showed
   both in different frames).
9. **Labels**: "100" under each pocket (the gallery put a small 100 beside it); tower labels 40/30/20 and 10 match. The
   50 label sits under the ring's dais on the build.
10. **Win**: gold 4 px edge (the gallery's frame shows green; gold is Joe's signed fix), "All nine in!" with
    "5 called, 6 banks"; no confetti, no "+80" float, no ball shown in the last cup.
11. **Loss**: red edge, "Time's up" when the last ball scored (the gallery's "Gutter ball" shows when the last ball
    scored 0), "Time's up: 5 of 9 scored", the world dimmed.
12. **Coach**: one line card on the first ball over the board's foot, as the gallery; its words wrap to two lines.
13. **Easy's aim guide**: shown only while swiping (none in a still frame); the gallery showed it as a fixed dotted arc.
14. **Intro card**: the build's world-only still (no pills or controls: at card size their words would be cut); the
    gallery's intro shows a full play frame. The pocket "100"s touch the card's edges at this size.
15. **Tags**: Boost, Pin, Reverses, Dead panel, Bank +5, ×2 as the gallery; "Reverses" sits beside the ring and can
    cover the right pocket on Hard and Expert.
16. **3D**: the 3D view (src/lib/three/games/ringer3d.ts) draws the same scene and camera, behind the 3D switch like
    every other 3D view (off by default; `?3d=alleyroll` in a development build).
