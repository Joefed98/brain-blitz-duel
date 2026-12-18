# Meteor (`snake`): star loops

Mockups only (18 Dec 2026): no app code, no stamp, nothing registered. [Sheet 390 × 844](sheet-390x844.png) ·
[8 s clip](clip.mp4) · [picture checks](checks.json). Frames: today (4), new (4), levels (4), rival (1).

**The signature in one line:** steer the comet round a ring of small stars and close the loop with your own trail; every
star inside flies to you at once.

## Today's problem

Meteor today (snakeRev 17) is a good snake, but its one beat is "chase the single star": the queue deals one star at a
time, so the run is a string of short sprints, and the score is spread over five side parts (gold stars that fade,
combos, speed-lane rides, warp stars) that reward being near the right thing at the right moment more than planning a
path. Nothing asks the player to use the comet's own length, which is what a snake game is about.

## The rule (for a builder)

- **Clusters.** A run deals a seeded schedule of clusters (Normal: 4 a run, times below; each 3–5 stars), the same for every player, drawn from the run's own stream after everything snakeRev 17 draws. A cluster's
  stars sit in single squares inside a 4 × 4 (Easy 3 × 3) block, never on a rock, a wormhole mouth, the queue star or the
  comet, with the ring of squares round the block clear of rocks when it appears. The queue star keeps coming as today.
- **Only a loop takes a cluster star.** If the head moves onto a cluster star, it **pushes the star aside** (Joe,
  18 Dec 2026): the star slides one square on in the head's direction of travel, or, if that square is not free, to the
  square on the head's left, then its right (free: no rock, body, wall, wormhole mouth or other star). It stays in its
  cluster and can still be looped, but the ring now has to be wider: a nameable mistake ("I clipped the cluster, my loop
  had to go round it"). If none of the three squares is free the star stays put under the head, uncollected, and is
  still there when the head moves on.
- **The closing test, every step of the head** (the sim's square grid, nothing in pixels): let `h` be the head's new
  square. The loop closes if some body square `b` at index ≥ 4 (not the neck) is
  - next to `h` (shares a side), or
  - two squares away in a straight line (same row or column) with the one square between them, the **bridge**, empty
    (no rock; a wormhole mouth counts as empty).
  
  This is the generosity: the comet need not touch its own tail; a one-square gap counts. Moving **into** a body square
  is still a crash, exactly as today.
- **The enclosed squares.** On a close, the wall is the body from the head back to `b`, plus the bridge square if one was
  used. Flood-fill from every edge square of the board over squares not in the wall (4-neighbour); every square not
  reached and not in the wall is **enclosed**. (With wrapping edges, Easy and Normal, the flood starts from the board's
  edge squares as if it did not wrap, so a loop round the edge is judged as drawn.) Every cluster star on an enclosed
  square is collected that tick. A loop that encloses no cluster star does nothing.
- **Schedule (Normal):** 4 clusters at 6 s, 20 s, 34 s and 48 s; the first 3 stars in a 2 × 2 block, then 4–5 in
  3 × 3 and 4 × 4 blocks. The comet starts 8 squares long on the new stamp (today 3).
- **A cluster is looped** when all of its stars have been collected by loops (one loop or several). It leaves the board
  when looped or when the next cluster appears (Joe, 18 Dec 2026: no clock of its own on Easy, Normal and Hard; the last
  cluster stays to the buzzer). Expert keeps its 8 s fuse, as drawn and signed off. Stars collected from a cluster that
  leaves unfinished still count for the Stars part, not the Clusters part.
- Everything else is snakeRev 17's sim: the grid, the pace, rocks and the shower, the forgiven first crash (`grace`),
  lives, edges.

## What's shown

- A cluster: small cyan stars (the queue star's shape at about 60 % size) in a dashed cyan ring, "×5" over it.
- While the comet goes round, a dashed gold **ghost arc** from the head along the squares still to go to the closing
  square, ringed, once the head is past half the ring.
- On the close: the bridge as a bright gold bar with sparks; the enclosed squares flash in the comet's gold with a bright
  rim; the stars fly into the head with short trails; "LOOP! +5 STARS".
- HUD (the Retro chip row, trimmed): **STARS n · LOOPS done/of · CLEAN n/6**.
- Expert: the ring burns down clockwise as the fuse, red in its last quarter.

## Controls

Unchanged: swipe (or the arrows setting) to turn, one thumb. No new control; no tilt.

## Kept / cut / changed (Joe's add-on, 18 Dec 2026: an extra stays only if it gives the player something to do)

| Today's extra | Verdict | Why |
| --- | --- | --- |
| Star loops (clusters) | **added**, the signature | the comet's own length becomes the tool |
| Queue star (one at a time) | **kept** | still the steady thing to chase between clusters |
| Rocks, the meteor shower, rock shadows | **kept** | something to steer round; Hard puts a rock inside a ring |
| Forgiven first crash (`grace`), lives | **kept** | rules, not extras |
| Speed lanes (+ lane-ride points) | **cut** | a second way to score; the lanes go from the board |
| Gold stars that fade (+ gold part) | **cut** | a pure collectable on a timer |
| Combos (+ combo part) | **cut** | a second way to score |
| Warp stars bonus | **cut** | a second way to score |
| Wormholes | **changed**: only from Hard, worth no bonus | a thing to handle (route through them to reach a ring) |
| Overcharge window | **left as it is** | Joe decides later; not cut, nothing added. On the new stamp it doubles the Stars part's units inside the window, as it doubles the core today |

## Joe's standard

- **Easy to learn:** "draw a ring round the stars". The ghost arc and the dotted route on Easy teach it in one go.
- **Hard to master:** a tight loop saves time but risks the tail; a wide one is safe but slow and may not fit between
  rocks. Long comets loop easily and crash easily.
- **One defining mechanic:** the loop. Every cut extra removes a competing reason to be somewhere.
- **Skill not luck:** clusters, stars and rocks are seeded for the room; the comet's path is all the player's.
- **Harder levels add things:** Hard adds walls, wormholes and a rock inside the ring; Expert a fuse on every ring.
- **Satisfying to improve:** first loops are wide; good players close tight squares across the bridge in one sweep.
- **Replayable:** each seed lays clusters in new places against new rock patterns.
- **Visually distinctive yet Joulz:** the gold fill and the fly-in are Meteor's own moment, in its neon palette and pixel HUD.
- **Tense and competitive:** the last squares of a loop are the riskiest moment of the run.
- **A loser can name their mistake:** "I cut my own tail", "I clipped the cluster", "I let the fuse run out", "I turned
  in a square too soon".

## Levels

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Clusters a run | 3 of 3 stars, 3 × 3 block | 4 of 3–5 | 4 of 4–5 | 4 of 5 |
| Ring help | the ring's route dotted | ghost arc | ghost arc | ghost arc |
| Cluster time | until the next appears | until the next appears | until the next appears | **8 s fuse**, shown burning |
| Edges | wrap | wrap | **walls** | walls |
| Rocks | none | earned as today | at the start + timed, as today; **one inside each ring** from the second | 16 at the start, as today, one inside each ring |
| Wormholes | none | none | **yes** (no bonus) | yes |
| Lives | 3 | 2 | 2 | **1** |
| Pace | as today | as today | as today | as today (quickest) |

## The 200 (snakeRev 18, Normal; each level carries its own full-at figures, set from the realistic elite as today)

| Part | Max | The count (from the server's replay) | Full at |
| --- | --- | --- | --- |
| Stars | 75 | stars collected: each queue star eaten and each cluster star taken by a loop is 1; `floor(75 × n ÷ 36)` | 36 |
| Clusters looped | 65 | clusters with every star taken by loops; `floor(65 × n ÷ 4)` (16, 32, 48, 65) | 4 (Easy 3) |
| Extra stars per loop | 35 | for each closing step, the cluster stars it collected minus 1 (a loop taking 5 stars at once adds 4); summed; `floor(35 × n ÷ 10)` | 10 |
| Clean sectors | 25 | the board's six sectors (two across, three down: columns 0–9 / 10–18, rows 0–11 / 12–22 / 23–33); at the run's end, a sector is clean when every star dealt into it so far (queue and cluster) was collected and no crash (forgiven or not) happened with the head in it; 5 a sector | 5 of 6 |
| **Total** | **200** | 75 + 65 + 35 + 25 | |

Any played run scores at least 1; no input scores 0. Overcharge as it is (see above). No part is "planned" or
"deliberate": each is a count of squares, stars, steps and crashes the sim already knows.

**Stamp and proof.** A new stamp, **snakeRev 18**; every older stamp (snakeRev 17 and before) replays and scores exactly
as before, proved by a legacy fixture recorded on main first. Every dealt seed at every level must be proved to reach
exactly 200 through the server replay by a planner held to the human limits (0.25 s to react, 0.15 s between swipes),
as snakeRev 16's deal lists are: the comet planner gains a loop planner (route round the ring with a bridge close),
seeds it cannot take to 200 are not dealt.

## Multiplayer (race, ghost, live and Versus)

1. **Exact ghosts.** Cluster places, sizes and times come from the room seed's own stream (after everything snakeRev 17
   draws); the closing test, the bridge, the enclosed squares, pushed stars and the sectors are all worked out by
   the sim from the player's own swipes. Nothing reads another player or the clock, so a ghost replay of a rival's input
   log is exact, tick for tick.
2. **A rival at a glance** ([`new-rival`](frames/new-rival.webp)): their comet as a hollow pink ghost on your board (the same
   seed deals the same clusters), a name chip with their **LOOPS n/4**, a pink tick on every cluster they have already
   looped, and the race strip's line for the pair: "YOU 66 · 1/4" against "2/4 · 100 MAYA".
3. **Every part ticks up during play.** Stars on each star; Clusters looped and Extra stars on the closing step itself.
   **Clean sectors, live form:** a sector is banked (+5) the moment the last star dealt into it so far is taken; it is
   lost again (−5) if a crash happens with the head in it or a new star lands there and leaves the run uncollected at the
   buzzer. So the race strip moves on every loop and every sector, and at the end the live figure equals the final count.
4. **Versus attack hook (named only, not built): "Snare"** — drop a rock into the rival's open cluster ring, so they
   must loop round it (it can't land on the ring's own squares or their comet).
5. **Pays off in the first 20 seconds.** The first cluster appears at 6 s and is small (3 stars, a 2 × 2 block, a ring of
   12 squares); on the new stamp the comet starts 8 squares long (today 3), so a first loop is possible by about 10–15 s.

## Risks

- **False loops.** Snakes touch themselves all the time; a close that encloses nothing does nothing, so it's harmless,
  but a loop round a corner of the board with wrapping edges needs the rule above (flood from the edge as if walled).
- **Bridge legibility.** A closed loop with a one-square gap must read as closed: the bridge bar has to be bright and
  quick, or players will think the game cheated.
- **Clipping.** Answered by Joe: the head pushes a star aside at every level, never knocks it out. A push can carry a
  star next to a rock or the edge; the deal proof has to cover pushed positions (the 200 route never clips).
- **Short comets can't loop.** Today's comet starts at 3 squares; a 4 × 4 block's ring is 20. Answered above by a longer
  start (8 squares) and a small first cluster (2 × 2, at 6 s), the blocks growing through the run; it needs a playtest.
- **Proof cost.** The loop planner is new; deals that only a lucky route can take to 200 will be rejected, so the deal
  lists may shrink.
- **Clean sectors** may be hard to read during play; the CLEAN chip needs a reveal line naming the sectors.

## Decisions taken

1. One-square bridge as the generosity; touching counts too; entering the body still crashes.
2. Only a loop takes a cluster star; the head pushes one aside (Joe's answer).
3. Clusters 4 a run on Normal, 3–5 stars, each staying until the next appears (Joe's answer); Easy 3 of 3 stars with the
   route dotted; Expert keeps its 8 s fuse (taken as drawn: the fuse is the new thing Expert adds).
4. Clean sectors: 6 sectors (2 × 3), clean = all stars dealt there collected, no crash in it; 5 each,
   full at 5 of 6.
5. Extra stars per loop: stars collected by one closing step minus one, full at 10.
6. Speed lanes, gold stars, combos and warp bonuses cut from the board and the HUD; wormholes kept from Hard with no bonus.
7. HUD chips STARS · LOOPS · CLEAN; the reveal's marquee shows STARS, LOOPS and CLEAN (the GOLD line goes).
8. Today frames are main's renderer on real runs; the new frames are the same renderer on edited real states with the new
   pieces drawn over them. The header scores in the new frames follow the new split from the HUD's counts (mid-play 66:
   15 stars 31 + 1 loop 16 + 4 extra stars 14 + 1 clean sector 5; 106 after the clip's loop; the win 200).
9. Clean sectors bank live (+5 when a sector's last star is taken, −5 on a crash in it), so the race strip moves.
10. Comet starts 8 squares long; first cluster at 6 s, small (2 × 2); Versus hook named "Snare".

## Joe's review (18 Dec 2026): signed off

Signed off as drawn. Answers:

- The head **pushes** a cluster star aside (not out), at every level. The rule above says where it goes.
- A cluster lasts **until the next appears** (Easy, Normal, Hard). Expert's 8 s fuse is kept as drawn; Joe can still
  drop it.
- Clean sectors on a **2 × 3** grid (two across, three down), as drawn; the HUD keeps "CLEAN n/6".
- The Versus hook name ("Snare") is a placeholder. Overcharge is decided in the scoring pass.
- Builds come later, each proving 200 on every dealt deal through the server replay.
- Added after the review: the [375 × 667 sheet](sheet-375x667.png) (frames in `frames-375x667/`, checks in `checks-375x667.json`), the same runs laid out as the live stage lays them out on the smaller phone.

## Today-play beside the real capture

`today2/snake-390x844-play-today.png` (the app's practice intro example at its first frame) against `today-play` (a real
Normal deal, near-perfect player, about 50 s in): the same header (name, motif, score bug, time bar), the same chip row,
board, lanes, wormhole rings and border. Differences: the run itself (the comet's length and place, the star, rocks
landed, wormhole places), the score (70 against 0, with its gold line part-filled) and the time bar (part-spent). Nothing
in the chrome or the art differs.
