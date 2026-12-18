# Blueprint (Pattern, `blueprint`)

**Goal:** build the stack of blocks that casts the three shadows you are shown.

## Round 2: what changed

- **Shadows update only on Check from Normal up.** Easy is the only level with live shadows. On Normal, Hard and Expert each card shows the goal shadow on the left and **your shadow as it was at your last Check** on the right, with a tick or a cross. Before the first Check your side is a "?" (Normal picture). After any move your shadows go **stale**: faded and dashed, the ticks greyed, an amber line says how many changes since the last Check, and the Check button in the dock glows (Play 2 and Hard). A Check that misses costs 5 points, so Check is a decision, not a free preview. A "Checks" chip in the goal row counts them.
- **Larger build view, smaller goal shadows.** The shadows moved into one slim row of small cards (goal and yours side by side, at most 50 px each), and the isometric stack takes the rest of the board, which now fills the stage edge to edge. At 375 × 667 an Expert cube is now about 37 px across (round 1: about 26 px); Normal cubes about 54 px (at 390 × 844: Expert about 66 px, Normal about 82 px).
- **In-world finishes.** Win: every card ticks and the stack turns to lit gold cubes under a glow, the board's rim lights. Loss (Hard, time out): the stack goes dark and grey, and the wrong shadows show the difference by shape: extra squares are crossed, missing squares are dashed outlines. Both carry the small finish plaque where the column strip was; the dock offers "See the answer".
- **New shared header and reveal.** Header #739 (Hybrid A) with a cube motif in the ring and the red countdown (Loss at 3 s). The reveal (#745 option B, score at the top) shows the answer on the one big board: your build with the par stack solid and your spare cube ghosted in amber and labelled "spare", the three cards ticked. The win and the reveal are the same run: 11 cubes against par 10, 190.
- **Clip:** [blueprint.gif](../../../../screenshots/new-games-dec-2026/clips/blueprint.gif) ([mp4](../../../../screenshots/new-games-dec-2026/clips/blueprint.mp4)). Normal, about 8 s: three cubes drop in, Check (two crosses, one tick), two more cubes (the shadows go stale), Check again: all three tick and the stack lights.

**How it's played.** Three silhouettes sit at the top: front, side and overhead. Under them is a small isometric base. Tap a column to add a cube, tap the minus to take one off. On Easy your own three shadows draw live beside the targets and a view turns green when it matches. From Normal up your shadows only update when you press Check, and a Check that misses costs 5. Press Check when you think all three match.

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

| Level | Base | Tallest | Views shown | Live matching |
| --- | --- | --- | --- | --- |
| Easy | 3 × 3 | 2 | front, side, overhead | yes |
| Normal | 4 × 4 | 3 | front, side, overhead | on Check only (−5 a failed Check) |
| Hard | 4 × 4 | 4 | front, side, overhead | on Check only (−5 a failed Check) |
| Expert | 5 × 5 | 5 | front and side only | on Check only (−5 a failed Check) |

**How close to a game we have.** Tessellate and Interlock are shape-fitting on a flat grid, and Gradient and Turntable are rule-spotting. Reading a 3D object from its projections is a different skill, and nothing in Pattern does it. Keep.

**The one question.** Can players read three shadows quickly enough that 3D thinking, not fiddling, is the skill? **Stop if** Normal and up are still solved by Checking after every move (median over 4 Checks a solve at Normal, even with the 5-point cost), because then Check has become live matching by another name; raise the cost or cap Checks before going further.
