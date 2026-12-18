# Untangle (Pattern, `untangle`, new)

**Goal:** drag the beads until no two threads cross, in as few moves as par.

Contact sheet (round 2 beside round 3): [untangle-sheet.png](../../../../screenshots/new-games-dec-2026/untangle-sheet.png) · Pictures: `screenshots/new-games-dec-2026/untangle/` · Clip (round 3): [untangle.gif](../../../../screenshots/new-games-dec-2026/clips/untangle.gif) ([mp4](../../../../screenshots/new-games-dec-2026/clips/untangle.mp4)) · Round 2 clip: [round-2/untangle.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/untangle.gif)

## Round 3: premium pass

**Look.** Jewel beads on silk threads over dark velvet, in a pewter case.
- The bed is plum velvet lit from the upper left, with a fine nap (a fixed-seed noise, so it never changes per run), a vignette and a stitched inner edge.
- Each dot is a cut amethyst bead (28 px): a hot core, a crisp glint, a soft table highlight, a pink rim light and a contact shadow on the cloth.
- Each line is a silk cord with a shadow, a body and a sheen: pearl when clear, ruby when crossed.
- Each crossing is a small ruby knot in a dark collet, so it is marked by shape as well as colour.
- A lifted bead casts a wide, soft shadow, and its threads lift off the cloth.
- Win: the velvet warms, the threads and beads bloom amethyst, the faces fill with light, a few beads sparkle and a light sweeps across.
- Loss: the velvet darkens, the clear threads go dull, and the ruby knots stay ringed.
- No gold in the art: gold stays for the score and the act button (DESIGN.md rule 4).

**Mechanic: pinned beads. Verdict: keep the deal's pins, drop the player's own lock move.**
- From Normal up, some beads come pinned: steel beads with a pin head and a ring of stitches. Normal has 1, Hard 2, Expert 3. They cannot be dragged.
- The deal picks the most tempting dots to pin: the unmoved dots whose threads cross the most at the start. These are exactly the dots a fiddler drags first ("move whatever is red").
- So a pin takes away the shuffle and makes you find the bead that is really out of place. This is aimed at the round-2 weakness: Normal could be fiddled through.
- Pins never touch the par dots, so every deal is still solvable in par moves. The dots, threads, scramble and par are unchanged from round 2.
- The lock move as suggested (you pin a dot yourself) was dropped. It adds a button and a step but no thinking: on a board where nothing moves unless you drag it, pinning a dot only stops your own slips.
- Honest risk: on Expert, three steel beads in a busy centre add to the clutter. If testers read pins as "broken dots", show them only from Hard.

**Controls.** Controlled by: one thumb. Touch within 22 px of a bead and drag it; it lifts and rides 50 px above your thumb, then drops where you let go.
- Targets: a 44 px touch circle round every 28 px bead (when circles overlap on Expert, the nearest bead wins). Undo and Reset are 50 px tall.
- Nothing you need sits under the thumb. The carried bead and its threads are above it, and the live change in crossings ("−2", "±0") floats above the bead. The big crossings figure is at the top.
- The thumb may leave the board while it carries a bead near the bottom edge.
- One-handed: yes. The start picture draws the ghost thumb on a bead with its 44 px ring, and the dashed lift to where the bead will ride.

**Does it look premium now?** Nearly.
- The materials, light and shadow are a clear step up from round 2's flat dots and lines: it reads as an object, not a diagram.
- Missing: motion polish that stills can't show (a bead's spring as it drops, threads that tauten with a shimmer, a sound), and Expert is still busy at 375 px.

## Round 2 design (kept)

### What Joe asked for, and what is drawn

| Ask | Drawn |
| --- | --- |
| Calm puzzle, Pattern, par in moves | Pattern frame (purple gradient), a dark slate board centred between the goal row and the dock; "Moves n · par p" chip in the goal row (amber once over par) |
| Dots joined by lines; drag until none cross | Real deals: every number on screen is counted with a segment-crossing test on the drawn positions |
| Crossing lines red | Crossed lines red, clear lines pale; every crossing point also carries a ringed marker, so colour is never the only signal |
| Big "Crossings n" figure | The one big figure is the live crossing count, with "Started at" beside it |
| Win: the shape lights up untangled | Lines glow Pattern purple, the triangles fill with soft light, a light sweeps across, plus the small plaque |
| Loss | Time out with crossings left: the board dims under a red rim, the remaining crossing points stay ringed in red |
| Reveal (#745 B) | 194 / 200 at the top; the lit final shape with each moved dot's start marked (numbered dashed ring) and a dashed line for each drag home |
| Levels add dots | Easy 6, Normal 9, Hard 12, Expert 16 dots |
| Dots big enough to drag | Dots are drawn 28 px across; the touch target is 44 px (nearest dot wins when targets overlap on Expert) |
| A move, defined | **One move is one drag: pick one dot up and put it down somewhere else.** Undo takes the move back and is free; dropping a dot where it was is not a move. The rule is printed under the dock buttons |
| Clip | Three drags with the count changing live, the last drop clicks (ring pulse) and the shape lights up |

### How it's played

The dots start tangled. Drag any dot; its lines follow it and the crossing count updates as you move. The round ends the moment there are no crossings (no Check button), or when time runs out.

### How the deals are made (real and solvable)

From the deal seed: place the dots with a minimum spacing, then add lines shortest first, keeping a line only if it crosses no line already there, passes over no other dot and both dots have fewer than four lines. That gives a connected planar shape. Then exactly `par` dots are moved to seeded spots (away from every dot and every dot's home). Putting those dots back untangles it, so **every deal is solvable in par moves**. The deal is kept only if it starts well tangled (at least 1.4 crossings per dot), no line passes over a dot at any step, and every one of the par moves is needed (one fewer still leaves a crossing). Any layout with no crossings counts as solved, not just the generator's one. The server replays the drags and recounts the crossings itself.

| Level | Dots | Lines | Crossings at start | Par | Time |
| --- | --- | --- | --- | --- | --- |
| Easy | 6 | 11 | 10 | 3 | 60 s |
| Normal | 9 | 16 | 13 | 5 | 75 s |
| Hard | 12 | 21 | 23 | 7 | 90 s |
| Expert | 16 | 27 | 43 | 10 | 120 s |

Round 3 pins: Easy 0, Normal 1, Hard 2, Expert 3 (counted by the deal; see above).

Par is the generator's own count of dots moved, an upper bound on the true fewest moves (finding the true minimum is a hard search). A sharp player may sometimes beat par; that is fine, the moves part is simply full at par or under.

### How it reaches 200 (puzzle standard, proposed `untangleRev` 1)

| Part | Points | How |
| --- | --- | --- |
| Untangled | 150 | no crossings |
| Speed | 25 | full within 30 s, shrinking to 0 at the buzzer |
| Moves | 25 | full at par or under, shrinking to 0 at twice par |

Not untangled: up to 120 by the share of starting crossings removed, plus up to 10 for how early; capped at 130. The loss picture (2 of 13 left at the buzzer) scores 102.

### Is it fun and skilful? (honest note)

It is a well-known, proven toy (Planarity, Simon Tatham's Untangle) and genuinely calming; the moment the last crossing clears is satisfying. The skill is real but narrow: spotting which dot is "out of place" and where its home is. The par count adds a second, quieter skill (do it in few drags, not by shuffling). Two weaknesses: on Easy and Normal it can be solved by fiddling (drag anything that's red until it isn't), and on Expert the board gets busy on a phone (16 dots, 43 crossings at start, dots about 32 px apart at 375 wide). The moves par is what stops fiddling from scoring well, so it must stay.

**How close to a game we have.** Nearest are Chroma Lines (`flow`, Pattern: draw paths that may not cross) and Island Link (`bridges`, Logic: bridges may not cross), and Pipeline (`pipes`). All three are grid puzzles where you place paths; here you move points and the lines follow, on no grid. Different action and skill. Keep.


## One question and a stop rule

**The one question.** Do players untangle by reading the shape (few, purposeful drags) or by fiddling? **Stop if** bots that drag a random red-line dot to a random free spot reach within 1.5× par on Normal in the time (with the round-3 pins in place), because then moves par does not separate skill from shuffling.
