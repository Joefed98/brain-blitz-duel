# Blueprint (Pattern, `blueprint`)

**Goal:** build the stack of blocks that casts the three shadows you are shown.

## Round 3: premium pass

**Clip:** [blueprint.gif](../../../../screenshots/new-games-dec-2026/clips/blueprint.gif) · [blueprint.mp4](../../../../screenshots/new-games-dec-2026/clips/blueprint.mp4). Normal, 8 s, Blender frames: three cubes drop onto the plate, the lamp lights the Side card, Check, two more cubes (Front and Top go stale, Side stays live), Check again: every card ticks and the stack turns to gold.

**Look: real lit cubes (Blender, Cycles).** The build view is now a render, not a drawing.
- **Real cubes.** Bevelled ice-white ceramic cubes with a thin clear coat, under a big soft studio key light from the upper left, a faint cool fill and a warm rim. Every cube throws a soft contact shadow onto the plate and onto its neighbours, so heights read at a glance.
- **A drafting-table plinth.** The base is a navy lacquer plate with the cell grid engraved into it, a brass trim, set on a walnut block. The block stands on a deep-blue drafting sheet with a fine and a coarse grid, lit as a pool of light that falls away to a vignette. FRONT and SIDE are set in gold on the walnut.
- **Finishes in the world.** Win: the cubes turn to polished gold and a warm light blooms over the stack. Loss: the cubes go to graphite and a red light rakes the board from behind. Reveal: the spare cube is amber glass on the par stack.
- **Kept:** the goal shadow cards (now frosted panels over the sheet), the Check-from-Normal rule, the larger build view (Expert cubes about 41 px across at 375 × 667, Normal 57, Easy 76; at 390 × 844 Expert 64, Normal 78, Easy 99), and taps that land on the render: the page and the Blender script share one true isometric orthographic camera, written once in the page (`window.__spec3d`: cube edge `e`, grid corner `ox, oy`) and read by `src/3d/blueprint.py`, so the picked column's outline, the ghost cube and the labels sit exactly on the rendered cubes.
- The stills stand for what the app would draw live: the 3D engine loads the same Blender models with three.js (`docs/three-engine.md`), at the same camera.

**Mechanic: one lamp. Verdict: keep, on trial.** From Normal to Hard you get one lamp a puzzle: tap a shadow card to light it, and that view draws your shadow **live** for the rest of the puzzle; the other views still wait for Check (Play 1, Play 2, Hard and the clip; the start and Normal pictures show the unspent lamp on every card). Easy is live already and Expert keeps its two views pure, so neither has a lamp. It adds one decision: which view is the hardest for you to picture? It also teaches, because watching one live view while you build shows how the other two must behave. Honest judgement: it is a small layer, and it makes the game a little easier (one third of the checking becomes free). If players always light the same view (Front, say) in the first few seconds, it is not a decision any more, and it should go.

**Controls.** Controlled by: one thumb, tapping a column to add a cube, with Undo, Remove and Check in the dock under it.
- **Targets.** A tap anywhere on a column (its cubes or its cell) picks it, snapping to the nearest column. Columns are 57 px across at Normal and 41 px at Expert (375 × 667); the empty cell's diamond is 57 × 33 px at Normal and 41 × 24 px at Expert, so at Expert on a small phone the tap is below 44 px tall: the nearest-column snap and the readout are what make it safe (see the stop rule). Dock buttons are 50 px tall; the shadow cards are the lamp's targets (about 106 × 83 px).
- **Nothing under the thumb.** The picked column's readout ("B2 · 2 cubes") now floats **above** the column on a stalk, clear of the thumb that tapped it (round 2 put it in a strip at the board's foot, under the thumb). Remove moved from that strip into the dock.
- **One-handed.** Everything you press sits in the lower two thirds; Reset moved into the ⋮ menu (it is rare and destructive, so it should not sit by Check). The start picture shows the ghost thumb and a 44 px ring on a column.

**Does it look premium now?** Yes for the build view; nearly for the whole screen. The cubes, plinth and light now look like a finished 3D puzzle game, and the gold win is a real moment. What is missing: the shadow cards are still flat 2D panels; a premium version would cast the three silhouettes as real shadows of the stack onto three lit walls behind the plinth (a later render pass), and the cube drop wants a tiny bounce and dust puff in the app.

**Round 2: what changed** (kept short). Shadows update only on Check from Normal up (Easy stays live); a missed Check costs 5; stale shadows fade and the Check glows. Larger build view, smaller goal cards. In-world finishes (gold stack, dark stack with crossed and dashed squares). The #739 header and the #745 B reveal. Round 2 clip: [blueprint.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/blueprint.gif).

**How it's played.** Three silhouettes sit at the top: front, side and top (overhead). Under them is a lit base on a plinth. Tap a column to add a cube; Remove takes the picked column's top cube off. On Easy your own three shadows draw live beside the targets and a view turns green when it matches. From Normal up your shadows only update when you press Check, and a Check that misses costs 5; on Normal and Hard one lamp keeps a single view live. Press Check when you think all three match.

**Why it's skilful.** It is 3D thinking from flat clues. The overhead view tells you where cubes can be, the front and side views tell you how tall. Many stacks cast the same shadows, so there is room to find a neat one, and the cube bonus rewards the fewest cubes that work. Only Easy shows live matching; from Normal up you have to picture the shadows yourself and spend a Check to test them.

**How it reaches 200** (puzzle standard, `blueprintRev` 1):

| Part | Points | How |
| --- | --- | --- |
| Shadows match | 150 | all three silhouettes match |
| Speed | 25 | full by 45 s, shrinking to 0 at the buzzer |
| Cubes | 25 | full at the fewest cubes that work, shrinking to 0 at twice that |

Not matched: up to 120 by the share of silhouette squares right across the three views, plus up to 10 for how early. Capped at 130.

From Normal up each Check that misses takes 5 off the finish (never below 150), so the cube and speed parts still decide the top scores.

**Fairness and ambiguity (section 8 asks for a check).** Several stacks can cast the same three shadows. The answer is graded on the shadows, never on one author's stack, so any stack that matches scores the full 150. Nobody loses because they built a different but valid stack. The generator deals from the seed, builds a stack, takes its shadows, and the oracle searches for the fewest cubes that cast them (exact, since the biggest grid is 5 × 5 × 5); that number is the par. The server recomputes the shadows from the heights the phone sends.

**Levels.**

| Level | Base | Tallest | Views shown | Live matching | Lamp |
| --- | --- | --- | --- | --- | --- |
| Easy | 3 × 3 | 2 | front, side, top | yes | none (all live) |
| Normal | 4 × 4 | 3 | front, side, top | on Check only (−5 a failed Check) | one view, once |
| Hard | 4 × 4 | 4 | front, side, top | on Check only (−5 a failed Check) | one view, once |
| Expert | 5 × 5 | 5 | front and side only | on Check only (−5 a failed Check) | none |

**How close to a game we have.** Tessellate and Interlock are shape-fitting on a flat grid, and Gradient and Turntable are rule-spotting. Reading a 3D object from its projections is a different skill, and nothing in Pattern does it. Keep.

**The one question.** Can players read three shadows quickly enough that 3D thinking, not fiddling, is the skill? **Stop if** Normal and up are still solved by Checking after every move (median over 4 Checks a solve at Normal, even with the 5-point cost), because then Check has become live matching by another name; raise the cost or cap Checks before going further. Also stop the lamp if over 80% of players light the same view, and stop Expert on small phones if more than 1 tap in 20 lands on the wrong column.
