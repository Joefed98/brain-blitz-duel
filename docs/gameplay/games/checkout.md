# Checkout

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `checkout` | Puzzles · Number | `checkoutRev=4` `depthRev=3` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Number**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Clear every target in order on one dartboard within 90 seconds. Plan the whole sequence because a good finish now can cost the only available finish later. Each player gets an identical board of their own. The [approved rules](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/checkout/README.md) and this review cover gameplay. Visual approval is separate.

## Keep

**Agreed** · **Finish** — Hit exactly zero in the allowed darts, respecting any exact count. A legal finish advances automatically. Outer bull scores 25. Inner bull scores 50, qualifies as a double and closes the bull when used to finish.

**Agreed** · **Bust** — Going below zero, hitting zero with an invalid finish or leaving one on a double-out target clears that target’s darts. Earlier completed targets stand.

## Cut

**Agreed** · Remove separate, freely selectable boards and the 10-point big-finish bonus. Drop treble finishes on Normal. A treble can still set up a double.

## Change

**Agreed** · **Shared board** — Display every target in order above the board from the outset. Show each dart allowance as dots. Everyone gets the same targets, limits and board from the same seed. Each player’s throws affect only their board.

**Agreed** · **Closing wedges** — A finishing double closes that whole numbered wedge for the attempt, including the single and treble. Hatch it and turn its number grey, with no line through it. A throw into a closed wedge scores zero and uses a dart without causing a bust. Setup throws leave the board open on Easy and Normal. See the harder levels below.

**Agreed** · **Reset round** — Reopen the entire board and return to target one. Elapsed time and darts already thrown still count. Players who spot a dead end early have more time to recover.

## Add

**Agreed** · **Race progress** — Show each rival’s completed target count in the header, without revealing throws. The opening checkout should move the standings early.

**Agreed** · **Post-game explanation** — Once the round is over, show the score, which throw closed each wedge and a minimum-dart route. When a player got stuck, identify the earlier throw that made a later target impossible and show a better choice. Check this against all legal continuations before blaming a throw. A slower valid route or a timeout alone is no evidence of a trap. The win and the loss play on the board, with no coloured edge (Joe’s finish rules).

**Trial** · **Worked Normal deal** — The targets are 40, 56, 8, 81 and 36, with respective limits of 1, 2, 1, 3 and 1 darts. D means double and T means treble.

| Status | Target | Shortest example | Why it works |
|---|---|---|---|
| **Trial** | 40 | D20 | Closes 20. |
| **Trial** | 56 | T12 + D10 | Leaves 4 open. The setup treble also leaves 12 available. |
| **Trial** | 8 | D4 | The only legal one-dart finish for 8. |
| **Trial** | 81 | T19 + D12 | Reuses 12 as a double. |
| **Trial** | 36 | D18 | Completes the sequence in seven darts. |

**Trial** · **Example reveal** — “You finished 56 with T16 and D4. That closed 4, the only way to finish 8 in one dart. Try T12 and D10 for 56 to keep D4 available.”

## Controls

**Agreed** · **Aim** — On touch or mouse, hold to aim, slide to adjust and release to throw. Release outside the board to cancel. Retain the traditional cream, black, red and green board, gold darts, cyan preview such as “T12 = 36” and green glow on the finishing ring.

**Agreed** · **Undo dart** — Only available within the current target. Once a target checks out, its finish is committed.

## Levels

| Status | Level | Targets | Challenge |
|---|---|---:|---|
| **Agreed** | Easy | 3 | Three darts each. Any ring can finish. The finishing wedge closes. Generate deals without traps. |
| **Agreed** | Normal | 5 | One to three darts per target. Finish on a double or inner bull. Open with a one-dart target, **Trial** typically cleared in 5–10 seconds. Include at least one tempting finish that blocks a later target. |
| **Agreed** | Hard | 5 | Uneven wedges, shuffled numbers and at least two traps. A scoring treble closes that number’s treble ring even on a setup dart. The other rings remain available until the wedge closes. |
| **Agreed** | Expert | 5 | Negative wedges and exact dart counts. Every scoring throw closes its entire wedge, so each scoring dart needs a different wedge. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Check out every target. |
| **Agreed** | Speed | 30 | Full credit for finishing within **Trial** 60 seconds. |
| **Agreed** | Fewest darts | 15 | Full credit at the minimum for the entire sequence. Zero at 1.5 times that minimum or more. |
| **Agreed** | Avoiding busts | 5 | Deduct 2.5 per bust from this component, down to zero. |
| **Agreed** | **Total** | **200** | Finish within **Trial** 60 seconds at the minimum dart count with no busts. |

## At time or failure

**Agreed** · At time expiry, an unfinished attempt earns 24 per completed target plus up to 2 per target for how early it was cleared. Maximum 104 on a five-target deal or 52 on Easy. No completion bonuses.

## Open details

**Agreed** · **Validation** — Use checkoutRev 5. Preserve the [earlier replay and scoring rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/checkout.ts), including big finishes for versions 3 and 4. Replay the dart log on the server. Prove the minimum over the full sequence with the actual closures, including treble rings on Hard and setup wedges on Expert. Accept every legal solution. Verify the intended traps, a bust-free minimum route and a human-feasible 200 on every deal.

**Agreed** · **Open for implementation review** — Specify how Undo and busts affect setup closures and dart accounting on the harder levels, what happens when the allowance runs out without a bust, and how to round fractional scores. Check that repeated resets cannot earn duplicate progress.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel dartboards with limited wedge use.

**Trial** · Excellent candidate for Ranked, Rooms and Knockout. Very good for Score Attack. Ranked selection remains open.
