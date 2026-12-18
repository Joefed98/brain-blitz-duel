# Flightpath (bullseye) build vs its signed gallery, 390 × 844

Sheets: `sheet-390x844-a.png` (start, play 1, play 2), `sheet-390x844-b.png` (win, loss, reveal, and the app's live play
frame), `sheet-390x844-levels.png` (Easy, Normal, Hard, Expert); `build-375x667-start.png` and `build-375x667-play.png`
for the small phone. The mockup is draft PR 754's `docs/mockups/retired-return-dec-2026/bullseye/390x844/` (round 2,
the signed one). Build frames: the real app (practice, `?game=bullseye`) for the start card, the live play frame and the
reveal; the game's own renderer on oracle runs of a dealt seed (14111935), under the app's header, for play 1, play 2,
win, loss and the levels (the same pixels the stage draws in its 390 × 792 box). The play 1 and level frames hold the
draw 40 to 50 ticks longer than the oracle does, so that the breath ring shows (display only; the oracle lets go as
soon as it can).

Every difference:

1. **Header**: the app's current game header (small name, timer bar), not the gallery's shared header (#739, a gallery
   only so far). Same for every game in this build.
2. **Reveal**: the app's current AnswerReveal with the signed "of 200" under the number, not reveal B (#745, a gallery
   only): no Charged word beside a Breakdown button, no close-up of the boss behind the score, stars beside the arc. The
   game's own reveal art is the boss close up with all twelve arrows (the gallery's reveal picture), with the gallery's
   three pills ("6 inner tens", "3 hoops", "2 calm ends") and the rings by end. (The build's reveal frame is the capture
   tool's idle run: 0 points.)
3. **Chase camera (play 2)**: not built. The gallery's play 2 shows the arrow big from a camera behind it, with "58 m/s";
   the build keeps the shooter's camera and draws the arrow in flight with its gold trace and cyan fletching, from the
   bow's grip onto the sim's own path (exact at the hoop and on the face). A camera move mid-round would also move every
   other piece of art away from the sim's bounds.
4. **Range depth**: the range is drawn compressed along its length (display only: 18 m reads as about 3 m), so the boss
   sits higher and larger and the deck reaches further up the screen than the gallery's. The face's size, the rings,
   the X and the hoop are the sim's own (rule 3); only the distance between them is squeezed.
5. **Hoops**: a hoop stands on the line of a full-draw arrow to the gold, so from the shooter's eye it sits over the
   face (the gallery draws it off to the left of the boss, where no arrow at the gold could pass). Its size is the
   sim's (9 cm).
6. **Easy has hoops**: five on arrows 8 to 12 (the design page said Easy has none: the hoop part could not be full, and
   every dealt seed must reach 200). Normal's hoops start at arrow 7 (the design page: ends 3 and 4).
7. **Bollards and festoon**: four pairs of bollards with pools of light along the deck and one festoon of thirteen
   bulbs across the range, in front of the trees; the gallery draws five or six pairs, the last few far down the range,
   and the festoon higher.
8. **Far trees** (the design page's fix): three layers of crowns and a row of poplars behind the range, richer than the
   gallery's flat silhouettes.
9. **Light**: a warmer late-afternoon sky, the deck lit by brass strip lights; the gallery's round 2 is a little darker.
   The breath hold dims the range to a spotlight on the sight in both.
10. **Flags and windsock**: two orange flags on tall poles either side of the range and a windsock, drawn in the near
    layer in both views; they lean with the wind. Expert's gust streamer shows while a gust blows.
11. **Wind pill**: "Wind ← N" or "Wind calm" (Easy); Hard adds "changing" in red; Expert shows the number too (as the
    gallery frame does, against the design text's "no number").
12. **Pills**: "End N of 4" left, "Arrow N of 3" from the second arrow of an end, the wind right, as the gallery.
13. **Tags**: "On line for the hoop", "Through the hoop", the score tag after an arrow lands ("10 + hoop"), "Gust",
    "Sliding" with orange arrows, and the bob's arrows on Expert, as the gallery; they sit where the sim puts the hoop
    and boss, so their places differ frame by frame from the gallery's.
14. **Sight**: a gold ring with a green dot at the sim's sight; at full draw the cyan breath ring fills with ticks and
    "Holding breath 0.9 s", then "Steady" or "Out of breath", as the gallery.
15. **Win**: gold 4 px edge (the gallery's frame is green; gold is Joe's signed fix), "Dead centre!" for an X on the
    last arrow or "In the gold!", with "Last end X, X, X. Six hoops through."; the inner ten lights gold and sparks fly.
16. **Loss**: red edge and the world dimmed, "Off the boss", "Wide in the gust", "Caught by the gust" or "Short of the
    gold" by the last arrow, or "Time's up" with "Time's up on end N: k arrows still in the quiver".
17. **Win/loss rule**: the edge follows the last arrow (9 or better: gold; otherwise, or time: red), as the gallery's
    two frames read.
18. **Coach**: one card on the first arrow ("Pull back to draw…") and the pull dots under the finger, as the gallery's
    start frame. The live drag draws the dots from where the finger went down.
19. **Controls bar**: the quiver of twelve in four groups with "N left", the Draw and Breath meters and the hint line, as
    the gallery; the hint lines are the gallery's.
20. **Intro card**: the build's world-only still of the range (no pills or controls), narrower than the gallery's intro
    frame; the caption "Pull down to draw, hold still to steady your breath, let go: twelve arrows at the gold, wind
    and all."
21. **A tap shoots nothing**: a let-go with almost no draw leaves the arrow on the string (sim and stage agree).
22. **3D**: the 3D view (src/lib/three/games/flight3d.ts) draws the deck, bollards, festoon, boss and hoop on the same
    camera, with the 2D backdrop and near layer; behind the 3D switch like every other 3D view (off by default;
    `?3d=bullseye` in a development build).
