# Round Trip (Logic, new, `roundtrip`)

**Goal:** draw one loop through every town, as short as you can. You are scored against the true shortest loop.

Pictures: [contact sheet](../../../../screenshots/new-games-dec-2026/roundtrip-sheet.png) (round 2 beside round 3), `screenshots/new-games-dec-2026/roundtrip/` (start, play 1, play 2, win, loss, reveal and the four levels, at 375×667 and 390×844).
Clip (round 3, 8 s): [GIF](../../../../screenshots/new-games-dec-2026/clips/roundtrip.gif) · [MP4](../../../../screenshots/new-games-dec-2026/clips/roundtrip.mp4). On the Expert map: the loop is drawn town by town with the pen riding above the thumb, takes the free ferry, pays one 20 km crossing, closes, and light runs round it ("Over" settles at +0.6%). Round 2 clip: [round-2/roundtrip.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/roundtrip.gif).

## Round 3: premium pass

**Look.** A luxe night map: an engraved ink sheet in a silver frame.
- The sheet has a deep ink ground, a fixed-seed paper grain, a soft lamp from the upper left and a vignette.
- It is engraved with a 20 km graticule, fine five-ring contour hills and a compass rose (placed in the emptiest corner), with a double rule and corner diamonds inside the frame.
- Towns are silver medallions with an enamel face: ink-dark and engraved while waiting, teal enamel once joined, white-hot with a halo when the loop closes and the light passes.
- Your loop is a line of light: a shadow on the sheet, a wide teal bloom, a teal core and a white-hot thread.
- Expert's river has banks, a highlight and ripples. The ferry route is a dotted sea lane with a small boat on it.
- Win: the light runs round the loop and the towns light up in order.
- Loss: the sheet dims, the open end rings red and the missed towns are red dashed rings.
- Gilded towns were considered and not used: gold means yours, act or first place (DESIGN.md rule 4), and the reveal's best loop is the gold one.

**Mechanic: the ferry route (Expert). Verdict: keep, on Expert only.**
- Round 2's river is generalised: every crossing still costs 20 km, but one ferry route across it is free.
- The deal picks the ferry by a fixed rule: of the legs joining towns on opposite banks that cross the river once, the shortest one that is not already a leg of the toll-only best loop.
- So the ferry is always a real choice: the obvious loop does not use it, and the best loop has to bend to reach it.
- On the drawn map the best loop changes from 465.943 km (two paid crossings) to 452.041 km. It now takes the ferry (towns 4 and 5) and pays one crossing back (towns 11 and 8), on a different route.
- The good loop in the clip does the same and closes 0.6% over the best.
- Why it helps: it breaks the "follow the outside" habit harder than the plain river does. You plan one crossing round the ferry instead of looking for the two cheapest.
- Why only Expert: on Normal and Hard the pure geometry is the game, and a rule to remember would only blunt it.
- Honest risk: if players learn "always take the ferry", it becomes a fixed waypoint. Its value depends on deals where using it is close, which the server can measure (the best loop with the ferry against the best loop without it).

Proof, re-run on 18 Dec 2026 (`node docs/mockups/new-games-dec-2026/src/roundtrip-solve.mjs --all`). Easy, Normal and Hard are unchanged. Expert is the new map's number, checked by Held-Karp from all 14 start towns and by brute force of every one of the 13! loops:

```
expert n=14 seed=1508 river toll 20 km  closest pair 15.7 km  best loop 452.041 km (shown 452)  Held-Karp 6 ms  tour 0-3-2-6-4-5-1-12-9-11-8-7-13-10-0
         tour length re-added ok; Held-Karp from all 14 start towns agree; brute force (all 6227020800 orders, 303.4 s) 452.041 km = Held-Karp
PASS: every shown map's best loop is exact
```

**Controls.** Controlled by: one thumb. Touch Start and drag; the pen (a bright spark) lifts off and rides 46 px above your fingertip, and a town joins when the pen comes within 22 px of it. Undo leg and Clear sit in the dock.
- Targets: a 44 px reach round every town (towns are at least 38.5 px apart at 375×667, so the nearest town wins). Undo leg and Clear are 50 px tall.
- This solves round 2's real phone problem, the finger hiding the next town: the thumb sits below the pen, and the town ahead stays in view.
- The town in reach shows its 44 px ring, and the leg so far ("+26 km") floats above the pen, not under the thumb.
- The start picture draws the ghost thumb on Start and the pen's lift. The play pictures and the clip draw the thumb, its touch ring and the tether to the pen.
- Honest risk: an offset pen takes a few seconds to learn, and the first leg must ease the pen up from Start without jumping. Joe should feel it on a phone before it is kept.

**Does it look premium now?** Nearly.
- The engraved sheet, silver medallions and line of light give it the finish of a luxury map app; round 2 was a flat diagram.
- Missing: town names (they would add charm but crowd Expert), a richer win, for example the loop's light pulsing once and a subtle camera settle, and sound.

## Round 2 design (kept)

**Why Logic, not Strategy.** It is a puzzle with one provably best answer, found by thinking rather than by reflexes, and it is scored against that answer the way the Logic puzzles are. Strategy is an arcade group (real-time sims on the arcade standard), which this is not.

### What Joe asked, and what is drawn

| Ask | Drawn |
| --- | --- |
| One loop through every town; 8, 11, then 14 towns | Easy 8, Normal 11, Hard 14, Expert 14 plus a river (each crossing costs a 20 km ferry). |
| Scored against the true shortest loop, proved by an exact solver | Held-Karp in the page (the best loop drawn on the reveal is computed live from the dealt map) and in `src/roundtrip-solve.mjs`, checked by brute force. Numbers below. |
| Towns from a seeded rng | The kit's `rng(seed)`, one seed per level; nothing random per run. |
| Big figure: your length vs best | "449 km · Best 442 km · Over +1.5%" in the one big figure slot; during play the third slot is "Towns 7 / 11". |
| Play 1: loop half drawn | Six legs of eleven, the finger pulling the next leg (dashed rubber band). |
| Play 2: nearly complete loop with a crossing | All towns joined, one leg home to go; the crossing is ringed in red and a line says "Legs cross: a crossing is never in the best loop". Red 8 s countdown in the header. |
| Win: loop closed within a small margin, lit in-world | The loop glows, the towns light up in order round it (the clip shows the order), the map's rim lights teal; result line "Loop closed, +1.5% over the best loop, +190". |
| Loss: time out with an unfinished loop | The open end glows red, the line home it never drew is a red dashed line, the missed towns dim to red dashed rings; the map dims under a red rim. Header shows red 0. |
| Reveal: your loop over the best | #745 option B: 190 / 200 at the top, "Yours 449 km · Best 442 km", then the map with the best loop as a gold ghost, your loop on top in cyan, your legs that are not in the best loop in orange with a "+7 km" tag, and a small key. |
| New header, category gradient, board centred, no "…", nothing under 10 px | Yes; shoot.mjs checks the text rules on all 20 pictures and clip.mjs every second of the clip. |

### How it's played

The map is a dark survey sheet with towns on it and a flag on Start. Put your finger on Start and drag: each time the finger enters a town, the leg snaps to it and the town fills in. Lift and carry on from the open end whenever you like. **Undo leg** takes back the last leg; **Clear** starts again. When every town is joined, drag back into Start and the loop closes. The big figure counts your length as you go, beside the best loop's length (shown from the start, so you know the target but not the route).

**Why it's skilful.** It is the travelling-salesman puzzle, and people are surprisingly good at it by eye: follow the outside, then tuck the inside towns in where they cost least. The skill is the last few per cent: spotting that two legs cross (a crossing is never in the best loop on a flat map, because uncrossing them is always shorter), that one town is cheaper visited from the other side, or (on Expert) that the two river crossings belong where the ferry saves the most.

### How it reaches 200 (puzzle standard, `roundtripRev` 1)

| Part | Points | How |
| --- | --- | --- |
| Loop closed | 150 | every town joined and the loop closed on Start |
| Length | 25 | full at the best loop's length, shrinking to 0 at 10% over |
| Speed | 25 | full by 30 s, shrinking to 0 at the buzzer |

Not closed: up to 120 by the share of legs drawn (legs drawn ÷ towns). Win picture: 150 + 21 (1.5% over) + 19 (closed in 41 s of 75) = 190. Loss picture: 8 legs of 11 = 87.

**Fairness.** The map is dealt once from the room seed on the server, the same for every player. The phone sends only the order of towns; the server adds up the legs and compares with its own exact best. The best loop exists on every deal (any order closes), so 200 is always reachable: draw the best loop inside 30 s.

### Levels

| Level | Towns | Closest two (km) | Time | Extra |
| --- | --- | --- | --- | --- |
| Easy | 8 | 22 apart at least | 60 s | none |
| Normal | 11 | 18 | 75 s | none |
| Hard | 14 | 15 | 90 s | none |
| Expert | 14 | 15 | 90 s | a river; every crossing adds 20 km, but one ferry route is free (round 3), so where you cross matters |

The map is 120 × 160 km on every level.

### The exact solver: proof of the "best" numbers

`node docs/mockups/new-games-dec-2026/src/roundtrip-solve.mjs` reads the `<solver>` block of `src/pages/roundtrip.js` and the kit's `rng` unchanged, deals the four maps the gallery shows, solves each with Held-Karp (exact dynamic programme over subsets: 2^13 × 13 states for 14 towns, under 10 ms), re-adds the found tour's legs, runs Held-Karp again from every other start town, and brute-forces every loop (no pruning) on the 8- and 11-town maps. `--all` also brute-forces the two 14-town maps (13! = 6.2 billion orders each). Output, re-run 18 Dec 2026 for round 3 (Expert now has the ferry; the round-2 Expert best without it was 465.943 km):

```
easy   n= 8 seed=805  closest pair 37.8 km  best loop 431.150 km (shown 431)  tour 0-6-4-2-3-5-7-1-0
         tour length re-added ok; Held-Karp from all 8 start towns agree; brute force (all 5040 orders) 431.150 km = Held-Karp
normal n=11 seed=1133  closest pair 24.4 km  best loop 442.069 km (shown 442)  tour 0-1-3-8-6-5-10-7-9-4-2-0
         tour length re-added ok; Held-Karp from all 11 start towns agree; brute force (all 3628800 orders) 442.069 km = Held-Karp
hard   n=14 seed=1414  closest pair 17.4 km  best loop 482.055 km (shown 482)  tour 0-2-11-13-12-8-3-5-4-10-6-1-9-7-0
         tour length re-added ok; Held-Karp from all 14 start towns agree
expert n=14 seed=1508 river toll 20 km  closest pair 15.7 km  best loop 452.041 km (shown 452)  tour 0-3-2-6-4-5-1-12-9-11-8-7-13-10-0
         tour length re-added ok; Held-Karp from all 14 start towns agree
PASS: every shown map's best loop is exact
```

With `--all` (same day), the 14-town maps were brute-forced as well, every one of the 13! loops with no pruning:

```
hard   ... brute force (all 6227020800 orders, 297.1 s) 482.055 km = Held-Karp
expert ... brute force (all 6227020800 orders, 303.4 s) 452.041 km = Held-Karp
PASS: every shown map's best loop is exact
```

So every "best" figure in the pictures is the true shortest loop, checked two independent ways.

### Is a phone the right place for it? (measured)

Closest two towns on screen, from the drawn map (`data-minpx` on the board):

| Size | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| 375×667 | 93 px | 60 px | 43 px | 39 px |
| 390×844 | 109 px | 70 px | 50 px | 45 px |

Every map clears the 28 px floor at 375×667, with room to spare. The town medallion is 20 px; the finger target is the town's own patch of the map (the nearest town to the finger is the one that joins), so even the 39 px Expert pair can be hit cleanly. The real phone problem is different: **your finger hides the town you are heading for.** (Round 3 answers it with the lifted pen, above.) The drawing pictures show it (play 1, Expert). Two fixes to test: the rubber band reaches about 40 px ahead of the finger, or a town under the finger pops a small ring above it. Passing over a town on the way also joins it, which is usually what you want (a town on the straight line is free) but will sometimes surprise.

### Honest note: is it fun and skilful?

**Skilful: yes, but with a short ladder.** People solve small loops by eye well: studies of people doing this put typical attempts a few per cent over the best at 10 to 20 towns, and the best players near it. So Easy (8 towns) is close to solved by anyone: nearly every finished loop will be the best one or one swap away, and its scores will bunch at the top. Normal and Hard are where the skill shows; the gap between a good player and a careless one is real but small (2% against 8%), which is why the length part scores 0 to 10%, not wider. Expert's river is the best idea here: it breaks the "follow the outside" habit and makes you plan where to cross.

**Fun: calm and satisfying rather than exciting.** Closing the loop and seeing "+0.0%" is a lovely moment, and the reveal (your loop over the gold best) teaches at a glance. But there is no tension until the clock runs low, and once you see the best loop for a map it is spent. It fits the Logic shelf as a 60 to 90 s calm puzzle; it is not a lead game.

**How close to a game we have.** Loopline (`fences`) is also "draw one loop", but by rules on a grid (a logic deduction with one valid answer). Trail is a path 1 to 36 through numbered cells. Round Trip is the only one scored by distance against a best, where every loop is valid and only the length differs. Keep.

## One question and a stop rule

**The one question.** Do players on Normal and Hard spread out across the 0 to 10% band, or does nearly everyone close within 1% of the best? **Stop if** in a test of ten people more than half of Hard loops are within 1% of best (the length part stops separating players), or Easy and Normal score the same spread, because then the game is a speed test with a trivial puzzle in it.
