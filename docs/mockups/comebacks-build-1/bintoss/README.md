# Swish (bintoss) build vs its signed gallery, 390 × 844

Sheets: `sheet-390x844-a.png` (start, play 1, play 2), `sheet-390x844-b.png` (win, loss, reveal),
`sheet-390x844-levels.png` (Easy, Normal, Hard, Expert); `build-375x667-start.png` and `build-375x667-play.png` for the
small phone. The mockup is draft PR 754's `docs/mockups/retired-return-dec-2026/bintoss/390x844/`. Build frames: the
real app (practice, `?game=bintoss`) for start, play 1 and reveal; the game's own renderer on oracle runs of dealt seeds,
under the app's header, for play 2, win, loss and the levels (the same pixels the stage draws in its 390 × 792 slot).

Every difference:

1. **Header**: the app's current game header (small name, timer bar), not the gallery's shared header (#739, a gallery
   only so far). Same for every game in this build.
2. **Reveal**: the app's current AnswerReveal with the signed "of 200" under the number, not reveal B (#745, a gallery
   only): no Charged word beside a Breakdown button, no pier picture behind, stars beside the arc. The game's own reveal
   lines show the gallery's three pills ("9 of 10 in", "4 called", "85 bank points") with ✓/✕ per throw below them.
   (The build's reveal frame is the capture tool's idle run: 0 points.)
3. **Bucket**: no handle (the sim's bucket is a rim and a wall; a handle would be drawn art with no collision, rule 3).
   Its size is the sim's (rim r 24, 44 tall), a little smaller in frame than the gallery's.
4. **Ball**: drawn at the sim's radius (6 px), much smaller than the gallery's ball held at the foot of the screen; it
   waits on the deck in front of the bucket at the sim's start point (60 px up).
5. **Glass shelf**: a vertical pane on a two-legged stand (the pane is what the ball banks off; the legs collide too),
   not the gallery's tilted shelf on one post. The gallery's shelf had no face a ball could bank off into the bucket.
6. **Item placement**: items stand where their bank reaches the bucket (the deal places each one on a bank line to the
   bucket), so they sit closer to the bucket and nearer the rail than in the gallery; books stand on a stool as drawn,
   crates are a two-crate stack. Item size is the sim's collision box.
7. **Fan**: a small desk fan on a post (collision is the post) facing across its stream; the gallery's large fan on a
   crate is not built (the crate would be a second item).
8. **Wind lines**: the fan's stream is the sim's box, drawn as faint lines; the gallery's "Push" tag shows on Normal when
   a fan is in the set-up.
9. **Throw arc**: no light trail of the last throw in still frames; the ball itself flies the sim's arc.
10. **Glass value**: "×2" with a floor: glass first is worth 10 (the design page said only ×2, which pays 0 when it comes
    first and would make glass-first shots worthless).
11. **Easy's mix**: Easy's ten items are always five fans, four pads and one books or crate (exactly 120 bank points, so
    the bank part can be full with one item a throw). The gallery's Easy frame shows books.
12. **Calls**: chips name items ("Crate", "Pad") and Expert's combos ("Books + pad"); Expert has no "No call" chip,
    since its bank points count only on a called shot. The gallery's Expert frame showed "Fan + pad" with "Fan" and
    "Glass" singles, as built.
13. **Pills**: "Throw N of 10" left; right "One item" (Easy), "Set-up bank" / "Called …" (Normal), "Moving shelf" /
    "Moving fan" (Hard), "Calls only" (Expert), "Streak N" from three in a row, as the gallery.
14. **Tags**: values float over each item ("+5 books", "×2 glass", "+15 fan"); "Bucket 10" on Normal; "Rolling cart" under
    Expert's cart; moving items show their travel arrow. Tags stack upwards when they would overlap.
15. **Win**: gold 4 px edge (the gallery's frame is green; gold is Joe's signed fix), "Called it!" when the last throw was
    a called basket, else "Ten from ten!" or "Sunk it!", with a count line; gold sparks over the bucket; no "+30" float.
16. **Loss**: red edge, "Time's up" (or "Rimmed out", "Cracked", "Missed" by the last throw) with "7 of 10 thrown, 7 in";
    the world dimmed. The gallery's loss shows the cracked glass; the build shows cracks on glass that cracked.
17. **Win/loss rule**: the edge follows the last throw (in: gold; out or time: red), as the gallery's two frames read.
18. **Coach**: one card on the first throw ("Drag back from the ball, let go"), as the gallery's start frame.
19. **Aim guide**: dotted while dragging, its length the level's (Easy 90 ticks, Normal 30, Hard 14, Expert none); not
    drawn in still frames.
20. **Intro card**: the build's world-only still of the pier (no pills or controls), narrower than the gallery's intro
    frame.
21. **3D**: the 3D view (src/lib/three/games/swish3d.ts) draws the same scene and camera, behind the 3D switch like every
    other 3D view (off by default; `?3d=bintoss` in a development build).
