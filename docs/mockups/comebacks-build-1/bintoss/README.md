# Swish (bintoss) build vs its signed gallery, 390 × 844

Sheets (each a mock | build pair, 390 × 844): `sheet-390x844-a.png` (start, play 1, play 2, win),
`sheet-390x844-b.png` (loss, reveal), `sheet-390x844-levels.png` (Easy, Normal, Hard, Expert);
`build-375x667-start.png` and `build-375x667-play.png` for the small phone. The mockup is draft PR 754's
`docs/mockups/retired-return-dec-2026/bintoss/390x844/` (round 2, the signed one).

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

1. **Glass shelf** (review fix): a real tilted glass slab on one centre post, as the gallery (it was a vertical pane on
   a two-legged stand). The sim changed with it (binRev 10, never dealt before this fix): the ball banks off the slab's
   tilted face, the post collides, and the deal was re-proved (every seed reaches 200 at every level).
2. **Books** (review fix): a stack of colour-covered books with cream page edges on a stool, as the gallery.
3. **Fan** (review fix): a desk fan on a stand with a cage and turning blades, and its wind stream lines, whenever a
   fan is dealt; the gallery's large fan on a crate is not built (the crate would be a second item).
4. **Ball**: drawn at the sim's radius (6 px), much smaller than the gallery's ball held large at the foot of the
   screen; it waits on the deck in front of the bucket at the sim's start point.
5. **Bucket**: no handle (no collision, rule 3); its size is the sim's, a little smaller in frame.
6. **Item placement**: items stand where their bank reaches the bucket (the deal places each on a bank line), so they
   sit closer to the bucket than in the gallery; pad and crate places differ from the gallery's frames.
7. **Hard and Expert**: the gallery's Hard frame shows a moving shelf with its arrow and Expert a rolling cart; the
   build's level frames show whatever that seed dealt at that moment (moving items carry their travel arrow when they
   are dealt).
8. **Throw arc**: no light trail of the last throw.
9. **Glass value**: "×2" with a floor of 10 when glass comes first.
10. **Easy's mix**: five fans, four pads and one books or crate (exactly 120 bank points).
11. **Calls**: chips name items and Expert's combos; Expert has no "No call" chip.
12. **Pills and tags**: "Throw N of 10", the level's right pill, "Streak N"; values over each item, as the gallery.
13. **Win**: "Called it!" when the last throw was a called basket (else "Ten from ten!" or "Sunk it!"), gold sparks over
    the bucket; no "+30" float.
14. **Loss**: "Time's up" in the build's frame (a short run that stopped throwing); the gallery's frame is "Rimmed out"
    with cracked glass, which the build shows when the last throw rims out.
15. **Coach and aim guide**: one card on the first throw; the dotted guide only while dragging.
