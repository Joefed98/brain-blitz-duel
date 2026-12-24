# Tents and Trees

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `tents` | Puzzles · Logic | `depthRev=2` `notesRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Pitch one tent alongside each tree, meet the row and column counts and keep every tent accessible from a campsite gate. Work out which squares need to stay open before placing a tent. The [approved campsite rules](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/tents/README.md) build on the [existing pairing and count rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/tents.ts).

## Keep

**Agreed** · **Placement** — Each tent must pair with its own tree immediately above, below, left or right. Every tree gets exactly one tent. No two tents can touch, even diagonally. A tree square cannot hold a tent.

**Agreed** · **Clues** — Keep the field, pine and round trees, canvas tents and wooden count plaques along the top and left edges. Each visible plaque gives the required number of tents in that row or column and turns dull gold when met. A question mark hides a count for the player to deduce.

## Cut

**Agreed** · No existing deduction rule is removed. Players place tents and mark grass. They never have to draw or walk a path.

## Change

**Agreed** · **Access** — Each tent must sit beside at least one open square with a continuous route to a gate. Move only horizontally or vertically across empty ground. Grass stays passable. Trees and tents block travel. On boards with two gates, either gate qualifies for each tent.

**Agreed** · **Finish** — Complete the board when every pairing, count, separation and access condition holds at once. A lit lantern confirms access alone. It does not certify the tent as a correct solution placement.

## Add

**Agreed** · **Lanterns** — Recalculate access whenever a placement changes the field. A reachable tent has a lit lantern. An isolated tent has a dark one. When a new tent cuts off another tent’s last route, briefly flash each affected lantern before it goes dark. Relight it when access returns. Leave the deduction to the player.

**Agreed** · **Rivals and reveal** — Everyone plays the same field independently. Show the number of tents pitched against the target, without revealing positions or counting lit lanterns as points. Keep the dusk and lanterns finish. After play, show the solution, gate locations and accessible ground.

**Agreed** · **Example** — A tent in a corner can pair with a tree and meet both counts, yet trees in the two neighbouring squares seal it in. The lantern stays dark. Mark the corner as grass and look for an accessible position on the other side of the tree. On a narrow route, filling the last open gap can also isolate a tent placed much earlier.

## Controls

**Agreed** · Tap or click an available square to pitch a tent, tap again for grass and a third time to clear it. Grass is a player note. A tent without an adjacent tree, or touching another tent, gets a red ring.

## Levels

| Status | Difficulty | Grid | Access and clues |
|---|---|---|---|
| **Agreed** | Easy | 8 × 6 | One gate. All counts shown. Include a clear placement where access matters. |
| **Agreed** | Normal | 8 × 9 | One gate. Hide about a third of counts. Require at least two deductions using access. |
| **Agreed** | Hard | 8 × 11 | Two gates. Hide half the counts. Separate camping areas can reach different gates. |
| **Agreed** | Expert | 8 × 12 | One gate. Internal hedges block travel along selected square edges. They leave the squares available for tent placement. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Meet every rule before time expires. |
| **Agreed** | Speed | 30 | Full credit within **Trial** 45 seconds on Easy and Normal, 69 on Hard and 85 on Expert. |
| **Agreed** | Clean camp | 20 | Deduct 5 per distinct wrong tent square used during the round, down to zero. Cycling a tent to grass on the very next tap is free. |
| **Agreed** | **Total** | **200** | Solve within the full speed target without a chargeable wrong placement. |

## At time or failure

**Agreed** · A removed mistake still counts towards accuracy unless it was the immediate grass action. The same wrong square only costs once. At expiry an unfinished field earns 120 times the fraction of correct tents placed plus up to 10 for early progress, less 10 per incorrect tent still standing. Cap at 130. The review did not change the level clocks.

## Open details

**Agreed** · **Generation and validation** — Use tentsRev 1. Preserve depthRev 2 replays and scoring. Accept a field only when it has exactly one solution with the gate rule and multiple solutions without it. Verify at least two meaningful access deductions on Normal. Vary the location of narrow routes so the answer cannot always be found by inspecting corners. Check two-gate alternatives and blocked hedge edges. Recompute access from open ground at the gates and verify the tap history on the server, including immediate grass changes. Test that the opening clues allow early progress and that every field has a human-feasible path to 200.

## Mode fit

**Trial** · **Ranked** · Reserve  /  **Best fit** · Daily  /  Parallel campsite access.

**Trial** · Ranked reserve candidate, good for Rooms, very good for Knockout and excellent for Score Attack.
