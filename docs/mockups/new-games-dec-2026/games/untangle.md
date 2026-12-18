# Untangle (Pattern, `untangle`, new)

**Goal:** drag the dots until no two lines cross, in as few moves as par.

Contact sheet: [untangle-sheet.png](../../../../screenshots/new-games-dec-2026/untangle-sheet.png) · Pictures: `screenshots/new-games-dec-2026/untangle/` · Clip: [untangle.gif](../../../../screenshots/new-games-dec-2026/clips/untangle.gif) ([mp4](../../../../screenshots/new-games-dec-2026/clips/untangle.mp4))

## What Joe asked for, and what is drawn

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

## How it's played

The dots start tangled. Drag any dot; its lines follow it and the crossing count updates as you move. The round ends the moment there are no crossings (no Check button), or when time runs out.

## How the deals are made (real and solvable)

From the deal seed: place the dots with a minimum spacing, then add lines shortest first, keeping a line only if it crosses no line already there, passes over no other dot and both dots have fewer than four lines. That gives a connected planar shape. Then exactly `par` dots are moved to seeded spots (away from every dot and every dot's home). Putting those dots back untangles it, so **every deal is solvable in par moves**. The deal is kept only if it starts well tangled (at least 1.4 crossings per dot), no line passes over a dot at any step, and every one of the par moves is needed (one fewer still leaves a crossing). Any layout with no crossings counts as solved, not just the generator's one. The server replays the drags and recounts the crossings itself.

| Level | Dots | Lines | Crossings at start | Par | Time |
| --- | --- | --- | --- | --- | --- |
| Easy | 6 | 11 | 10 | 3 | 60 s |
| Normal | 9 | 16 | 13 | 5 | 75 s |
| Hard | 12 | 21 | 23 | 7 | 90 s |
| Expert | 16 | 27 | 43 | 10 | 120 s |

Par is the generator's own count of dots moved, an upper bound on the true fewest moves (finding the true minimum is a hard search). A sharp player may sometimes beat par; that is fine, the moves part is simply full at par or under.

## How it reaches 200 (puzzle standard, proposed `untangleRev` 1)

| Part | Points | How |
| --- | --- | --- |
| Untangled | 150 | no crossings |
| Speed | 25 | full within 30 s, shrinking to 0 at the buzzer |
| Moves | 25 | full at par or under, shrinking to 0 at twice par |

Not untangled: up to 120 by the share of starting crossings removed, plus up to 10 for how early; capped at 130. The loss picture (2 of 13 left at the buzzer) scores 102.

## Is it fun and skilful? (honest note)

It is a well-known, proven toy (Planarity, Simon Tatham's Untangle) and genuinely calming; the moment the last crossing clears is satisfying. The skill is real but narrow: spotting which dot is "out of place" and where its home is. The par count adds a second, quieter skill (do it in few drags, not by shuffling). Two weaknesses: on Easy and Normal it can be solved by fiddling (drag anything that's red until it isn't), and on Expert the board gets busy on a phone (16 dots, 43 crossings at start, dots about 32 px apart at 375 wide). The moves par is what stops fiddling from scoring well, so it must stay.

**How close to a game we have.** Nearest are Chroma Lines (`flow`, Pattern: draw paths that may not cross) and Island Link (`bridges`, Logic: bridges may not cross), and Pipeline (`pipes`). All three are grid puzzles where you place paths; here you move points and the lines follow, on no grid. Different action and skill. Keep.

**The one question.** Do players untangle by reading the shape (few, purposeful drags) or by fiddling? **Stop if** bots that drag a random red-line dot to a random free spot reach within 1.5× par on Normal in the time, because then moves par does not separate skill from shuffling.
