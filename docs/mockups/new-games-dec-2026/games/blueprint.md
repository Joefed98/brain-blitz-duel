# Blueprint (Pattern, `blueprint`)

**Goal:** build the stack of blocks that casts the three shadows you are shown.

**How it's played.** Three silhouettes sit at the top: front, side and overhead. Under them is a small isometric base. Tap a column to add a cube, tap the minus to take one off. Your own three shadows draw live beside the targets and a view turns green when it matches. Press Check when all three match.

**Why it's skilful.** It is 3D thinking from flat clues. The overhead view tells you where cubes can be, the front and side views tell you how tall. Many stacks cast the same shadows, so there is room to find a neat one, and the cube bonus rewards the fewest cubes that work. Hard and Expert don't show live matching, so you have to picture the shadows yourself.

**How it reaches 200** (puzzle standard, `blueprintRev` 1):

| Part | Points | How |
| --- | --- | --- |
| Shadows match | 150 | all three silhouettes match |
| Speed | 25 | full by 45 s, shrinking to 0 at the buzzer |
| Cubes | 25 | full at the fewest cubes that work, shrinking to 0 at twice that |

Not matched: up to 120 by the share of silhouette squares right across the three views, plus up to 10 for how early. Capped at 130.

**Fairness and ambiguity (section 8 asks for a check).** Several stacks can cast the same three shadows. The answer is graded on the shadows, never on one author's stack, so any stack that matches scores the full 150. Nobody loses because they built a different but valid stack. The generator deals from the seed, builds a stack, takes its shadows, and the oracle searches for the fewest cubes that cast them (exact, since the biggest grid is 5 × 5 × 5); that number is the par. The server recomputes the shadows from the heights the phone sends.

**Levels.**

| Level | Base | Tallest | Views shown | Live matching |
| --- | --- | --- | --- | --- |
| Easy | 3 × 3 | 2 | front, side, overhead | yes |
| Normal | 4 × 4 | 3 | front, side, overhead | yes |
| Hard | 4 × 4 | 4 | front, side, overhead | after Check only (−5 a failed Check) |
| Expert | 5 × 5 | 5 | front and side only | after Check only |

**How close to a game we have.** Tessellate and Interlock are shape-fitting on a flat grid, and Gradient and Turntable are rule-spotting. Reading a 3D object from its projections is a different skill, and nothing in Pattern does it. Keep.

**The one question.** Can players read three shadows quickly enough that 3D thinking, not fiddling, is the skill? **Stop if** Easy or Normal is solved by tapping around while the live shadows light up (median Check count over 3 on bots that ignore the views), because then the live matching is the puzzle and should be cut from those levels too.
